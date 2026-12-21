import { z } from "zod";
import { optionalString, paginationQuerySchema, uuidSchema } from "@/lib/validations/common";

export const createMedicineV1Schema = z.object({
  brandName: z.string().trim().min(1).max(180),
  genericName: z.string().trim().min(1).max(220),
  categoryId: uuidSchema.nullable().optional(),
  companyId: uuidSchema.nullable().optional(),
  dosageForm: optionalString(60),
  strength: optionalString(60),
  packSize: optionalString(60),
  barcode: optionalString(64),
  requiresPrescription: z.boolean().default(false),
  description: optionalString(500),
});

export const updateMedicineV1Schema = createMedicineV1Schema.partial().extend({
  isActive: z.boolean().optional(),
});

export const listMedicinesQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  categoryId: uuidSchema.optional(),
  companyId: uuidSchema.optional(),
  requiresPrescription: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? true : v === "true")),
  sortBy: z.enum(["brandName", "genericName", "createdAt", "updatedAt"]).default("brandName"),
  sortDir: z.enum(["asc", "desc"]).default("asc"),
});

export const createCategorySchema = z.object({
  categoryName: z.string().trim().min(2).max(100),
  description: optionalString(300),
  parentCategoryId: uuidSchema.nullable().optional(),
});

export const createCompanySchema = z.object({
  companyName: z.string().trim().min(2).max(150),
  shortCode: optionalString(30),
  country: optionalString(80),
  websiteUrl: optionalString(250),
});
