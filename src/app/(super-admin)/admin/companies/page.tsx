import { PageHeader } from "@/components/shared/page-header";
import { AdminCompaniesClient } from "@/components/admin/admin-companies-client";

export default function AdminCompaniesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicine Companies"
        description="Manage normalized pharmaceutical manufacturers and marketers."
      />
      <AdminCompaniesClient />
    </div>
  );
}
