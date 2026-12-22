import { z } from "zod";
import {
  optionalLogoUrlSchema,
  optionalString,
  paginationQuerySchema,
  slugSchema,
} from "@/lib/validations/common";

export const storeLicenceInputSchema = z.object({
  licenceNumber: z.string().trim().min(2).max(80),
  formType: z.string().trim().min(1).max(40),
  licenceHolder: z.string().trim().min(2).max(150),
  validFrom: z.string().trim().max(20).nullable().optional(),
  validUntil: z.string().trim().max(20).nullable().optional(),
  status: z.string().trim().max(30).optional().default("Active"),
});

export const createStoreV1Schema = z.object({
  storeName: z.string().trim().min(2).max(150),
  ownerName: optionalString(120),
  slug: slugSchema,
  logoUrl: optionalLogoUrlSchema,
  storeType: optionalString(100),
  firmName: optionalString(150),
  licensedPremises: optionalString(350),
  disclosureAuthority: optionalString(200),
  licenseNumber: optionalString(80),
  gstNumber: optionalString(30),
  phone: optionalString(30),
  email: z.string().trim().toLowerCase().email().max(160).nullable().optional(),
  addressLine1: optionalString(250),
  addressLine2: optionalString(250),
  city: optionalString(80),
  district: optionalString(80),
  state: optionalString(80),
  postalCode: optionalString(20),
  country: z.string().trim().min(2).max(50).default("India"),
  openingHours: optionalString(150),
  pharmacistName: optionalString(120),
  pharmacistQualification: optionalString(80),
  pharmacistRegNo: optionalString(80),
  pharmacistCouncil: optionalString(150),
  pharmacistDutyHours: optionalString(100),
  pharmacistPhotoUrl: optionalLogoUrlSchema,
  licences: z.array(storeLicenceInputSchema).max(20).optional(),
  showPricesPublicly: z.boolean().default(true),
  showExactQtyPublicly: z.boolean().default(false),
  adminFullName: z.string().trim().min(2).max(120),
  adminEmail: z.string().trim().toLowerCase().email().max(160),
  adminPhone: optionalString(30),
});

export const updateStoreV1Schema = z.object({
  storeName: z.string().trim().min(2).max(150).optional(),
  ownerName: optionalString(120),
  slug: slugSchema.optional(),
  logoUrl: optionalLogoUrlSchema,
  storeType: optionalString(100),
  firmName: optionalString(150),
  licensedPremises: optionalString(350),
  disclosureAuthority: optionalString(200),
  licenseNumber: optionalString(80),
  gstNumber: optionalString(30),
  phone: optionalString(30),
  email: z.string().trim().toLowerCase().email().max(160).nullable().optional(),
  addressLine1: optionalString(250),
  addressLine2: optionalString(250),
  city: optionalString(80),
  district: optionalString(80),
  state: optionalString(80),
  postalCode: optionalString(20),
  country: z.string().trim().min(2).max(50).optional(),
  openingHours: optionalString(150),
  pharmacistName: optionalString(120),
  pharmacistQualification: optionalString(80),
  pharmacistRegNo: optionalString(80),
  pharmacistCouncil: optionalString(150),
  pharmacistDutyHours: optionalString(100),
  pharmacistPhotoUrl: optionalLogoUrlSchema,
  licences: z.array(storeLicenceInputSchema).max(20).optional(),
  isPublicVisible: z.boolean().optional(),
  showPricesPublicly: z.boolean().optional(),
  showExactQtyPublicly: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const storeStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listStoresQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  city: z.string().trim().max(80).optional(),
  isActive: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  sortBy: z.enum(["createdAt", "storeName", "city", "updatedAt"]).default("createdAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
});

export const auditLogQuerySchema = paginationQuerySchema.extend({
  storeId: z.string().trim().optional(),
  actorUserId: z.string().trim().optional(),
  action: z.string().trim().max(80).optional(),
  entityType: z.string().trim().max(80).optional(),
});
