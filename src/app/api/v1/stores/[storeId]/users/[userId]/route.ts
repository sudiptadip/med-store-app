import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireStoreAccess,
} from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { updateStoreUserSchema } from "@/modules/users/users.schemas";
import { removeStoreUserV1, updateStoreUserV1 } from "@/modules/users/users.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; userId: string }> }
) {
  try {
    const { storeId, userId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.STAFF_MANAGE,
    });
    const input = updateStoreUserSchema.parse(await parseJsonBody(request));
    const result = await updateStoreUserV1({
      ctx,
      targetUserId: uuidSchema.parse(userId),
      input,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ storeId: string; userId: string }> }
) {
  try {
    const { storeId, userId } = await context.params;
    const ctx = await requireStoreAccess(request, uuidSchema.parse(storeId), {
      permission: PERMISSIONS.STAFF_MANAGE,
    });
    const result = await removeStoreUserV1({
      ctx,
      targetUserId: uuidSchema.parse(userId),
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
