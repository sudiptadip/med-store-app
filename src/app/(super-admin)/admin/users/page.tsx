import { PageHeader } from "@/components/shared/page-header";
import { AdminUsersClient } from "@/components/admin/admin-users-client";

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Store Users"
        description="Manage store admins and staff accounts, delegate permissions, and reset passwords."
      />
      <AdminUsersClient />
    </div>
  );
}
