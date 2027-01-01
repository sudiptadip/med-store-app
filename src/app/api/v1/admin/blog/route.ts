import { revalidatePath } from "next/cache";
import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import {
  created,
  handleApiError,
  ok,
  parseJsonBody,
} from "@/lib/utils/api-response";
import {
  createBlogPostSchema,
  listAdminBlogQuerySchema,
} from "@/modules/blog/blog.schemas";
import { createBlogPost, listAdminBlogPosts } from "@/modules/blog/blog.service";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const sp = request.nextUrl.searchParams;
    const query = listAdminBlogQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      status: sp.get("status") ?? undefined,
      category: sp.get("category") ?? undefined,
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });
    const result = await listAdminBlogPosts(query);
    return ok({
      items: result.items,
      stats: result.stats,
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

export async function POST(request: NextRequest) {
  try {
    const actor = await requireSuperAdmin(request);
    const input = createBlogPostSchema.parse(await parseJsonBody(request));
    const post = await createBlogPost({
      actor,
      input,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });

    revalidatePath("/blog");
    revalidatePath(`/blog/${post.Slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/blog/rss.xml");

    return created(post);
  } catch (error) {
    return handleApiError(error);
  }
}
