import "server-only";
import ExcelJS from "exceljs";
import { AppError } from "@/lib/errors";
import { buildMedicineNormalizedKey } from "@/lib/validations/common";
import {
  EXCEL_COLUMNS,
  MAX_EXCEL_ROWS,
  getMaxExcelFileBytes,
  getMaxExcelFileSizeMb,
  type ParsedExcelRow,
  type ParsedExcelRowError,
} from "./import.schemas";

const XLSX_MAGIC = [0x50, 0x4b, 0x03, 0x04];

function hasXlsxMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  return XLSX_MAGIC.every((byte, idx) => buffer[idx] === byte);
}

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, "");
}

function unwrapCellValue(value: ExcelJS.CellValue): unknown {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("");
    }
    if ("result" in value) {
      return value.result ?? null;
    }
    if ("text" in value) {
      return value.text ?? null;
    }
  }
  return value;
}

function toTrimmedString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s.length > 0 ? s : null;
}

function parseOptionalNumber(value: unknown): { ok: true; value: number | null } | { ok: false } {
  if (value === null || value === undefined || value === "") {
    return { ok: true, value: null };
  }
  const num =
    typeof value === "number"
      ? value
      : Number(String(value).replace(/[₹$,\s]/g, "").trim());
  if (!Number.isFinite(num) || num < 0 || num > 9_999_999.99) {
    return { ok: false };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

function parseRequiredWholeNumber(value: unknown): { ok: true; value: number } | { ok: false } {
  if (value === null || value === undefined || value === "") return { ok: false };
  const num =
    typeof value === "number" ? value : Number(String(value).replace(/[,\s]/g, "").trim());
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0 || num > 1_000_000) {
    return { ok: false };
  }
  return { ok: true, value: num };
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (["yes", "y", "true", "1", "available", "in stock", "active"].includes(normalized)) {
    return true;
  }
  if (["no", "n", "false", "0", "unavailable", "out of stock", "inactive"].includes(normalized)) {
    return false;
  }
  return fallback;
}

function parseExpiryDate(value: unknown): { ok: true; value: string | null } | { ok: false } {
  if (value === null || value === undefined || value === "") {
    return { ok: true, value: null };
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return { ok: false };
    const yr = value.getUTCFullYear();
    if (yr < 2000 || yr > 2100) return { ok: false };
    return { ok: true, value: value.toISOString().slice(0, 10) };
  }
  const s = String(value).trim();
  if (!s) return { ok: true, value: null };

  // Handle Excel serial number dates
  if (/^\d{5}$/.test(s)) {
    const serial = Number(s);
    const utcMs = (serial - 25569) * 86400 * 1000;
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) {
      const yr = d.getUTCFullYear();
      if (yr >= 2000 && yr <= 2100) {
        return { ok: true, value: d.toISOString().slice(0, 10) };
      }
    }
    return { ok: false };
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY explicitly (common in India)
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 2000 && year <= 2100) {
      const d = new Date(Date.UTC(year, month - 1, day));
      if (d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day) {
        return { ok: true, value: d.toISOString().slice(0, 10) };
      }
    }
    return { ok: false };
  }

  // Handle YYYY-MM-DD strictly
  const ymd = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:T.*)?$/.exec(s);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 2000 && year <= 2100) {
      const d = new Date(Date.UTC(year, month - 1, day));
      if (d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day) {
        return { ok: true, value: d.toISOString().slice(0, 10) };
      }
    }
    return { ok: false };
  }

  return { ok: false };
}

export interface ExcelParseResult {
  totalRows: number;
  validRows: ParsedExcelRow[];
  errors: ParsedExcelRowError[];
  duplicateRowsInFile: number;
  detectedColumns: string[];
  missingRequiredColumns: string[];
}

