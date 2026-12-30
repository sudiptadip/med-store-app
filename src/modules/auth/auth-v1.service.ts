import "server-only";
import { executeQuery, queryMany, queryOne, sql, withTransaction } from "@/lib/db/mssql";
import { hashPasswordV1, verifyPasswordV1 } from "@/lib/auth/crypto";
import { getPrimaryRole, type AuthActor, type RoleCode } from "@/lib/auth/guards";
import { createUserSession, revokeAllUserSessions } from "@/lib/auth/sessions";
import { ApiError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";
import type { z } from "zod";
import type { registerStoreV1Schema } from "./auth-v1.schemas";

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

export async function registerStoreSelfService(params: {
  input: z.output<typeof registerStoreV1Schema>;
  ipAddress: string;
  userAgent: string | null;
}) {
  const { input } = params;
  const passwordHash = await hashPasswordV1(input.password);

  const created = await withTransaction(async (tx) => {
    const slugExists = await queryOne<{ StoreId: string }>(
      `SELECT [StoreId] FROM [dbo].[MedicalStores] WHERE [Slug] = @slug`,
      [{ name: "slug", type: sql.NVarChar(80), value: input.slug }],
      tx
    );
    if (slugExists) {
      throw ApiError.conflict("This store link is already taken. Try another name.", {
        slug: ["Choose a different store URL slug."],
      });
    }

    const emailExists = await queryOne<{ UserId: string }>(
      `SELECT [UserId] FROM [dbo].[Users] WHERE [Email] = @email`,
      [{ name: "email", type: sql.NVarChar(160), value: input.email }],
      tx
    );
    if (emailExists) {
      throw ApiError.conflict("An account with this email already exists. Try signing in instead.", {
        email: ["This email is already registered."],
      });
    }

    const roleRow = await queryOne<{ RoleId: string }>(
      `SELECT [RoleId] FROM [dbo].[Roles] WHERE [RoleCode] = N'STORE_ADMIN' AND [IsActive] = 1`,
      [],
      tx
    );
    if (!roleRow) {
      throw ApiError.badRequest("STORE_ADMIN role is not configured yet. Please contact support.");
    }

    const userRow = await queryOne<{
      UserId: string;
      FullName: string;
      Email: string;
      Phone: string | null;
    }>(
      `INSERT INTO [dbo].[Users]
         ([FullName], [Email], [Phone], [PasswordHash], [EmailVerified], [IsActive], [MustChangePassword], [LastLoginAt])
       OUTPUT INSERTED.[UserId], INSERTED.[FullName], INSERTED.[Email], INSERTED.[Phone]
       VALUES
         (@fullName, @email, @phone, @passwordHash, 0, 1, 0, SYSUTCDATETIME())`,
      [
        { name: "fullName", type: sql.NVarChar(120), value: input.ownerName },
        { name: "email", type: sql.NVarChar(160), value: input.email },
        { name: "phone", type: sql.NVarChar(30), value: input.phone ?? null },
        { name: "passwordHash", type: sql.NVarChar(500), value: passwordHash },
      ],
      tx
    );

    const storeRow = await queryOne<{ StoreId: string; StoreName: string; Slug: string }>(
      `INSERT INTO [dbo].[MedicalStores]
         ([StoreName], [OwnerName], [FirmName], [Slug], [LicenseNumber], [Phone], [Email],
          [City], [State], [Country], [IsActive], [IsPublicVisible],
          [ShowPricesPublicly], [ShowExactQtyPublicly], [CreatedByUserId], [UpdatedByUserId])
       OUTPUT INSERTED.[StoreId], INSERTED.[StoreName], INSERTED.[Slug]
       VALUES
         (@storeName, @ownerName, @firmName, @slug, @licenseNumber, @phone, @email,
          @city, @state, N'India', 1, 1,
          1, 0, @userId, @userId)`,
      [
        { name: "storeName", type: sql.NVarChar(150), value: input.storeName },
        { name: "ownerName", type: sql.NVarChar(120), value: input.ownerName },
        { name: "firmName", type: sql.NVarChar(150), value: input.storeName },
        { name: "slug", type: sql.NVarChar(80), value: input.slug },
        { name: "licenseNumber", type: sql.NVarChar(80), value: input.licenseNumber ?? null },
        { name: "phone", type: sql.NVarChar(30), value: input.phone ?? null },
        { name: "email", type: sql.NVarChar(160), value: input.email },
        { name: "city", type: sql.NVarChar(80), value: input.city ?? null },
        { name: "state", type: sql.NVarChar(80), value: input.state ?? null },
        { name: "userId", type: sql.UniqueIdentifier, value: userRow!.UserId },
      ],
      tx
    );

    await executeQuery(
      `INSERT INTO [dbo].[UserRoles] ([UserId], [RoleId], [AssignedByUserId])
       VALUES (@userId, @roleId, @userId)`,
      [
        { name: "userId", type: sql.UniqueIdentifier, value: userRow!.UserId },
        { name: "roleId", type: sql.UniqueIdentifier, value: roleRow.RoleId },
      ],
      tx
    );

    await executeQuery(
      `INSERT INTO [dbo].[StoreUsers]
         ([StoreId], [UserId], [StaffDesignation], [IsPrimaryAdmin], [IsActive],
          [CanUpdateStock], [CanUploadExcel], [CanManageSettings], [CanManageUsers], [AddedByUserId])
       VALUES
         (@storeId, @userId, N'OWNER', 1, 1, 1, 1, 1, 1, @userId)`,
      [
        { name: "storeId", type: sql.UniqueIdentifier, value: storeRow!.StoreId },
        { name: "userId", type: sql.UniqueIdentifier, value: userRow!.UserId },
      ],
      tx
    );

    await recordAuditLog(
      {
        storeId: storeRow!.StoreId,
        actorUserId: userRow!.UserId,
        actorRoleCode: "STORE_ADMIN",
        action: "STORE_SELF_REGISTERED",
        entityType: "MedicalStores",
        entityId: storeRow!.StoreId,
        newValues: {
          storeName: storeRow!.StoreName,
          slug: storeRow!.Slug,
          email: userRow!.Email,
        },
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
      tx
    );

    return { user: userRow!, store: storeRow! };
  });

  const session = await createUserSession({
    userId: created.user.UserId,
    email: created.user.Email,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  const actor: AuthActor = {
    userId: created.user.UserId,
    sessionId: session.sessionId,
    fullName: created.user.FullName,
    email: created.user.Email,
    phone: created.user.Phone,
    isActive: true,
    mustChangePassword: false,
    roles: ["STORE_ADMIN"],
    stores: [
      {
        storeId: created.store.StoreId,
        storeName: created.store.StoreName,
        storeSlug: created.store.Slug,
        logoUrl: null,
        staffDesignation: "OWNER",
        isPrimaryAdmin: true,
        permissions: {
          canUpdateStock: true,
          canUploadExcel: true,
          canManageSettings: true,
          canManageUsers: true,
        },
      },
    ],
  };

  return {
    token: session.token,
    expiresAt: session.expiresAt,
    user: actor,
    store: {
      storeId: created.store.StoreId,
      storeName: created.store.StoreName,
      slug: created.store.Slug,
    },
  };
}
