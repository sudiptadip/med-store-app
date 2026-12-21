import { NextRequest } from "next/server";
import { z } from "zod";
import { getClientIpFromRequest } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { paginationQuerySchema, slugSchema } from "@/lib/validations/common";
import { ApiError, handleApiError, paginated } from "@/lib/utils/api-response";
import { searchPublicStoreMedicinesV1 } from "@/modules/public-store/public-store-v1.service";

const publicSearchSchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(100).optional(),
  inStockOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  sortBy: z.enum(["brandName", "sellingPrice"]).default("brandName"),
  sortDir: z.enum(["asc", "desc"]).default("asc"),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const validSlug = slugSchema.parse(slug);
    const ip = getClientIpFromRequest(request);
    const rl = checkRateLimit(`v1-pub:${validSlug}:${ip}`, 90, 60_000);
    if (!rl.allowed) {
      throw ApiError.rateLimited("Too many search requests. Please wait a moment.");
    }

    const sp = request.nextUrl.searchParams;
    const query = publicSearchSchema.parse({
      q: sp.get("q") ?? undefined,
      category: sp.get("category") ?? undefined,
      inStockOnly: sp.get("inStockOnly") ?? undefined,
      sortBy: sp.get("sortBy") ?? "brandName",
      sortDir: sp.get("sortDir") ?? "asc",
      page: sp.get("page") ?? 1,
      pageSize: Math.min(Number(sp.get("pageSize") ?? 12), 50),
    });

    const result = await searchPublicStoreMedicinesV1(validSlug, query);
    if (!result) {
      throw ApiError.notFound("Medical store not found.");
    }

    return paginated(result.items, {
      page: result.meta.page,
      pageSize: result.meta.pageSize,
      total: result.meta.total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
