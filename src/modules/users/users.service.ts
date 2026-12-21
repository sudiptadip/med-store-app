import "server-only";
import { executeQuery, queryMany, queryOne, sql, withTransaction, type SqlParam } from "@/lib/db/mssql";
import { generateTempPassword, hashPasswordV1 } from "@/lib/auth/crypto";
import { getPrimaryRole, type StoreAccessContext } from "@/lib/auth/guards";
import { revokeAllUserSessions } from "@/lib/auth/sessions";
import { escapeLikePattern } from "@/lib/validations/common";
import { ApiError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";
import type { z } from "zod";
import type {
  createStoreUserSchema,
  listStoreUsersQuerySchema,
  updateStoreUserSchema,
} from "./users.schemas";

export async function listStoreUsersV1(
  ctx: StoreAccessContext,
  query: z.output<typeof listStoreUsersQuerySchema>
) {
  const where: string[] = ["su.[StoreId] = @storeId", "u.[DeletedAt] IS NULL"];
  const params: SqlParam[] = [
    { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
  ];

  if (query.isActive !== undefined) {
    where.push("su.[IsActive] = @isActive");
    params.push({ name: "isActive", type: sql.Bit, value: query.isActive });
  }
  if (query.q) {
    where.push(`(u.[FullName] LIKE @q ESCAPE '\\' OR u.[Email] LIKE @q ESCAPE '\\')`);
    params.push({ name: "q", type: sql.NVarChar(120), value: `%${escapeLikePattern(query.q)}%` });
  }

  const whereSql = where.join(" AND ");
  const offset = (query.page - 1) * query.pageSize;

  const countRow = await queryOne<{ Total: number }>(
    `SELECT COUNT_BIG(1) AS Total
     FROM [dbo].[StoreUsers] su
     INNER JOIN [dbo].[Users] u ON u.[UserId] = su.[UserId]
     WHERE ${whereSql}`,
    params
  );

  const items = await queryMany(
    `SELECT
       su.[StoreUserId], su.[StoreId], su.[UserId], su.[StaffDesignation],
       su.[IsPrimaryAdmin], su.[IsActive] AS [MembershipActive], su.[JoinedAt],
       su.[CanUpdateStock], su.[CanUploadExcel], su.[CanManageSettings], su.[CanManageUsers],
       u.[FullName], u.[Email], u.[Phone], u.[IsActive] AS [UserActive],
       u.[MustChangePassword], u.[LastLoginAt],
       (SELECT TOP 1 r.[RoleCode]
        FROM [dbo].[UserRoles] ur
        INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId]
        WHERE ur.[UserId] = u.[UserId]
        ORDER BY CASE r.[RoleCode] WHEN N'SUPER_ADMIN' THEN 1 WHEN N'STORE_ADMIN' THEN 2 ELSE 3 END) AS [RoleCode]
     FROM [dbo].[StoreUsers] su
     INNER JOIN [dbo].[Users] u ON u.[UserId] = su.[UserId]
     WHERE ${whereSql}
     ORDER BY su.[IsPrimaryAdmin] DESC, su.[JoinedAt] ASC
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
    [
      ...params,
      { name: "offset", type: sql.Int, value: offset },
      { name: "pageSize", type: sql.Int, value: query.pageSize },
    ]
  );

  return { items, total: Number(countRow?.Total ?? 0) };
}

export async function addStoreUserV1(params: {
  ctx: StoreAccessContext;
  input: z.output<typeof createStoreUserSchema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { ctx, input } = params;

  // Store Admins cannot create another OWNER/SUPER_ADMIN; restrict STORE_ADMIN creation to Super Admin or primary owner
  if (input.roleCode === "STORE_ADMIN" && !ctx.isSuperAdmin && input.staffDesignation === "OWNER") {
    throw ApiError.forbidden("Only Super Admin can assign the OWNER designation.");
  }

  const tempPassword = generateTempPassword(12);
  const passwordHash = await hashPasswordV1(tempPassword);

  return withTransaction(async (tx) => {
    const existingEmail = await queryOne<{ UserId: string }>(
      `SELECT [UserId] FROM [dbo].[Users] WHERE [Email] = @email AND [DeletedAt] IS NULL`,
      [{ name: "email", type: sql.NVarChar(160), value: input.email }],
      tx
    );
    if (existingEmail) {
      throw ApiError.conflict("A user with this email already exists.", {
        email: ["Use a unique email address."],
      });
    }

    const roleRow = await queryOne<{ RoleId: string }>(
      `SELECT [RoleId] FROM [dbo].[Roles] WHERE [RoleCode] = @roleCode AND [IsActive] = 1`,
      [{ name: "roleCode", type: sql.NVarChar(50), value: input.roleCode }],
      tx
    );
    if (!roleRow) {
      throw ApiError.badRequest(`Role '${input.roleCode}' does not exist.`);
    }

    const userRow = await queryOne<{ UserId: string; FullName: string; Email: string }>(
      `INSERT INTO [dbo].[Users]
         ([FullName], [Email], [Phone], [PasswordHash], [EmailVerified], [IsActive], [MustChangePassword], [CreatedByUserId])
       OUTPUT INSERTED.[UserId], INSERTED.[FullName], INSERTED.[Email]
       VALUES
         (@fullName, @email, @phone, @passwordHash, 1, 1, 1, @actorId)`,
      [
        { name: "fullName", type: sql.NVarChar(120), value: input.fullName },
        { name: "email", type: sql.NVarChar(160), value: input.email },
        { name: "phone", type: sql.NVarChar(30), value: input.phone ?? null },
        { name: "passwordHash", type: sql.NVarChar(500), value: passwordHash },
        { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
      ],
      tx
    );

    await executeQuery(
      `INSERT INTO [dbo].[UserRoles] ([UserId], [RoleId], [AssignedByUserId])
       VALUES (@userId, @roleId, @actorId)`,
      [
        { name: "userId", type: sql.UniqueIdentifier, value: userRow!.UserId },
        { name: "roleId", type: sql.UniqueIdentifier, value: roleRow.RoleId },
        { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
      ],
      tx
    );

    const isAdminRole = input.roleCode === "STORE_ADMIN" || input.staffDesignation === "STORE_ADMIN";
    const membership = await queryOne(
      `INSERT INTO [dbo].[StoreUsers]
         ([StoreId], [UserId], [StaffDesignation], [IsPrimaryAdmin], [IsActive], [AddedByUserId],
          [CanUpdateStock], [CanUploadExcel], [CanManageSettings], [CanManageUsers])
       OUTPUT INSERTED.[StoreUserId], INSERTED.[StoreId], INSERTED.[UserId], INSERTED.[StaffDesignation],
              INSERTED.[IsPrimaryAdmin], INSERTED.[IsActive],
              INSERTED.[CanUpdateStock], INSERTED.[CanUploadExcel],
              INSERTED.[CanManageSettings], INSERTED.[CanManageUsers]
       VALUES
         (@storeId, @userId, @designation, 0, 1, @actorId,
          @canUpdateStock, @canUploadExcel, @canManageSettings, @canManageUsers)`,
      [
        { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
        { name: "userId", type: sql.UniqueIdentifier, value: userRow!.UserId },
        { name: "designation", type: sql.NVarChar(40), value: input.staffDesignation },
        { name: "actorId", type: sql.UniqueIdentifier, value: ctx.actor.userId },
        { name: "canUpdateStock", type: sql.Bit, value: input.canUpdateStock ?? true },
        { name: "canUploadExcel", type: sql.Bit, value: input.canUploadExcel ?? isAdminRole },
        { name: "canManageSettings", type: sql.Bit, value: input.canManageSettings ?? isAdminRole },
        { name: "canManageUsers", type: sql.Bit, value: input.canManageUsers ?? isAdminRole },
      ],
      tx
    );

    await recordAuditLog(
      {
        storeId: ctx.storeId,
        actorUserId: ctx.actor.userId,
        actorRoleCode: getPrimaryRole(ctx.actor),
        action: "STORE_USER_ADDED",
        entityType: "StoreUsers",
        entityId: userRow!.UserId,
        newValues: {
          email: userRow!.Email,
          roleCode: input.roleCode,
          staffDesignation: input.staffDesignation,
        },
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
      tx
    );

    return {
      user: userRow!,
      membership,
      roleCode: input.roleCode,
      temporaryPassword: tempPassword,
    };
  });
}

export async function updateStoreUserV1(params: {
  ctx: StoreAccessContext;
  targetUserId: string;
  input: z.output<typeof updateStoreUserSchema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { ctx, targetUserId, input } = params;
  const membership = await queryOne<{
    StoreUserId: string;
    IsPrimaryAdmin: boolean;
    StaffDesignation: string;
    IsActive: boolean;
  }>(
    `SELECT [StoreUserId], [IsPrimaryAdmin], [StaffDesignation], [IsActive]
     FROM [dbo].[StoreUsers]
     WHERE [StoreId] = @storeId AND [UserId] = @userId`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
      { name: "userId", type: sql.UniqueIdentifier, value: targetUserId },
    ]
  );

  if (!membership) {
    throw ApiError.notFound("Staff user not found in this store.");
  }
  if (membership.IsPrimaryAdmin && input.isActive === false && !ctx.isSuperAdmin) {
    throw ApiError.forbidden("Store primary admin cannot be deactivated by another store user.");
  }

  const sets: string[] = ["[UpdatedAt] = SYSUTCDATETIME()"];
  const sqlParams: SqlParam[] = [
    { name: "storeId", type: sql.UniqueIdentifier, value: ctx.storeId },
    { name: "userId", type: sql.UniqueIdentifier, value: targetUserId },
  ];

  if (input.staffDesignation !== undefined) {
    sets.push("[StaffDesignation] = @designation");
    sqlParams.push({ name: "designation", type: sql.NVarChar(40), value: input.staffDesignation });
  }
  if (input.isActive !== undefined) {
    sets.push("[IsActive] = @isActive");
    sqlParams.push({ name: "isActive", type: sql.Bit, value: input.isActive });
  }
  if (input.canUpdateStock !== undefined) {
    sets.push("[CanUpdateStock] = @canUpdateStock");
    sqlParams.push({ name: "canUpdateStock", type: sql.Bit, value: input.canUpdateStock });
  }
  if (input.canUploadExcel !== undefined) {
    sets.push("[CanUploadExcel] = @canUploadExcel");
    sqlParams.push({ name: "canUploadExcel", type: sql.Bit, value: input.canUploadExcel });
  }
  if (input.canManageSettings !== undefined) {
    sets.push("[CanManageSettings] = @canManageSettings");
    sqlParams.push({ name: "canManageSettings", type: sql.Bit, value: input.canManageSettings });
  }
  if (input.canManageUsers !== undefined) {
    sets.push("[CanManageUsers] = @canManageUsers");
    sqlParams.push({ name: "canManageUsers", type: sql.Bit, value: input.canManageUsers });
  }

  const updated = await queryOne(
    `UPDATE [dbo].[StoreUsers]
     SET ${sets.join(", ")}
     OUTPUT INSERTED.*
     WHERE [StoreId] = @storeId AND [UserId] = @userId`,
    sqlParams
  );

  if (input.isActive === false) {
    await revokeAllUserSessions(targetUserId);
  }

  await recordAuditLog({
    storeId: ctx.storeId,
    actorUserId: ctx.actor.userId,
    actorRoleCode: getPrimaryRole(ctx.actor),
    action: "STORE_USER_UPDATED",
    entityType: "StoreUsers",
    entityId: targetUserId,
    oldValues: membership,
    newValues: input as Record<string, unknown>,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return updated;
}

export async function removeStoreUserV1(params: {
  ctx: StoreAccessContext;
  targetUserId: string;
  ipAddress: string;
  userAgent: string | null;
}) {
  const membership = await queryOne<{ IsPrimaryAdmin: boolean }>(
    `SELECT [IsPrimaryAdmin] FROM [dbo].[StoreUsers] WHERE [StoreId] = @storeId AND [UserId] = @userId`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: params.ctx.storeId },
      { name: "userId", type: sql.UniqueIdentifier, value: params.targetUserId },
    ]
  );
  if (!membership) throw ApiError.notFound("Staff user not found in this store.");
  if (membership.IsPrimaryAdmin) {
    throw ApiError.forbidden("Cannot remove the primary store admin.");
  }

  await executeQuery(
    `UPDATE [dbo].[StoreUsers]
     SET [IsActive] = 0, [UpdatedAt] = SYSUTCDATETIME()
     WHERE [StoreId] = @storeId AND [UserId] = @userId`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: params.ctx.storeId },
      { name: "userId", type: sql.UniqueIdentifier, value: params.targetUserId },
    ]
  );

  await revokeAllUserSessions(params.targetUserId);

  await recordAuditLog({
    storeId: params.ctx.storeId,
    actorUserId: params.ctx.actor.userId,
    actorRoleCode: getPrimaryRole(params.ctx.actor),
    action: "STORE_USER_REMOVED",
    entityType: "StoreUsers",
    entityId: params.targetUserId,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return { removed: true };
}

export async function resetStoreUserPasswordV1(params: {
  ctx: StoreAccessContext;
  targetUserId: string;
  ipAddress: string;
  userAgent: string | null;
}) {
  const membership = await queryOne<{ Email: string; IsPrimaryAdmin: boolean }>(
    `SELECT u.[Email], su.[IsPrimaryAdmin]
     FROM [dbo].[StoreUsers] su
     INNER JOIN [dbo].[Users] u ON u.[UserId] = su.[UserId]
     WHERE su.[StoreId] = @storeId AND su.[UserId] = @userId AND u.[DeletedAt] IS NULL`,
    [
      { name: "storeId", type: sql.UniqueIdentifier, value: params.ctx.storeId },
      { name: "userId", type: sql.UniqueIdentifier, value: params.targetUserId },
    ]
  );
  if (!membership) throw ApiError.notFound("Staff user not found in this store.");
  if (membership.IsPrimaryAdmin && !params.ctx.isSuperAdmin && params.targetUserId !== params.ctx.actor.userId) {
    throw ApiError.forbidden("Only Super Admin can reset the primary store admin password.");
  }

  const tempPassword = generateTempPassword(12);
  const hash = await hashPasswordV1(tempPassword);

  await executeQuery(
    `UPDATE [dbo].[Users]
     SET [PasswordHash] = @hash, [MustChangePassword] = 1, [UpdatedAt] = SYSUTCDATETIME()
     WHERE [UserId] = @userId`,
    [
      { name: "hash", type: sql.NVarChar(500), value: hash },
      { name: "userId", type: sql.UniqueIdentifier, value: params.targetUserId },
    ]
  );

  const revokedSessions = await revokeAllUserSessions(params.targetUserId);

  await recordAuditLog({
    storeId: params.ctx.storeId,
    actorUserId: params.ctx.actor.userId,
    actorRoleCode: getPrimaryRole(params.ctx.actor),
    action: "STORE_USER_PASSWORD_RESET",
    entityType: "Users",
    entityId: params.targetUserId,
    newValues: { email: membership.Email, revokedSessions },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return { email: membership.Email, temporaryPassword: tempPassword, revokedSessions };
}
