import "server-only";
import crypto from "crypto";
import { executeQuery, queryMany, queryOne, sql, withTransaction } from "@/lib/db/mssql";
import { getPrimaryRole, type StoreAccessContext } from "@/lib/auth/guards";
import { buildMedicineNormalizedKey, slugifyText } from "@/lib/validations/common";
import { ApiError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";
import { parseMedicineExcel } from "@/modules/imports/excel-parser";
import {
  getMaxExcelFileSizeMb,
  type DuplicateStrategy,
  type ParsedExcelRow,
} from "@/modules/imports/import.schemas";

const COMMIT_CHUNK_SIZE = 100;

export interface PreviewRowItem extends ParsedExcelRow {
  previewAction: "INSERT" | "UPDATE";
  existingQuantity: number | null;
  existingMrp: number | null;
  existingSellingPrice: number | null;
  existingExpiryDate: string | null;
  isExpired: boolean;
}

export async function createExcelPreviewV1(params: {
  ctx: StoreAccessContext;
  fileName: string;
  fileSizeBytes: number;
  buffer: Buffer;
  importMode: "UPSERT" | "REPLACE_STOCK";
  ipAddress: string;
  userAgent: string | null;
}) {
  const { ctx, fileName, fileSizeBytes, buffer, importMode } = params;
  const parsed = await parseMedicineExcel(buffer, fileName);
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  // One fast query to check which (NormalizedKey, BatchNumberNorm) already exist in this store
  const existingRows = await queryMany<{
    NormalizedKey: string;
    BatchNumberNorm: string;
    Quantity: number;
    MRP: number | null;
    SellingPrice: number | null;
    ExpiryDate: Date | null;
  }>(
    `SELECT
       m.[NormalizedKey],
       sm.[BatchNumberNorm],
       sm.[Quantity],
       sm.[MRP],
       sm.[SellingPrice],
       sm.[ExpiryDate]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     WHERE sm.[StoreId] = @storeId AND sm.[IsActive] = 1`,
    [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
  );

  const existingMap = new Map<
    string,
    {
      Quantity: number;
      MRP: number | null;
      SellingPrice: number | null;
      ExpiryDate: string | null;
    }
  >();
  for (const r of existingRows) {
    const key = `${r.NormalizedKey}::${(r.BatchNumberNorm ?? "").trim().toUpperCase()}`;
    existingMap.set(key, {
      Quantity: Number(r.Quantity ?? 0),
      MRP: r.MRP !== null && r.MRP !== undefined ? Number(r.MRP) : null,
      SellingPrice:
        r.SellingPrice !== null && r.SellingPrice !== undefined ? Number(r.SellingPrice) : null,
      ExpiryDate: r.ExpiryDate ? new Date(r.ExpiryDate).toISOString().slice(0, 10) : null,
    });
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  let insertCount = 0;
  let updateCount = 0;

  const annotatedRows: PreviewRowItem[] = parsed.validRows.map((row) => {
    const medNormKey = buildMedicineNormalizedKey({
      brandName: row.brandName,
      strength: row.strength,
      dosageForm: row.dosageForm,
      packSize: row.packSize,
    });
    const batchNorm = (row.batchNumber ?? "").trim().toUpperCase();
    const existing = existingMap.get(`${medNormKey}::${batchNorm}`);

    if (existing) updateCount += 1;
    else insertCount += 1;

    return {
      ...row,
      previewAction: existing ? "UPDATE" : "INSERT",
      existingQuantity: existing ? existing.Quantity : null,
      existingMrp: existing ? existing.MRP : null,
      existingSellingPrice: existing ? existing.SellingPrice : null,
      existingExpiryDate: existing ? existing.ExpiryDate : null,
      isExpired: Boolean(row.expiryDate && row.expiryDate.slice(0, 10) < todayIso),
    };
  });

  return withTransaction(async (tx) => {
    const upload = await queryOne<{ UploadId: string }>(
      `INSERT INTO [dbo].[MedicineExcelUploads]
         ([StoreId], [UploadedByUserId], [FileName], [FileSizeBytes], [FileHashSha256],
          [ImportMode], [Status], [TotalRows], [SkippedCount], [ErrorCount], [SummaryJson])
       OUTPUT INSERTED.[UploadId]
       VALUES
         (@storeId, @userId, @fileName, @fileSize, @sha256,
          @mode, N'PREVIEW', @totalRows, @skipped, @errors, @summaryJson)`,
      [
        { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
        { name: "userId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
        { name: "fileName", type: sql.NVarChar(255), value: fileName.slice(0, 255) },
        { name: "fileSize", type: sql.BigInt, value: fileSizeBytes },
        { name: "sha256", type: sql.Char(64), value: sha256 },
        { name: "mode", type: sql.NVarChar(32), value: importMode },
        { name: "totalRows", type: sql.Int, value: parsed.totalRows },
        { name: "skipped", type: sql.Int, value: parsed.duplicateRowsInFile },
        { name: "errors", type: sql.Int, value: parsed.errors.length },
        {
          name: "summaryJson",
          type: sql.NVarChar(sql.MAX),
          value: JSON.stringify({
            validRows: parsed.validRows,
            detectedColumns: parsed.detectedColumns,
            insertCount,
            updateCount,
          }),
        },
      ],
      tx
    );

    const uploadId = upload!.UploadId;
    for (const err of parsed.errors.slice(0, 2000)) {
      await executeQuery(
        `INSERT INTO [dbo].[MedicineExcelUploadErrors]
           ([UploadId], [StoreId], [RowNumber], [ErrorCode], [ErrorMessage], [RawRowJson])
         VALUES (@uploadId, @storeId, @rowNum, @code, @msg, @raw)`,
        [
          { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
          { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
          { name: "rowNum", type: sql.Int, value: err.rowNumber },
          { name: "code", type: sql.NVarChar(60), value: err.errorCode },
          { name: "msg", type: sql.NVarChar(500), value: err.errorMessage.slice(0, 500) },
          { name: "raw", type: sql.NVarChar(sql.MAX), value: JSON.stringify(err.rawRow).slice(0, 4000) },
        ],
        tx
      );
    }

    await recordAuditLog(
      {
        storeId: ctx.storeId,
        actorUserId: ctx.actor.userId,
        actorRoleCode: getPrimaryRole(ctx.actor),
        action: "EXCEL_UPLOAD_PREVIEWED",
        entityType: "MedicineExcelUploads",
        entityId: uploadId,
        newValues: {
          fileName,
          importMode,
          totalRows: parsed.totalRows,
          validCount: parsed.validRows.length,
          insertCount,
          updateCount,
          errorCount: parsed.errors.length,
          duplicateRowsInFile: parsed.duplicateRowsInFile,
        },
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
      tx
    );

    return {
      uploadId,
      fileName,
      importMode,
      maxFileSizeMb: getMaxExcelFileSizeMb(),
      totalRows: parsed.totalRows,
      validCount: parsed.validRows.length,
      insertCount,
      updateCount,
      errorCount: parsed.errors.length,
      duplicateRowsInFile: parsed.duplicateRowsInFile,
      detectedColumns: parsed.detectedColumns,
      sampleRows: annotatedRows.slice(0, 50),
      sampleErrors: parsed.errors.slice(0, 50).map((e) => ({
        rowNumber: e.rowNumber,
        errorCode: e.errorCode,
        errorMessage: e.errorMessage,
        medicineName:
          typeof e.rawRow.brandName === "string" ? e.rawRow.brandName : null,
        batchNumber:
          typeof e.rawRow.batchNumber === "string" ? e.rawRow.batchNumber : null,
      })),
    };
  });
}

export async function commitExcelUploadV1(params: {
  ctx: StoreAccessContext;
  uploadId: string;
  duplicateStrategy?: DuplicateStrategy;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { ctx, uploadId } = params;
  const upload = await queryOne<{
    UploadId: string;
    FileName: string;
    ImportMode: string;
    Status: string;
    TotalRows: number;
    ErrorCount: number;
    SkippedCount: number;
    SummaryJson: string | null;
  }>(
    `SELECT [UploadId], [FileName], [ImportMode], [Status], [TotalRows], [ErrorCount], [SkippedCount], [SummaryJson]
     FROM [dbo].[MedicineExcelUploads]
     WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,
    [
      { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    ]
  );

  if (!upload) throw ApiError.notFound("Excel upload batch not found in this store.");
  if (upload.Status !== "PREVIEW") {
    throw ApiError.conflict(`Upload batch already processed (status: ${upload.Status}).`);
  }

  const effectiveStrategy: DuplicateStrategy =
    params.duplicateStrategy ??
    (upload.ImportMode === "REPLACE_STOCK" ? "REPLACE_STOCK" : "SKIP_EXISTING");

  const storedImportMode =
    effectiveStrategy === "REPLACE_STOCK" ? "REPLACE_STOCK" : "UPSERT";

  let validRows: ParsedExcelRow[] = [];
  try {
    const parsed = JSON.parse(upload.SummaryJson || "{}") as { validRows?: ParsedExcelRow[] };
    validRows = Array.isArray(parsed.validRows) ? parsed.validRows : [];
  } catch {
    throw ApiError.badRequest("Staged preview data is invalid. Please re-upload.");
  }

  // Mark batch as PROCESSING before chunked commits
  await executeQuery(
    `UPDATE [dbo].[MedicineExcelUploads]
     SET [Status] = N'PROCESSING', [ImportMode] = @mode, [StartedAt] = SYSUTCDATETIME()
     WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,
    [
      { name: "mode", type: sql.NVarChar(32), value: storedImportMode },
      { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    ]
  );

  let insertedCount = 0;
  let updatedCount = 0;
  let skippedExistingCount = 0;
  let runtimeErrors = 0;

  // Shared caches across chunks to keep large imports fast
  const catCache = new Map<string, string>();
  const compCache = new Map<string, string>();
  const medCache = new Map<string, string>();

  try {
    if (effectiveStrategy === "REPLACE_STOCK") {
      await withTransaction(async (tx) => {
        await executeQuery(
          `UPDATE [dbo].[StoreMedicines]
           SET [Quantity] = 0, [IsAvailable] = 0, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
           WHERE [StoreId] = @storeId AND [IsActive] = 1`,
          [
            { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
            { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
          ],
          tx
        );
      });
    }

    // Process rows in reliable chunked SQL transactions (100 rows per transaction)
    for (let i = 0; i < validRows.length; i += COMMIT_CHUNK_SIZE) {
      const chunk = validRows.slice(i, i + COMMIT_CHUNK_SIZE);

      await withTransaction(async (tx) => {
        for (const row of chunk) {
          try {
            // Resolve/create Category
            let categoryId: string | null = null;
            if (row.category) {
              const catSlug = slugifyText(row.category, 100);
              if (catSlug) {
                categoryId = catCache.get(catSlug) ?? null;
                if (!categoryId) {
                  const existingCat = await queryOne<{ CategoryId: string }>(
                    `SELECT TOP 1 [CategoryId]
                     FROM [dbo].[MedicineCategories]
                     WHERE [Slug] = @slug AND ([StoreId] = @storeId OR [StoreId] IS NULL)
                     ORDER BY CASE WHEN [StoreId] = @storeId THEN 0 ELSE 1 END`,
                    [
                      { name: "slug", type: sql.NVarChar(100), value: catSlug },
                      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
                    ],
                    tx
                  );
                  if (existingCat) {
                    categoryId = existingCat.CategoryId;
                  } else {
                    const newCat = await queryOne<{ CategoryId: string }>(
                      `INSERT INTO [dbo].[MedicineCategories] ([CategoryName], [Slug], [StoreId], [CreatedByUserId], [UpdatedByUserId])
                       OUTPUT INSERTED.[CategoryId]
                       VALUES (@name, @slug, @storeId, @actorId, @actorId)`,
                      [
                        { name: "name", type: sql.NVarChar(100), value: row.category.slice(0, 100) },
                        { name: "slug", type: sql.NVarChar(100), value: catSlug },
                        { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
                        { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
                      ],
                      tx
                    );
                    categoryId = newCat!.CategoryId;
                  }
                  catCache.set(catSlug, categoryId);
                }
              }
            }

            // Resolve/create Company
            let companyId: string | null = null;
            if (row.manufacturer) {
              const compSlug = slugifyText(row.manufacturer, 150);
              if (compSlug) {
                companyId = compCache.get(compSlug) ?? null;
                if (!companyId) {
                  const existingComp = await queryOne<{ CompanyId: string }>(
                    `SELECT TOP 1 [CompanyId]
                     FROM [dbo].[MedicineCompanies]
                     WHERE [Slug] = @slug AND ([StoreId] = @storeId OR [StoreId] IS NULL)
                     ORDER BY CASE WHEN [StoreId] = @storeId THEN 0 ELSE 1 END`,
                    [
                      { name: "slug", type: sql.NVarChar(150), value: compSlug },
                      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
                    ],
                    tx
                  );
                  if (existingComp) {
                    companyId = existingComp.CompanyId;
                  } else {
                    const newComp = await queryOne<{ CompanyId: string }>(
                      `INSERT INTO [dbo].[MedicineCompanies] ([CompanyName], [Slug], [StoreId], [CreatedByUserId], [UpdatedByUserId])
                       OUTPUT INSERTED.[CompanyId]
                       VALUES (@name, @slug, @storeId, @actorId, @actorId)`,
                      [
                        { name: "name", type: sql.NVarChar(150), value: row.manufacturer.slice(0, 150) },
                        { name: "slug", type: sql.NVarChar(150), value: compSlug },
                        { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
                        { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
                      ],
                      tx
                    );
                    companyId = newComp!.CompanyId;
                  }
                  compCache.set(compSlug, companyId);
                }
              }
            }

            // Resolve/create Global Medicine catalog row
            const medNormKey = buildMedicineNormalizedKey({
              brandName: row.brandName,
              strength: row.strength,
              dosageForm: row.dosageForm,
              packSize: row.packSize,
            });

            let medicineId = medCache.get(medNormKey) ?? null;
            if (!medicineId) {
              const existingMed = await queryOne<{ MedicineId: string }>(
                `SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = @key`,
                [{ name: "key", type: sql.NVarChar(320), value: medNormKey }],
                tx
              );
              if (existingMed) {
                medicineId = existingMed.MedicineId;
              } else {
                const newMed = await queryOne<{ MedicineId: string }>(
                  `INSERT INTO [dbo].[Medicines]
                     ([BrandName], [GenericName], [CategoryId], [CompanyId], [DosageForm], [Strength],
                      [PackSize], [NormalizedKey], [RequiresPrescription], [Description],
                      [CreatedByUserId], [UpdatedByUserId])
                   OUTPUT INSERTED.[MedicineId]
                   VALUES (@brand, @generic, @catId, @compId, @form, @strength, @pack, @key, @rx, @desc, @actorId, @actorId)`,
                  [
                    { name: "brand", type: sql.NVarChar(180), value: row.brandName },
                    { name: "generic", type: sql.NVarChar(220), value: row.genericName },
                    { name: "catId", type: sql.UniqueIdentifier, value: categoryId },
                    { name: "compId", type: sql.UniqueIdentifier, value: companyId },
                    { name: "form", type: sql.NVarChar(60), value: row.dosageForm },
                    { name: "strength", type: sql.NVarChar(60), value: row.strength },
                    { name: "pack", type: sql.NVarChar(60), value: row.packSize },
                    { name: "key", type: sql.NVarChar(320), value: medNormKey },
                    { name: "rx", type: sql.Bit, value: row.requiresPrescription },
                    { name: "desc", type: sql.NVarChar(500), value: row.description ?? null },
                    { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
                  ],
                  tx
                );
                medicineId = newMed!.MedicineId;
              }
              medCache.set(medNormKey, medicineId);
            }

            // Check tenant-scoped StoreMedicines row by (StoreId, MedicineId, BatchNumberNorm)
            const batchNorm = (row.batchNumber ?? "").trim().toUpperCase();
            const existingInv = await queryOne<{ StoreMedicineId: string }>(
              `SELECT [StoreMedicineId]
               FROM [dbo].[StoreMedicines]
               WHERE [StoreId] = @storeId AND [MedicineId] = @medId AND [BatchNumberNorm] = @batchNorm`,
              [
                { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
                { name: "medId", type: sql.UniqueIdentifier, value: medicineId },
                { name: "batchNorm", type: sql.NVarChar(60), value: batchNorm },
              ],
              tx
            );

            const expiryDate = row.expiryDate ? new Date(row.expiryDate) : null;

            if (existingInv) {
              // Never overwrite silently when strategy is SKIP_EXISTING
              if (effectiveStrategy === "SKIP_EXISTING") {
                skippedExistingCount += 1;
                continue;
              }

              await executeQuery(
                `UPDATE [dbo].[StoreMedicines]
                 SET [StoreSku] = COALESCE(@sku, [StoreSku]),
                     [BatchNumber] = @batch,
                     [ExpiryDate] = @expiry,
                     [Quantity] = @qty,
                     [LowStockThreshold] = @threshold,
                     [MRP] = @mrp,
                     [SellingPrice] = @price,
                     [IsAvailable] = @isAvailable,
                     [IsActive] = 1,
                     [RackLocation] = COALESCE(@rack, [RackLocation]),
                     [LastUploadId] = @uploadId,
                     [UpdatedByUserId] = @actorId,
                     [UpdatedAt] = SYSUTCDATETIME()
                 WHERE [StoreMedicineId] = @invId AND [StoreId] = @storeId`,
                [
                  { name: "invId", type: sql.UniqueIdentifier, value: existingInv.StoreMedicineId },
                  { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
                  { name: "sku", type: sql.NVarChar(60), value: row.medicineCode },
                  { name: "batch", type: sql.NVarChar(60), value: row.batchNumber },
                  { name: "expiry", type: sql.Date, value: expiryDate },
                  { name: "qty", type: sql.Int, value: row.stockQty },
                  { name: "threshold", type: sql.Int, value: row.lowStockThreshold },
                  { name: "mrp", type: sql.Decimal(12, 2), value: row.mrp },
                  { name: "price", type: sql.Decimal(12, 2), value: row.sellingPrice },
                  {
                    name: "isAvailable",
                    type: sql.Bit,
                    value: row.stockQty === 0 ? false : row.isAvailable,
                  },
                  { name: "rack", type: sql.NVarChar(60), value: row.rackLocation },
                  { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
                  { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
                ],
                tx
              );
              updatedCount += 1;
            } else {
              await executeQuery(
                `INSERT INTO [dbo].[StoreMedicines]
                   ([StoreId], [MedicineId], [StoreSku], [BatchNumber], [ExpiryDate],
                    [Quantity], [LowStockThreshold], [MRP], [SellingPrice],
                    [IsAvailable], [IsActive], [RackLocation], [LastUploadId],
                    [CreatedByUserId], [UpdatedByUserId])
                 VALUES
                   (@storeId, @medId, @sku, @batch, @expiry,
                    @qty, @threshold, @mrp, @price,
                    @isAvailable, 1, @rack, @uploadId, @actorId, @actorId)`,
                [
                  { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
                  { name: "medId", type: sql.UniqueIdentifier, value: medicineId },
                  { name: "sku", type: sql.NVarChar(60), value: row.medicineCode },
                  { name: "batch", type: sql.NVarChar(60), value: row.batchNumber },
                  { name: "expiry", type: sql.Date, value: expiryDate },
                  { name: "qty", type: sql.Int, value: row.stockQty },
                  { name: "threshold", type: sql.Int, value: row.lowStockThreshold },
                  { name: "mrp", type: sql.Decimal(12, 2), value: row.mrp },
                  { name: "price", type: sql.Decimal(12, 2), value: row.sellingPrice },
                  {
                    name: "isAvailable",
                    type: sql.Bit,
                    value: row.stockQty === 0 ? false : row.isAvailable,
                  },
                  { name: "rack", type: sql.NVarChar(60), value: row.rackLocation },
                  { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
                  { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
                ],
                tx
              );
              insertedCount += 1;
            }
          } catch (rowErr) {
            runtimeErrors += 1;
            await executeQuery(
              `INSERT INTO [dbo].[MedicineExcelUploadErrors]
                 ([UploadId], [StoreId], [RowNumber], [ErrorCode], [ErrorMessage], [RawRowJson])
               VALUES (@uploadId, @storeId, @rowNum, N'DB_WRITE_ERROR', @msg, @raw)`,
              [
                { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
                { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
                { name: "rowNum", type: sql.Int, value: row.rowNumber },
                {
                  name: "msg",
                  type: sql.NVarChar(500),
                  value: (rowErr instanceof Error ? rowErr.message : "Failed to save row").slice(0, 500),
                },
                { name: "raw", type: sql.NVarChar(sql.MAX), value: JSON.stringify(row).slice(0, 4000) },
              ],
              tx
            );
          }
        }
      });
    }

    const totalErrors = upload.ErrorCount + runtimeErrors;
    const totalSkipped = upload.SkippedCount + skippedExistingCount;
    const finalStatus =
      insertedCount + updatedCount === 0 && totalErrors > 0
        ? "FAILED"
        : totalErrors > 0
          ? "PARTIAL"
          : "COMPLETED";

    await executeQuery(
      `UPDATE [dbo].[MedicineExcelUploads]
       SET [Status] = @status,
           [InsertedCount] = @ins,
           [UpdatedCount] = @upd,
           [SkippedCount] = @skip,
           [ErrorCount] = @err,
           [CompletedAt] = SYSUTCDATETIME(),
           [SummaryJson] = NULL
       WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,
      [
        { name: "status", type: sql.NVarChar(32), value: finalStatus },
        { name: "ins", type: sql.Int, value: insertedCount },
        { name: "upd", type: sql.Int, value: updatedCount },
        { name: "skip", type: sql.Int, value: totalSkipped },
        { name: "err", type: sql.Int, value: totalErrors },
        { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
        { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
      ]
    );

    await recordAuditLog({
      storeId: ctx.storeId,
      actorUserId: ctx.actor.userId,
      actorRoleCode: getPrimaryRole(ctx.actor),
      action: "EXCEL_UPLOAD_COMMITTED",
      entityType: "MedicineExcelUploads",
      entityId: uploadId,
      newValues: {
        status: finalStatus,
        duplicateStrategy: effectiveStrategy,
        insertedCount,
        updatedCount,
        skippedCount: totalSkipped,
        errorCount: totalErrors,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  } catch (fatalErr) {
    await executeQuery(
      `UPDATE [dbo].[MedicineExcelUploads]
       SET [Status] = N'FAILED', [CompletedAt] = SYSUTCDATETIME()
       WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,
      [
        { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
        { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
      ]
    ).catch(() => {});
    throw fatalErr;
  }

  const finalRow = await queryOne(
    `SELECT [UploadId], [FileName], [ImportMode], [Status], [TotalRows], [InsertedCount],
            [UpdatedCount], [SkippedCount], [ErrorCount], [StartedAt], [CompletedAt]
     FROM [dbo].[MedicineExcelUploads]
     WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,
    [
      { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    ]
  );

  return {
    ...finalRow,
    duplicateStrategy: effectiveStrategy,
  };
}

export async function listExcelUploadsV1(
  ctx: StoreAccessContext,
  page: number,
  pageSize: number
) {
  const offset = (page - 1) * pageSize;
  const countRow = await queryOne<{ Total: number }>(
    `SELECT COUNT_BIG(1) AS Total FROM [dbo].[MedicineExcelUploads] WHERE [StoreId] = @storeId`,
    [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
  );
  const items = await queryMany(
    `SELECT
       up.[UploadId], up.[StoreId], up.[FileName], up.[FileSizeBytes], up.[ImportMode],
       up.[Status], up.[TotalRows], up.[InsertedCount], up.[UpdatedCount], up.[SkippedCount],
       up.[ErrorCount], up.[StartedAt], up.[CompletedAt], up.[CreatedAt],
       u.[FullName] AS [UploadedByName], u.[Email] AS [UploadedByEmail]
     FROM [dbo].[MedicineExcelUploads] up
     INNER JOIN [dbo].[Users] u ON u.[UserId] = up.[UploadedByUserId]
     WHERE up.[StoreId] = @storeId
     ORDER BY up.[CreatedAt] DESC
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
      { name: "offset", type: sql.Int, value: offset },
      { name: "pageSize", type: sql.Int, value: pageSize },
    ]
  );
  return { items, total: Number(countRow?.Total ?? 0) };
}

export async function getExcelUploadDetailV1(ctx: StoreAccessContext, uploadId: string) {
  const upload = await queryOne(
    `SELECT
       up.[UploadId], up.[StoreId], up.[FileName], up.[FileSizeBytes], up.[ImportMode],
       up.[Status], up.[TotalRows], up.[InsertedCount], up.[UpdatedCount], up.[SkippedCount],
       up.[ErrorCount], up.[StartedAt], up.[CompletedAt], up.[CreatedAt],
       u.[FullName] AS [UploadedByName], u.[Email] AS [UploadedByEmail]
     FROM [dbo].[MedicineExcelUploads] up
     INNER JOIN [dbo].[Users] u ON u.[UserId] = up.[UploadedByUserId]
     WHERE up.[UploadId] = @uploadId AND up.[StoreId] = @storeId`,
    [
      { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    ]
  );
  if (!upload) throw ApiError.notFound("Upload batch not found in this store.");

  const errors = await queryMany(
    `SELECT [UploadErrorId], [RowNumber], [ColumnName], [ErrorCode], [ErrorMessage], [RawRowJson], [CreatedAt]
     FROM [dbo].[MedicineExcelUploadErrors]
     WHERE [UploadId] = @uploadId AND [StoreId] = @storeId
     ORDER BY [RowNumber] ASC`,
    [
      { name: "uploadId", type: sql.UniqueIdentifier, value: uploadId },
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    ]
  );

  return { upload, errors };
}
