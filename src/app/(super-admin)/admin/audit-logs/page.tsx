import { PageHeader } from "@/components/shared/page-header";
import { AdminAuditTable } from "@/components/stores/admin-audit-table";

export default function AdminAuditLogsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Track store onboarding, status changes, credential resets, and bulk Excel imports."
      />
      <AdminAuditTable />
    </div>
  );
}
