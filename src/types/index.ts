import type { AvailabilityStatus } from "@/lib/utils";

export const USER_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  STORE_ADMIN: "STORE_ADMIN",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const IMPORT_MODES = {
  UPSERT: "UPSERT",
  REPLACE_STOCK: "REPLACE_STOCK",
} as const;

export type ImportMode = (typeof IMPORT_MODES)[keyof typeof IMPORT_MODES];

export const IMPORT_STATUSES = {
  PREVIEW: "PREVIEW",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  PARTIAL: "PARTIAL",
  FAILED: "FAILED",
} as const;

export type ImportStatus = (typeof IMPORT_STATUSES)[keyof typeof IMPORT_STATUSES];

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface StorePublicDTO {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  openingHours: string | null;
  showPricesPublicly: boolean;
  showExactQtyPublicly: boolean;
  updatedAt: string;
}

export interface PublicMedicineDTO {
  id: string;
  brandName: string;
  genericName: string;
  manufacturer: string | null;
  dosageForm: string | null;
  strength: string | null;
  packSize: string | null;
  category: string | null;
  requiresPrescription: boolean;
  availabilityStatus: AvailabilityStatus;
  mrp: number | null;
  sellingPrice: number | null;
  stockQty: number | null;
  updatedAt: string;
}

export interface StoreMedicineDTO {
  id: string;
  medicineCode: string | null;
  brandName: string;
  genericName: string;
  manufacturer: string | null;
  dosageForm: string | null;
  strength: string | null;
  packSize: string | null;
  category: string | null;
  mrp: number | null;
  sellingPrice: number | null;
  stockQty: number;
  lowStockThreshold: number;
  isAvailable: boolean;
  isActive: boolean;
  requiresPrescription: boolean;
  batchNumber: string | null;
  expiryDate: string | null;
  rackLocation: string | null;
  availabilityStatus: AvailabilityStatus;
  updatedAt: string;
}

export interface AdminStoreDTO {
  id: string;
  name: string;
  slug: string;
  licenseNumber: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  openingHours: string | null;
  isActive: boolean;
  isPublicVisible: boolean;
  showPricesPublicly: boolean;
  showExactQtyPublicly: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    medicines: number;
    users: number;
    importBatches: number;
  };
  primaryAdmin?: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
    mustChangePassword: boolean;
    lastLoginAt: string | null;
  } | null;
}

export interface ImportBatchDTO {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  importMode: ImportMode;
  status: ImportStatus;
  totalRows: number;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  uploadedBy: {
    name: string;
    email: string;
  };
}
