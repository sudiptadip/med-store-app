import { NextRequest } from "next/server";
import {
  getClientIpFromRequest,
  getPrimaryRole,
  getUserAgentFromRequest,
  requireAuth,
} from "@/lib/auth/guards";
import {
  listActiveUserSessions,
  revokeAllUserSessions,
} from "@/lib/auth/sessions";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAuth(request, { allowMustChangePassword: true });
    const sessions = await listActiveUserSessions(actor.userId, actor.sessionId);
    return ok({ sessions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const actor = await requireAuth(request, { allowMustChangePassword: true });
    const revokedCount = await revokeAllUserSessions(actor.userId, actor.sessionId);

    await recordAuditLog({
      storeId: actor.stores[0]?.storeId ?? null,
      actorUserId: actor.userId,
      actorRoleCode: getPrimaryRole(actor),
      action: "OTHER_SESSIONS_REVOKED",
      entityType: "UserSessions",
      entityId: actor.userId,
      newValues: { revokedCount },
      ipAddress: getClientIpFromRequest(request),
      userAgent: getUserAgentFromRequest(request),
    });

    return ok({ revokedCount });
  } catch (error) {
    return handleApiError(error);
  }
}
