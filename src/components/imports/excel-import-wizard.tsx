"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
} from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatFileSize } from "@/lib/utils";
import type { ImportBatchDTO, ImportMode } from "@/types";
import type { ParsedExcelRow } from "@/modules/imports/import.schemas";

interface PreviewPayload {
  batchId: string;
  fileName: string;
  importMode: ImportMode;
  totalRows: number;
  validCount: number;
  errorCount: number;
  duplicateRowsInFile: number;
  detectedColumns: string[];
  sampleRows: ParsedExcelRow[];
  sampleErrors: Array<{ rowNumber: number; errorCode: string; errorMessage: string }>;
}

interface CommitResult {
  batchId: string;
  status: string;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
}

export function ExcelImportWizard() {
  const queryClient = useQueryClient();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [importMode, setImportMode] = React.useState<ImportMode>("UPSERT");
  const [uploading, setUploading] = React.useState(false);
  const [committing, setCommitting] = React.useState(false);
  const [preview, setPreview] = React.useState<PreviewPayload | null>(null);
  const [commitResult, setCommitResult] = React.useState<CommitResult | null>(null);

  const historyQuery = useQuery<{ data: ImportBatchDTO[] }>({
    queryKey: ["store-imports"],
    queryFn: async () => {
      const res = await fetch("/api/store/imports");
      if (!res.ok) throw new Error("Failed to load import history");
      return res.json();
    },
  });

  async function handleValidateUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select an .xlsx Excel file first.");
      return;
    }

    setUploading(true);
    setCommitResult(null);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("importMode", importMode);

      const res = await fetch("/api/store/imports", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to parse Excel file.");
        return;
      }

      setPreview(json.data);
      toast.success(
        `Validated ${json.data.validCount} ready rows (${json.data.errorCount} errors).`
      );
      queryClient.invalidateQueries({ queryKey: ["store-imports"] });
    } catch {
      toast.error("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function handleCommit() {
    if (!preview) return;
    setCommitting(true);
    try {
      const res = await fetch(`/api/store/imports/${preview.batchId}/commit`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to commit import.");
        return;
      }

      setCommitResult(json.data);
      setPreview(null);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success("Inventory updated from Excel!");
      queryClient.invalidateQueries({ queryKey: ["store-imports"] });
      queryClient.invalidateQueries({ queryKey: ["store-medicines"] });
    } catch {
      toast.error("Import commit failed.");
    } finally {
      setCommitting(false);
    }
  }

  function statusBadge(status: string) {
    if (status === "COMPLETED") return <Badge variant="success">Completed</Badge>;
    if (status === "PARTIAL") return <Badge variant="warning">Partial</Badge>;
    if (status === "FAILED") return <Badge variant="danger">Failed</Badge>;
    if (status === "PREVIEW") return <Badge variant="info">Pending Commit</Badge>;
    return <Badge variant="secondary">{status}</Badge>;
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Upload Form */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Step 1 â€” Upload &amp; Validate Excel File</CardTitle>
            <CardDescription>
              Upload a `.xlsx` file (max 10 MB / 25,000 rows). We validate every row before updating
              your live inventory.
            </CardDescription>
          </div>
          <a
            href="/api/store/imports/template"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-input bg-card px-3.5 text-sm font-medium hover:bg-secondary"
          >
            <Download className="h-4 w-4" />
            Download Template
          </a>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleValidateUpload} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="excel-file">Excel Workbook (.xlsx)</Label>
                <input
                  ref={fileInputRef}
                  id="excel-file"
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setSelectedFile(file);
                    setPreview(null);
                    setCommitResult(null);
                  }}
                  className="block w-full cursor-pointer rounded-lg border border-dashed border-input bg-slate-50 px-3 py-3 text-sm text-foreground file:mr-4 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary-foreground hover:bg-slate-100"
                />
                {selectedFile && (
                  <p className="text-xs text-muted-foreground">
                    Selected: <span className="font-medium text-foreground">{selectedFile.name}</span>{" "}
                    ({formatFileSize(selectedFile.size)})
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="import-mode">Import Mode</Label>
                <Select
                  id="import-mode"
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value as ImportMode)}
                >
                  <option value="UPSERT">Upsert (add new &amp; update existing)</option>
                  <option value="REPLACE_STOCK">Replace Stock (zero out missing items)</option>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  {importMode === "UPSERT"
                    ? "Keeps medicines not listed in this sheet untouched."
                    : "Marks existing medicines absent from this sheet as Out of Stock."}
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" isLoading={uploading} disabled={!selectedFile}>
                <Upload className="h-4 w-4" />
                Validate &amp; Preview
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Step 2: Preview & Confirm */}
      {preview && (
        <Card className="border-teal-200 bg-teal-50/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileSpreadsheet className="h-5 w-5 text-primary" />
              Step 2 â€” Preview &amp; Confirm Commit
            </CardTitle>
            <CardDescription>
              Review the validation summary for <span className="font-medium">{preview.fileName}</span>{" "}
              ({preview.importMode === "UPSERT" ? "Upsert mode" : "Replace Stock mode"}).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-border bg-white p-3">
                <p className="text-xs text-muted-foreground">Total Rows</p>
                <p className="text-2xl font-bold tabular-nums">{preview.totalRows}</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                <p className="text-xs text-emerald-700">Valid Ready Rows</p>
                <p className="text-2xl font-bold tabular-nums text-emerald-800">
                  {preview.validCount}
                </p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                <p className="text-xs text-amber-800">Duplicates Collapsed</p>
                <p className="text-2xl font-bold tabular-nums text-amber-900">
                  {preview.duplicateRowsInFile}
                </p>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                <p className="text-xs text-rose-700">Rows With Errors</p>
                <p className="text-2xl font-bold tabular-nums text-rose-800">
                  {preview.errorCount}
                </p>
              </div>
            </div>

            {preview.sampleErrors.length > 0 && (
              <div className="rounded-lg border border-rose-200 bg-white p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-sm font-medium text-rose-700">
                    <AlertTriangle className="h-4 w-4" />
                    Validation Issues (showing first {preview.sampleErrors.length})
                  </p>
                  <a
                    href={`/api/store/imports/${preview.batchId}/errors`}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Download full error report
                  </a>
                </div>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {preview.sampleErrors.map((err) => (
                    <li key={`${err.rowNumber}-${err.errorCode}`}>
                      <span className="font-mono font-semibold text-foreground">
                        Row {err.rowNumber}:
                      </span>{" "}
                      {err.errorMessage}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {preview.sampleRows.length > 0 && (
              <div className="rounded-lg border border-border bg-white overflow-hidden">
                <div className="border-b border-border bg-slate-50 px-4 py-2 text-xs font-medium text-muted-foreground">
                  Sample of valid rows (first {preview.sampleRows.length})
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Row</TableHead>
                      <TableHead>Brand Name</TableHead>
                      <TableHead>Generic Name</TableHead>
                      <TableHead>Strength / Form</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.sampleRows.map((r) => (
                      <TableRow key={`${r.rowNumber}-${r.normalizedKey}`}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {r.rowNumber}
                        </TableCell>
                        <TableCell className="font-medium">{r.brandName}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {r.genericName}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {[r.strength, r.dosageForm].filter(Boolean).join(" Â· ") || "â€”"}
                        </TableCell>
                        <TableCell className="tabular-nums font-medium">{r.stockQty}</TableCell>
                        <TableCell className="tabular-nums text-xs">
                          {r.sellingPrice ?? r.mrp ?? "â€”"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setPreview(null)}
                disabled={committing}
              >
                Cancel preview
              </Button>
              <Button
                onClick={handleCommit}
                isLoading={committing}
                disabled={preview.validCount === 0}
              >
                <CheckCircle2 className="h-4 w-4" />
                Commit {preview.validCount} valid rows
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Commit Result Banner */}
      {commitResult && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              {commitResult.status === "FAILED" ? (
                <XCircle className="mt-0.5 h-5 w-5 text-rose-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
              )}
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Import finished ({commitResult.status})
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Inserted: <strong>{commitResult.insertedCount}</strong> Â· Updated:{" "}
                  <strong>{commitResult.updatedCount}</strong> Â· Errors:{" "}
                  <strong>{commitResult.errorCount}</strong>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {commitResult.errorCount > 0 && (
                <a
                  href={`/api/store/imports/${commitResult.batchId}/errors`}
                  className="inline-flex h-8 items-center rounded-md border border-input bg-white px-3 text-xs font-medium hover:bg-secondary"
                >
                  Download errors
                </a>
              )}
              <Link
                href="/store/inventory"
                className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-teal-800"
              >
                View inventory
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import History */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Import History</CardTitle>
          <CardDescription>Audit log of previous Excel uploads for your store.</CardDescription>
        </CardHeader>
        {!historyQuery.data || historyQuery.data.data.length === 0 ? (
          <CardContent className="pb-8 text-center text-sm text-muted-foreground">
            No Excel imports yet. Download the template above to upload your first catalog.
          </CardContent>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rows (Ins / Upd / Err)</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {historyQuery.data.data.map((batch) => (
                <TableRow key={batch.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">{batch.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(batch.fileSizeBytes)} Â· {batch.uploadedBy.name}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs">{batch.importMode}</TableCell>
                  <TableCell>{statusBadge(batch.status)}</TableCell>
                  <TableCell className="text-xs tabular-nums">
                    <span className="text-emerald-700 font-medium">{batch.insertedCount}</span> /{" "}
                    <span className="text-teal-700 font-medium">{batch.updatedCount}</span> /{" "}
                    <span className={batch.errorCount > 0 ? "text-rose-600 font-medium" : "text-muted-foreground"}>
                      {batch.errorCount}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateTime(batch.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/store/imports/${batch.id}`}
                      className="inline-flex h-8 items-center rounded-md border border-input bg-card px-2.5 text-xs font-medium hover:bg-secondary"
                    >
                      View
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
