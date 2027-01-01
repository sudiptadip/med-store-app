import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { FormPageSkeleton } from "@/components/shared/page-skeletons";
import { StoreExcelImportClient } from "@/components/store-portal/store-excel-import-client";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStorePortalUser } from "@/modules/auth/store-page-guard";
import { getMaxExcelFileSizeMb } from "@/modules/imports/import.schemas";

export default function StoreImportsPage() {
  return (
    <Suspense fallback={<FormPageSkeleton showBackLink={false} />}>
      <ImportsLoader />
    </Suspense>
  );
}

async function ImportsLoader() {
  const ctx = await requireStorePortalUser(PERMISSIONS.EXCEL_UPLOAD);
  const maxFileSizeMb = getMaxExcelFileSizeMb();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Excel Bulk Import"
        description={`Import medicines into ${ctx.storeName} using the 10-column Excel template with row validation, duplicate detection, and error reporting.`}
      />
      <StoreExcelImportClient storeId={ctx.storeId} maxFileSizeMb={maxFileSizeMb} />
    </div>
  );
}
