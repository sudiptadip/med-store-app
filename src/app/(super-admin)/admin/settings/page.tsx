import { PageHeader } from "@/components/shared/page-header";
import { AdminSettingsClient } from "@/components/admin/admin-settings-client";

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your Super Admin credentials and monitor active login sessions."
      />
      <AdminSettingsClient />
    </div>
  );
}
