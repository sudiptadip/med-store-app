import "server-only";
import type { NextRequest } from "next/server";
import { queryMany, queryOne, sql } from "@/lib/db/mssql";
import { ApiError } from "@/lib/utils/api-response";
import { SESSION_COOKIE_NAME } from "./crypto";
import {
  resolveEffectiveStorePermissions,
  type Permission,
  type StorePermissionFlags,
} from "./permissions";
import { verifyUserSessionToken } from "./sessions";

export type RoleCode = "SUPER_ADMIN" | "STORE_ADMIN" | "STORE_STAFF";

export interface StoreMembership {
  storeId: string;
  storeName: string;
  storeSlug: string;
  logoUrl: string | null;
  staffDesignation: string;
  isPrimaryAdmin: boolean;
  permissions: StorePermissionFlags;
}

export interface AuthActor {
  userId: string;
  sessionId: string;
  fullName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  roles: RoleCode[];
  stores: StoreMembership[];
}

export interface StoreAccessContext {
  actor: AuthActor;
  storeId: string;
  storeName: string;
  storeSlug: string;
  isSuperAdmin: boolean;
  isStoreAdmin: boolean;
  staffDesignation: string | null;
  permissions: Set<Permission>;
}

export function extractAuthToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) return bearer;
  }
  return request.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function loadActorByUserId(
  userId: string,
  sessionId: string
): Promise<AuthActor | null> {
  const userRow = await queryOne<{
    UserId: string;
    FullName: string;
    Email: string;
    Phone: string | null;
    IsActive: boolean;
    MustChangePassword: boolean;
  }>(
    `SELECT [UserId], [FullName], [Email], [Phone], [IsActive], [MustChangePassword]
     FROM [dbo].[Users]
     WHERE [UserId] = @userId AND [DeletedAt] IS NULL`,
    [{ name: "userId", type: sql.UniqueIdentifier, value: userId }]
  );

  if (!userRow || !userRow.IsActive) return null;

  const [roleRows, storeRows] = await Promise.all([
    queryMany<{ RoleCode: string }>(
      `SELECT r.[RoleCode]
       FROM [dbo].[UserRoles] ur
       INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId]
       WHERE ur.[UserId] = @userId AND r.[IsActive] = 1`,
      [{ name: "userId", type: sql.UniqueIdentifier, value: userRow.UserId }]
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
      [{ name: "userId", type: sql.UniqueIdentifier, value: userRow.UserId }]
    ),
  ]);

  const roles = roleRows
    .map((r) => r.RoleCode)
    .filter((code): code is RoleCode =>
      code === "SUPER_ADMIN" || code === "STORE_ADMIN" || code === "STORE_STAFF"
    );

  return {
    userId: userRow.UserId,
    sessionId,
    fullName: userRow.FullName,
    email: userRow.Email,
    phone: userRow.Phone,
    isActive: userRow.IsActive,
    mustChangePassword: userRow.MustChangePassword,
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
}

/**
 * Loads the authenticated actor from DB-backed UserSessions + live Users/Roles/StoreUsers.
 * Revoked sessions, deactivated users, or suspended stores fail immediately.
 */
export async function getActorFromRequest(request: NextRequest): Promise<AuthActor | null> {
  const token = extractAuthToken(request);
  if (!token) return null;

  const session = await verifyUserSessionToken(token);
  if (!session) return null;

  return loadActorByUserId(session.userId, session.sessionId);
}

export function hasRole(actor: AuthActor, role: RoleCode): boolean {
  return actor.roles.includes(role);
}

export function getPrimaryRole(actor: AuthActor): RoleCode {
  if (actor.roles.includes("SUPER_ADMIN")) return "SUPER_ADMIN";
  if (actor.roles.includes("STORE_ADMIN")) return "STORE_ADMIN";
  return "STORE_STAFF";
}

export async function requireAuth(
  request: NextRequest,
  options?: { allowMustChangePassword?: boolean }
): Promise<AuthActor> {
  const actor = await getActorFromRequest(request);
  if (!actor) {
    throw ApiError.unauthorized("Authentication required or session expired.");
  }
  if (!options?.allowMustChangePassword && actor.mustChangePassword) {
    throw ApiError.forbidden(
      "You must change your temporary password before continuing.",
      "PASSWORD_CHANGE_REQUIRED"
    );
  }
  return actor;
}

export async function requireRole(
  request: NextRequest,
  allowedRoles: RoleCode[]
): Promise<AuthActor> {
  const actor = await requireAuth(request);
  if (!allowedRoles.some((role) => actor.roles.includes(role))) {
    throw ApiError.forbidden("You do not have the required role for this action.");
  }
  return actor;
}

export async function requireSuperAdmin(request: NextRequest): Promise<AuthActor> {
  const actor = await requireAuth(request);
  if (!hasRole(actor, "SUPER_ADMIN")) {
    throw ApiError.forbidden("Super Admin privileges required.");
  }
  return actor;
}

/**
 * Strict tenant-level + permission-level authorization guard.
 * Never trusts a frontend-supplied storeId unless verified against dbo.StoreUsers
 * (or SUPER_ADMIN). Optionally checks requireStoreAdmin and/or a specific Permission.
 */
export async function requireStoreAccess(
  request: NextRequest,
  storeId: string,
  options?: { requireStoreAdmin?: boolean; permission?: Permission }
): Promise<StoreAccessContext> {
  const actor = await requireAuth(request);
  const isSuperAdmin = hasRole(actor, "SUPER_ADMIN");

  if (isSuperAdmin) {
    const store = await queryOne<{ StoreId: string; StoreName: string; Slug: string }>(
      `SELECT [StoreId], [StoreName], [Slug]
       FROM [dbo].[MedicalStores]
       WHERE [StoreId] = @storeId AND [DeletedAt] IS NULL`,
      [{ name: "storeId", type: sql.UniqueIdentifier, value: storeId }]
    );
    if (!store) {
      throw ApiError.notFound("Medical store not found.");
    }
    return {
      actor,
      storeId: store.StoreId,
      storeName: store.StoreName,
      storeSlug: store.Slug,
      isSuperAdmin: true,
      isStoreAdmin: true,
      staffDesignation: "SUPER_ADMIN",
      permissions: resolveEffectiveStorePermissions({
        roles: actor.roles,
        isPrimaryAdmin: true,
        staffDesignation: "SUPER_ADMIN",
        flags: {
          canUpdateStock: true,
          canUploadExcel: true,
          canManageSettings: true,
          canManageUsers: true,
        },
      }),
    };
  }

  const membership = actor.stores.find(
    (m) => m.storeId.toLowerCase() === storeId.toLowerCase()
  );
  if (!membership) {
    throw ApiError.forbidden("You do not have access to this medical store.");
  }

  const isStoreAdmin =
    hasRole(actor, "STORE_ADMIN") ||
    membership.isPrimaryAdmin ||
    membership.staffDesignation === "OWNER" ||
    membership.staffDesignation === "STORE_ADMIN";

  const permissions = resolveEffectiveStorePermissions({
    roles: actor.roles,
    isPrimaryAdmin: membership.isPrimaryAdmin,
    staffDesignation: membership.staffDesignation,
    flags: membership.permissions,
  });

  if (options?.requireStoreAdmin && !isStoreAdmin) {
    // Allow explicitly delegated permission when requested together
    if (!options.permission || !permissions.has(options.permission)) {
      throw ApiError.forbidden("Store Admin privileges required for this action.");
    }
  }

  if (options?.permission && !permissions.has(options.permission)) {
    throw ApiError.forbidden(`Missing required permission: ${options.permission}`);
  }

  return {
    actor,
    storeId: membership.storeId,
    storeName: membership.storeName,
    storeSlug: membership.storeSlug,
    isSuperAdmin: false,
    isStoreAdmin,
    staffDesignation: membership.staffDesignation,
    permissions,
  };
}

export async function requireStorePermission(
  request: NextRequest,
  storeId: string,
  permission: Permission
): Promise<StoreAccessContext> {
  return requireStoreAccess(request, storeId, { permission });
}

export function getClientIpFromRequest(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "local";
}

export function getUserAgentFromRequest(request: NextRequest): string | null {
  return request.headers.get("user-agent")?.slice(0, 500) ?? null;
}
