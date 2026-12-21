import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireStoreAccess,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { updateStoreV1Schema } from "@/modules/stores/stores-v1.schemas";
import {
  getStoreByIdV1,
  softDeleteStoreV1,
  updateStoreV1,
} from "@/modules/stores/stores-v1.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const validId = uuidSchema.parse(storeId);
    const ctx = await requireStoreAccess(request, validId);
    return ok(await getStoreByIdV1(ctx));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const validId = uuidSchema.parse(storeId);
    const ctx = await requireStoreAccess(request, validId, {
      permission: PERMISSIONS.STORE_UPDATE_SETTINGS,
    });
    const input = updateStoreV1Schema.parse(await parseJsonBody(request));
    const updated = await updateStoreV1({
      ctx,
      input,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const validId = uuidSchema.parse(storeId);
    const actor = await requireSuperAdmin(request);
    const result = await softDeleteStoreV1({
      actor,
      storeId: validId,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
