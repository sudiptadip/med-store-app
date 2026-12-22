"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Upload,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  X,
  ShieldAlert,
} from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { cn, formatCurrency, formatDateTime, formatFileSize } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

type DuplicateStrategy = "SKIP_EXISTING" | "UPDATE_EXISTING" | "REPLACE_STOCK";

interface PreviewRow {
  rowNumber: number;
  brandName: string;
  genericName: string;
  manufacturer: string | null;
  category: string | null;
  batchNumber: string | null;
  expiryDate: string | null;
  stockQty: number;
  mrp: number | null;
  sellingPrice: number | null;
  description: string | null;
  previewAction: "INSERT" | "UPDATE";
  existingQuantity: number | null;
  existingMrp: number | null;
  existingSellingPrice: number | null;
  existingExpiryDate: string | null;
  isExpired: boolean;
}

interface PreviewError {
  rowNumber: number;
  errorCode: string;
  errorMessage: string;
  medicineName: string | null;
  batchNumber: string | null;
}

interface PreviewResponse {
  uploadId: string;
  fileName: string;
  importMode: "UPSERT" | "REPLACE_STOCK";
  maxFileSizeMb: number;
  totalRows: number;
  validCount: number;
  insertCount: number;
  updateCount: number;
  errorCount: number;
  duplicateRowsInFile: number;
  detectedColumns: string[];
  sampleRows: PreviewRow[];
  sampleErrors: PreviewError[];
}

interface CommitSummary {
  UploadId: string;
  FileName: string;
  ImportMode: string;
  Status: string;
  TotalRows: number;
  InsertedCount: number;
  UpdatedCount: number;
  SkippedCount: number;
  ErrorCount: number;
  duplicateStrategy: DuplicateStrategy;
}

interface UploadHistoryRow {
  UploadId: string;
  FileName: string;
  FileSizeBytes: number;
  ImportMode: string;
  Status: string;
  TotalRows: number;
  InsertedCount: number;
  UpdatedCount: number;
  SkippedCount: number;
  ErrorCount: number;
  CreatedAt: string;
  UploadedByName: string;
}

const TEMPLATE_COLUMNS_DISPLAY = [
  { name: "MedicineName", required: true },
  { name: "GenericName", required: true },
  { name: "CompanyName", required: false },
  { name: "CategoryName", required: false },
  { name: "BatchNumber", required: false },
  { name: "ExpiryDate", required: false },
  { name: "Quantity", required: true },
  { name: "MRP", required: false },
  { name: "SellingPrice", required: false },
  { name: "Description", required: false },
];

function statusVariant(status: string): "success" | "warning" | "danger" | "info" | "secondary" {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "PARTIAL":
      return "warning";
    case "FAILED":
      return "danger";
    case "PREVIEW":
    case "PROCESSING":
      return "info";
    default:
      return "secondary";
  }
}

