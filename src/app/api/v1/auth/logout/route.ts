import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth/crypto";
import {
  extractAuthToken,
  getActorFromRequest,
  getClientIpFromRequest,
  getPrimaryRole,
  getUserAgentFromRequest,
} from "@/lib/auth/guards";
import { revokeSessionByToken } from "@/lib/auth/sessions";
import { handleApiError, ok } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";

export async function POST(request: NextRequest) {
  try {
    const token = extractAuthToken(request);
    const actor = await getActorFromRequest(request);

    let sessionRevoked = false;
    if (token) {
      sessionRevoked = await revokeSessionByToken(token);
    }

    if (actor) {
      await recordAuditLog({
        storeId: actor.stores[0]?.storeId ?? null,
        actorUserId: actor.userId,
        actorRoleCode: getPrimaryRole(actor),
        action: "USER_LOGGED_OUT",
        entityType: "Users",
        entityId: actor.userId,
        newValues: { sessionId: actor.sessionId, sessionRevoked },
        ipAddress: getClientIpFromRequest(request),
        userAgent: getUserAgentFromRequest(request),
      });
    }

    const response = ok({ loggedOut: true, sessionRevoked });
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