export async function parseMedicineExcel(
  buffer: Buffer,
  fileName: string
): Promise<ExcelParseResult> {
  const maxBytes = getMaxExcelFileBytes();
  const maxMb = getMaxExcelFileSizeMb();

  if (!fileName.toLowerCase().endsWith(".xlsx")) {
    throw AppError.badRequest("Only .xlsx Excel files are supported. Please download our template.");
  }
  if (buffer.length > maxBytes) {
    throw AppError.tooLarge(`Excel file exceeds the ${maxMb} MB limit.`);
  }
  if (!hasXlsxMagicBytes(buffer)) {
    throw AppError.badRequest("Invalid Excel file format. File contents do not match .xlsx.");
  }

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
  } catch {
    throw AppError.badRequest(
      "Unable to read Excel workbook. Ensure the file is not corrupted or password-protected."
    );
  }

  const sheet =
    workbook.getWorksheet("Medicines") ??
    workbook.worksheets.find((ws) => ws.name.toLowerCase() !== "instructions") ??
    workbook.worksheets[0];

  if (!sheet || sheet.rowCount < 2) {
    throw AppError.badRequest(
      "The uploaded sheet has no data rows. Add at least one medicine row below the header."
    );
  }

  // Build normalized alias -> field key map
  const aliasToKey = new Map<string, string>();
  for (const col of EXCEL_COLUMNS) {
    aliasToKey.set(normalizeHeader(col.header), col.key);
    aliasToKey.set(normalizeHeader(col.key), col.key);
    for (const alias of col.aliases) {
      aliasToKey.set(normalizeHeader(alias), col.key);
    }
  }

  const headerRow = sheet.getRow(1);
  const columnMap = new Map<number, string>();
  const detectedColumns: string[] = [];

  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const rawHeader = toTrimmedString(unwrapCellValue(cell.value));
    if (!rawHeader) return;
    const matchedKey = aliasToKey.get(normalizeHeader(rawHeader));
    if (matchedKey && !Array.from(columnMap.values()).includes(matchedKey)) {
      columnMap.set(colNumber, matchedKey);
      detectedColumns.push(matchedKey);
    }
  });

  const requiredCols = EXCEL_COLUMNS.filter((c) => c.required);
  const missingRequiredColumns = requiredCols
    .filter((c) => !detectedColumns.includes(c.key))
    .map((c) => c.header);

  if (missingRequiredColumns.length > 0) {
    throw AppError.badRequest(
      `Missing required column(s): ${missingRequiredColumns.join(", ")}. Download the sample template for the expected format.`
    );
  }

  const validRows: ParsedExcelRow[] = [];
  const errors: ParsedExcelRowError[] = [];
  // Duplicate key within file includes BOTH medicine identity AND batch number so
  // multiple batches of the same medicine are preserved properly.
  const seenKeys = new Map<string, number>();
  let totalRows = 0;
  let duplicateRowsInFile = 0;

  for (let rowNum = 2; rowNum <= sheet.rowCount; rowNum++) {
    const row = sheet.getRow(rowNum);
    const raw: Record<string, unknown> = {};
    let hasAnyValue = false;

    for (const [colNumber, key] of columnMap.entries()) {
      const value = unwrapCellValue(row.getCell(colNumber).value);
      raw[key] = value;
      if (value !== null && value !== undefined && String(value).trim() !== "") {
        hasAnyValue = true;
      }
    }

    if (!hasAnyValue) continue;
    totalRows += 1;

    if (totalRows > MAX_EXCEL_ROWS) {
      throw AppError.tooLarge(
        `Maximum of ${MAX_EXCEL_ROWS.toLocaleString()} medicine rows per upload exceeded.`
      );
    }

    const brandName = toTrimmedString(raw.brandName);
    const genericName = toTrimmedString(raw.genericName);
    if (!brandName) {
      errors.push({
        rowNumber: rowNum,
        errorCode: "MISSING_MEDICINE_NAME",
        errorMessage: "MedicineName is required.",
        rawRow: raw,
      });
      continue;
    }
    if (!genericName) {
      errors.push({
        rowNumber: rowNum,
        errorCode: "MISSING_GENERIC_NAME",
        errorMessage: "GenericName is required.",
        rawRow: raw,
      });
      continue;
    }

    const stockParsed = parseRequiredWholeNumber(raw.stockQty);
    if (!stockParsed.ok) {
      errors.push({
        rowNumber: rowNum,
        errorCode: "INVALID_QUANTITY",
        errorMessage: "Quantity must be a whole number >= 0.",
        rawRow: raw,
      });
      continue;
    }

    const mrpParsed = parseOptionalNumber(raw.mrp);
    if (!mrpParsed.ok) {
      errors.push({
        rowNumber: rowNum,
        errorCode: "INVALID_MRP",
        errorMessage: "MRP must be a non-negative number.",
        rawRow: raw,
      });
      continue;
    }

    const priceParsed = parseOptionalNumber(raw.sellingPrice);
    if (!priceParsed.ok) {
      errors.push({
        rowNumber: rowNum,
        errorCode: "INVALID_SELLING_PRICE",
        errorMessage: "SellingPrice must be a non-negative number.",
        rawRow: raw,
      });
      continue;
    }

    // Do NOT silently clamp SellingPrice > MRP — reject as a row validation error
    if (
      mrpParsed.value !== null &&
      priceParsed.value !== null &&
      priceParsed.value > mrpParsed.value
    ) {
      errors.push({
        rowNumber: rowNum,
        errorCode: "SELLING_EXCEEDS_MRP",
        errorMessage: `SellingPrice (${priceParsed.value}) cannot exceed MRP (${mrpParsed.value}).`,
        rawRow: raw,
      });
      continue;
    }

    const expiryParsed = parseExpiryDate(raw.expiryDate);
    if (!expiryParsed.ok) {
      errors.push({
        rowNumber: rowNum,
        errorCode: "INVALID_EXPIRY_DATE",
        errorMessage: "ExpiryDate is invalid. Use YYYY-MM-DD (or DD/MM/YYYY) format.",
        rawRow: raw,
      });
      continue;
    }

    const thresholdParsed = parseOptionalNumber(raw.lowStockThreshold);
    const lowStockThreshold =
      thresholdParsed.ok && thresholdParsed.value !== null
        ? Math.floor(thresholdParsed.value)
        : 10;

    const medicineCode = toTrimmedString(raw.medicineCode)?.slice(0, 60) ?? null;
    const dosageForm = toTrimmedString(raw.dosageForm)?.slice(0, 60) ?? null;
    const strength = toTrimmedString(raw.strength)?.slice(0, 60) ?? null;
    const packSize = toTrimmedString(raw.packSize)?.slice(0, 60) ?? null;
    const batchNumber = toTrimmedString(raw.batchNumber)?.slice(0, 60) ?? null;
    const description = toTrimmedString(raw.description)?.slice(0, 500) ?? null;

    const normalizedKey = buildMedicineNormalizedKey({
      brandName,
      strength,
      dosageForm,
      packSize,
    });
    const batchNorm = (batchNumber ?? "").trim().toUpperCase();
    const dedupeKey = `${normalizedKey}::${batchNorm}`;

    const firstSeenRow = seenKeys.get(dedupeKey);
    if (firstSeenRow !== undefined) {
      duplicateRowsInFile += 1;
      errors.push({
        rowNumber: rowNum,
        errorCode: "DUPLICATE_IN_FILE",
        errorMessage: `Duplicate MedicineName + BatchNumber (already present on row ${firstSeenRow}). Remove or change the batch number.`,
        rawRow: raw,
      });
      continue;
    }
    seenKeys.set(dedupeKey, rowNum);

    const stockQty = stockParsed.value;
    const defaultAvailable = stockQty > 0;

    validRows.push({
      rowNumber: rowNum,
      normalizedKey,
      medicineCode,
      brandName: brandName.slice(0, 180),
      genericName: genericName.slice(0, 220),
      manufacturer: toTrimmedString(raw.manufacturer)?.slice(0, 150) ?? null,
      dosageForm,
      strength,
      packSize,
      category: toTrimmedString(raw.category)?.slice(0, 100) ?? null,
      mrp: mrpParsed.value,
      sellingPrice: priceParsed.value,
      stockQty,
      lowStockThreshold,
      isAvailable: stockQty === 0 ? false : parseBoolean(raw.isAvailable, defaultAvailable),
      requiresPrescription: parseBoolean(raw.requiresPrescription, false),
      batchNumber,
      expiryDate: expiryParsed.value,
      rackLocation: toTrimmedString(raw.rackLocation)?.slice(0, 60) ?? null,
      description,
    });
  }

  return {
    totalRows,
    validRows,
    errors,
    duplicateRowsInFile,
    detectedColumns,
    missingRequiredColumns,
  };
}
