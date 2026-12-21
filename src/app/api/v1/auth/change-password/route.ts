import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getUserAgentFromRequest,
  requireAuth,
} from "@/lib/auth/guards";
import { handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { changePasswordV1Schema } from "@/modules/auth/auth-v1.schemas";
import { changeUserPasswordV1 } from "@/modules/auth/auth-v1.service";

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAuth(request, { allowMustChangePassword: true });
    const body = changePasswordV1Schema.parse(await parseJsonBody(request));
    const result = await changeUserPasswordV1({
      actor,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
