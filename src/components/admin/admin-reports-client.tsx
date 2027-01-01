"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, BarChart3, FileSpreadsheet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, sanitizeSpreadsheetCell } from "@/lib/utils";

interface ReportPayload {
  data: {
    storeInventory: Array<{
      StoreId: string;
      StoreName: string;
      Slug: string;
      City: string | null;
      IsActive: boolean;
      UniqueMedicines: number;
      TotalBatches: number;
      InStockBatches: number;
      LowStockBatches: number;
      OutOfStockBatches: number;
      ExpiringIn90Days: number;
      ActiveStaff: number;
    }>;
    categoryBreakdown: Array<{
      CategoryName: string;
      MedicineCount: number;
      StoreCount: number;
    }>;
    uploadSummary: Array<{
      UploadId: string;
      StoreName: string;
      UploadedByName: string;
      FileName: string;
      ImportMode: string;
      Status: string;
      TotalRows: number;
      InsertedCount: number;
      UpdatedCount: number;
      ErrorCount: number;
      CreatedAt: string;
    }>;
  };
}

export function AdminReportsClient() {
  const { data, isLoading, isError } = useQuery<ReportPayload>({
    queryKey: ["v1-admin-reports"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/reports");
      if (!res.ok) throw new Error("Failed to load reports");
      return res.json();
    },
  });

  function exportCsv() {
    const rows = data?.data.storeInventory ?? [];
    if (rows.length === 0) return;
    const headers = [
      "Store Name",
      "City",
      "Status",
      "Unique Medicines",
      "Total Batches",
      "In Stock",
      "Low Stock",
      "Out of Stock",
      "Expiring 90d",
      "Active Staff",
    ];
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          sanitizeSpreadsheetCell(r.StoreName),
          sanitizeSpreadsheetCell(r.City),
          r.IsActive ? "Active" : "Inactive",
          r.UniqueMedicines ?? 0,
          r.TotalBatches ?? 0,
          r.InStockBatches ?? 0,
          r.LowStockBatches ?? 0,
          r.OutOfStockBatches ?? 0,
          r.ExpiringIn90Days ?? 0,
          r.ActiveStaff ?? 0,
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "upgrade-pharma-store-inventory-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return <Skeleton className="h-96 w-full rounded-xl" />;
  }

  if (isError || !data?.data) {
    return <Card className="p-8 text-center text-sm text-rose-600">Failed to load platform reports.</Card>;
  }

  const { storeInventory, categoryBreakdown, uploadSummary } = data.data;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Store Inventory Summary
            </CardTitle>
            <CardDescription>Live cross-store stock health, expiry risk, and staff counts.</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Store</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Unique Meds</TableHead>
              <TableHead>Batches</TableHead>
              <TableHead>In Stock</TableHead>
              <TableHead>Low Stock</TableHead>
              <TableHead>Out of Stock</TableHead>
              <TableHead>Expiring (90d)</TableHead>
              <TableHead>Staff</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {storeInventory.map((r) => (
              <TableRow key={r.StoreId}>
                <TableCell>
                  <p className="font-medium text-foreground">{r.StoreName}</p>
                  <p className="text-xs text-muted-foreground">{r.City || "—"}</p>
                </TableCell>
                <TableCell>
                  <Badge variant={r.IsActive ? "success" : "danger"}>
                    {r.IsActive ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
                <TableCell className="tabular-nums">{Number(r.UniqueMedicines ?? 0)}</TableCell>
                <TableCell className="tabular-nums font-medium">{Number(r.TotalBatches ?? 0)}</TableCell>
                <TableCell className="tabular-nums text-emerald-700 font-medium">{Number(r.InStockBatches ?? 0)}</TableCell>
                <TableCell className="tabular-nums text-amber-700 font-medium">{Number(r.LowStockBatches ?? 0)}</TableCell>
                <TableCell className="tabular-nums text-rose-700 font-medium">{Number(r.OutOfStockBatches ?? 0)}</TableCell>
                <TableCell className="tabular-nums">{Number(r.ExpiringIn90Days ?? 0)}</TableCell>
                <TableCell className="tabular-nums">{Number(r.ActiveStaff ?? 0)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Catalog by Category</CardTitle>
            <CardDescription>Distribution of active master medicines.</CardDescription>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Medicines</TableHead>
                <TableHead>Stocked In Stores</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categoryBreakdown.map((c) => (
                <TableRow key={c.CategoryName}>
                  <TableCell className="font-medium">{c.CategoryName}</TableCell>
                  <TableCell className="tabular-nums">{Number(c.MedicineCount)}</TableCell>
                  <TableCell className="tabular-nums">{Number(c.StoreCount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              Recent Bulk Uploads
            </CardTitle>
            <CardDescription>Latest Excel imports across all pharmacies.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {uploadSummary.length === 0 ? (
              <p className="text-sm text-muted-foreground">No Excel uploads yet.</p>
            ) : (
              uploadSummary.map((u) => (
                <div key={u.UploadId} className="flex items-center justify-between gap-2 border-b border-border pb-2.5 last:border-0 last:pb-0 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{u.FileName}</p>
                    <p className="text-muted-foreground">
                      {u.StoreName} · by {u.UploadedByName} · {formatDateTime(u.CreatedAt)}
                    </p>
                  </div>
                  <Badge variant={u.Status === "COMPLETED" ? "success" : u.Status === "PARTIAL" ? "warning" : u.Status === "FAILED" ? "danger" : "info"}>
                    {u.Status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
