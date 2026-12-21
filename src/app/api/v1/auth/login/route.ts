import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "@/lib/auth/crypto";
import { getClientIpFromRequest, getUserAgentFromRequest } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { handleApiError, ok, parseJsonBody } from "@/lib/utils/api-response";
import { loginV1Schema } from "@/modules/auth/auth-v1.schemas";
import { authenticateUser } from "@/modules/auth/auth-v1.service";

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
    const ipLimit = checkRateLimit(`v1-login-ip:${ip}`, 20, 60_000);
    if (!ipLimit.allowed) {
      return rateLimitResponse(
        ipLimit.resetAt,
        "Too many login attempts from this IP. Try again shortly."
      );
    }

    const body = loginV1Schema.parse(await parseJsonBody(request));

    // Stricter brute-force throttle per (IP + email)
    const accountLimit = checkRateLimit(`v1-login-acct:${ip}:${body.email}`, 5, 60_000);
    if (!accountLimit.allowed) {
      return rateLimitResponse(
        accountLimit.resetAt,
        "Too many login attempts for this account. Wait a minute before retrying."
      );
    }

    const result = await authenticateUser({
      email: body.email,
      password: body.password,
      ipAddress: ip,
      userAgent: getUserAgentFromRequest(request),
    });

    const response = ok({
      user: result.user,
      token: result.token,
      expiresAt: result.expiresAt,
    });
    response.cookies.set(SESSION_COOKIE_NAME, result.token, SESSION_COOKIE_OPTIONS);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
