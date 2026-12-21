import "server-only";
import ExcelJS from "exceljs";
import {
  TEMPLATE_EXCEL_COLUMNS,
  MAX_EXCEL_ROWS,
  getMaxExcelFileSizeMb,
} from "./import.schemas";
import { sanitizeSpreadsheetCell } from "@/lib/utils";

/**
 * Generates the downloadable 10-column medicine inventory Excel template (.xlsx):
 * MedicineName, GenericName, CompanyName, CategoryName, BatchNumber, ExpiryDate,
 * Quantity, MRP, SellingPrice, Description.
 */
export async function generateImportTemplateBuffer(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "MedVerify Platform";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Medicines", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = TEMPLATE_EXCEL_COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
  }));

  // Styled header row (teal for required, slate for optional)
  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell, colNumber) => {
    const spec = TEMPLATE_EXCEL_COLUMNS[colNumber - 1];
    cell.font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
      size: 11,
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: spec?.required ? "FF0F766E" : "FF334155" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FF0F172A" } },
    };
  });

  // Sample row 1
  const sampleRow1: Record<string, string | number> = {};
  for (const col of TEMPLATE_EXCEL_COLUMNS) {
    sampleRow1[col.key] = col.sample;
  }
  sheet.addRow(sampleRow1);

  // Sample row 2
  sheet.addRow({
    brandName: "Azithral 500",
    genericName: "Azithromycin",
    manufacturer: "Alembic Pharmaceuticals",
    category: "Antibiotics",
    batchNumber: "AZ-2026-44",
    expiryDate: "2027-11-30",
    stockQty: 25,
    mrp: 132.0,
    sellingPrice: 120.0,
    description: "Macrolide antibiotic tablets (prescription required)",
  });

  // Number & date formatting hints for rows 2..500
  const expiryCol = TEMPLATE_EXCEL_COLUMNS.findIndex((c) => c.key === "expiryDate") + 1;
  const qtyCol = TEMPLATE_EXCEL_COLUMNS.findIndex((c) => c.key === "stockQty") + 1;
  const mrpCol = TEMPLATE_EXCEL_COLUMNS.findIndex((c) => c.key === "mrp") + 1;
  const priceCol = TEMPLATE_EXCEL_COLUMNS.findIndex((c) => c.key === "sellingPrice") + 1;

  for (let r = 2; r <= 500; r++) {
    sheet.getCell(r, expiryCol).numFmt = "yyyy-mm-dd";
    sheet.getCell(r, qtyCol).numFmt = "0";
    sheet.getCell(r, mrpCol).numFmt = "0.00";
    sheet.getCell(r, priceCol).numFmt = "0.00";
  }

  // Instructions worksheet
  const help = workbook.addWorksheet("Instructions");
  help.columns = [
    { header: "Column Name", key: "header", width: 22 },
    { header: "Required", key: "required", width: 12 },
    { header: "Notes", key: "note", width: 48 },
    { header: "Example", key: "sample", width: 32 },
  ];
  help.getRow(1).font = { bold: true };
  for (const col of TEMPLATE_EXCEL_COLUMNS) {
    help.addRow({
      header: col.header,
      required: col.required ? "Yes" : "No",
      note: col.note,
      sample: String(col.sample),
    });
  }
  help.addRow({});
  help.addRow({
    header: "Upload Limits",
    note: `Maximum ${MAX_EXCEL_ROWS.toLocaleString()} rows / ${getMaxExcelFileSizeMb()} MB (.xlsx format only).`,
  });
  help.addRow({
    header: "Duplicate Handling",
    note: "Duplicates are detected by MedicineName + BatchNumber both inside the file and against your existing store inventory. You choose whether to skip or update existing records before committing.",
  });
  help.addRow({
    header: "Sample Rows",
    note: "Delete the 2 sample rows on the 'Medicines' tab before uploading your real store inventory.",
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function generateErrorReportBuffer(
  errors: Array<{
    rowNumber: number;
    errorCode: string;
    errorMessage: string;
    rawRowJson: string;
  }>
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Import Errors");
  sheet.columns = [
    { header: "Excel Row #", key: "rowNumber", width: 14 },
    { header: "Error Code", key: "errorCode", width: 24 },
    { header: "Error Message", key: "errorMessage", width: 52 },
    { header: "Original Row Data", key: "rawData", width: 65 },
  ];
  sheet.getRow(1).font = { bold: true };

  for (const err of errors) {
    sheet.addRow({
      rowNumber: err.rowNumber,
      errorCode: sanitizeSpreadsheetCell(err.errorCode),
      errorMessage: sanitizeSpreadsheetCell(err.errorMessage),
      rawData: sanitizeSpreadsheetCell(err.rawRowJson),
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function generateInventoryExportBuffer(
  medicines: Array<{
    brandName: string;
    genericName: string;
    manufacturer: string | null;
    category: string | null;
    batchNumber: string | null;
    expiryDate: string | null;
    stockQty: number;
    mrp: number | null;
    sellingPrice: number | null;
    description?: string | null;
  }>
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Medicines", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = TEMPLATE_EXCEL_COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
  }));

  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F766E" },
  };

  for (const med of medicines) {
    sheet.addRow({
      brandName: sanitizeSpreadsheetCell(med.brandName),
      genericName: sanitizeSpreadsheetCell(med.genericName),
      manufacturer: sanitizeSpreadsheetCell(med.manufacturer),
      category: sanitizeSpreadsheetCell(med.category),
      batchNumber: sanitizeSpreadsheetCell(med.batchNumber),
      expiryDate: med.expiryDate ? med.expiryDate.slice(0, 10) : "",
      stockQty: med.stockQty,
      mrp: med.mrp ?? "",
      sellingPrice: med.sellingPrice ?? "",
      description: sanitizeSpreadsheetCell(med.description ?? ""),
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
