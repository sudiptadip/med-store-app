import { z } from "zod";
import {
  optionalDateOnlySchema,
  optionalMoneySchema,
  optionalString,
  paginationQuerySchema,
  uuidSchema,
} from "@/lib/validations/common";

export const createInventoryItemSchema = z
  .object({
    medicineId: uuidSchema,
    storeSku: optionalString(60),
    batchNumber: optionalString(60),
    expiryDate: optionalDateOnlySchema,
    quantity: z.coerce.number().int().min(0).max(1_000_000),
    lowStockThreshold: z.coerce.number().int().min(0).max(100_000).default(10),
    mrp: optionalMoneySchema,
    ptr: optionalMoneySchema,
    sellingPrice: optionalMoneySchema,
    isAvailable: z.boolean().default(true),
    rackLocation: optionalString(60),
    internalNotes: optionalString(250),
  })
  .refine(
    (data) =>
      data.mrp === undefined ||
      data.mrp === null ||
      data.sellingPrice === undefined ||
      data.sellingPrice === null ||
      data.sellingPrice <= data.mrp,
    {
      message: "Selling price cannot exceed MRP.",
      path: ["sellingPrice"],
    }
  );

export const updateInventoryItemSchema = z
  .object({
    storeSku: optionalString(60),
    batchNumber: optionalString(60),
    expiryDate: optionalDateOnlySchema,
    quantity: z.coerce.number().int().min(0).max(1_000_000).optional(),
    lowStockThreshold: z.coerce.number().int().min(0).max(100_000).optional(),
    mrp: optionalMoneySchema,
    ptr: optionalMoneySchema,
    sellingPrice: optionalMoneySchema,
    isAvailable: z.boolean().optional(),
    isActive: z.boolean().optional(),
    rackLocation: optionalString(60),
    internalNotes: optionalString(250),
  });

export const listInventoryQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  categoryId: uuidSchema.optional(),
  availability: z
    .enum(["all", "in_stock", "low_stock", "out_of_stock", "expiring_soon"])
    .default("all"),
  expiry: z
    .enum(["all", "expiring_30", "expiring_90", "expired"])
    .default("all"),
  sortBy: z
    .enum(["brandName", "quantity", "sellingPrice", "expiryDate", "updatedAt"])
    .default("updatedAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
});
