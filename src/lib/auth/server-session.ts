import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME } from "./crypto";
import {
  hasRole,
  loadActorByUserId,
  type AuthActor,
  type RoleCode,
  type StoreAccessContext,
} from "./guards";
import { resolveEffectiveStorePermissions, type Permission } from "./permissions";
import { verifyUserSessionToken } from "./sessions";

/**
 * Reusable Server Component / Server Action auth guards backed by MedStorePlatformDb.
 */
export async function getServerActor(): Promise<AuthActor | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  await io();
  const session = await verifyUserSessionToken(token);
  if (!session) return null;

  return loadActorByUserId(session.userId, session.sessionId);
}

export async function requireServerAuth(options?: {
  allowMustChangePassword?: boolean;
  nextPath?: string;
}): Promise<AuthActor> {
  const actor = await getServerActor();
  if (!actor) {
    const dest = options?.nextPath
      ? `/login?next=${encodeURIComponent(options.nextPath)}`
      : "/login";
    redirect(dest);
  }
  if (!options?.allowMustChangePassword && actor.mustChangePassword) {
    redirect("/change-password");
  }
  return actor;
}

export async function requireServerRole(
  allowedRoles: RoleCode[],
  nextPath?: string
): Promise<AuthActor> {
  const actor = await requireServerAuth({ nextPath });
  if (!allowedRoles.some((role) => hasRole(actor, role))) {
    redirect("/unauthorized");
  }
  return actor;
}

export async function requireServerStoreContext(
  storeId: string,
  requiredPermission?: Permission
): Promise<StoreAccessContext> {
  const actor = await requireServerAuth();
  if (hasRole(actor, "SUPER_ADMIN")) {
    const match = actor.stores.find((m) => m.storeId.toLowerCase() === storeId.toLowerCase());
    return {
      actor,
      storeId,
      storeName: match?.storeName ?? "Store",
      storeSlug: match?.storeSlug ?? "",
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

  const membership = actor.stores.find((m) => m.storeId.toLowerCase() === storeId.toLowerCase());
  if (!membership) {
    redirect("/unauthorized");
  }

  const permissions = resolveEffectiveStorePermissions({
    roles: actor.roles,
    isPrimaryAdmin: membership.isPrimaryAdmin,
    staffDesignation: membership.staffDesignation,
    flags: membership.permissions,
  });

  if (requiredPermission && !permissions.has(requiredPermission)) {
    redirect("/unauthorized");
  }

  return {
    actor,
    storeId: membership.storeId,
    storeName: membership.storeName,
    storeSlug: membership.storeSlug,
    isSuperAdmin: false,
    isStoreAdmin:
      hasRole(actor, "STORE_ADMIN") ||
      membership.isPrimaryAdmin ||
      membership.staffDesignation === "OWNER" ||
      membership.staffDesignation === "STORE_ADMIN",
    staffDesignation: membership.staffDesignation,
    permissions,
  };
}
