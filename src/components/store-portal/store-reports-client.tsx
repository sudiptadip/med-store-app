"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  RefreshCw,
  AlertTriangle,
  CalendarClock,
  XCircle,
  Package,
} from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AvailabilityBadge } from "@/components/shared/availability-badge";
import {
  formatCurrency,
  formatDate,
  sanitizeSpreadsheetCell,
  type AvailabilityStatus,
} from "@/lib/utils";

interface ReportInventoryRow {
  StoreMedicineId: string;
  BrandName: string;
  GenericName: string;
  CompanyName: string | null;
  CategoryName: string | null;
  BatchNumber: string | null;
  ExpiryDate: string | null;
  Quantity: number;
  LowStockThreshold: number;
  MRP: number | null;
  SellingPrice: number | null;
  AvailabilityStatus: AvailabilityStatus;
}

interface DashboardStatsResponse {
  data: {
    stats: {
      TotalBatches: number;
      UniqueMedicines: number;
      InStockBatches: number;
      LowStockBatches: number;
      OutOfStockBatches: number;
      ExpiringIn90Days: number;
      ActiveStaffCount: number;
    };
  };
}

type ReportTab = "expiring" | "low_stock" | "out_of_stock";

function toCsvField(value: unknown): string {
  const safe = sanitizeSpreadsheetCell(value);
  return `"${safe.replace(/"/g, '""')}"`;
}

export function StoreReportsClient({
  storeId,
  storeSlug,
}: {
  storeId: string;
  storeSlug: string;
}) {
  const [tab, setTab] = React.useState<ReportTab>("expiring");

  const statsQuery = useQuery<DashboardStatsResponse>({
    queryKey: ["v1-store-dashboard", storeId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/dashboard/stores/${storeId}`);
      if (!res.ok) throw new Error("Failed to load stats");
      return res.json();
    },
  });

  const rowsQuery = useQuery<{ data: ReportInventoryRow[]; meta?: { total: number } }>({
    queryKey: ["v1-store-report-rows", storeId, tab],
    queryFn: async () => {
      const sp = new URLSearchParams({ page: "1", pageSize: "100" });
      if (tab === "expiring") {
        sp.set("expiry", "expiring_90");
        sp.set("sortBy", "expiryDate");
        sp.set("sortDir", "asc");
      } else if (tab === "low_stock") {
        sp.set("availability", "low_stock");
        sp.set("sortBy", "quantity");
        sp.set("sortDir", "asc");
      } else {
        sp.set("availability", "out_of_stock");
        sp.set("sortBy", "brandName");
        sp.set("sortDir", "asc");
      }
      const res = await fetch(`/api/v1/stores/${storeId}/inventory?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load report rows");
      return res.json();
    },
  });

  const rows = rowsQuery.data?.data ?? [];
  const stats = statsQuery.data?.data?.stats;

  function handleExportCsv() {
    if (rows.length === 0) {
      toast.error("No rows to export for this report.");
      return;
    }
    const headers = [
      "Medicine Name",
      "Generic Name",
      "Brand/Company",
      "Category",
      "Batch Number",
      "Expiry Date",
      "Quantity",
      "Low Stock Threshold",
      "MRP",
      "Selling Price",
      "Status",
    ];
    const lines = [
      headers.map(toCsvField).join(","),
      ...rows.map((r) =>
        [
          r.BrandName,
          r.GenericName,
          r.CompanyName ?? "",
          r.CategoryName ?? "",
          r.BatchNumber ?? "",
          r.ExpiryDate ? r.ExpiryDate.slice(0, 10) : "",
          r.Quantity,
          r.LowStockThreshold,
          r.MRP ?? "",
          r.SellingPrice ?? "",
          r.AvailabilityStatus,
        ]
          .map(toCsvField)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${storeSlug}-${tab}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV report downloaded.");
  }

  const tabs: Array<{ key: ReportTab; label: string; icon: React.ElementType }> = [
    { key: "expiring", label: "Expiring (90 days)", icon: CalendarClock },
    { key: "low_stock", label: "Low Stock", icon: AlertTriangle },
    { key: "out_of_stock", label: "Out of Stock", icon: XCircle },
  ];

  return (
    <div className="space-y-6">
      {/* Summary Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">Total Batches</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {stats ? Number(stats.TotalBatches ?? 0) : "â€”"}
              </p>
            </div>
            <Package className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">Expiring (90d)</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-orange-700">
                {stats ? Number(stats.ExpiringIn90Days ?? 0) : "â€”"}
              </p>
            </div>
            <CalendarClock className="h-5 w-5 text-orange-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">Low Stock</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700">
                {stats ? Number(stats.LowStockBatches ?? 0) : "â€”"}
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-muted-foreground">Out of Stock</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-rose-700">
                {stats ? Number(stats.OutOfStockBatches ?? 0) : "â€”"}
              </p>
            </div>
            <XCircle className="h-5 w-5 text-rose-600" />
          </CardContent>
        </Card>
      </div>

      {/* Tabbed Report Table */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Inventory Exception Reports</CardTitle>
            <CardDescription>
              Export up to 100 matching records to CSV for purchase planning and expiry audits.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                statsQuery.refetch();
                rowsQuery.refetch();
              }}
              disabled={rowsQuery.isFetching}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${rowsQuery.isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button size="sm" onClick={handleExportCsv} disabled={rows.length === 0}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </CardHeader>

        <div className="flex flex-wrap gap-2 border-y border-border bg-slate-50/70 px-6 py-2.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-card hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {rowsQuery.isLoading ? (
          <div className="space-y-2 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : rowsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600">Failed to load report data.</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No items match this report right now.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">MRP</TableHead>
                <TableHead className="text-right">Selling</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.StoreMedicineId}>
                  <TableCell>
                    <Link
                      href={`/store/inventory/${row.StoreMedicineId}`}
                      className="font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {row.BrandName}
                    </Link>
                    <p className="text-xs text-muted-foreground">{row.GenericName}</p>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {row.CategoryName || "â€”"}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{row.BatchNumber || "â€”"}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {row.ExpiryDate ? (
                      <Badge variant={tab === "expiring" ? "danger" : "secondary"}>
                        {formatDate(row.ExpiryDate)}
                      </Badge>
                    ) : (
                      "â€”"
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-medium">
                    {row.Quantity}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-xs">
                    {formatCurrency(row.MRP)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-xs">
                    {formatCurrency(row.SellingPrice)}
                  </TableCell>
                  <TableCell>
                    <AvailabilityBadge status={row.AvailabilityStatus} />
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
