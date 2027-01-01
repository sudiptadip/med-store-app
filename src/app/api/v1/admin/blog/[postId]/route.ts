import { revalidatePath } from "next/cache";
import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import {
  ApiError,
  handleApiError,
  ok,
  parseJsonBody,
} from "@/lib/utils/api-response";
import { updateBlogPostSchema } from "@/modules/blog/blog.schemas";
import {
  deleteBlogPost,
  getAdminBlogPostById,
  updateBlogPost,
} from "@/modules/blog/blog.service";

interface RouteContext {
  params: Promise<{ postId: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    await requireSuperAdmin(request);
    const { postId } = await context.params;
    const post = await getAdminBlogPostById(postId);
    if (!post) throw ApiError.notFound("Blog post not found.");
    return ok(post);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const actor = await requireSuperAdmin(request);
    const { postId } = await context.params;
    const input = updateBlogPostSchema.parse(await parseJsonBody(request));
    const updated = await updateBlogPost({
      actor,
      postId,
      input,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });

    revalidatePath("/blog");
    revalidatePath(`/blog/${updated.Slug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/blog/rss.xml");

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const actor = await requireSuperAdmin(request);
    const { postId } = await context.params;
    await deleteBlogPost({
      actor,
      postId,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });

    revalidatePath("/blog");
    revalidatePath("/sitemap.xml");
    revalidatePath("/blog/rss.xml");

    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
