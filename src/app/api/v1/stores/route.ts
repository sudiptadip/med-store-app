import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { handleApiError, paginated } from "@/lib/utils/api-response";
import { listStoresQuerySchema } from "@/modules/stores/stores-v1.schemas";
import { listStoresV1 } from "@/modules/stores/stores-v1.service";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuth(request);
    const sp = request.nextUrl.searchParams;
    const query = listStoresQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      city: sp.get("city") ?? undefined,
      isActive: sp.get("isActive") ?? undefined,
      sortBy: sp.get("sortBy") ?? "createdAt",
      sortDir: sp.get("sortDir") ?? "desc",
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });
    const { items, total } = await listStoresV1(actor, query);
    return paginated(items, { page: query.page, pageSize: query.pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}
