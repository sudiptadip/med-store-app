import { z } from "zod";
import { isReservedSlug, isValidSlugFormat } from "@/lib/slug";

const optionalText = (max: number) =>
  z.string().trim().max(max, `Must be ${max} characters or fewer.`).optional();

const optionalEmail = z
  .string()
  .trim()
  .max(120)
  .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
    message: "Enter a valid store email.",
  })
  .optional();

export function emptyToNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const storeSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug must be at least 3 characters.")
  .max(64, "Slug must be 64 characters or fewer.")
  .refine(isValidSlugFormat, "Use lowercase letters, numbers, and single hyphens only.")
  .refine((slug) => !isReservedSlug(slug), "This URL slug is reserved by the platform.");

export const createStoreSchema = z.object({
  name: z.string().trim().min(2, "Store name is required.").max(120),
  slug: storeSlugSchema,
  licenseNumber: optionalText(80),
  phone: optionalText(30),
  email: optionalEmail,
  address: optionalText(250),
  city: optionalText(80),
  state: optionalText(80),
  postalCode: optionalText(20),
  openingHours: optionalText(120),
  showPricesPublicly: z.boolean(),
  showExactQtyPublicly: z.boolean(),
  adminName: z.string().trim().min(2, "Admin name is required.").max(100),
  adminEmail: z.string().trim().toLowerCase().email("Enter a valid admin email.").max(120),
});

export type CreateStoreInput = z.infer<typeof createStoreSchema>;
export type CreateStoreParsed = CreateStoreInput;

export const updateStoreSchema = z.object({
  name: z.string().trim().min(2, "Store name is required.").max(120),
  slug: storeSlugSchema,
  licenseNumber: optionalText(80),
  phone: optionalText(30),
  email: optionalEmail,
  address: optionalText(250),
  city: optionalText(80),
  state: optionalText(80),
  postalCode: optionalText(20),
  openingHours: optionalText(120),
  isActive: z.boolean(),
  isPublicVisible: z.boolean(),
  showPricesPublicly: z.boolean(),
  showExactQtyPublicly: z.boolean(),
});

export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
export type UpdateStoreParsed = UpdateStoreInput;

export const updateStoreSettingsSchema = z.object({
  name: z.string().trim().min(2, "Store name is required.").max(120),
  phone: optionalText(30),
  email: optionalEmail,
  address: optionalText(250),
  city: optionalText(80),
  state: optionalText(80),
  postalCode: optionalText(20),
  openingHours: optionalText(120),
  isPublicVisible: z.boolean(),
  showPricesPublicly: z.boolean(),
  showExactQtyPublicly: z.boolean(),
});

export type UpdateStoreSettingsInput = z.infer<typeof updateStoreSettingsSchema>;
export type UpdateStoreSettingsParsed = UpdateStoreSettingsInput;

export const adminStoreQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128)
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[a-z]/, "Include at least one lowercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from your current password.",
    path: ["newPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
