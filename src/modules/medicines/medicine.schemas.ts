import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max, `Must be ${max} characters or fewer.`).optional();

const optionalMoneyString = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === "") return true;
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 && n <= 1_000_000;
    },
    { message: "Enter a valid non-negative price." }
  )
  .optional();

const optionalDateString = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === "") return true;
      return !Number.isNaN(new Date(val).getTime());
    },
    { message: "Enter a valid expiry date." }
  )
  .optional();

const nonNegativeIntString = (label: string, max: number) =>
  z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === "") return false;
        const n = Number(val);
        return Number.isFinite(n) && Number.isInteger(n) && n >= 0 && n <= max;
      },
      { message: `${label} must be a whole number >= 0.` }
    );

export const medicineSchema = z.object({
  medicineCode: optionalText(60),
  brandName: z.string().trim().min(1, "Brand / medicine name is required.").max(180),
  genericName: z.string().trim().min(1, "Generic / salt name is required.").max(220),
  manufacturer: optionalText(120),
  dosageForm: optionalText(60),
  strength: optionalText(60),
  packSize: optionalText(60),
  category: optionalText(80),
  mrp: optionalMoneyString,
  sellingPrice: optionalMoneyString,
  stockQty: nonNegativeIntString("Stock quantity", 1_000_000),
  lowStockThreshold: nonNegativeIntString("Threshold", 100_000),
  isAvailable: z.boolean(),
  requiresPrescription: z.boolean(),
  batchNumber: optionalText(60),
  expiryDate: optionalDateString,
  rackLocation: optionalText(60),
});

export type MedicineInput = z.infer<typeof medicineSchema>;
export type MedicineParsed = MedicineInput;

export function parseNullableText(val?: string | null): string | null {
  if (!val) return null;
  const t = val.trim();
  return t.length > 0 ? t : null;
}

export function parseNullableMoney(val?: string | null): number | null {
  if (!val || val.trim() === "") return null;
  const n = Number(val.trim());
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100) / 100;
}

export function parseNullableDate(val?: string | null): Date | null {
  if (!val || val.trim() === "") return null;
  const d = new Date(val.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

export const medicineQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  availability: z.enum(["all", "in_stock", "low_stock", "out_of_stock"]).default("all"),
  sort: z.enum(["name_asc", "name_desc", "stock_asc", "stock_desc", "updated_desc"]).default("updated_desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const publicMedicineQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  inStockOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

function normalizeToken(value: string | null | undefined): string {
  return (value ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\|/g, "");
}

/**
 * Generates a deterministic idempotent upsert key scoped within a store.
 */
export function buildNormalizedMedicineKey(input: {
  medicineCode?: string | null;
  brandName: string;
  strength?: string | null;
  dosageForm?: string | null;
  packSize?: string | null;
}): string {
  const code = normalizeToken(input.medicineCode);
  if (code.length > 0) {
    return `sku:${code}`.slice(0, 280);
  }
  return [
    normalizeToken(input.brandName),
    normalizeToken(input.strength),
    normalizeToken(input.dosageForm),
    normalizeToken(input.packSize),
  ]
    .join("|")
    .slice(0, 280);
}

export const DOSAGE_FORMS = [
  "Tablet",
  "Capsule",
  "Syrup",
  "Suspension",
  "Injection",
  "Cream",
  "Ointment",
  "Gel",
  "Drops",
  "Inhaler",
  "Powder",
  "Sachet",
  "Solution",
  "Spray",
  "Patch",
  "Other",
] as const;

export const MEDICINE_CATEGORIES = [
  "Pain & Fever",
  "Antibiotics",
  "Cold & Cough",
  "Allergy",
  "Digestive Care",
  "Diabetes",
  "Heart & BP",
  "Vitamins & Supplements",
  "Skin Care",
  "Eye & Ear Care",
  "Respiratory",
  "Pediatric",
  "Women's Health",
  "First Aid",
  "General",
] as const;
