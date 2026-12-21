import "server-only";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { writeAuditLog } from "@/modules/audit/audit.service";
import type { StoreTenantContext } from "@/modules/auth/session";
import {
  IMPORT_MODES,
  IMPORT_STATUSES,
  type ImportBatchDTO,
  type ImportMode,
  type ImportStatus,
} from "@/types";
import { parseMedicineExcel } from "./excel-parser";
import type { ParsedExcelRow } from "./import.schemas";

const CHUNK_SIZE = 200;

export async function createImportPreviewBatch(
  ctx: StoreTenantContext,
  params: {
    fileName: string;
    fileSizeBytes: number;
    buffer: Buffer;
    importMode: ImportMode;
  }
) {
  const parsed = await parseMedicineExcel(params.buffer, params.fileName);

  const batch = await prisma.importBatch.create({
    data: {
      storeId: ctx.storeId,
      uploadedById: ctx.userId,
      fileName: params.fileName.slice(0, 200),
      fileSizeBytes: params.fileSizeBytes,
      importMode: params.importMode,
      status: IMPORT_STATUSES.PREVIEW,
      totalRows: parsed.totalRows,
      errorCount: parsed.errors.length,
      skippedCount: parsed.duplicateRowsInFile,
      // Store staged validated rows securely in DB so commit step works reliably across requests
      summaryJson: JSON.stringify({
        validRows: parsed.validRows,
        detectedColumns: parsed.detectedColumns,
        duplicateRowsInFile: parsed.duplicateRowsInFile,
      }),
    },
  });

  if (parsed.errors.length > 0) {
    const errorRecords = parsed.errors.slice(0, 2000).map((err) => ({
      importBatchId: batch.id,
      storeId: ctx.storeId,
      rowNumber: err.rowNumber,
      errorCode: err.errorCode,
      errorMessage: err.errorMessage.slice(0, 500),
      rawRowJson: JSON.stringify(err.rawRow).slice(0, 4000),
    }));

    for (let i = 0; i < errorRecords.length; i += CHUNK_SIZE) {
      await prisma.importRowError.createMany({
        data: errorRecords.slice(i, i + CHUNK_SIZE),
      });
    }
  }

  return {
    batchId: batch.id,
    fileName: batch.fileName,
    importMode: batch.importMode as ImportMode,
    totalRows: parsed.totalRows,
    validCount: parsed.validRows.length,
    errorCount: parsed.errors.length,
    duplicateRowsInFile: parsed.duplicateRowsInFile,
    detectedColumns: parsed.detectedColumns,
    sampleRows: parsed.validRows.slice(0, 10),
    sampleErrors: parsed.errors.slice(0, 15).map((e) => ({
      rowNumber: e.rowNumber,
      errorCode: e.errorCode,
      errorMessage: e.errorMessage,
    })),
  };
}

