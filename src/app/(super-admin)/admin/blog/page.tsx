import { PageHeader } from "@/components/shared/page-header";
import { AdminBlogListClient } from "@/components/admin/admin-blog-list-client";

export const metadata = {
  title: "Blog Posts | Super Admin",
};

export default function AdminBlogPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Blog Posts"
        description="Create, edit, publish, and optimize SEO articles for Upgrade Pharma."
      />
      <AdminBlogListClient />
    </div>
  );
}
