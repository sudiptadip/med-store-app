import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireAuth,
} from "@/lib/auth/guards";
import { created, handleApiError, paginated, parseJsonBody } from "@/lib/utils/api-response";
import {
  createMedicineV1Schema,
  listMedicinesQuerySchema,
} from "@/modules/medicines/medicines-v1.schemas";
import { createMedicineV1, listMedicinesV1 } from "@/modules/medicines/medicines-v1.service";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuth(request);
    const sp = request.nextUrl.searchParams;
    const query = listMedicinesQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      categoryId: sp.get("categoryId") || undefined,
      companyId: sp.get("companyId") || undefined,
      requiresPrescription: sp.get("requiresPrescription") ?? undefined,
      isActive: sp.get("isActive") ?? undefined,
      sortBy: sp.get("sortBy") ?? "brandName",
      sortDir: sp.get("sortDir") ?? "asc",
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });
    const { items, total } = await listMedicinesV1(query, actor);
    return paginated(items, { page: query.page, pageSize: query.pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuth(request);
    const input = createMedicineV1Schema.parse(await parseJsonBody(request));
    const result = await createMedicineV1({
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
