import { Suspense } from "react";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function StoreAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background p-8">
          <div className="w-full max-w-md space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      }
    >
      <StoreGuardShell>{children}</StoreGuardShell>
    </Suspense>
  );
}

async function StoreGuardShell({ children }: { children: React.ReactNode }) {
  const ctx = await requireStorePortalUser();
  const permSet = new Set<Permission>(ctx.permissions);

  const candidates: Array<NavItem & { requiredPermission?: Permission }> = [
    { label: "Dashboard", href: "/store", icon: "dashboard", exact: true, requiredPermission: PERMISSIONS.DASHBOARD_STORE },
    { label: "Medicine Inventory", href: "/store/inventory", icon: "inventory", exact: true, requiredPermission: PERMISSIONS.INVENTORY_READ },
    { label: "Add Medicine", href: "/store/inventory/new", icon: "add", requiredPermission: PERMISSIONS.INVENTORY_CREATE },
    { label: "Excel Upload", href: "/store/imports", icon: "imports", requiredPermission: PERMISSIONS.EXCEL_UPLOAD },
    { label: "Categories", href: "/store/categories", icon: "categories", requiredPermission: PERMISSIONS.INVENTORY_READ },
    { label: "Companies", href: "/store/companies", icon: "companies", requiredPermission: PERMISSIONS.INVENTORY_READ },
    { label: "Staff Management", href: "/store/staff", icon: "users", requiredPermission: PERMISSIONS.STAFF_READ },
    { label: "Public Store Page", href: `/store/${ctx.storeSlug}`, icon: "external", external: true, requiredPermission: PERMISSIONS.STORE_READ },
    { label: "Reports", href: "/store/reports", icon: "reports", requiredPermission: PERMISSIONS.INVENTORY_READ },
    { label: "Store Settings", href: "/store/settings", icon: "settings", requiredPermission: PERMISSIONS.STORE_UPDATE_SETTINGS },
  ];

  // Hide any menu item the user does not have permission to access
  const navItems: NavItem[] = candidates
    .filter((item) => !item.requiredPermission || permSet.has(item.requiredPermission))
    .map(({ requiredPermission: _perm, ...item }) => {
      void _perm;
      return item;
    });

  return (
    <DashboardShell
      portalLabel={ctx.isStoreAdmin ? "Store Admin Portal" : "Store Staff Portal"}
      navItems={navItems}
      user={{
        name: ctx.fullName,
        email: ctx.email,
        role: ctx.isStoreAdmin ? "STORE_ADMIN" : "STORE_STAFF",
        storeName: ctx.storeName,
        storeSlug: ctx.storeSlug,
        storeLogoUrl: ctx.storeLogoUrl,
      }}
    >
      {children}
    </DashboardShell>
  );
}
