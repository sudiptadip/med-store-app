import { Suspense } from "react";
import Link from "next/link";
import { Plus, FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardContentSkeleton } from "@/components/shared/page-skeletons";
import { StoreDashboardClient } from "@/components/store-portal/store-dashboard-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function StoreDashboardPage() {
  return (
    <Suspense fallback={<DashboardContentSkeleton />}>
      <StoreDashboardLoader />
    </Suspense>
  );
}

async function StoreDashboardLoader() {
  const ctx = await requireStorePortalUser();
  const canUploadExcel = ctx.permissions.includes(PERMISSIONS.EXCEL_UPLOAD);
  const canCreateMedicine = ctx.permissions.includes(PERMISSIONS.INVENTORY_CREATE);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${ctx.storeName}`}
        description="Manage your medicine inventory, track expiring batches, and share live availability."
        actions={
          canUploadExcel || canCreateMedicine ? (
            <>
              {canUploadExcel && (
                <Link
                  href="/store/imports"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Excel Upload
                </Link>
              )}
              {canCreateMedicine && (
                <Link
                  href="/store/inventory/new"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs hover:bg-teal-800"
                >
                  <Plus className="h-4 w-4" />
                  Add Medicine
                </Link>
              )}
            </>
          ) : undefined
        }
      />
      <StoreDashboardClient
        storeId={ctx.storeId}
        storeName={ctx.storeName}
        storeSlug={ctx.storeSlug}
        canUploadExcel={canUploadExcel}
      />
    </div>
  );
}
