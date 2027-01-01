import { PageHeader } from "@/components/shared/page-header";
import { AdminBlogEditorClient } from "@/components/admin/admin-blog-editor-client";

export const metadata = {
  title: "New Blog Post | Super Admin",
};

export default function AdminNewBlogPostPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Write New Blog Post"
        description="Publish helpful pharmacy guides and configure SEO metadata before going live."
      />
      <AdminBlogEditorClient mode="create" />
    </div>
  );
}
