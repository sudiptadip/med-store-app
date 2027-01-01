import { Suspense } from "react";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireServerRole } from "@/lib/auth/server-session";

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "dashboard", exact: true },
  { label: "Medical Stores", href: "/admin/stores", icon: "stores" },
  { label: "Store Users", href: "/admin/users", icon: "users" },
  { label: "Medicine Categories", href: "/admin/categories", icon: "categories" },
  { label: "Medicine Companies", href: "/admin/companies", icon: "companies" },
  { label: "Blog Posts", href: "/admin/blog", icon: "blog" },
  { label: "Reports", href: "/admin/reports", icon: "reports" },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: "audit" },
  { label: "Settings", href: "/admin/settings", icon: "settings" },
];

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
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
      <SuperAdminGuardShell>{children}</SuperAdminGuardShell>
    </Suspense>
  );
}

async function SuperAdminGuardShell({ children }: { children: React.ReactNode }) {
  const actor = await requireServerRole(["SUPER_ADMIN"], "/admin");
  return (
    <DashboardShell
      portalLabel="Super Admin Console"
      navItems={ADMIN_NAV}
      user={{
        name: actor.fullName,
        email: actor.email,
        role: "SUPER_ADMIN",
      }}
    >
      {children}
    </DashboardShell>
  );
}
