import "server-only";
import { executeQuery, queryMany, queryOne, sql } from "@/lib/db/mssql";
import { hashPasswordV1, verifyPasswordV1 } from "@/lib/auth/crypto";
import { getPrimaryRole, type AuthActor, type RoleCode } from "@/lib/auth/guards";
import { createUserSession, revokeAllUserSessions } from "@/lib/auth/sessions";
import { ApiError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";

export async function authenticateUser(params: {
  email: string;
  password: string;
  ipAddress: string;
  userAgent: string | null;
}) {
  const user = await queryOne<{
    UserId: string;
    FullName: string;
    Email: string;
    Phone: string | null;
    PasswordHash: string;
    IsActive: boolean;
    MustChangePassword: boolean;
  }>(
    `SELECT [UserId], [FullName], [Email], [Phone], [PasswordHash], [IsActive], [MustChangePassword]
     FROM [dbo].[Users]
     WHERE [Email] = @email AND [DeletedAt] IS NULL`,
    [{ name: "email", type: sql.NVarChar(160), value: params.email }]
  );

  if (!user) {
    await recordAuditLog({
      actorRoleCode: "ANONYMOUS",
      action: "LOGIN_FAILED",
      entityType: "Users",
      newValues: { email: params.email, reason: "USER_NOT_FOUND" },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
    throw ApiError.unauthorized("Invalid email or password.");
  }

  const valid = await verifyPasswordV1(params.password, user.PasswordHash);
  if (!valid) {
    await recordAuditLog({
      actorUserId: user.UserId,
      actorRoleCode: "ANONYMOUS",
      action: "LOGIN_FAILED",
      entityType: "Users",
      entityId: user.UserId,
      newValues: { email: params.email, reason: "INVALID_PASSWORD" },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
    throw ApiError.unauthorized("Invalid email or password.");
  }

  if (!user.IsActive) {
    throw ApiError.forbidden("This account is deactivated. Contact your administrator.");
  }

  const [roleRows, storeRows] = await Promise.all([
    queryMany<{ RoleCode: string }>(
      `SELECT r.[RoleCode]
       FROM [dbo].[UserRoles] ur
       INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId]
       WHERE ur.[UserId] = @userId AND r.[IsActive] = 1`,
      [{ name: "userId", type: sql.UniqueIdentifier, value: user.UserId }]
    ),
    queryMany<{
      StoreId: string;
      StoreName: string;
      Slug: string;
      LogoUrl: string | null;
      StaffDesignation: string;
      IsPrimaryAdmin: boolean;
      CanUpdateStock: boolean;
      CanUploadExcel: boolean;
      CanManageSettings: boolean;
      CanManageUsers: boolean;
    }>(
      `SELECT su.[StoreId], s.[StoreName], s.[Slug], s.[LogoUrl], su.[StaffDesignation], su.[IsPrimaryAdmin],
              su.[CanUpdateStock], su.[CanUploadExcel], su.[CanManageSettings], su.[CanManageUsers]
       FROM [dbo].[StoreUsers] su
       INNER JOIN [dbo].[MedicalStores] s ON s.[StoreId] = su.[StoreId]
       WHERE su.[UserId] = @userId
         AND su.[IsActive] = 1
         AND s.[IsActive] = 1
         AND s.[DeletedAt] IS NULL`,
      [{ name: "userId", type: sql.UniqueIdentifier, value: user.UserId }]
    ),
  ]);

  const roles = roleRows
    .map((r) => r.RoleCode)
    .filter((code): code is RoleCode =>
      code === "SUPER_ADMIN" || code === "STORE_ADMIN" || code === "STORE_STAFF"
    );

  if (!roles.includes("SUPER_ADMIN") && storeRows.length === 0) {
    throw ApiError.forbidden(
      "Your assigned medical store is currently inactive or unassigned."
    );
  }

  await executeQuery(
    `UPDATE [dbo].[Users]
     SET [LastLoginAt] = SYSUTCDATETIME(), [UpdatedAt] = SYSUTCDATETIME()
     WHERE [UserId] = @userId`,
    [{ name: "userId", type: sql.UniqueIdentifier, value: user.UserId }]
  );

  const session = await createUserSession({
    userId: user.UserId,
    email: user.Email,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  const actor: AuthActor = {
    userId: user.UserId,
    sessionId: session.sessionId,
    fullName: user.FullName,
    email: user.Email,
    phone: user.Phone,
    isActive: user.IsActive,
    mustChangePassword: user.MustChangePassword,
    roles,
    stores: storeRows.map((s) => ({
      storeId: s.StoreId,
      storeName: s.StoreName,
      storeSlug: s.Slug,
      logoUrl: s.LogoUrl ?? null,
      staffDesignation: s.StaffDesignation,
      isPrimaryAdmin: s.IsPrimaryAdmin,
      permissions: {
        canUpdateStock: Boolean(s.CanUpdateStock),
        canUploadExcel: Boolean(s.CanUploadExcel),
        canManageSettings: Boolean(s.CanManageSettings),
        canManageUsers: Boolean(s.CanManageUsers),
      },
    })),
  };

  await recordAuditLog({
    storeId: actor.stores[0]?.storeId ?? null,
    actorUserId: actor.userId,
    actorRoleCode: getPrimaryRole(actor),
    action: "USER_LOGGED_IN",
    entityType: "Users",
    entityId: actor.userId,
    newValues: { sessionId: session.sessionId },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return { token: session.token, expiresAt: session.expiresAt, user: actor };
}

export async function changeUserPasswordV1(params: {
  actor: AuthActor;
  currentPassword: string;
  newPassword: string;
  ipAddress: string;
  userAgent: string | null;
}) {
  const row = await queryOne<{ PasswordHash: string }>(
    `SELECT [PasswordHash] FROM [dbo].[Users] WHERE [UserId] = @userId AND [DeletedAt] IS NULL`,
    [{ name: "userId", type: sql.UniqueIdentifier, value: params.actor.userId }]
  );
  if (!row) throw ApiError.notFound("User account not found.");

  const valid = await verifyPasswordV1(params.currentPassword, row.PasswordHash);
  if (!valid) {
    throw ApiError.badRequest("Current password is incorrect.", {
      currentPassword: ["Incorrect current password."],
    });
  }

  const newHash = await hashPasswordV1(params.newPassword);
  await executeQuery(
    `UPDATE [dbo].[Users]
     SET [PasswordHash] = @hash, [MustChangePassword] = 0, [UpdatedAt] = SYSUTCDATETIME()
     WHERE [UserId] = @userId`,
    [
      { name: "hash", type: sql.NVarChar(500), value: newHash },
      { name: "userId", type: sql.UniqueIdentifier, value: params.actor.userId },
    ]
  );

  // Immediately revoke all other devices/sessions for security
  const revokedSessions = await revokeAllUserSessions(
    params.actor.userId,
    params.actor.sessionId
  );

  await recordAuditLog({
    storeId: params.actor.stores[0]?.storeId ?? null,
    actorUserId: params.actor.userId,
    actorRoleCode: getPrimaryRole(params.actor),
    action: "PASSWORD_CHANGED",
    entityType: "Users",
    entityId: params.actor.userId,
    newValues: { revokedOtherSessions: revokedSessions },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return { updated: true, revokedOtherSessions: revokedSessions };
}
