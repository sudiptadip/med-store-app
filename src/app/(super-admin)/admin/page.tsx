import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SuperAdminOverview } from "@/components/admin/super-admin-overview";

export default function SuperAdminDashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Dashboard"
        description="Live overview of registered medical stores, master medicines, inventory records, and recent activity."
        actions={
          <Link
            href="/admin/stores/new"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            Register store
          </Link>
        }
      />
      <SuperAdminOverview />
    </div>
  );
}
