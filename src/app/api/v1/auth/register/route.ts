import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "@/lib/auth/crypto";
import { getClientIpFromRequest, getUserAgentFromRequest } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { created, handleApiError, parseJsonBody } from "@/lib/utils/api-response";
import { registerStoreV1Schema } from "@/modules/auth/auth-v1.schemas";
import { registerStoreSelfService } from "@/modules/auth/auth-v1.service";

function rateLimitResponse(resetAt: number, message: string) {
  const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "RATE_LIMITED",
        message,
        retryAfterSeconds: retryAfter,
      },
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfter) },
    }
  );
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIpFromRequest(request);
    const ipLimit = checkRateLimit(`v1-register-ip:${ip}`, 8, 15 * 60_000);
    if (!ipLimit.allowed) {
      return rateLimitResponse(
        ipLimit.resetAt,
        "Too many registration attempts from this network. Please try again shortly."
      );
    }

    const body = registerStoreV1Schema.parse(await parseJsonBody(request));

    const emailLimit = checkRateLimit(`v1-register-email:${body.email}`, 4, 15 * 60_000);
    if (!emailLimit.allowed) {
      return rateLimitResponse(
        emailLimit.resetAt,
        "Too many registration attempts for this email. Please wait a few minutes."
      );
    }

    const result = await registerStoreSelfService({
      input: body,
      ipAddress: ip,
      userAgent: getUserAgentFromRequest(request),
    });

    const response = created({
      user: result.user,
      store: result.store,
      expiresAt: result.expiresAt,
    });
    response.cookies.set(SESSION_COOKIE_NAME, result.token, SESSION_COOKIE_OPTIONS);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
