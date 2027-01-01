import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { listPublicBlogQuerySchema } from "@/modules/blog/blog.schemas";
import { listPublishedBlogPosts } from "@/modules/blog/blog.service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const query = listPublicBlogQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      category: sp.get("category") ?? undefined,
      tag: sp.get("tag") ?? undefined,
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 12,
    });
    const result = await listPublishedBlogPosts(query);
    return ok({
      items: result.items,
      categories: result.categories,
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total: result.total,
        totalPages: Math.max(1, Math.ceil(result.total / query.pageSize)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
