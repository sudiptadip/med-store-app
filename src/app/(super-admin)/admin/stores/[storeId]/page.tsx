import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminStoreDetailClient } from "@/components/admin/store-detail-client";

export default function AdminStoreDetailPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/stores"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to medical stores
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <StoreDetailWrapper params={params} />
      </Suspense>
    </div>
  );
}

async function StoreDetailWrapper({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  return <AdminStoreDetailClient storeId={storeId} />;
}
