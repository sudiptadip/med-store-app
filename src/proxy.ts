import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { SESSION_COOKIE_NAME } from "@/lib/auth/crypto";

const PROTECTED_STORE_PREFIXES = [
  "/store/inventory",
  "/store/imports",
  "/store/categories",
  "/store/companies",
  "/store/staff",
  "/store/reports",
  "/store/settings",
];

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isSameOrigin(originHeader: string, request: NextRequest): boolean {
  try {
    const originUrl = new URL(originHeader);
    const reqHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    if (reqHost && originUrl.host.toLowerCase() === reqHost.toLowerCase()) {
      return true;
    }
    const configured = process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL;
    if (configured) {
      const cfgUrl = new URL(configured);
      if (originUrl.origin.toLowerCase() === cfgUrl.origin.toLowerCase()) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Next.js 16 Proxy:
 * 1. CSRF same-origin enforcement on state-changing /api/v1/* requests carrying an Origin header.
 * 2. Optimistic cookie presence check for protected portal routes.
 * Note: /store/<slug> is allowed publicly (SEO SSR storefront).
 * Full DB-backed session verification, revocation checks, RBAC, and tenant
 * isolation are enforced server-side inside src/lib/auth/guards.ts and server-session.ts.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Root entry: no public home page or store directory (redirect directly to login or portal)
  if (pathname === "/") {
    const hasV1Cookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
    const hasBetterAuthCookie = Boolean(getSessionCookie(request));
    if (!hasV1Cookie && !hasBetterAuthCookie) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  // Legacy /s/<slug> URL redirects cleanly to the isolated /store/<slug> storefront
  if (pathname.startsWith("/s/")) {
    const slug = pathname.slice(3).split("/")[0];
    if (slug) {
      return NextResponse.redirect(new URL(`/store/${encodeURIComponent(slug)}`, request.url));
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // CSRF check for mutating API requests when Origin header is present
  if (pathname.startsWith("/api/v1/") && MUTATING_METHODS.has(request.method)) {
    const origin = request.headers.get("origin");
    if (origin && !isSameOrigin(origin, request)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "Cross-origin state-changing request rejected (CSRF protection).",
          },
        },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  const isStoreAdminExact = pathname === "/store";
  const isStoreAdminSub = PROTECTED_STORE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isProtected =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/change-password") ||
    isStoreAdminExact ||
    isStoreAdminSub;

  if (!isProtected) {
    return NextResponse.next();
  }

  const hasV1Cookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  const hasBetterAuthCookie = Boolean(getSessionCookie(request));

  if (!hasV1Cookie && !hasBetterAuthCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/s/:path*", "/api/v1/:path*", "/admin/:path*", "/store", "/store/:path*", "/change-password"],
};
