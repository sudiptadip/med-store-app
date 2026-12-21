import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireStoreAccess,
} from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { uuidSchema } from "@/lib/validations/common";
import { created, handleApiError, paginated, parseJsonBody } from "@/lib/utils/api-response";
import {
  createInventoryItemSchema,
  listInventoryQuerySchema,
} from "@/modules/inventory/inventory.schemas";
import { addInventoryItemV1, listStoreInventoryV1 } from "@/modules/inventory/inventory.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.INVENTORY_READ,
    });
    const sp = request.nextUrl.searchParams;
    const query = listInventoryQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      categoryId: sp.get("categoryId") || undefined,
      availability: sp.get("availability") ?? "all",
      expiry: sp.get("expiry") ?? "all",
      sortBy: sp.get("sortBy") ?? "updatedAt",
      sortDir: sp.get("sortDir") ?? "desc",
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });
    const { items, total } = await listStoreInventoryV1(ctx, query);
    return paginated(items, { page: query.page, pageSize: query.pageSize, total });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.INVENTORY_CREATE,
    });
    const input = createInventoryItemSchema.parse(await parseJsonBody(request));
    const result = await addInventoryItemV1({
      ctx,
      input,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return created(result);
  } catch (error) {
    return handleApiError(error);
  }
}
