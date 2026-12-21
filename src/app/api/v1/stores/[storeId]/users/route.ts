import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireStoreAccess,
} from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { uuidSchema } from "@/lib/validations/common";
import { created, handleApiError, paginated, parseJsonBody } from "@/lib/utils/api-response";
import { createStoreUserSchema, listStoreUsersQuerySchema } from "@/modules/users/users.schemas";
import { addStoreUserV1, listStoreUsersV1 } from "@/modules/users/users.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.STAFF_READ,
    });
    const sp = request.nextUrl.searchParams;
    const query = listStoreUsersQuerySchema.parse({
      q: sp.get("q") ?? undefined,
      isActive: sp.get("isActive") ?? undefined,
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 20,
    });
    const { items, total } = await listStoreUsersV1(ctx, query);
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
      permission: PERMISSIONS.STAFF_MANAGE,
    });
    const input = createStoreUserSchema.parse(await parseJsonBody(request));
    const result = await addStoreUserV1({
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
