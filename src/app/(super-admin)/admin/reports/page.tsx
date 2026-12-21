import { PageHeader } from "@/components/shared/page-header";
import { AdminReportsClient } from "@/components/admin/admin-reports-client";

export default function AdminReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Reports"
        description="Cross-store inventory health, expiry alerts, category breakdown, and bulk upload history."
      />
      <AdminReportsClient />
    </div>
  );
}
