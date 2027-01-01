import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardContentSkeleton } from "@/components/shared/page-skeletons";
import { StoreReportsClient } from "@/components/store-portal/store-reports-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function StoreReportsPage() {
  return (
    <Suspense fallback={<DashboardContentSkeleton />}>
      <ReportsLoader />
    </Suspense>
  );
}

async function ReportsLoader() {
  const ctx = await requireStorePortalUser(PERMISSIONS.INVENTORY_READ);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Reports"
        description={`Monitor expiring batches, low stock, and out-of-stock items for ${ctx.storeName}.`}
      />
      <StoreReportsClient storeId={ctx.storeId} storeSlug={ctx.storeSlug} />
    </div>
  );
}
