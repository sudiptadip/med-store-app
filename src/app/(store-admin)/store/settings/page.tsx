import { Suspense } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StoreSettingsClient } from "@/components/store-portal/store-settings-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";

export default function StoreSettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <StoreSettingsLoader />
    </Suspense>
  );
}

async function StoreSettingsLoader() {
  const ctx = await requireStorePortalUser(PERMISSIONS.STORE_UPDATE_SETTINGS);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Store Settings"
        description={`Manage public details, visibility preferences, QR code, and sessions for ${ctx.storeName}.`}
        actions={
          <Link
            href="/change-password"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
          >
            <KeyRound className="h-4 w-4" />
            Change password
          </Link>
        }
      />
      <StoreSettingsClient storeId={ctx.storeId} />
    </div>
  );
}
