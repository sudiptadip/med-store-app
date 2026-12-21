import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StoreImportDetailClient } from "@/components/store-portal/store-import-detail-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function ImportBatchDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  return (
    <div className="space-y-6">
      <Link
        href="/store/imports"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Excel imports
      </Link>
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-xl" />}>
        <ImportDetailLoader params={params} />
      </Suspense>
    </div>
  );
}

async function ImportDetailLoader({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const ctx = await requireStorePortalUser(PERMISSIONS.EXCEL_UPLOAD);
  const { batchId } = await params;
  return <StoreImportDetailClient storeId={ctx.storeId} uploadId={batchId} />;
}
