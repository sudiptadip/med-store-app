import { z } from "zod";
import { isReservedSlug, isValidSlugFormat } from "@/lib/slug";

export const uuidSchema = z
  .string()
  .trim()
  .regex(
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/,
    "Must be a valid UUID identifier."
  );

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug must be at least 3 characters.")
  .max(80, "Slug must be 80 characters or fewer.")
  .refine(isValidSlugFormat, "Use lowercase letters, numbers, and single hyphens only.")
  .refine((slug) => !isReservedSlug(slug), "This URL slug is reserved by the platform.");

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer.`)
    .nullable()
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      return v && v.length > 0 ? v : null;
    });

export const optionalMoneySchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === undefined) return undefined;
    if (v === null || v === "") return null;
    const n = typeof v === "string" ? Number(v.trim()) : v;
    return n;
  })
  .refine((v) => v === undefined || v === null || (Number.isFinite(v) && v >= 0 && v <= 9_999_999.99), {
    message: "Enter a valid non-negative monetary amount.",
  })
  .transform((v) => {
    if (v === undefined) return undefined;
    return v === null ? null : Math.round(v * 100) / 100;
  })
  .optional();

export const optionalDateOnlySchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === undefined) return undefined;
    if (v === null || v.trim() === "") return null;
    const trimmed = v.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const parsed = new Date(trimmed);
      if (Number.isNaN(parsed.getTime())) return "INVALID";
      return parsed.toISOString().slice(0, 10);
    }
    const parsed = new Date(`${trimmed}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) return "INVALID";
    return trimmed;
  })
  .refine((v) => v !== "INVALID", { message: "Use YYYY-MM-DD date format." })
  .transform((v) => (v === "INVALID" ? null : v))
  .optional();

export function normalizeKeyToken(value: string | null | undefined): string {
  return (value ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\|/g, "");
}

export function buildMedicineNormalizedKey(input: {
  brandName: string;
  strength?: string | null;
  dosageForm?: string | null;
  packSize?: string | null;
}): string {
  return [
    normalizeKeyToken(input.brandName),
    normalizeKeyToken(input.strength),
    normalizeKeyToken(input.dosageForm),
    normalizeKeyToken(input.packSize),
  ]
    .join("|")
    .slice(0, 320);
}

export function slugifyText(input: string, maxLen = 100): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen);
}

export function escapeLikePattern(input: string): string {
  return input
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_")
    .replace(/\[/g, "\\[")
    .replace(/]/g, "\\]");
}

export function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const optionalLogoUrlSchema = z
  .string()
  .trim()
  .max(500, "Logo URL must be 500 characters or fewer.")
  .nullable()
  .optional()
  .transform((v) => {
    if (v === undefined) return undefined;
    return v && v.length > 0 ? v : null;
  })
  .refine((v) => v === undefined || v === null || isSafeImageUrl(v), {
    message: "Logo URL must start with https://, http://, or /.",
  });
