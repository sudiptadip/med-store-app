import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { AdminBlogEditorClient } from "@/components/admin/admin-blog-editor-client";
import { getAdminBlogPostById } from "@/modules/blog/blog.service";

export const metadata = {
  title: "Edit Blog Post | Super Admin",
};

interface PageProps {
  params: Promise<{ postId: string }>;
}

export default async function AdminEditBlogPostPage({ params }: PageProps) {
  const { postId } = await params;
  let post = null;
  try {
    post = await getAdminBlogPostById(postId);
  } catch {
    notFound();
  }

  if (!post) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Blog Post"
        description={`Editing /blog/${post.Slug}`}
      />
      <AdminBlogEditorClient
        mode="edit"
        initialPost={{
          ...post,
          PublishedAt: post.PublishedAt ? new Date(post.PublishedAt).toISOString() : null,
        }}
      />
    </div>
  );
}
