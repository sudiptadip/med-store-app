export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "blog",
  "change-password",
  "contact",
  "dashboard",
  "forgot-password",
  "health",
  "login",
  "logout",
  "register",
  "s",
  "settings",
  "signup",
  "static",
  "store",
  "stores",
  "unauthorized",
  "www",
]);

export function slugifyStoreName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.toLowerCase().trim());
}

export function isValidSlugFormat(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 3 && slug.length <= 64;
}
