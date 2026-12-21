import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StoreCompaniesClient } from "@/components/store-portal/store-companies-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function StoreCompaniesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CompaniesLoader />
    </Suspense>
  );
}

async function CompaniesLoader() {
  const ctx = await requireStorePortalUser(PERMISSIONS.INVENTORY_READ);
  const canManage = ctx.permissions.includes(PERMISSIONS.INVENTORY_CREATE);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicine Companies"
        description={`Manage pharmaceutical manufacturers for ${ctx.storeName}. Custom companies you create are visible only to your store.`}
      />
      <StoreCompaniesClient storeId={ctx.storeId} canManage={canManage} />
    </div>
  );
}
