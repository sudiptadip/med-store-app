import { PageHeader } from "@/components/shared/page-header";
import { AdminCategoriesClient } from "@/components/admin/admin-categories-client";

export default function AdminCategoriesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicine Categories"
        description="Standardize therapeutic medicine categories across the entire platform."
      />
      <AdminCategoriesClient />
    </div>
  );
}
