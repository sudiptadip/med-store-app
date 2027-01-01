import { z } from "zod";

export const BLOG_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type BlogStatus = (typeof BLOG_STATUSES)[number];

export function isSafeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    );
  } catch {
    return false;
  }
}

export function slugifyBlogTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

export function estimateReadingTime(content: string): number {
  const words = content
    .replace(/[#>*_`\-\[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function parseTags(tags: string | null | undefined): string[] {
  if (!tags) return [];
  return tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeUrl, "URL must start with https://, http://, or /")
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalTextSchema = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

export const blogSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug must be at least 3 characters.")
  .max(180, "Slug must be at most 180 characters.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug can only contain lowercase letters, numbers, and single hyphens."
  );

export const createBlogPostSchema = z.object({
  title: z.string().trim().min(3, "Title is required (min 3 characters).").max(200),
  slug: blogSlugSchema.optional(),
  excerpt: optionalTextSchema(500),
  content: z.string().trim().min(20, "Article content must be at least 20 characters."),
  coverImageUrl: optionalUrlSchema,
  coverImageAlt: optionalTextSchema(200),
  category: optionalTextSchema(100),
  tags: optionalTextSchema(500),
  authorName: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .optional()
    .default("Upgrade Pharma Editorial"),
  status: z.enum(BLOG_STATUSES).optional().default("DRAFT"),
  isFeatured: z.boolean().optional().default(false),
  readingTimeMinutes: z.coerce.number().int().min(1).max(120).optional(),
  // SEO & social metadata
  metaTitle: optionalTextSchema(160),
  metaDescription: optionalTextSchema(320),
  metaKeywords: optionalTextSchema(500),
  canonicalUrl: optionalUrlSchema,
  ogImageUrl: optionalUrlSchema,
  noIndex: z.boolean().optional().default(false),
  publishedAt: z
    .string()
    .datetime({ offset: true })
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
});

export const updateBlogPostSchema = createBlogPostSchema.partial();

export const listAdminBlogQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(BLOG_STATUSES).optional(),
  category: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const listPublicBlogQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(100).optional(),
  tag: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateBlogPostInput = z.infer<typeof createBlogPostSchema>;
export type UpdateBlogPostInput = z.infer<typeof updateBlogPostSchema>;
export type ListAdminBlogQuery = z.infer<typeof listAdminBlogQuerySchema>;
export type ListPublicBlogQuery = z.infer<typeof listPublicBlogQuerySchema>;
