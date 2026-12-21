import type { RoleCode } from "./guards";

export const PERMISSIONS = {
  // Platform (Super Admin)
  STORES_CREATE: "stores:create",
  STORES_READ_ALL: "stores:read_all",
  STORES_TOGGLE_STATUS: "stores:toggle_status",
  STORES_DELETE: "stores:delete",
  STORES_RESET_ADMIN_PASSWORD: "stores:reset_admin_password",
  AUDIT_READ_ALL: "audit:read_all",
  DASHBOARD_SUPER_ADMIN: "dashboard:super_admin",
  MEDICINES_MANAGE_GLOBAL: "medicines:manage_global",

  // Store-scoped
  STORE_READ: "store:read",
  STORE_UPDATE_SETTINGS: "store:update_settings",
  STAFF_READ: "staff:read",
  STAFF_MANAGE: "staff:manage",
  INVENTORY_READ: "inventory:read",
  INVENTORY_CREATE: "inventory:create",
  INVENTORY_UPDATE_STOCK: "inventory:update_stock",
  INVENTORY_DELETE: "inventory:delete",
  EXCEL_UPLOAD: "excel:upload",
  DASHBOARD_STORE: "dashboard:store",

  // Public Customer
  PUBLIC_SEARCH_STORE: "public:search_store",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type AllRoleCode = RoleCode | "PUBLIC_CUSTOMER";

export interface StorePermissionFlags {
  canUpdateStock: boolean;
  canUploadExcel: boolean;
  canManageSettings: boolean;
  canManageUsers: boolean;
}

export const ROLE_BASE_PERMISSIONS: Record<AllRoleCode, ReadonlySet<Permission>> = {
  SUPER_ADMIN: new Set<Permission>(Object.values(PERMISSIONS)),
  STORE_ADMIN: new Set<Permission>([
    PERMISSIONS.STORE_READ,
    PERMISSIONS.STORE_UPDATE_SETTINGS,
    PERMISSIONS.STAFF_READ,
    PERMISSIONS.STAFF_MANAGE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_CREATE,
    PERMISSIONS.INVENTORY_UPDATE_STOCK,
    PERMISSIONS.INVENTORY_DELETE,
    PERMISSIONS.EXCEL_UPLOAD,
    PERMISSIONS.DASHBOARD_STORE,
    PERMISSIONS.PUBLIC_SEARCH_STORE,
  ]),
  STORE_STAFF: new Set<Permission>([
    PERMISSIONS.STORE_READ,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.DASHBOARD_STORE,
    PERMISSIONS.PUBLIC_SEARCH_STORE,
  ]),
  PUBLIC_CUSTOMER: new Set<Permission>([PERMISSIONS.PUBLIC_SEARCH_STORE]),
};

/**
 * Computes effective store-level permissions by combining the actor's role
 * with explicit per-store flags from dbo.StoreUsers.
 */
export function resolveEffectiveStorePermissions(params: {
  roles: RoleCode[];
  isPrimaryAdmin: boolean;
  staffDesignation: string | null;
  flags: StorePermissionFlags;
}): Set<Permission> {
  if (params.roles.includes("SUPER_ADMIN")) {
    return new Set<Permission>(ROLE_BASE_PERMISSIONS.SUPER_ADMIN);
  }

  const effective = new Set<Permission>(ROLE_BASE_PERMISSIONS.STORE_STAFF);

  const isStoreAdmin =
    params.roles.includes("STORE_ADMIN") ||
    params.isPrimaryAdmin ||
    params.staffDesignation === "OWNER" ||
    params.staffDesignation === "STORE_ADMIN";

  if (isStoreAdmin) {
    for (const p of ROLE_BASE_PERMISSIONS.STORE_ADMIN) effective.add(p);
    return effective;
  }

  // Explicit opt-in permissions for STORE_STAFF
  if (params.flags.canUpdateStock) {
    effective.add(PERMISSIONS.INVENTORY_UPDATE_STOCK);
    effective.add(PERMISSIONS.INVENTORY_CREATE);
  }
  if (params.flags.canUploadExcel) {
    effective.add(PERMISSIONS.EXCEL_UPLOAD);
  }
  if (params.flags.canManageSettings) {
    effective.add(PERMISSIONS.STORE_UPDATE_SETTINGS);
  }
  if (params.flags.canManageUsers) {
    effective.add(PERMISSIONS.STAFF_READ);
    effective.add(PERMISSIONS.STAFF_MANAGE);
  }

  return effective;
}

export function hasPlatformPermission(roles: RoleCode[], permission: Permission): boolean {
  for (const role of roles) {
    if (ROLE_BASE_PERMISSIONS[role]?.has(permission)) return true;
  }
  return false;
}
