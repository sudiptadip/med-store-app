import "server-only";
import { executeQuery, queryMany, queryOne, sql, withTransaction, type SqlParam } from "@/lib/db/mssql";
import { generateTempPassword, hashPasswordV1 } from "@/lib/auth/crypto";
import { getPrimaryRole, hasRole, type AuthActor, type StoreAccessContext } from "@/lib/auth/guards";
import { revokeStoreUsersSessions } from "@/lib/auth/sessions";
import { escapeLikePattern } from "@/lib/validations/common";
import { ApiError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";
import type { z } from "zod";
import type {
  createStoreV1Schema,
  listStoresQuerySchema,
  updateStoreV1Schema,
} from "./stores-v1.schemas";

const SORT_COLUMNS: Record<string, string> = {
  createdAt: "s.[CreatedAt]",
  storeName: "s.[StoreName]",
  city: "s.[City]",
  updatedAt: "s.[UpdatedAt]",
};

export async function listStoresV1(
  actor: AuthActor,
  query: z.output<typeof listStoresQuerySchema>
) {
  const isSuperAdmin = hasRole(actor, "SUPER_ADMIN");
  const where: string[] = ["s.[DeletedAt] IS NULL"];
  const params: SqlParam[] = [];

  if (!isSuperAdmin) {
    where.push(
      `EXISTS (SELECT 1 FROM [dbo].[StoreUsers] su WHERE su.[StoreId] = s.[StoreId] AND su.[UserId] = @actorUserId AND su.[IsActive] = 1)`
    );
    params.push({ name: "actorUserId", type: sql.UniqueIdentifier, value: actor.userId });
  }

  if (query.isActive !== undefined) {
    where.push("s.[IsActive] = @isActive");
    params.push({ name: "isActive", type: sql.Bit, value: query.isActive });
  }
  if (query.city) {
    where.push("s.[City] LIKE @city ESCAPE '\\'");
    params.push({ name: "city", type: sql.NVarChar(100), value: `%${escapeLikePattern(query.city)}%` });
  }
  if (query.q) {
    where.push(
      `(s.[StoreName] LIKE @q ESCAPE '\\' OR s.[Slug] LIKE @q ESCAPE '\\' OR s.[City] LIKE @q ESCAPE '\\' OR s.[LicenseNumber] LIKE @q ESCAPE '\\')`
    );
    params.push({ name: "q", type: sql.NVarChar(120), value: `%${escapeLikePattern(query.q)}%` });
  }

  const whereSql = where.join(" AND ");
  const sortCol = SORT_COLUMNS[query.sortBy] ?? "s.[CreatedAt]";
  const sortDir = query.sortDir === "asc" ? "ASC" : "DESC";
  const offset = (query.page - 1) * query.pageSize;

  const countRow = await queryOne<{ Total: number }>(
    `SELECT COUNT_BIG(1) AS Total FROM [dbo].[MedicalStores] s WHERE ${whereSql}`,
    params
  );

  const items = await queryMany(
    `SELECT
       s.[StoreId], s.[StoreName], s.[OwnerName], s.[Slug], s.[LogoUrl],
       s.[StoreType], s.[FirmName], s.[LicensedPremises], s.[DisclosureAuthority],
       s.[LicenseNumber], s.[GstNumber],
       s.[Phone], s.[Email],
       s.[AddressLine1], s.[AddressLine2], s.[City], s.[District], s.[State], s.[PostalCode], s.[Country],
       s.[OpeningHours],
       s.[PharmacistName], s.[PharmacistQualification], s.[PharmacistRegNo],
       s.[PharmacistCouncil], s.[PharmacistDutyHours], s.[PharmacistPhotoUrl],
       s.[LastStockPublishedAt], s.[StockWeekOf],
       s.[IsActive], s.[IsPublicVisible], s.[ShowPricesPublicly],
       s.[ShowExactQtyPublicly], s.[CreatedAt], s.[UpdatedAt],
       (SELECT COUNT_BIG(1) FROM [dbo].[StoreMedicines] sm WHERE sm.[StoreId] = s.[StoreId] AND sm.[IsActive] = 1) AS [InventoryCount],
       (SELECT COUNT_BIG(1) FROM [dbo].[StoreUsers] su WHERE su.[StoreId] = s.[StoreId] AND su.[IsActive] = 1) AS [StaffCount]
     FROM [dbo].[MedicalStores] s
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

export async function getStoreByIdV1(ctx: StoreAccessContext) {
  const [store, licences] = await Promise.all([
    queryOne<Record<string, unknown>>(
      `SELECT
         s.[StoreId], s.[StoreName], s.[OwnerName], s.[Slug], s.[LogoUrl],
         s.[StoreType], s.[FirmName], s.[LicensedPremises], s.[DisclosureAuthority],
         s.[LicenseNumber], s.[GstNumber],
         s.[Phone], s.[Email],
         s.[AddressLine1], s.[AddressLine2], s.[City], s.[District], s.[State], s.[PostalCode], s.[Country],
         s.[OpeningHours],
         s.[PharmacistName], s.[PharmacistQualification], s.[PharmacistRegNo],
         s.[PharmacistCouncil], s.[PharmacistDutyHours], s.[PharmacistPhotoUrl],
         s.[LastStockPublishedAt], s.[StockWeekOf],
         s.[IsActive], s.[IsPublicVisible], s.[ShowPricesPublicly],
         s.[ShowExactQtyPublicly], s.[CreatedAt], s.[UpdatedAt],
         (SELECT COUNT_BIG(1) FROM [dbo].[StoreMedicines] sm WHERE sm.[StoreId] = s.[StoreId] AND sm.[IsActive] = 1) AS [InventoryCount],
         (SELECT SUM(CASE WHEN sm.[IsActive] = 1 AND sm.[IsAvailable] = 1 AND sm.[Quantity] > 0 THEN 1 ELSE 0 END) FROM [dbo].[StoreMedicines] sm WHERE sm.[StoreId] = s.[StoreId]) AS [InStockCount],
         (SELECT SUM(CASE WHEN sm.[IsActive] = 1 AND sm.[IsAvailable] = 1 AND sm.[Quantity] > 0 AND sm.[Quantity] <= sm.[LowStockThreshold] THEN 1 ELSE 0 END) FROM [dbo].[StoreMedicines] sm WHERE sm.[StoreId] = s.[StoreId]) AS [LowStockCount],
         (SELECT SUM(CASE WHEN sm.[IsActive] = 1 AND (sm.[IsAvailable] = 0 OR sm.[Quantity] = 0) THEN 1 ELSE 0 END) FROM [dbo].[StoreMedicines] sm WHERE sm.[StoreId] = s.[StoreId]) AS [OutOfStockCount],
         (SELECT COUNT_BIG(1) FROM [dbo].[StoreUsers] su WHERE su.[StoreId] = s.[StoreId] AND su.[IsActive] = 1) AS [StaffCount],
         (SELECT COUNT_BIG(1) FROM [dbo].[MedicineExcelUploads] u WHERE u.[StoreId] = s.[StoreId]) AS [UploadCount]
       FROM [dbo].[MedicalStores] s
       WHERE s.[StoreId] = @storeId AND s.[DeletedAt] IS NULL`,
      [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
    ),
    queryMany(
      `SELECT [LicenceId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status]
       FROM [dbo].[StoreLicences]
       WHERE [StoreId] = @storeId
       ORDER BY [FormType] DESC, [LicenceNumber] ASC`,
      [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
    ),
  ]);
  if (!store) throw ApiError.notFound("Medical store not found.");
  return { ...store, Licences: licences };
}

export async function createStoreWithAdminV1(params: {
  actor: AuthActor;
  input: z.output<typeof createStoreV1Schema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { input, actor } = params;
  const tempPassword = generateTempPassword(12);
  const passwordHash = await hashPasswordV1(tempPassword);

  const created = await withTransaction(async (tx) => {
    const slugExists = await queryOne<{ StoreId: string }>(
      `SELECT [StoreId] FROM [dbo].[MedicalStores] WHERE [Slug] = @slug`,
      [{ name: "slug", type: sql.NVarChar(80), value: input.slug }],
      tx
    );
    if (slugExists) {
      throw ApiError.conflict("Store URL slug is already taken.", {
        slug: ["Choose a different slug."],
      });
    }

    const emailExists = await queryOne<{ UserId: string }>(
      `SELECT [UserId] FROM [dbo].[Users] WHERE [Email] = @email`,
      [{ name: "email", type: sql.NVarChar(160), value: input.adminEmail }],
      tx
    );
    if (emailExists) {
      throw ApiError.conflict("A user with this admin email already exists.", {
        adminEmail: ["Use a unique email address."],
      });
    }

    const roleRow = await queryOne<{ RoleId: string }>(
      `SELECT [RoleId] FROM [dbo].[Roles] WHERE [RoleCode] = N'STORE_ADMIN' AND [IsActive] = 1`,
      [],
      tx
    );
    if (!roleRow) {
      throw ApiError.badRequest("STORE_ADMIN role is not seeded in dbo.Roles.");
    }

    const storeRow = await queryOne<{ StoreId: string; Slug: string; StoreName: string }>(
      `INSERT INTO [dbo].[MedicalStores]
         ([StoreName], [OwnerName], [Slug], [LogoUrl],
          [StoreType], [FirmName], [LicensedPremises], [DisclosureAuthority],
          [LicenseNumber], [GstNumber], [Phone], [Email], [AddressLine1], [AddressLine2],
          [City], [District], [State], [PostalCode], [Country], [OpeningHours],
          [PharmacistName], [PharmacistQualification], [PharmacistRegNo],
          [PharmacistCouncil], [PharmacistDutyHours], [PharmacistPhotoUrl],
          [ShowPricesPublicly], [ShowExactQtyPublicly], [CreatedByUserId], [UpdatedByUserId])
       OUTPUT INSERTED.[StoreId], INSERTED.[Slug], INSERTED.[StoreName]
       VALUES
         (@storeName, @ownerName, @slug, @logoUrl,
          @storeType, @firmName, @licensedPremises, @disclosureAuthority,
          @licenseNumber, @gstNumber, @phone, @email, @addressLine1, @addressLine2,
          @city, @district, @state, @postalCode, @country, @openingHours,
          @pharmacistName, @pharmacistQualification, @pharmacistRegNo,
          @pharmacistCouncil, @pharmacistDutyHours, @pharmacistPhotoUrl,
          @showPricesPublicly, @showExactQtyPublicly, @actorId, @actorId)`,
      [
        { name: "storeName", type: sql.NVarChar(150), value: input.storeName },
        { name: "ownerName", type: sql.NVarChar(120), value: input.ownerName ?? input.adminFullName },
        { name: "slug", type: sql.NVarChar(80), value: input.slug },
        { name: "logoUrl", type: sql.NVarChar(500), value: input.logoUrl ?? null },
        { name: "storeType", type: sql.NVarChar(100), value: input.storeType ?? null },
        { name: "firmName", type: sql.NVarChar(150), value: input.firmName ?? input.storeName },
        { name: "licensedPremises", type: sql.NVarChar(350), value: input.licensedPremises ?? null },
        { name: "disclosureAuthority", type: sql.NVarChar(200), value: input.disclosureAuthority ?? null },
        { name: "licenseNumber", type: sql.NVarChar(80), value: input.licenseNumber ?? null },
        { name: "gstNumber", type: sql.NVarChar(30), value: input.gstNumber ?? null },
        { name: "phone", type: sql.NVarChar(30), value: input.phone ?? null },
        { name: "email", type: sql.NVarChar(160), value: input.email ?? null },
        { name: "addressLine1", type: sql.NVarChar(250), value: input.addressLine1 ?? null },
        { name: "addressLine2", type: sql.NVarChar(250), value: input.addressLine2 ?? null },
        { name: "city", type: sql.NVarChar(80), value: input.city ?? null },
        { name: "district", type: sql.NVarChar(80), value: input.district ?? null },
        { name: "state", type: sql.NVarChar(80), value: input.state ?? null },
        { name: "postalCode", type: sql.NVarChar(20), value: input.postalCode ?? null },
        { name: "country", type: sql.NVarChar(50), value: input.country },
        { name: "openingHours", type: sql.NVarChar(150), value: input.openingHours ?? null },
        { name: "pharmacistName", type: sql.NVarChar(120), value: input.pharmacistName ?? null },
        { name: "pharmacistQualification", type: sql.NVarChar(80), value: input.pharmacistQualification ?? null },
        { name: "pharmacistRegNo", type: sql.NVarChar(80), value: input.pharmacistRegNo ?? null },
        { name: "pharmacistCouncil", type: sql.NVarChar(150), value: input.pharmacistCouncil ?? null },
        { name: "pharmacistDutyHours", type: sql.NVarChar(100), value: input.pharmacistDutyHours ?? null },
        { name: "pharmacistPhotoUrl", type: sql.NVarChar(500), value: input.pharmacistPhotoUrl ?? null },
        { name: "showPricesPublicly", type: sql.Bit, value: input.showPricesPublicly },
        { name: "showExactQtyPublicly", type: sql.Bit, value: input.showExactQtyPublicly },
        { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
      ],
      tx
    );

    if (input.licences && input.licences.length > 0) {
      for (const lic of input.licences) {
        await executeQuery(
          `INSERT INTO [dbo].[StoreLicences]
             ([StoreId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status])
           VALUES (@storeId, @num, @form, @holder, @validFrom, @validUntil, @status)`,
          [
            { name: "storeId", type: sql.UniqueIdentifier, value: storeRow!.StoreId },
            { name: "num", type: sql.NVarChar(80), value: lic.licenceNumber },
            { name: "form", type: sql.NVarChar(40), value: lic.formType },
            { name: "holder", type: sql.NVarChar(150), value: lic.licenceHolder },
            { name: "validFrom", type: sql.Date, value: lic.validFrom ? new Date(`${lic.validFrom}T00:00:00Z`) : null },
            { name: "validUntil", type: sql.Date, value: lic.validUntil ? new Date(`${lic.validUntil}T00:00:00Z`) : null },
            { name: "status", type: sql.NVarChar(30), value: lic.status || "Active" },
          ],
          tx
        );
      }
    }

    const userRow = await queryOne<{ UserId: string; Email: string; FullName: string }>(
      `INSERT INTO [dbo].[Users]
         ([FullName], [Email], [Phone], [PasswordHash], [EmailVerified], [IsActive], [MustChangePassword], [CreatedByUserId])
       OUTPUT INSERTED.[UserId], INSERTED.[Email], INSERTED.[FullName]
       VALUES
         (@fullName, @email, @phone, @passwordHash, 1, 1, 1, @actorId)`,
      [
        { name: "fullName", type: sql.NVarChar(120), value: input.adminFullName },
        { name: "email", type: sql.NVarChar(160), value: input.adminEmail },
        { name: "phone", type: sql.NVarChar(30), value: input.adminPhone ?? null },
        { name: "passwordHash", type: sql.NVarChar(500), value: passwordHash },
        { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
      ],
      tx
    );

    await executeQuery(
      `INSERT INTO [dbo].[UserRoles] ([UserId], [RoleId], [AssignedByUserId])
       VALUES (@userId, @roleId, @actorId)`,
      [
        { name: "userId", type: sql.UniqueIdentifier, value: userRow!.UserId },
        { name: "roleId", type: sql.UniqueIdentifier, value: roleRow.RoleId },
        { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
      ],
      tx
    );

    await executeQuery(
      `INSERT INTO [dbo].[StoreUsers]
         ([StoreId], [UserId], [StaffDesignation], [IsPrimaryAdmin], [IsActive], [AddedByUserId])
       VALUES
         (@storeId, @userId, N'OWNER', 1, 1, @actorId)`,
      [
        { name: "storeId", type: sql.UniqueIdentifier, value: storeRow!.StoreId },
        { name: "userId", type: sql.UniqueIdentifier, value: userRow!.UserId },
        { name: "actorId", type: sql.UniqueIdentifier, value: actor.userId },
      ],
      tx
    );

    await recordAuditLog(
      {
        storeId: storeRow!.StoreId,
        actorUserId: actor.userId,
        actorRoleCode: getPrimaryRole(actor),
        action: "STORE_CREATED",
        entityType: "MedicalStores",
        entityId: storeRow!.StoreId,
        newValues: {
          storeName: storeRow!.StoreName,
          slug: storeRow!.Slug,
          adminEmail: userRow!.Email,
        },
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
      tx
    );

    return {
      store: storeRow!,
      admin: userRow!,
      temporaryPassword: tempPassword,
    };
  });

  return created;
}

export async function updateStoreV1(params: {
  ctx: StoreAccessContext;
  input: z.output<typeof updateStoreV1Schema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { ctx, input } = params;

  // Only Super Admin may change URL slug or suspend/reactivate store
  if (!ctx.isSuperAdmin && (input.slug !== undefined || input.isActive !== undefined)) {
    throw ApiError.forbidden("Only Super Admin can change store slug or active status.");
  }

  const existing = await queryOne<Record<string, unknown>>(
    `SELECT * FROM [dbo].[MedicalStores] WHERE [StoreId] = @storeId AND [DeletedAt] IS NULL`,
    [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }]
  );
  if (!existing) throw ApiError.notFound("Medical store not found.");

  const sets: string[] = ["[UpdatedAt] = SYSUTCDATETIME()", "[UpdatedByUserId] = @actorId"];
  const sqlParams: SqlParam[] = [
    { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
  ];

  const fieldMap: Array<[keyof typeof input, string, sql.ISqlType | (() => sql.ISqlType)]> = [
    ["storeName", "StoreName", sql.NVarChar(150)],
    ["ownerName", "OwnerName", sql.NVarChar(120)],
    ["slug", "Slug", sql.NVarChar(80)],
    ["logoUrl", "LogoUrl", sql.NVarChar(500)],
    ["storeType", "StoreType", sql.NVarChar(100)],
    ["firmName", "FirmName", sql.NVarChar(150)],
    ["licensedPremises", "LicensedPremises", sql.NVarChar(350)],
    ["disclosureAuthority", "DisclosureAuthority", sql.NVarChar(200)],
    ["licenseNumber", "LicenseNumber", sql.NVarChar(80)],
    ["gstNumber", "GstNumber", sql.NVarChar(30)],
    ["phone", "Phone", sql.NVarChar(30)],
    ["email", "Email", sql.NVarChar(160)],
    ["addressLine1", "AddressLine1", sql.NVarChar(250)],
    ["addressLine2", "AddressLine2", sql.NVarChar(250)],
    ["city", "City", sql.NVarChar(80)],
    ["district", "District", sql.NVarChar(80)],
    ["state", "State", sql.NVarChar(80)],
    ["postalCode", "PostalCode", sql.NVarChar(20)],
    ["country", "Country", sql.NVarChar(50)],
    ["openingHours", "OpeningHours", sql.NVarChar(150)],
    ["pharmacistName", "PharmacistName", sql.NVarChar(120)],
    ["pharmacistQualification", "PharmacistQualification", sql.NVarChar(80)],
    ["pharmacistRegNo", "PharmacistRegNo", sql.NVarChar(80)],
    ["pharmacistCouncil", "PharmacistCouncil", sql.NVarChar(150)],
    ["pharmacistDutyHours", "PharmacistDutyHours", sql.NVarChar(100)],
    ["pharmacistPhotoUrl", "PharmacistPhotoUrl", sql.NVarChar(500)],
    ["isPublicVisible", "IsPublicVisible", sql.Bit()],
    ["showPricesPublicly", "ShowPricesPublicly", sql.Bit()],
    ["showExactQtyPublicly", "ShowExactQtyPublicly", sql.Bit()],
    ["isActive", "IsActive", sql.Bit()],
  ];

  for (const [key, col, type] of fieldMap) {
    if (input[key] !== undefined) {
      sets.push(`[${col}] = @${key}`);
      sqlParams.push({
        name: key,
        type: typeof type === "function" ? type() : type,
        value: (input[key] ?? null) as string | boolean | null,
      });
    }
  }

  const updated = await withTransaction(async (tx) => {
    const row = await queryOne(
      `UPDATE [dbo].[MedicalStores]
       SET ${sets.join(", ")}
       OUTPUT INSERTED.*
       WHERE [StoreId] = @storeId`,
      sqlParams,
      tx
    );

    if (input.licences !== undefined) {
      await executeQuery(
        `DELETE FROM [dbo].[StoreLicences] WHERE [StoreId] = @storeId`,
        [{ name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId }],
        tx
      );
      const seenNumbers = new Set<string>();
      for (const lic of input.licences) {
        const norm = lic.licenceNumber.trim().toUpperCase();
        if (!norm || seenNumbers.has(norm)) continue;
        seenNumbers.add(norm);
        await executeQuery(
          `INSERT INTO [dbo].[StoreLicences]
             ([StoreId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status])
           VALUES (@storeId, @num, @form, @holder, @validFrom, @validUntil, @status)`,
          [
            { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
            { name: "num", type: sql.NVarChar(80), value: lic.licenceNumber.trim() },
            { name: "form", type: sql.NVarChar(40), value: lic.formType.trim() },
            { name: "holder", type: sql.NVarChar(150), value: lic.licenceHolder.trim() },
            { name: "validFrom", type: sql.Date, value: lic.validFrom ? new Date(`${lic.validFrom}T00:00:00Z`) : null },
            { name: "validUntil", type: sql.Date, value: lic.validUntil ? new Date(`${lic.validUntil}T00:00:00Z`) : null },
            { name: "status", type: sql.NVarChar(30), value: (lic.status || "Active").trim() },
          ],
          tx
        );
      }
    }

    return row;
  });

  await recordAuditLog({
    storeId: ctx.storeId,
    actorUserId: ctx.actor.userId,
    actorRoleCode: getPrimaryRole(ctx.actor),
    action: "STORE_UPDATED",
    entityType: "MedicalStores",
    entityId: ctx.storeId,
    oldValues: {
      StoreName: existing.StoreName,
      Slug: existing.Slug,
      IsActive: existing.IsActive,
      IsPublicVisible: existing.IsPublicVisible,
    },
    newValues: input as Record<string, unknown>,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return updated;
}

export async function setStoreStatusV1(params: {
  actor: AuthActor;
  storeId: string;
  isActive: boolean;
  ipAddress: string;
  userAgent: string | null;
}) {
  const updated = await queryOne<{ StoreId: string; Slug: string; IsActive: boolean }>(
    `UPDATE [dbo].[MedicalStores]
     SET [IsActive] = @isActive, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
     OUTPUT INSERTED.[StoreId], INSERTED.[Slug], INSERTED.[IsActive]
     WHERE [StoreId] = @storeId AND [DeletedAt] IS NULL`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: params.storeId },
      { name: "isActive", type: sql.Bit, value: params.isActive },
      { name: "actorId", type: sql.UniqueIdentifier, value: params.actor.userId },
    ]
  );
  if (!updated) throw ApiError.notFound("Medical store not found.");

  // Immediately revoke active store user sessions when suspending a store
  const revokedSessions = !params.isActive
    ? await revokeStoreUsersSessions(params.storeId)
    : 0;

  await recordAuditLog({
    storeId: params.storeId,
    actorUserId: params.actor.userId,
    actorRoleCode: getPrimaryRole(params.actor),
    action: params.isActive ? "STORE_ACTIVATED" : "STORE_SUSPENDED",
    entityType: "MedicalStores",
    entityId: params.storeId,
    newValues: { isActive: params.isActive, revokedSessions },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return { ...updated, revokedSessions };
}

export async function softDeleteStoreV1(params: {
  actor: AuthActor;
  storeId: string;
  ipAddress: string;
  userAgent: string | null;
}) {
  const deleted = await queryOne<{ StoreId: string; Slug: string }>(
    `UPDATE [dbo].[MedicalStores]
     SET [IsActive] = 0, [IsPublicVisible] = 0, [DeletedAt] = SYSUTCDATETIME(),
         [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
     OUTPUT INSERTED.[StoreId], INSERTED.[Slug]
     WHERE [StoreId] = @storeId AND [DeletedAt] IS NULL`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: params.storeId },
      { name: "actorId", type: sql.UniqueIdentifier, value: params.actor.userId },
    ]
  );
  if (!deleted) throw ApiError.notFound("Medical store not found.");

  const revokedSessions = await revokeStoreUsersSessions(params.storeId);

  await recordAuditLog({
    storeId: params.storeId,
    actorUserId: params.actor.userId,
    actorRoleCode: getPrimaryRole(params.actor),
    action: "STORE_DELETED",
    entityType: "MedicalStores",
    entityId: params.storeId,
    newValues: { revokedSessions },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return { ...deleted, revokedSessions };
}
