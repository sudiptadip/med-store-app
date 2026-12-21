import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StoreCategoriesClient } from "@/components/store-portal/store-categories-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function StoreCategoriesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CategoriesLoader />
    </Suspense>
  );
}

async function CategoriesLoader() {
  const ctx = await requireStorePortalUser(PERMISSIONS.INVENTORY_READ);
  const canManage = ctx.permissions.includes(PERMISSIONS.INVENTORY_CREATE);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicine Categories"
        description={`Manage categories for ${ctx.storeName}. Custom categories you create are visible only to your store.`}
      />
      <StoreCategoriesClient storeId={ctx.storeId} canManage={canManage} />
    </div>
  );
}
