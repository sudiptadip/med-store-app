import { z } from "zod";
import { IMPORT_MODES } from "@/types";

export const DEFAULT_MAX_EXCEL_FILE_MB = 10;

export function getMaxExcelFileSizeMb(): number {
  const raw = Number(process.env.EXCEL_MAX_FILE_SIZE_MB);
  if (!Number.isFinite(raw) || raw < 1) return DEFAULT_MAX_EXCEL_FILE_MB;
  return Math.min(Math.floor(raw), 50);
}

export function getMaxExcelFileBytes(): number {
  return getMaxExcelFileSizeMb() * 1024 * 1024;
}

export const MAX_EXCEL_FILE_BYTES = DEFAULT_MAX_EXCEL_FILE_MB * 1024 * 1024;
export const MAX_EXCEL_ROWS = 25_000;

export const importModeSchema = z.enum([IMPORT_MODES.UPSERT, IMPORT_MODES.REPLACE_STOCK]);

export const duplicateStrategySchema = z.enum([
  "SKIP_EXISTING",
  "UPDATE_EXISTING",
  "REPLACE_STOCK",
]);

export type DuplicateStrategy = z.infer<typeof duplicateStrategySchema>;

export interface ExcelColumnSpec {
  key: string;
  header: string;
  aliases: string[];
  required?: boolean;
  width: number;
  sample: string | number;
  note: string;
}

/**
 * Exact 10-column downloadable template matching the platform specification.
 */
export const TEMPLATE_EXCEL_COLUMNS: ExcelColumnSpec[] = [
  {
    key: "brandName",
    header: "MedicineName",
    aliases: ["medicinename", "brandname", "brand", "medicine", "name", "productname", "brand_name", "brand name", "medicine name"],
    required: true,
    width: 26,
    sample: "Dolo 650",
    note: "Required. Brand or product name of the medicine.",
  },
  {
    key: "genericName",
    header: "GenericName",
    aliases: ["genericname", "generic", "composition", "salt", "saltname", "molecule", "generic_name", "generic name"],
    required: true,
    width: 26,
    sample: "Paracetamol",
    note: "Required. Generic / salt composition name.",
  },
  {
    key: "manufacturer",
    header: "CompanyName",
    aliases: ["companyname", "company", "manufacturer", "brandowner", "mfg", "maker", "company name"],
    width: 24,
    sample: "Micro Labs",
    note: "Optional. Manufacturer or pharmaceutical company.",
  },
  {
    key: "category",
    header: "CategoryName",
    aliases: ["categoryname", "category", "group", "department", "therapeuticclass", "category name"],
    width: 20,
    sample: "Pain & Fever",
    note: "Optional. Therapeutic category.",
  },
  {
    key: "batchNumber",
    header: "BatchNumber",
    aliases: ["batchnumber", "batch", "batchno", "lot", "batch_number", "batch number"],
    width: 18,
    sample: "B26A102",
    note: "Optional. Store batch / lot identifier.",
  },
  {
    key: "expiryDate",
    header: "ExpiryDate",
    aliases: ["expirydate", "expiry", "expdate", "exp", "expiry_date", "expiry date"],
    width: 16,
    sample: "2028-06-30",
    note: "Optional. Format: YYYY-MM-DD.",
  },
  {
    key: "stockQty",
    header: "Quantity",
    aliases: ["quantity", "qty", "stockqty", "stock", "availableqty", "stock_qty", "stock quantity"],
    required: true,
    width: 13,
    sample: 120,
    note: "Required. Whole number >= 0.",
  },
  {
    key: "mrp",
    header: "MRP",
    aliases: ["mrp", "maxretailprice", "retailprice", "listprice"],
    width: 12,
    sample: 34.5,
    note: "Optional. Non-negative decimal.",
  },
  {
    key: "sellingPrice",
    header: "SellingPrice",
    aliases: ["sellingprice", "price", "saleprice", "rate", "selling_price", "selling price"],
    width: 14,
    sample: 31.0,
    note: "Optional. Must be <= MRP when both are set.",
  },
  {
    key: "description",
    header: "Description",
    aliases: ["description", "notes", "details", "desc", "remarks"],
    width: 34,
    sample: "Fever and mild-to-moderate pain relief tablets",
    note: "Optional. Short medicine description (max 500 chars).",
  },
];

/**
 * Extended column list accepted by the parser (includes all 10 template columns plus
 * optional legacy columns so previously exported spreadsheets still parse cleanly).
 */
export const EXCEL_COLUMNS: ExcelColumnSpec[] = [
  ...TEMPLATE_EXCEL_COLUMNS,
  {
    key: "medicineCode",
    header: "Medicine Code / SKU",
    aliases: ["medicinecode", "sku", "code", "itemcode", "productcode", "medicine_code"],
    width: 20,
    sample: "MED-0001",
    note: "Optional store SKU code.",
  },
  {
    key: "dosageForm",
    header: "Dosage Form",
    aliases: ["dosageform", "form", "type", "dosage_form"],
    width: 16,
    sample: "Tablet",
    note: "Optional dosage form.",
  },
  {
    key: "strength",
    header: "Strength",
    aliases: ["strength", "dose", "dosage", "power"],
    width: 14,
    sample: "650 mg",
    note: "Optional strength.",
  },
  {
    key: "packSize",
    header: "Pack Size",
    aliases: ["packsize", "pack", "unit", "packaging", "pack_size"],
    width: 18,
    sample: "Strip of 15",
    note: "Optional pack size.",
  },
  {
    key: "lowStockThreshold",
    header: "Low Stock Threshold",
    aliases: ["lowstockthreshold", "reorderlevel", "minstock", "threshold", "low_stock_threshold"],
    width: 18,
    sample: 15,
    note: "Defaults to 10.",
  },
  {
    key: "isAvailable",
    header: "Available",
    aliases: ["isavailable", "available", "instock", "status", "active"],
    width: 12,
    sample: "Yes",
    note: "Yes/No.",
  },
  {
    key: "requiresPrescription",
    header: "Prescription Required",
    aliases: ["requiresprescription", "rx", "prescription", "prescriptionrequired", "rxrequired"],
    width: 20,
    sample: "No",
    note: "Yes/No.",
  },
  {
    key: "rackLocation",
    header: "Rack Location",
    aliases: ["racklocation", "rack", "shelf", "location", "bin", "rack_location"],
    width: 16,
    sample: "A-12",
    note: "Optional rack location.",
  },
];

export interface ParsedExcelRow {
  rowNumber: number;
  normalizedKey: string;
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
  requiresPrescription: boolean;
  batchNumber: string | null;
  expiryDate: string | null;
  rackLocation: string | null;
  description: string | null;
}

export interface ParsedExcelRowError {
  rowNumber: number;
  errorCode: string;
  errorMessage: string;
  rawRow: Record<string, unknown>;
}
