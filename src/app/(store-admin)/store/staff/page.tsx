import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StoreStaffClient } from "@/components/store-portal/store-staff-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function StoreStaffPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <StaffLoader />
    </Suspense>
  );
}

async function StaffLoader() {
  const ctx = await requireStorePortalUser(PERMISSIONS.STAFF_READ);
  const canManage = ctx.permissions.includes(PERMISSIONS.STAFF_MANAGE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        description={`Manage staff accounts and explicit permissions for ${ctx.storeName}.`}
      />
      <StoreStaffClient
        storeId={ctx.storeId}
        currentUserId={ctx.userId}
        canManage={canManage}
      />
    </div>
  );
}
