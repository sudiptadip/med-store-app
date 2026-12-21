import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import { created, handleApiError, paginated, parseJsonBody } from "@/lib/utils/api-response";
import { createStoreV1Schema, listStoresQuerySchema } from "@/modules/stores/stores-v1.schemas";
import { createStoreWithAdminV1, listStoresV1 } from "@/modules/stores/stores-v1.service";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireSuperAdmin(request);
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

export async function POST(request: NextRequest) {
  try {
    const actor = await requireSuperAdmin(request);
    const input = createStoreV1Schema.parse(await parseJsonBody(request));
    const result = await createStoreWithAdminV1({
      actor,
      input,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return created(result);
  } catch (error) {
    return handleApiError(error);
  }
}
