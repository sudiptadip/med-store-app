import { z } from "zod";
import { optionalString, paginationQuerySchema } from "@/lib/validations/common";

export const staffDesignationSchema = z.enum([
  "OWNER",
  "STORE_ADMIN",
  "PHARMACIST",
  "INVENTORY_CLERK",
  "STORE_STAFF",
]);

export const createStoreUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(160),
  phone: optionalString(30),
  staffDesignation: staffDesignationSchema.default("STORE_STAFF"),
  roleCode: z.enum(["STORE_ADMIN", "STORE_STAFF"]).default("STORE_STAFF"),
  canUpdateStock: z.boolean().optional(),
  canUploadExcel: z.boolean().optional(),
  canManageSettings: z.boolean().optional(),
  canManageUsers: z.boolean().optional(),
});

export const updateStoreUserSchema = z.object({
  staffDesignation: staffDesignationSchema.optional(),
  isActive: z.boolean().optional(),
  canUpdateStock: z.boolean().optional(),
  canUploadExcel: z.boolean().optional(),
  canManageSettings: z.boolean().optional(),
  canManageUsers: z.boolean().optional(),
});

export const listStoreUsersQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
});
