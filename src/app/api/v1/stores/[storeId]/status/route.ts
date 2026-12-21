import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import { uuidSchema } from "@/lib/validations/common";
import { handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { storeStatusSchema } from "@/modules/stores/stores-v1.schemas";
import { setStoreStatusV1 } from "@/modules/stores/stores-v1.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ storeId: string }> }
) {
  try {
    const { storeId } = await context.params;
    const validId = uuidSchema.parse(storeId);
    const actor = await requireSuperAdmin(request);
    const body = storeStatusSchema.parse(await parseJsonBody(request));
    const result = await setStoreStatusV1({
      actor,
      storeId: validId,
      isActive: body.isActive,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