export function StoreExcelImportClient({
  storeId,
  maxFileSizeMb = 10,
}: {
  storeId: string;
  maxFileSizeMb?: number;
}) {
  const qc = useQueryClient();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [committing, setCommitting] = React.useState(false);

  const [preview, setPreview] = React.useState<PreviewResponse | null>(null);
  const [previewTab, setPreviewTab] = React.useState<"valid" | "invalid">("valid");
  const [duplicateStrategy, setDuplicateStrategy] =
    React.useState<DuplicateStrategy>("SKIP_EXISTING");

  const [lastSummary, setLastSummary] = React.useState<CommitSummary | null>(null);
  const [page, setPage] = React.useState(1);

  const historyQuery = useQuery<{
    data: UploadHistoryRow[];
    meta: PaginationMeta;
  }>({
    queryKey: ["v1-excel-uploads", storeId, page],
    queryFn: async () => {
      const res = await fetch(`/api/v1/stores/${storeId}/excel-import?page=${page}&pageSize=10`);
      if (!res.ok) throw new Error("Failed to load upload history");
      return res.json();
    },
  });

  function acceptFile(file: File | null) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      toast.error("Only .xlsx Excel files are supported. Please use the template.");
      return;
    }
    if (file.size === 0) {
      toast.error("The selected file is empty.");
      return;
    }
    const maxBytes = maxFileSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(`File exceeds the ${maxFileSizeMb} MB limit.`);
      return;
    }
    setSelectedFile(file);
    setPreview(null);
    setLastSummary(null);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    acceptFile(file);
  }

  async function handleValidateAndPreview() {
    if (!selectedFile) {
      toast.error("Select or drop an .xlsx file first.");
      return;
    }
    setUploading(true);
    setLastSummary(null);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("importMode", "UPSERT");
      const res = await fetch(`/api/v1/stores/${storeId}/excel-import`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to validate Excel file.");
        return;
      }
      const result = json.data as PreviewResponse;
      setPreview(result);
      setDuplicateStrategy("SKIP_EXISTING");
      setPreviewTab(result.validCount > 0 ? "valid" : "invalid");
      toast.success(
        `Validated ${result.totalRows} row(s): ${result.validCount} valid, ${result.errorCount} invalid.`
      );
      await qc.invalidateQueries({ queryKey: ["v1-excel-uploads", storeId] });
    } catch {
      toast.error("Network error while uploading Excel file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleCommitImport() {
    if (!preview) return;
    setCommitting(true);
    try {
      const res = await fetch(
        `/api/v1/stores/${storeId}/excel-import/${preview.uploadId}/commit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ duplicateStrategy }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to commit import.");
        return;
      }
      const summary = json.data as CommitSummary;
      setLastSummary(summary);
      setPreview(null);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success(
        `Import ${summary.Status}: ${summary.InsertedCount} inserted, ${summary.UpdatedCount} updated, ${summary.SkippedCount} skipped.`
      );
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["v1-excel-uploads", storeId] }),
        qc.invalidateQueries({ queryKey: ["v1-store-inventory", storeId] }),
        qc.invalidateQueries({ queryKey: ["v1-store-dashboard", storeId] }),
      ]);
    } catch {
      toast.error("Network error while committing import.");
    } finally {
      setCommitting(false);
    }
  }

  const expectedActionLabel = React.useMemo(() => {
    if (!preview) return "";
    if (duplicateStrategy === "SKIP_EXISTING") {
      return `Import ${preview.insertCount} New (Skip ${preview.updateCount} Existing)`;
    }
    if (duplicateStrategy === "UPDATE_EXISTING") {
      return `Import ${preview.insertCount} New & Update ${preview.updateCount} Existing`;
    }
    return `Replace Stock (${preview.validCount} Row(s))`;
  }, [preview, duplicateStrategy]);

  const canConfirm = Boolean(
    preview &&
      (duplicateStrategy === "SKIP_EXISTING"
        ? preview.insertCount > 0
        : preview.validCount > 0)
  );

  const uploads = historyQuery.data?.data ?? [];
  const pagination = historyQuery.data?.meta;

  return (
    <div className="space-y-6">
      {/* Step 1: Template + Drag & Drop Upload */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Step 1 â€” Download Template &amp; Upload (.xlsx)</CardTitle>
            <CardDescription>
              Fill in the 10-column Excel sheet, drop it below to validate every row, and preview
              before committing. Maximum file size: <strong>{maxFileSizeMb} MB</strong>.
            </CardDescription>
          </div>
          <a
            href={`/api/v1/stores/${storeId}/excel-import/template`}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
          >
            <Download className="h-4 w-4" />
            Download Template (.xlsx)
          </a>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* 10-column schema pills */}
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATE_COLUMNS_DISPLAY.map((col) => (
              <span
                key={col.name}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px]",
                  col.required
                    ? "border-teal-200 bg-teal-50 font-semibold text-teal-800"
                    : "border-border bg-slate-50 text-muted-foreground"
                )}
              >
                {col.name}
                {col.required && <span className="text-rose-600">*</span>}
              </span>
            ))}
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors cursor-pointer",
              isDragging
                ? "border-primary bg-teal-50/70"
                : selectedFile
                  ? "border-emerald-300 bg-emerald-50/30"
                  : "border-border bg-slate-50/50 hover:border-primary/50 hover:bg-slate-50"
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => acceptFile(e.target.files?.[0] ?? null)}
            />

            {selectedFile ? (
              <div className="space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <FileSpreadsheet className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-foreground">{selectedFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(selectedFile.size)} Â· Ready for validation
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                    setPreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Remove file
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-primary">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Drag &amp; drop your <code className="font-mono">.xlsx</code> file here, or click
                  to browse
                </p>
                <p className="text-xs text-muted-foreground">
                  Up to 25,000 rows Â· Max {maxFileSizeMb} MB Â· Validates required fields, dates,
                  MRP/SellingPrice, and duplicates
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={handleValidateAndPreview}
              isLoading={uploading}
              disabled={!selectedFile}
            >
              <Upload className="h-4 w-4" />
              Validate &amp; Preview
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Post-Import Summary */}
      {lastSummary && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                Import Summary â€” {lastSummary.FileName}
              </CardTitle>
              <CardDescription className="text-emerald-800/80">
                Strategy: {lastSummary.duplicateStrategy.replace(/_/g, " ")} Â· Status:{" "}
                <Badge variant={statusVariant(lastSummary.Status)}>{lastSummary.Status}</Badge>
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              {lastSummary.ErrorCount > 0 && (
                <a
                  href={`/api/v1/stores/${storeId}/excel-import/${lastSummary.UploadId}/errors`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rose-200 bg-card px-3 text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Error Report
                </a>
              )}
              <Link
                href={`/store/imports/${lastSummary.UploadId}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-teal-800"
              >
                View Batch Details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-lg border border-border bg-card p-3">
                <p className="text-xs text-muted-foreground">Total Rows</p>
                <p className="text-2xl font-bold tabular-nums">{lastSummary.TotalRows}</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-card p-3">
                <p className="text-xs text-emerald-700">Successful (Inserted)</p>
                <p className="text-2xl font-bold tabular-nums text-emerald-700">
                  {lastSummary.InsertedCount}
                </p>
              </div>
              <div className="rounded-lg border border-teal-200 bg-card p-3">
                <p className="text-xs text-teal-700">Updated</p>
                <p className="text-2xl font-bold tabular-nums text-teal-700">
                  {lastSummary.UpdatedCount}
                </p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-card p-3">
                <p className="text-xs text-amber-700">Skipped</p>
                <p className="text-2xl font-bold tabular-nums text-amber-700">
                  {lastSummary.SkippedCount}
                </p>
              </div>
              <div className="rounded-lg border border-rose-200 bg-card p-3">
                <p className="text-xs text-rose-700">Failed</p>
                <p className="text-2xl font-bold tabular-nums text-rose-700">
                  {lastSummary.ErrorCount}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Validation Preview & Explicit Duplicate Handling */}
      {preview && (
        <Card className="border-primary/30 bg-teal-50/15">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                Step 2 â€” Preview &amp; Confirm: {preview.fileName}
              </CardTitle>
              <CardDescription>
                Review valid and invalid rows below, choose how to handle existing store records,
                and confirm to save in chunked database transactions.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreview(null)}
                disabled={committing}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleCommitImport}
                isLoading={committing}
                disabled={!canConfirm}
              >
                <CheckCircle2 className="h-4 w-4" />
                {expectedActionLabel}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* 5 Preview Counts */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-lg border border-border bg-card p-3">
                <p className="text-xs text-muted-foreground">Total Rows</p>
                <p className="text-xl font-bold tabular-nums">{preview.totalRows}</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                <p className="text-xs text-emerald-700">New (Will Insert)</p>
                <p className="text-xl font-bold tabular-nums text-emerald-800">
                  {preview.insertCount}
                </p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                <p className="text-xs text-amber-700">Already in Store</p>
                <p className="text-xl font-bold tabular-nums text-amber-800">
                  {preview.updateCount}
                </p>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                <p className="text-xs text-rose-700">Invalid Rows</p>
                <p className="text-xl font-bold tabular-nums text-rose-800">
                  {preview.errorCount}
                </p>
              </div>
              <div className="rounded-lg border border-orange-200 bg-orange-50/60 p-3">
                <p className="text-xs text-orange-700">In-File Duplicates</p>
                <p className="text-xl font-bold tabular-nums text-orange-800">
                  {preview.duplicateRowsInFile}
                </p>
              </div>
            </div>

            {/* Explicit Duplicate Strategy Selector (never silently overwrite!) */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <ShieldAlert className="h-4 w-4 text-primary" />
                How should existing medicines &amp; batches be handled?
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                {(
                  [
                    {
                      value: "SKIP_EXISTING",
                      title: "Skip existing (Safe default)",
                      desc: `Insert ${preview.insertCount} new row(s) only. Leave ${preview.updateCount} existing record(s) untouched.`,
                    },
                    {
                      value: "UPDATE_EXISTING",
                      title: "Update existing records",
                      desc: `Insert ${preview.insertCount} new row(s) and overwrite stock, price, and expiry for ${preview.updateCount} matching batch(es).`,
                    },
                    {
                      value: "REPLACE_STOCK",
                      title: "Replace entire store stock",
                      desc: "Set all current store stock to 0 first, then apply every valid row from this file.",
                    },
                  ] as const
                ).map((opt) => {
                  const selected = duplicateStrategy === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition-colors",
                        selected
                          ? "border-primary bg-teal-50/60"
                          : "border-border hover:bg-slate-50"
                      )}
                    >
                      <input
                        type="radio"
                        name="duplicateStrategy"
                        value={opt.value}
                        checked={selected}
                        onChange={() => setDuplicateStrategy(opt.value)}
                        className="mt-0.5 accent-teal-700"
                      />
                      <div>
                        <p className="font-semibold text-foreground">{opt.title}</p>
                        <p className="mt-0.5 text-muted-foreground">{opt.desc}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Valid / Invalid Preview Tabs */}
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-slate-50/70 px-4 py-2.5">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTab("valid")}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      previewTab === "valid"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-card hover:text-foreground"
                    )}
                  >
                    Valid Rows ({preview.validCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("invalid")}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      previewTab === "invalid"
                        ? "bg-rose-600 text-white"
                        : "text-muted-foreground hover:bg-card hover:text-foreground"
                    )}
                  >
                    Invalid Rows ({preview.errorCount})
                  </button>
                </div>

                {preview.errorCount > 0 && (
                  <a
                    href={`/api/v1/stores/${storeId}/excel-import/${preview.uploadId}/errors`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Error Report (.xlsx)
                  </a>
                )}
              </div>

              {previewTab === "valid" ? (
                preview.sampleRows.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    No valid rows found in this file. Switch to Invalid Rows to inspect errors.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Row</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>MedicineName</TableHead>
                          <TableHead>GenericName</TableHead>
                          <TableHead>Company / Category</TableHead>
                          <TableHead>Batch</TableHead>
                          <TableHead>Expiry</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">MRP</TableHead>
                          <TableHead className="text-right">Selling</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {preview.sampleRows.map((row) => (
                          <TableRow key={row.rowNumber}>
                            <TableCell className="font-mono text-xs">{row.rowNumber}</TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <Badge
                                  variant={row.previewAction === "INSERT" ? "success" : "warning"}
                                  className="w-fit text-[10px]"
                                >
                                  {row.previewAction === "INSERT" ? "NEW" : "EXISTS"}
                                </Badge>
                                {row.isExpired && (
                                  <Badge variant="danger" className="w-fit text-[10px]">
                                    EXPIRED
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className="font-medium text-foreground">{row.brandName}</p>
                              {row.description && (
                                <p className="max-w-[200px] truncate text-[11px] text-muted-foreground">
                                  {row.description}
                                </p>
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {row.genericName}
                            </TableCell>
                            <TableCell className="text-xs">
                              <p>{row.manufacturer || "â€”"}</p>
                              <p className="text-muted-foreground">{row.category || "â€”"}</p>
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {row.batchNumber || "â€”"}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs">
                              {row.expiryDate || "â€”"}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-xs">
                              <span className="font-semibold">{row.stockQty}</span>
                              {row.previewAction === "UPDATE" && row.existingQuantity !== null && (
                                <p className="text-[10px] text-amber-700">
                                  was {row.existingQuantity}
                                </p>
                              )}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-xs">
                              {formatCurrency(row.mrp)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-xs">
                              <span>{formatCurrency(row.sellingPrice)}</span>
                              {row.previewAction === "UPDATE" &&
                                row.existingSellingPrice !== null && (
                                  <p className="text-[10px] text-amber-700">
                                    was {formatCurrency(row.existingSellingPrice)}
                                  </p>
                                )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {preview.validCount > preview.sampleRows.length && (
                      <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
                        Showing first {preview.sampleRows.length} of {preview.validCount} valid
                        rows. All {preview.validCount} valid rows will be processed on confirm.
                      </p>
                    )}
                  </div>
                )
              ) : preview.sampleErrors.length === 0 ? (
                <div className="p-6 text-center text-sm text-emerald-700">
                  Every row passed validation with zero errors.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Excel Row #</TableHead>
                        <TableHead>Error Code</TableHead>
                        <TableHead>Medicine / Batch</TableHead>
                        <TableHead>Reason</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.sampleErrors.map((err, idx) => (
                        <TableRow key={`${err.rowNumber}-${idx}`}>
                          <TableCell className="font-mono text-xs">{err.rowNumber}</TableCell>
                          <TableCell>
                            <Badge variant="danger" className="font-mono text-[10px]">
                              {err.errorCode}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {err.medicineName || "â€”"}
                            {err.batchNumber ? ` Â· ${err.batchNumber}` : ""}
                          </TableCell>
                          <TableCell className="text-sm text-foreground">
                            {err.errorMessage}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {preview.errorCount > preview.sampleErrors.length && (
                    <p className="flex items-center justify-between border-t border-border px-4 py-2 text-xs text-rose-700">
                      <span>
                        Showing first {preview.sampleErrors.length} of {preview.errorCount} errors.
                      </span>
                      <Link
                        href={`/store/imports/${preview.uploadId}`}
                        className="font-medium underline"
                      >
                        View all errors
                      </Link>
                    </p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload History */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Upload History</CardTitle>
            <CardDescription>
              Audit log of all Excel imports processed for this store.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => historyQuery.refetch()}
            disabled={historyQuery.isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${historyQuery.isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </CardHeader>

        {historyQuery.isLoading ? (
          <div className="space-y-2 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : uploads.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FileSpreadsheet className="h-6 w-6" />}
              title="No Excel uploads yet"
              description="Download the 10-column template and upload your first .xlsx sheet above."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File</TableHead>
                    <TableHead>Mode</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Inserted</TableHead>
                    <TableHead className="text-right">Updated</TableHead>
                    <TableHead className="text-right">Skipped</TableHead>
                    <TableHead className="text-right">Failed</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {uploads.map((up) => (
                    <TableRow key={up.UploadId}>
                      <TableCell>
                        <p className="font-medium text-foreground">{up.FileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(Number(up.FileSizeBytes || 0))} Â· {up.UploadedByName}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs">{up.ImportMode}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(up.Status)}>{up.Status}</Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{up.TotalRows}</TableCell>
                      <TableCell className="text-right tabular-nums text-emerald-700">
                        {up.InsertedCount}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-teal-700">
                        {up.UpdatedCount}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-amber-700">
                        {up.SkippedCount}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-rose-700">
                        {up.ErrorCount}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(up.CreatedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-3">
                          {up.ErrorCount > 0 && (
                            <a
                              href={`/api/v1/stores/${storeId}/excel-import/${up.UploadId}/errors`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                              title="Download error report"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Errors
                            </a>
                          )}
                          <Link
                            href={`/store/imports/${up.UploadId}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            View
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {pagination && pagination.totalPages > 1 && (
              <div className="border-t border-border p-4">
                <Pagination meta={pagination} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
