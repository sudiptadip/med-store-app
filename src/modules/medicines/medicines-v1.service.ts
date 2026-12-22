import "server-only";
import { queryMany, queryOne, sql, type SqlParam } from "@/lib/db/mssql";
import { getPrimaryRole, hasRole, type AuthActor } from "@/lib/auth/guards";
import {
  buildMedicineNormalizedKey,
  escapeLikePattern,
  slugifyText,
} from "@/lib/validations/common";
import { ApiError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";
import type { z } from "zod";
import type {
  createCategorySchema,
  createCompanySchema,
  createMedicineV1Schema,
  listMedicinesQuerySchema,
  updateMedicineV1Schema,
} from "./medicines-v1.schemas";

const SORT_COLS: Record<string, string> = {
  brandName: "m.[BrandName]",
  genericName: "m.[GenericName]",
  createdAt: "m.[CreatedAt]",
  updatedAt: "m.[UpdatedAt]",
};

export async function listMedicinesV1(
  query: z.output<typeof listMedicinesQuerySchema>,
  actor?: AuthActor
) {
  const isSuperAdmin = actor ? hasRole(actor, "SUPER_ADMIN") : false;
  const actorStoreId = !isSuperAdmin ? (actor?.stores[0]?.storeId ?? null) : null;

  const where: string[] = ["m.[IsActive] = @isActive"];
  const params: SqlParam[] = [
    { name: "isActive", type: sql.Bit, value: query.isActive },
  ];

  // Strict franchise isolation: non-super-admins never see medicines created privately by other stores
  if (!isSuperAdmin) {
    if (!actorStoreId) {
      return { items: [], total: 0 };
    }
    params.push({ name: "actorStoreId", type: sql.UniqueIdentifier, value: actorStoreId });
    where.push(`(
      EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] sm WHERE sm.[MedicineId] = m.[MedicineId] AND sm.[StoreId] = @actorStoreId)
      OR EXISTS (SELECT 1 FROM [dbo].[StoreUsers] su WHERE su.[UserId] = m.[CreatedByUserId] AND su.[StoreId] = @actorStoreId)
      OR m.[CreatedByUserId] IS NULL
      OR EXISTS (
        SELECT 1 FROM [dbo].[UserRoles] ur
        INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId]
        WHERE ur.[UserId] = m.[CreatedByUserId] AND r.[RoleCode] = N'SUPER_ADMIN'
      )
    )`);
  }

  if (query.categoryId) {
    where.push("m.[CategoryId] = @categoryId");
    params.push({ name: "categoryId", type: sql.UniqueIdentifier, value: query.categoryId });
  }
  if (query.companyId) {
    where.push("m.[CompanyId] = @companyId");
    params.push({ name: "companyId", type: sql.UniqueIdentifier, value: query.companyId });
  }
  if (query.requiresPrescription !== undefined) {
    where.push("m.[RequiresPrescription] = @rx");
    params.push({ name: "rx", type: sql.Bit, value: query.requiresPrescription });
  }
  if (query.q) {
    const pattern = `%${escapeLikePattern(query.q)}%`;
    where.push(
      `(m.[BrandName] LIKE @q ESCAPE '\\' OR m.[GenericName] LIKE @q ESCAPE '\\' OR m.[Barcode] LIKE @q ESCAPE '\\')`
    );
    params.push({ name: "q", type: sql.NVarChar(150), value: pattern });
  }

  const whereSql = where.join(" AND ");
  const sortCol = SORT_COLS[query.sortBy] ?? "m.[BrandName]";
  const sortDir = query.sortDir === "desc" ? "DESC" : "ASC";
  const offset = (query.page - 1) * query.pageSize;

  const catJoinCond = isSuperAdmin
    ? "cat.[CategoryId] = m.[CategoryId]"
    : "cat.[CategoryId] = m.[CategoryId] AND (cat.[StoreId] IS NULL OR cat.[StoreId] = @actorStoreId)";
  const compJoinCond = isSuperAdmin
    ? "comp.[CompanyId] = m.[CompanyId]"
    : "comp.[CompanyId] = m.[CompanyId] AND (comp.[StoreId] IS NULL OR comp.[StoreId] = @actorStoreId)";

  const countRow = await queryOne<{ Total: number }>(
    `SELECT COUNT_BIG(1) AS Total FROM [dbo].[Medicines] m WHERE ${whereSql}`,
    params
  );

  const items = await queryMany(
    `SELECT
       m.[MedicineId], m.[BrandName], m.[GenericName], m.[DosageForm], m.[Strength],
       m.[PackSize], m.[Barcode], m.[RequiresPrescription], m.[Description], m.[IsActive],
       cat.[CategoryId], cat.[CategoryName],
       comp.[CompanyId], comp.[CompanyName],
       m.[CreatedAt], m.[UpdatedAt]
     FROM [dbo].[Medicines] m
     LEFT JOIN [dbo].[MedicineCategories] cat ON ${catJoinCond}
     LEFT JOIN [dbo].[MedicineCompanies] comp ON ${compJoinCond}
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

export async function getMedicineByIdV1(medicineId: string, actor?: AuthActor) {
  const isSuperAdmin = actor ? hasRole(actor, "SUPER_ADMIN") : false;
  const actorStoreId = !isSuperAdmin ? (actor?.stores[0]?.storeId ?? null) : null;

  if (!isSuperAdmin && !actorStoreId) {
    throw ApiError.notFound("Medicine not found.");
  }

  const params: SqlParam[] = [
    { name: "medicineId", type: sql.UniqueIdentifier, value: medicineId },
  ];
  let scopeSql = "";
  let catJoinCond = "cat.[CategoryId] = m.[CategoryId]";
  let compJoinCond = "comp.[CompanyId] = m.[CompanyId]";

  if (!isSuperAdmin && actorStoreId) {
    params.push({ name: "actorStoreId", type: sql.UniqueIdentifier, value: actorStoreId });
    scopeSql = `AND (
      EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] sm WHERE sm.[MedicineId] = m.[MedicineId] AND sm.[StoreId] = @actorStoreId)
      OR EXISTS (SELECT 1 FROM [dbo].[StoreUsers] su WHERE su.[UserId] = m.[CreatedByUserId] AND su.[StoreId] = @actorStoreId)
      OR m.[CreatedByUserId] IS NULL
      OR EXISTS (
        SELECT 1 FROM [dbo].[UserRoles] ur
        INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId]
        WHERE ur.[UserId] = m.[CreatedByUserId] AND r.[RoleCode] = N'SUPER_ADMIN'
      )
    )`;
    catJoinCond = "cat.[CategoryId] = m.[CategoryId] AND (cat.[StoreId] IS NULL OR cat.[StoreId] = @actorStoreId)";
    compJoinCond = "comp.[CompanyId] = m.[CompanyId] AND (comp.[StoreId] IS NULL OR comp.[StoreId] = @actorStoreId)";
  }

  const row = await queryOne(
    `SELECT
       m.[MedicineId], m.[BrandName], m.[GenericName], m.[DosageForm], m.[Strength],
       m.[PackSize], m.[Barcode], m.[RequiresPrescription], m.[Description], m.[IsActive],
       cat.[CategoryId], cat.[CategoryName],
       comp.[CompanyId], comp.[CompanyName],
       m.[CreatedAt], m.[UpdatedAt]
     FROM [dbo].[Medicines] m
     LEFT JOIN [dbo].[MedicineCategories] cat ON ${catJoinCond}
     LEFT JOIN [dbo].[MedicineCompanies] comp ON ${compJoinCond}
     WHERE m.[MedicineId] = @medicineId ${scopeSql}`,
    params
  );
  if (!row) throw ApiError.notFound("Medicine not found.");
  return row;
}

export async function createMedicineV1(params: {
  actor: AuthActor;
  input: z.output<typeof createMedicineV1Schema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { input, actor } = params;
  const isSuperAdmin = hasRole(actor, "SUPER_ADMIN");
  const actorStoreId = actor.stores[0]?.storeId ?? null;

  // Prevent attaching another franchise's private category or company
  if (!isSuperAdmin && input.categoryId) {
    const cat = await queryOne<{ StoreId: string | null }>(
      `SELECT [StoreId] FROM [dbo].[MedicineCategories] WHERE [CategoryId] = @id AND [IsActive] = 1`,
      [{ name: "id", type: sql.UniqueIdentifier, value: input.categoryId }]
    );
    if (!cat || (cat.StoreId && cat.StoreId.toLowerCase() !== (actorStoreId ?? "").toLowerCase())) {
      throw ApiError.forbidden("Selected category does not belong to your store.");
    }
  }
  if (!isSuperAdmin && input.companyId) {
    const comp = await queryOne<{ StoreId: string | null }>(
      `SELECT [StoreId] FROM [dbo].[MedicineCompanies] WHERE [CompanyId] = @id AND [IsActive] = 1`,
      [{ name: "id", type: sql.UniqueIdentifier, value: input.companyId }]
    );
    if (!comp || (comp.StoreId && comp.StoreId.toLowerCase() !== (actorStoreId ?? "").toLowerCase())) {
      throw ApiError.forbidden("Selected company does not belong to your store.");
    }
  }

  const normalizedKey = buildMedicineNormalizedKey({
    brandName: input.brandName,
    strength: input.strength,
    dosageForm: input.dosageForm,
    packSize: input.packSize,
  });

  const existing = await queryOne<{ MedicineId: string }>(
    `SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = @key`,
    [{ name: "key", type: sql.NVarChar(320), value: normalizedKey }]
  );
  if (existing) {
    throw ApiError.conflict("This medicine already exists in the master catalog.", {
      brandName: [`Existing MedicineId: ${existing.MedicineId}`],
    });
  }

  const created = await queryOne<{ MedicineId: string }>(
    `INSERT INTO [dbo].[Medicines]
       ([BrandName], [GenericName], [CategoryId], [CompanyId], [DosageForm], [Strength],
        [PackSize], [Barcode], [NormalizedKey], [RequiresPrescription], [Description],
        [CreatedByUserId], [UpdatedByUserId])
     OUTPUT INSERTED.*
     VALUES
       (@brandName, @genericName, @categoryId, @companyId, @dosageForm, @strength,
        @packSize, @barcode, @normalizedKey, @rx, @description,
        @actorId, @actorId)`,
    [
      { name: "brandName", type: sql.NVarChar(180), value: input.brandName },
      { name: "genericName", type: sql.NVarChar(220), value: input.genericName },
      { name: "categoryId", type: sql.UniqueIdentifier, value: input.categoryId ?? null },
      { name: "companyId", type: sql.UniqueIdentifier, value: input.companyId ?? null },
      { name: "dosageForm", type: sql.NVarChar(60), value: input.dosageForm ?? null },
      { name: "strength", type: sql.NVarChar(60), value: input.strength ?? null },
      { name: "packSize", type: sql.NVarChar(60), value: input.packSize ?? null },
      { name: "barcode", type: sql.NVarChar(64), value: input.barcode ?? null },
      { name: "normalizedKey", type: sql.NVarChar(320), value: normalizedKey },
      { name: "rx", type: sql.Bit, value: input.requiresPrescription },
      { name: "description", type: sql.NVarChar(500), value: input.description ?? null },
      { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
    ]
  );

  await recordAuditLog({
    storeId: actor.stores[0]?.storeId ?? null,
    actorUserId: actor.userId,
    actorRoleCode: getPrimaryRole(actor),
    action: "MEDICINE_CATALOG_CREATED",
    entityType: "Medicines",
    entityId: created!.MedicineId,
    newValues: { brandName: input.brandName, genericName: input.genericName },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return created;
}

export async function updateMedicineV1(params: {
  actor: AuthActor;
  medicineId: string;
  input: z.output<typeof updateMedicineV1Schema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const existing = await queryOne<{
    MedicineId: string;
    BrandName: string;
    Strength: string | null;
    DosageForm: string | null;
    PackSize: string | null;
  }>(
    `SELECT [MedicineId], [BrandName], [Strength], [DosageForm], [PackSize]
     FROM [dbo].[Medicines] WHERE [MedicineId] = @id`,
    [{ name: "id", type: sql.UniqueIdentifier, value: params.medicineId }]
  );
  if (!existing) throw ApiError.notFound("Medicine not found.");

  const { input } = params;
  const sets: string[] = ["[UpdatedAt] = SYSUTCDATETIME()", "[UpdatedByUserId] = @actorId"];
  const sqlParams: SqlParam[] = [
    { name: "id", type: sql.UniqueIdentifier, value: params.medicineId },
    { name: "actorId", type: sql.UniqueIdentifier, value: params.actor.userId },
  ];

  const brandName = input.brandName ?? existing.BrandName;
  const strength = input.strength !== undefined ? input.strength : existing.Strength;
  const dosageForm = input.dosageForm !== undefined ? input.dosageForm : existing.DosageForm;
  const packSize = input.packSize !== undefined ? input.packSize : existing.PackSize;

  if (
    input.brandName !== undefined ||
    input.strength !== undefined ||
    input.dosageForm !== undefined ||
    input.packSize !== undefined
  ) {
    const normalizedKey = buildMedicineNormalizedKey({ brandName, strength, dosageForm, packSize });
    sets.push("[NormalizedKey] = @normalizedKey");
    sqlParams.push({ name: "normalizedKey", type: sql.NVarChar(320), value: normalizedKey });
  }

  if (input.brandName !== undefined) {
    sets.push("[BrandName] = @brandName");
    sqlParams.push({ name: "brandName", type: sql.NVarChar(180), value: input.brandName });
  }
  if (input.genericName !== undefined) {
    sets.push("[GenericName] = @genericName");
    sqlParams.push({ name: "genericName", type: sql.NVarChar(220), value: input.genericName });
  }
  if (input.categoryId !== undefined) {
    sets.push("[CategoryId] = @categoryId");
    sqlParams.push({ name: "categoryId", type: sql.UniqueIdentifier, value: input.categoryId });
  }
  if (input.companyId !== undefined) {
    sets.push("[CompanyId] = @companyId");
    sqlParams.push({ name: "companyId", type: sql.UniqueIdentifier, value: input.companyId });
  }
  if (input.dosageForm !== undefined) {
    sets.push("[DosageForm] = @dosageForm");
    sqlParams.push({ name: "dosageForm", type: sql.NVarChar(60), value: input.dosageForm });
  }
  if (input.strength !== undefined) {
    sets.push("[Strength] = @strength");
    sqlParams.push({ name: "strength", type: sql.NVarChar(60), value: input.strength });
  }
  if (input.packSize !== undefined) {
    sets.push("[PackSize] = @packSize");
    sqlParams.push({ name: "packSize", type: sql.NVarChar(60), value: input.packSize });
  }
  if (input.barcode !== undefined) {
    sets.push("[Barcode] = @barcode");
    sqlParams.push({ name: "barcode", type: sql.NVarChar(64), value: input.barcode });
  }
  if (input.requiresPrescription !== undefined) {
    sets.push("[RequiresPrescription] = @rx");
    sqlParams.push({ name: "rx", type: sql.Bit, value: input.requiresPrescription });
  }
  if (input.description !== undefined) {
    sets.push("[Description] = @description");
    sqlParams.push({ name: "description", type: sql.NVarChar(500), value: input.description });
  }
  if (input.isActive !== undefined) {
    sets.push("[IsActive] = @isActive");
    sqlParams.push({ name: "isActive", type: sql.Bit, value: input.isActive });
  }

  const updated = await queryOne(
    `UPDATE [dbo].[Medicines] SET ${sets.join(", ")} OUTPUT INSERTED.* WHERE [MedicineId] = @id`,
    sqlParams
  );

  await recordAuditLog({
    actorUserId: params.actor.userId,
    actorRoleCode: getPrimaryRole(params.actor),
    action: "MEDICINE_CATALOG_UPDATED",
    entityType: "Medicines",
    entityId: params.medicineId,
    newValues: input as Record<string, unknown>,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return updated;
}

export async function softDeleteMedicineV1(params: {
  actor: AuthActor;
  medicineId: string;
  ipAddress: string;
  userAgent: string | null;
}) {
  const deleted = await queryOne<{ MedicineId: string }>(
    `UPDATE [dbo].[Medicines]
     SET [IsActive] = 0, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
     OUTPUT INSERTED.[MedicineId]
     WHERE [MedicineId] = @id AND [IsActive] = 1`,
    [
      { name: "id", type: sql.UniqueIdentifier, value: params.medicineId },
      { name: "actorId", type: sql.UniqueIdentifier, value: params.actor.userId },
    ]
  );
  if (!deleted) throw ApiError.notFound("Active medicine not found.");

  await recordAuditLog({
    actorUserId: params.actor.userId,
    actorRoleCode: getPrimaryRole(params.actor),
    action: "MEDICINE_CATALOG_DEACTIVATED",
    entityType: "Medicines",
    entityId: params.medicineId,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return deleted;
}

export async function listCategoriesV1(actor?: AuthActor) {
  const isSuperAdmin = actor ? hasRole(actor, "SUPER_ADMIN") : false;
  const actorStoreId = actor?.stores[0]?.storeId ?? null;

  if (isSuperAdmin) {
    return queryMany(
      `SELECT c.[CategoryId], c.[CategoryName], c.[Slug], c.[Description], c.[ParentCategoryId],
              c.[StoreId], s.[StoreName], c.[IsActive]
       FROM [dbo].[MedicineCategories] c
       LEFT JOIN [dbo].[MedicalStores] s ON s.[StoreId] = c.[StoreId]
       WHERE c.[IsActive] = 1
       ORDER BY CASE WHEN c.[StoreId] IS NULL THEN 0 ELSE 1 END, c.[CategoryName] ASC`
    );
  }

  return queryMany(
    `SELECT c.[CategoryId], c.[CategoryName], c.[Slug], c.[Description], c.[ParentCategoryId],
            c.[StoreId], c.[IsActive]
     FROM [dbo].[MedicineCategories] c
     WHERE c.[IsActive] = 1
       AND (c.[StoreId] IS NULL ${actorStoreId ? "OR c.[StoreId] = @storeId" : ""})
     ORDER BY c.[CategoryName] ASC`,
    actorStoreId
      ? [{ name: "storeId", type: sql.UniqueIdentifier, value: actorStoreId }]
      : []
  );
}

export async function createCategoryV1(
  actor: AuthActor,
  input: z.output<typeof createCategorySchema>
) {
  const slug = slugifyText(input.categoryName, 100);
  if (!slug) throw ApiError.badRequest("Category name must contain letters or numbers.");
  // Non-super-admins always create categories private to their own store (franchise)
  const isSuperAdmin = hasRole(actor, "SUPER_ADMIN");
  const storeId = isSuperAdmin ? null : (actor.stores[0]?.storeId ?? null);
  if (!isSuperAdmin && !storeId) {
    throw ApiError.forbidden("Store assignment required to create a category.");
  }

  return queryOne(
    `INSERT INTO [dbo].[MedicineCategories]
       ([CategoryName], [Slug], [Description], [ParentCategoryId], [StoreId], [CreatedByUserId], [UpdatedByUserId])
     OUTPUT INSERTED.*
     VALUES (@name, @slug, @desc, @parent, @storeId, @actorId, @actorId)`,
    [
      { name: "name", type: sql.NVarChar(100), value: input.categoryName },
      { name: "slug", type: sql.NVarChar(100), value: slug },
      { name: "desc", type: sql.NVarChar(300), value: input.description ?? null },
      { name: "parent", type: sql.UniqueIdentifier, value: input.parentCategoryId ?? null },
      { name: "storeId", type: sql.UniqueIdentifier, value: storeId },
      { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
    ]
  );
}

export async function listCompaniesV1(actor?: AuthActor) {
  const isSuperAdmin = actor ? hasRole(actor, "SUPER_ADMIN") : false;
  const actorStoreId = actor?.stores[0]?.storeId ?? null;

  if (isSuperAdmin) {
    return queryMany(
      `SELECT c.[CompanyId], c.[CompanyName], c.[Slug], c.[ShortCode], c.[Country], c.[WebsiteUrl],
              c.[StoreId], s.[StoreName], c.[IsActive]
       FROM [dbo].[MedicineCompanies] c
       LEFT JOIN [dbo].[MedicalStores] s ON s.[StoreId] = c.[StoreId]
       WHERE c.[IsActive] = 1
       ORDER BY CASE WHEN c.[StoreId] IS NULL THEN 0 ELSE 1 END, c.[CompanyName] ASC`
    );
  }

  return queryMany(
    `SELECT c.[CompanyId], c.[CompanyName], c.[Slug], c.[ShortCode], c.[Country], c.[WebsiteUrl],
            c.[StoreId], c.[IsActive]
     FROM [dbo].[MedicineCompanies] c
     WHERE c.[IsActive] = 1
       AND (c.[StoreId] IS NULL ${actorStoreId ? "OR c.[StoreId] = @storeId" : ""})
     ORDER BY c.[CompanyName] ASC`,
    actorStoreId
      ? [{ name: "storeId", type: sql.UniqueIdentifier, value: actorStoreId }]
      : []
  );
}

export async function createCompanyV1(
  actor: AuthActor,
  input: z.output<typeof createCompanySchema>
) {
  const slug = slugifyText(input.companyName, 150);
  if (!slug) throw ApiError.badRequest("Company name must contain letters or numbers.");
  const isSuperAdmin = hasRole(actor, "SUPER_ADMIN");
  const storeId = isSuperAdmin ? null : (actor.stores[0]?.storeId ?? null);
  if (!isSuperAdmin && !storeId) {
    throw ApiError.forbidden("Store assignment required to create a company.");
  }

  return queryOne(
    `INSERT INTO [dbo].[MedicineCompanies]
       ([CompanyName], [Slug], [ShortCode], [Country], [WebsiteUrl], [StoreId], [CreatedByUserId], [UpdatedByUserId])
     OUTPUT INSERTED.*
     VALUES (@name, @slug, @shortCode, @country, @websiteUrl, @storeId, @actorId, @actorId)`,
    [
      { name: "name", type: sql.NVarChar(150), value: input.companyName },
      { name: "slug", type: sql.NVarChar(150), value: slug },
      { name: "shortCode", type: sql.NVarChar(30), value: input.shortCode ?? null },
      { name: "country", type: sql.NVarChar(80), value: input.country ?? null },
      { name: "websiteUrl", type: sql.NVarChar(250), value: input.websiteUrl ?? null },
      { name: "storeId", type: sql.UniqueIdentifier, value: storeId },
      { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
    ]
  );
}
