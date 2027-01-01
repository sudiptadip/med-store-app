import { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/lib/utils/api-response";
import { getPublishedBlogPostBySlug, getRelatedBlogPosts } from "@/modules/blog/blog.service";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const post = await getPublishedBlogPostBySlug(slug);
    if (!post) throw ApiError.notFound("Blog post not found.");
    const related = await getRelatedBlogPosts({
      category: post.Category,
      excludeSlug: post.Slug,
      limit: 3,
    });
    return ok({ post, related });
  } catch (error) {
    return handleApiError(error);
  }
}