export async function commitImportBatch(ctx: StoreTenantContext, batchId: string) {
  const batch = await prisma.importBatch.findFirst({
    where: {
      id: batchId,
      storeId: ctx.storeId,
    },
  });

  if (!batch) {
    throw AppError.notFound("Import batch not found.");
  }
  if (batch.status !== IMPORT_STATUSES.PREVIEW) {
    throw AppError.conflict(`This import batch has already been processed (status: ${batch.status}).`);
  }

  let stagedRows: ParsedExcelRow[] = [];
  try {
    const parsedJson = JSON.parse(batch.summaryJson || "{}") as { validRows?: ParsedExcelRow[] };
    stagedRows = Array.isArray(parsedJson.validRows) ? parsedJson.validRows : [];
  } catch {
    throw AppError.badRequest("Staged import data is corrupted. Please re-upload the Excel file.");
  }

  await prisma.importBatch.update({
    where: { id: batch.id },
    data: {
      status: IMPORT_STATUSES.PROCESSING,
      startedAt: new Date(),
    },
  });

  let insertedCount = 0;
  let updatedCount = 0;
  let runtimeErrors = 0;

  try {
    // Load existing keys for this store once to classify inserts vs updates efficiently
    const existing = await prisma.storeMedicine.findMany({
      where: { storeId: ctx.storeId },
      select: { id: true, normalizedKey: true, medicineCode: true },
    });
    const keyToId = new Map(existing.map((e) => [e.normalizedKey, e.id]));

    if (batch.importMode === IMPORT_MODES.REPLACE_STOCK) {
      // Mark all currently active medicines as out of stock first; rows in file re-enable them
      await prisma.storeMedicine.updateMany({
        where: { storeId: ctx.storeId, isActive: true },
        data: { stockQty: 0, isAvailable: false },
      });
    }

    for (let i = 0; i < stagedRows.length; i += CHUNK_SIZE) {
      const chunk = stagedRows.slice(i, i + CHUNK_SIZE);
      for (const row of chunk) {
        try {
          const existingId = keyToId.get(row.normalizedKey);
          const payload = {
            medicineCode: row.medicineCode,
            brandName: row.brandName,
            genericName: row.genericName,
            manufacturer: row.manufacturer,
            dosageForm: row.dosageForm,
            strength: row.strength,
            packSize: row.packSize,
            category: row.category,
            mrp: row.mrp,
            sellingPrice: row.sellingPrice,
            stockQty: row.stockQty,
            lowStockThreshold: row.lowStockThreshold,
            isAvailable: row.stockQty === 0 ? false : row.isAvailable,
            isActive: true,
            requiresPrescription: row.requiresPrescription,
            batchNumber: row.batchNumber,
            expiryDate: row.expiryDate ? new Date(row.expiryDate) : null,
            rackLocation: row.rackLocation,
          };

          if (existingId) {
            await prisma.storeMedicine.update({
              where: { id: existingId },
              data: payload,
            });
            updatedCount += 1;
          } else {
            const created = await prisma.storeMedicine.create({
              data: {
                storeId: ctx.storeId,
                normalizedKey: row.normalizedKey,
                ...payload,
              },
              select: { id: true },
            });
            keyToId.set(row.normalizedKey, created.id);
            insertedCount += 1;
          }
        } catch (err) {
          runtimeErrors += 1;
          await prisma.importRowError.create({
            data: {
              importBatchId: batch.id,
              storeId: ctx.storeId,
              rowNumber: row.rowNumber,
              errorCode: "DB_WRITE_ERROR",
              errorMessage:
                err instanceof Error ? err.message.slice(0, 450) : "Failed to save row.",
              rawRowJson: JSON.stringify(row).slice(0, 4000),
            },
          });
        }
      }
    }

    const totalErrors = batch.errorCount + runtimeErrors;
    const finalStatus: ImportStatus =
      insertedCount + updatedCount === 0 && totalErrors > 0
        ? IMPORT_STATUSES.FAILED
        : totalErrors > 0
          ? IMPORT_STATUSES.PARTIAL
          : IMPORT_STATUSES.COMPLETED;

    await prisma.importBatch.update({
      where: { id: batch.id },
      data: {
        status: finalStatus,
        insertedCount,
        updatedCount,
        errorCount: totalErrors,
        completedAt: new Date(),
        // Clear staged validRows payload to keep DB compact
        summaryJson: JSON.stringify({
          duplicateRowsInFile: batch.skippedCount,
        }),
      },
    });

    await writeAuditLog({
      actorUserId: ctx.userId,
      actorRole: ctx.role,
      storeId: ctx.storeId,
      action: "EXCEL_IMPORT_COMMITTED",
      entityType: "ImportBatch",
      entityId: batch.id,
      metadata: {
        fileName: batch.fileName,
        importMode: batch.importMode,
        insertedCount,
        updatedCount,
        errorCount: totalErrors,
        status: finalStatus,
      },
    });

    return {
      batchId: batch.id,
      status: finalStatus,
      insertedCount,
      updatedCount,
      skippedCount: batch.skippedCount,
      errorCount: totalErrors,
    };
  } catch (error) {
    await prisma.importBatch.update({
      where: { id: batch.id },
      data: {
        status: IMPORT_STATUSES.FAILED,
        completedAt: new Date(),
      },
    });
    throw error;
  }
}

export async function listImportBatches(ctx: StoreTenantContext): Promise<ImportBatchDTO[]> {
  const batches = await prisma.importBatch.findMany({
    where: { storeId: ctx.storeId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      uploadedBy: {
        select: { name: true, email: true },
      },
    },
  });

  return batches.map((b) => ({
    id: b.id,
    fileName: b.fileName,
    fileSizeBytes: b.fileSizeBytes,
    importMode: b.importMode as ImportMode,
    status: b.status as ImportStatus,
    totalRows: b.totalRows,
    insertedCount: b.insertedCount,
    updatedCount: b.updatedCount,
    skippedCount: b.skippedCount,
    errorCount: b.errorCount,
    createdAt: b.createdAt.toISOString(),
    startedAt: b.startedAt?.toISOString() ?? null,
    completedAt: b.completedAt?.toISOString() ?? null,
    uploadedBy: b.uploadedBy,
  }));
}

export async function getImportBatchDetail(ctx: StoreTenantContext, batchId: string) {
  const batch = await prisma.importBatch.findFirst({
    where: { id: batchId, storeId: ctx.storeId },
    include: {
      uploadedBy: { select: { name: true, email: true } },
      rowErrors: {
        orderBy: { rowNumber: "asc" },
        take: 200,
      },
    },
  });

  if (!batch) {
    throw AppError.notFound("Import batch not found.");
  }

  return {
    id: batch.id,
    fileName: batch.fileName,
    fileSizeBytes: batch.fileSizeBytes,
    importMode: batch.importMode as ImportMode,
    status: batch.status as ImportStatus,
    totalRows: batch.totalRows,
    insertedCount: batch.insertedCount,
    updatedCount: batch.updatedCount,
    skippedCount: batch.skippedCount,
    errorCount: batch.errorCount,
    createdAt: batch.createdAt.toISOString(),
    startedAt: batch.startedAt?.toISOString() ?? null,
    completedAt: batch.completedAt?.toISOString() ?? null,
    uploadedBy: batch.uploadedBy,
    rowErrors: batch.rowErrors.map((e) => ({
      id: e.id,
      rowNumber: e.rowNumber,
      errorCode: e.errorCode,
      errorMessage: e.errorMessage,
      rawRowJson: e.rawRowJson,
    })),
  };
}
