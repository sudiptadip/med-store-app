import "server-only";
import { queryMany, queryOne, sql, type SqlParam } from "@/lib/db/mssql";
import { getPrimaryRole, type StoreAccessContext } from "@/lib/auth/guards";
import { escapeLikePattern } from "@/lib/validations/common";
import { expandMedicineSearchTerms } from "@/lib/search/medicine-search";
import { ApiError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";
import type { z } from "zod";
import type {
  createInventoryItemSchema,
  listInventoryQuerySchema,
  updateInventoryItemSchema,
} from "./inventory.schemas";

const SORT_COLS: Record<string, string> = {
  brandName: "m.[BrandName]",
  quantity: "sm.[Quantity]",
  sellingPrice: "sm.[SellingPrice]",
  expiryDate: "sm.[ExpiryDate]",
  updatedAt: "sm.[UpdatedAt]",
};

export async function listStoreInventoryV1(
  ctx: StoreAccessContext,
  query: z.output<typeof listInventoryQuerySchema>
) {
  const where: string[] = ["sm.[StoreId] = @storeId", "sm.[IsActive] = 1"];
  const params: SqlParam[] = [
    { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
  ];

  if (query.categoryId) {
    where.push("m.[CategoryId] = @categoryId");
    params.push({ name: "categoryId", type: sql.UniqueIdentifier, value: query.categoryId });
  }
  if (query.availability === "in_stock") {
    where.push("sm.[IsAvailable] = 1 AND sm.[Quantity] > 0");
  } else if (query.availability === "low_stock") {
    where.push("sm.[IsAvailable] = 1 AND sm.[Quantity] > 0 AND sm.[Quantity] <= sm.[LowStockThreshold]");
  } else if (query.availability === "out_of_stock") {
    where.push("(sm.[IsAvailable] = 0 OR sm.[Quantity] = 0)");
  } else if (query.availability === "expiring_soon") {
    where.push(
      "sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] <= DATEADD(DAY, 90, CAST(SYSUTCDATETIME() AS DATE))"
    );
  }
  if (query.expiry === "expired") {
    where.push("sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] < CAST(SYSUTCDATETIME() AS DATE)");
  } else if (query.expiry === "expiring_30") {
    where.push(
      "sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] >= CAST(SYSUTCDATETIME() AS DATE) AND sm.[ExpiryDate] <= DATEADD(DAY, 30, CAST(SYSUTCDATETIME() AS DATE))"
    );
  } else if (query.expiry === "expiring_90") {
    where.push(
      "sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] >= CAST(SYSUTCDATETIME() AS DATE) AND sm.[ExpiryDate] <= DATEADD(DAY, 90, CAST(SYSUTCDATETIME() AS DATE))"
    );
  }
  let needsCompanyJoinInCount = false;
  if (query.q) {
    const terms = expandMedicineSearchTerms(query.q);
    if (terms.length > 0) {
      needsCompanyJoinInCount = true;
      const clauses = terms.map((term, idx) => {
        const paramName = `q${idx}`;
        params.push({
          name: paramName,
          type: sql.NVarChar(150),
          value: `%${escapeLikePattern(term)}%`,
        });
        return `(m.[BrandName] LIKE @${paramName} ESCAPE '\\' OR m.[GenericName] LIKE @${paramName} ESCAPE '\\' OR comp.[CompanyName] LIKE @${paramName} ESCAPE '\\' OR sm.[StoreSku] LIKE @${paramName} ESCAPE '\\' OR sm.[BatchNumber] LIKE @${paramName} ESCAPE '\\')`;
      });
      where.push(`(${clauses.join(" OR ")})`);
    }
  }

  const whereSql = where.join(" AND ");
  const sortCol = SORT_COLS[query.sortBy] ?? "sm.[UpdatedAt]";
  const sortDir = query.sortDir === "asc" ? "ASC" : "DESC";
  const offset = (query.page - 1) * query.pageSize;

  const companyJoinSql = needsCompanyJoinInCount
    ? "LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]"
    : "";

  const countRow = await queryOne<{ Total: number }>(
    `SELECT COUNT_BIG(1) AS Total
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     ${companyJoinSql}
     WHERE ${whereSql}`,
    params
  );

  const items = await queryMany(
    `SELECT
       sm.[StoreMedicineId], sm.[StoreId], sm.[MedicineId], sm.[StoreSku],
       sm.[BatchNumber], sm.[ExpiryDate], sm.[Quantity], sm.[LowStockThreshold],
       sm.[MRP], sm.[PTR], sm.[SellingPrice], sm.[IsAvailable], sm.[IsActive],
       sm.[RackLocation], sm.[InternalNotes], sm.[LastUploadId],
       sm.[CreatedAt], sm.[UpdatedAt],
       CASE
         WHEN sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] < CAST(SYSUTCDATETIME() AS DATE) THEN CAST(1 AS BIT)
         ELSE CAST(0 AS BIT)
       END AS [IsExpired],
       CASE
         WHEN sm.[IsAvailable] = 0 OR sm.[Quantity] = 0 THEN N'OUT_OF_STOCK'
         WHEN sm.[Quantity] <= sm.[LowStockThreshold] THEN N'LOW_STOCK'
         ELSE N'IN_STOCK'
       END AS [AvailabilityStatus],
       m.[BrandName], m.[GenericName], m.[DosageForm], m.[Strength], m.[PackSize],
       m.[RequiresPrescription],
       cat.[CategoryName], comp.[CompanyName]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     LEFT JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
     LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]
     WHERE ${whereSql}
     ORDER BY ${sortCol} ${sortDir}
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
    [
      ...params,
      { name: "offset", type: sql.Int, value: offset },
      { name: "pageSize", type: sql.Int, value: query.pageSize },
    ]
  );

  return { items, total: Number(countRow?.Total ?? 0) };
}

export async function getInventoryItemV1(
  ctx: StoreAccessContext,
  storeMedicineId: string
) {
  const row = await queryOne(
    `SELECT
       sm.[StoreMedicineId], sm.[StoreId], sm.[MedicineId], sm.[StoreSku],
       sm.[BatchNumber], sm.[ExpiryDate], sm.[Quantity], sm.[LowStockThreshold],
       sm.[MRP], sm.[PTR], sm.[SellingPrice], sm.[IsAvailable], sm.[IsActive],
       sm.[RackLocation], sm.[InternalNotes], sm.[LastUploadId],
       sm.[CreatedByUserId], sm.[UpdatedByUserId], sm.[CreatedAt], sm.[UpdatedAt],
       m.[BrandName], m.[GenericName], m.[DosageForm], m.[Strength], m.[PackSize],
       m.[RequiresPrescription], cat.[CategoryName], comp.[CompanyName]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     LEFT JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
     LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]
     WHERE sm.[StoreMedicineId] = @id AND sm.[StoreId] = @storeId AND sm.[IsActive] = 1`,
    [
      { name: "id", type: sql.UniqueIdentifier, value: storeMedicineId },
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    ]
  );
  if (!row) throw ApiError.notFound("Inventory item not found in this store.");
  return row;
}

export async function addInventoryItemV1(params: {
  ctx: StoreAccessContext;
  input: z.output<typeof createInventoryItemSchema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { ctx, input } = params;
  if (input.quantity < 0) {
    throw ApiError.badRequest("Stock quantity cannot be negative.", {
      quantity: ["Must be 0 or greater."],
    });
  }

  const med = await queryOne<{ MedicineId: string; BrandName: string }>(
    `SELECT [MedicineId], [BrandName] FROM [dbo].[Medicines] WHERE [MedicineId] = @medId AND [IsActive] = 1`,
    [{ name: "medId", type: sql.UniqueIdentifier, value: input.medicineId }]
  );
  if (!med) throw ApiError.notFound("Referenced master medicine does not exist or is inactive.");

  const created = await queryOne<{ StoreMedicineId: string }>(
    `INSERT INTO [dbo].[StoreMedicines]
       ([StoreId], [MedicineId], [StoreSku], [BatchNumber], [ExpiryDate],
        [Quantity], [LowStockThreshold], [MRP], [PTR], [SellingPrice],
        [IsAvailable], [IsActive], [RackLocation], [InternalNotes],
        [CreatedByUserId], [UpdatedByUserId])
     OUTPUT INSERTED.*
     VALUES
       (@storeId, @medId, @sku, @batch, @expiry,
        @qty, @threshold, @mrp, @ptr, @price,
        @isAvailable, 1, @rack, @notes,
        @actorId, @actorId)`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
      { name: "medId", type: sql.UniqueIdentifier, value: input.medicineId },
      { name: "sku", type: sql.NVarChar(60), value: input.storeSku ?? null },
      { name: "batch", type: sql.NVarChar(60), value: input.batchNumber ?? null },
      { name: "expiry", type: sql.Date, value: input.expiryDate ? new Date(`${input.expiryDate}T00:00:00Z`) : null },
      { name: "qty", type: sql.Int, value: input.quantity },
      { name: "threshold", type: sql.Int, value: input.lowStockThreshold },
      { name: "mrp", type: sql.Decimal(12, 2), value: input.mrp ?? null },
      { name: "ptr", type: sql.Decimal(12, 2), value: input.ptr ?? null },
      { name: "price", type: sql.Decimal(12, 2), value: input.sellingPrice ?? null },
      { name: "isAvailable", type: sql.Bit, value: input.quantity === 0 ? false : input.isAvailable },
      { name: "rack", type: sql.NVarChar(60), value: input.rackLocation ?? null },
      { name: "notes", type: sql.NVarChar(250), value: input.internalNotes ?? null },
      { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
    ]
  );

  await recordAuditLog({
    storeId: ctx.storeId,
    actorUserId: ctx.actor.userId,
    actorRoleCode: getPrimaryRole(ctx.actor),
    action: "INVENTORY_CREATED",
    entityType: "StoreMedicines",
    entityId: created!.StoreMedicineId,
    newValues: {
      brandName: med.BrandName,
      batchNumber: input.batchNumber,
      quantity: input.quantity,
      sellingPrice: input.sellingPrice,
    },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return created;
}

export async function updateInventoryItemV1(params: {
  ctx: StoreAccessContext;
  storeMedicineId: string;
  input: z.output<typeof updateInventoryItemSchema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { ctx, storeMedicineId, input } = params;
  if (input.quantity !== undefined && input.quantity < 0) {
    throw ApiError.badRequest("Stock quantity cannot be negative.", {
      quantity: ["Must be 0 or greater."],
    });
  }
  const existing = await queryOne<{
    Quantity: number;
    MRP: number | null;
    SellingPrice: number | null;
    IsAvailable: boolean;
  }>(
    `SELECT [Quantity], [MRP], [SellingPrice], [IsAvailable]
     FROM [dbo].[StoreMedicines]
     WHERE [StoreMedicineId] = @id AND [StoreId] = @storeId`,
    [
      { name: "id", type: sql.UniqueIdentifier, value: storeMedicineId },
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    ]
  );
  if (!existing) throw ApiError.notFound("Inventory item not found in this store.");

  const nextMrp = input.mrp !== undefined ? input.mrp : existing.MRP;
  const nextPrice = input.sellingPrice !== undefined ? input.sellingPrice : existing.SellingPrice;
  if (
    nextMrp !== null &&
    nextMrp !== undefined &&
    nextPrice !== null &&
    nextPrice !== undefined &&
    nextPrice > nextMrp
  ) {
    throw ApiError.badRequest("Selling price cannot exceed MRP.", {
      sellingPrice: ["Must be less than or equal to MRP."],
    });
  }

  const sets: string[] = ["[UpdatedAt] = SYSUTCDATETIME()", "[UpdatedByUserId] = @actorId"];
  const sqlParams: SqlParam[] = [
    { name: "id", type: sql.UniqueIdentifier, value: storeMedicineId },
    { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
  ];

  if (input.storeSku !== undefined) {
    sets.push("[StoreSku] = @sku");
    sqlParams.push({ name: "sku", type: sql.NVarChar(60), value: input.storeSku });
  }
  if (input.batchNumber !== undefined) {
    sets.push("[BatchNumber] = @batch");
    sqlParams.push({ name: "batch", type: sql.NVarChar(60), value: input.batchNumber });
  }
  if (input.expiryDate !== undefined) {
    sets.push("[ExpiryDate] = @expiry");
    sqlParams.push({
      name: "expiry",
      type: sql.Date,
      value: input.expiryDate ? new Date(`${input.expiryDate}T00:00:00Z`) : null,
    });
  }
  if (input.quantity !== undefined) {
    sets.push("[Quantity] = @qty");
    sqlParams.push({ name: "qty", type: sql.Int, value: input.quantity });
  }
  if (input.lowStockThreshold !== undefined) {
    sets.push("[LowStockThreshold] = @threshold");
    sqlParams.push({ name: "threshold", type: sql.Int, value: input.lowStockThreshold });
  }
  if (input.mrp !== undefined) {
    sets.push("[MRP] = @mrp");
    sqlParams.push({ name: "mrp", type: sql.Decimal(12, 2), value: input.mrp });
  }
  if (input.ptr !== undefined) {
    sets.push("[PTR] = @ptr");
    sqlParams.push({ name: "ptr", type: sql.Decimal(12, 2), value: input.ptr });
  }
  if (input.sellingPrice !== undefined) {
    sets.push("[SellingPrice] = @price");
    sqlParams.push({ name: "price", type: sql.Decimal(12, 2), value: input.sellingPrice });
  }
  if (input.isAvailable !== undefined || input.quantity === 0) {
    const avail = input.quantity === 0 ? false : (input.isAvailable ?? existing.IsAvailable);
    sets.push("[IsAvailable] = @isAvailable");
    sqlParams.push({ name: "isAvailable", type: sql.Bit, value: avail });
  }
  if (input.isActive !== undefined) {
    sets.push("[IsActive] = @isActive");
    sqlParams.push({ name: "isActive", type: sql.Bit, value: input.isActive });
  }
  if (input.rackLocation !== undefined) {
    sets.push("[RackLocation] = @rack");
    sqlParams.push({ name: "rack", type: sql.NVarChar(60), value: input.rackLocation });
  }
  if (input.internalNotes !== undefined) {
    sets.push("[InternalNotes] = @notes");
    sqlParams.push({ name: "notes", type: sql.NVarChar(250), value: input.internalNotes });
  }

  const updated = await queryOne(
    `UPDATE [dbo].[StoreMedicines]
     SET ${sets.join(", ")}
     OUTPUT INSERTED.*
     WHERE [StoreMedicineId] = @id AND [StoreId] = @storeId`,
    sqlParams
  );

  await recordAuditLog({
    storeId: ctx.storeId,
    actorUserId: ctx.actor.userId,
    actorRoleCode: getPrimaryRole(ctx.actor),
    action: "INVENTORY_UPDATED",
    entityType: "StoreMedicines",
    entityId: storeMedicineId,
    oldValues: existing,
    newValues: input as Record<string, unknown>,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return updated;
}

export async function deleteInventoryItemV1(params: {
  ctx: StoreAccessContext;
  storeMedicineId: string;
  ipAddress: string;
  userAgent: string | null;
}) {
  const deleted = await queryOne<{ StoreMedicineId: string }>(
    `UPDATE [dbo].[StoreMedicines]
     SET [IsActive] = 0, [IsAvailable] = 0, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
     OUTPUT INSERTED.[StoreMedicineId]
     WHERE [StoreMedicineId] = @id AND [StoreId] = @storeId AND [IsActive] = 1`,
    [
      { name: "id", type: sql.UniqueIdentifier, value: params.storeMedicineId },
      { name: "storeId", type: sql.UniqueIdentifier, value: params.ctx.storeId },
      { name: "actorId", type: sql.UniqueIdentifier, value: params.ctx.actor.userId },
    ]
  );
  if (!deleted) throw ApiError.notFound("Inventory item not found in this store.");

  await recordAuditLog({
    storeId: params.ctx.storeId,
    actorUserId: params.ctx.actor.userId,
    actorRoleCode: getPrimaryRole(params.ctx.actor),
    action: "INVENTORY_DELETED",
    entityType: "StoreMedicines",
    entityId: params.storeMedicineId,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return { deleted: true, storeMedicineId: deleted.StoreMedicineId };
}

export async function getInventoryHistoryV1(
  ctx: StoreAccessContext,
  storeMedicineId: string
) {
  // Confirm record belongs to this store (strict tenant isolation)
  const item = await queryOne<{
    StoreMedicineId: string;
    BrandName: string;
    BatchNumber: string | null;
    Quantity: number;
  }>(
    `SELECT sm.[StoreMedicineId], m.[BrandName], sm.[BatchNumber], sm.[Quantity]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     WHERE sm.[StoreMedicineId] = @id AND sm.[StoreId] = @storeId`,
    [
      { name: "id", type: sql.UniqueIdentifier, value: storeMedicineId },
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    ]
  );
  if (!item) throw ApiError.notFound("Inventory item not found in this store.");

  const logs = await queryMany<{
    AuditLogId: string;
    Action: string;
    OldValuesJson: string | null;
    NewValuesJson: string | null;
    ActorRoleCode: string | null;
    CreatedAt: Date;
    ActorName: string | null;
    ActorEmail: string | null;
  }>(
    `SELECT TOP 50
       a.[AuditLogId], a.[Action], a.[OldValuesJson], a.[NewValuesJson],
       a.[ActorRoleCode], a.[CreatedAt],
       u.[FullName] AS [ActorName], u.[Email] AS [ActorEmail]
     FROM [dbo].[AuditLogs] a
     LEFT JOIN [dbo].[Users] u ON u.[UserId] = a.[ActorUserId]
     WHERE a.[StoreId] = @storeId
       AND a.[EntityType] = N'StoreMedicines'
       AND a.[EntityId] = @entityId
     ORDER BY a.[CreatedAt] DESC`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
      { name: "entityId", type: sql.NVarChar(64), value: storeMedicineId },
    ]
  );

  const history = logs.map((log) => {
    let oldValues: Record<string, unknown> | null = null;
    let newValues: Record<string, unknown> | null = null;
    try {
      if (log.OldValuesJson) oldValues = JSON.parse(log.OldValuesJson) as Record<string, unknown>;
    } catch {
      oldValues = null;
    }
    try {
      if (log.NewValuesJson) newValues = JSON.parse(log.NewValuesJson) as Record<string, unknown>;
    } catch {
      newValues = null;
    }

    const oldQty =
      typeof oldValues?.Quantity === "number"
        ? oldValues.Quantity
        : typeof oldValues?.quantity === "number"
          ? oldValues.quantity
          : null;
    const newQty =
      typeof newValues?.quantity === "number"
        ? newValues.quantity
        : typeof newValues?.Quantity === "number"
          ? newValues.Quantity
          : null;

    return {
      auditLogId: log.AuditLogId,
      action: log.Action,
      actorName: log.ActorName || "Store User",
      actorEmail: log.ActorEmail,
      actorRoleCode: log.ActorRoleCode,
      oldQuantity: oldQty,
      newQuantity: newQty,
      quantityDelta: oldQty !== null && newQty !== null ? newQty - oldQty : null,
      oldValues,
      newValues,
      createdAt: log.CreatedAt,
    };
  });

  return { item, history };
}
