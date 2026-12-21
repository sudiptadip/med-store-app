import "server-only";
import { redirect } from "next/navigation";
import { requireServerAuth } from "@/lib/auth/server-session";
import { hasRole } from "@/lib/auth/guards";
import {
  resolveEffectiveStorePermissions,
  type Permission,
} from "@/lib/auth/permissions";

export interface StorePageContext {
  userId: string;
  fullName: string;
  email: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  storeLogoUrl: string | null;
  staffDesignation: string;
  isStoreAdmin: boolean;
  permissions: Permission[];
}

export async function requireStorePortalUser(
  requiredPermission?: Permission
): Promise<StorePageContext> {
  const actor = await requireServerAuth({ nextPath: "/store" });
  const membership = actor.stores[0];

  if (!membership) {
    if (hasRole(actor, "SUPER_ADMIN")) {
      redirect("/admin");
    }
    redirect("/unauthorized");
  }

  const effective = resolveEffectiveStorePermissions({
    roles: actor.roles,
    isPrimaryAdmin: membership.isPrimaryAdmin,
    staffDesignation: membership.staffDesignation,
    flags: membership.permissions,
  });

  if (requiredPermission && !effective.has(requiredPermission)) {
    redirect("/unauthorized");
  }

  const isStoreAdmin =
    hasRole(actor, "STORE_ADMIN") ||
    membership.isPrimaryAdmin ||
    membership.staffDesignation === "OWNER" ||
    membership.staffDesignation === "STORE_ADMIN";

  return {
    userId: actor.userId,
    fullName: actor.fullName,
    email: actor.email,
    storeId: membership.storeId,
    storeName: membership.storeName,
    storeSlug: membership.storeSlug,
    storeLogoUrl: membership.logoUrl,
    staffDesignation: membership.staffDesignation,
    isStoreAdmin,
    permissions: Array.from(effective),
  };
}
