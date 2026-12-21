import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StoreMedicineFormClient } from "@/components/store-portal/store-medicine-form-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function NewMedicinePage() {
  return (
    <div className="space-y-6">
      <Link
        href="/store/inventory"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to inventory
      </Link>
      <PageHeader
        title="Add Medicine"
        description="Add a new batch or link a medicine from the global catalog into your store inventory."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <NewMedicineLoader />
      </Suspense>
    </div>
  );
}

async function NewMedicineLoader() {
  const ctx = await requireStorePortalUser(PERMISSIONS.INVENTORY_CREATE);
  return <StoreMedicineFormClient storeId={ctx.storeId} />;
}
