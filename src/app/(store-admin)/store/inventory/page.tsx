import { Suspense } from "react";
import Link from "next/link";
import { Plus, FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { TablePageSkeleton } from "@/components/shared/page-skeletons";
import { StoreInventoryClient } from "@/components/store-portal/store-inventory-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function StoreInventoryPage() {
  return (
    <Suspense fallback={<TablePageSkeleton rows={7} actions={2} />}>
      <InventoryLoader />
    </Suspense>
  );
}

async function InventoryLoader() {
  const ctx = await requireStorePortalUser(PERMISSIONS.INVENTORY_READ);
  const canUpdateStock = ctx.permissions.includes(PERMISSIONS.INVENTORY_UPDATE_STOCK);
  const canCreate = ctx.permissions.includes(PERMISSIONS.INVENTORY_CREATE);
  const canDelete = ctx.permissions.includes(PERMISSIONS.INVENTORY_DELETE);
  const canUploadExcel = ctx.permissions.includes(PERMISSIONS.EXCEL_UPLOAD);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicine Inventory"
        description={`Manage stock, batches, expiry dates, and pricing strictly for ${ctx.storeName}.`}
        actions={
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
            {canCreate && (
              <Link
                href="/store/inventory/new"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs hover:bg-teal-800"
              >
                <Plus className="h-4 w-4" />
                Add Medicine
              </Link>
            )}
          </>
        }
      />
      <StoreInventoryClient
        storeId={ctx.storeId}
        canUpdateStock={canUpdateStock}
        canCreate={canCreate}
        canDelete={canDelete}
      />
    </div>
  );
}
