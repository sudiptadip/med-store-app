"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Package,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  CalendarClock,
  RefreshCw,
  Users,
  FileSpreadsheet,
  ExternalLink,
  Copy,
  QrCode,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

interface StoreDashboardResponse {
  data: {
    store: { storeId: string; storeName: string; storeSlug: string };
    stats: {
      TotalBatches: number;
      UniqueMedicines: number;
      InStockBatches: number;
      LowStockBatches: number;
      OutOfStockBatches: number;
      ExpiredBatches?: number;
      ExpiringIn90Days: number;
      ActiveStaffCount: number;
    };
    lowStockItems: Array<{
      StoreMedicineId: string;
      BrandName: string;
      GenericName: string;
      BatchNumber: string | null;
      Quantity: number;
      LowStockThreshold: number;
    }>;
    expiringSoonItems: Array<{
      StoreMedicineId: string;
      BrandName: string;
      BatchNumber: string | null;
      ExpiryDate: string;
      Quantity: number;
    }>;
    recentUpdates: Array<{
      StoreMedicineId: string;
      BrandName: string;
      GenericName: string;
      BatchNumber: string | null;
      Quantity: number;
      SellingPrice: number | null;
      IsAvailable: boolean;
      UpdatedAt: string;
      UpdatedByName: string | null;
    }>;
  };
}

export function StoreDashboardClient({
  storeId,
  storeName,
  storeSlug,
  canUploadExcel = false,
}: {
  storeId: string;
  storeName: string;
  storeSlug: string;
  canUploadExcel?: boolean;
}) {
  const [origin, setOrigin] = React.useState("");
  const [showQr, setShowQr] = React.useState(false);

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const { data, isLoading, isError, refetch, isFetching } = useQuery<StoreDashboardResponse>({
    queryKey: ["v1-store-dashboard", storeId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/dashboard/stores/${storeId}`);
      if (!res.ok) throw new Error("Failed to load store dashboard");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-56 rounded-xl" />
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-600">Unable to load dashboard stats for your store.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
          Retry
        </Button>
      </Card>
    );
  }

  const { stats, lowStockItems, expiringSoonItems, recentUpdates } = data.data;
  const publicUrl = `${origin || "https://yourdomain.com"}/store/${storeSlug}`;

  const cards = [
    {
      label: "Total Medicines",
      value: Number(stats.UniqueMedicines ?? 0),
      sub: `${Number(stats.TotalBatches ?? 0)} batch record(s)`,
      icon: Package,
      tone: "bg-teal-50 text-primary",
    },
    {
      label: "Available",
      value: Number(stats.InStockBatches ?? 0),
      sub: "In-stock batches",
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Out of Stock",
      value: Number(stats.OutOfStockBatches ?? 0),
      sub: "Need restock",
      icon: XCircle,
      tone: "bg-rose-50 text-rose-700",
    },
    {
      label: "Low Stock",
      value: Number(stats.LowStockBatches ?? 0),
      sub: "At or below threshold",
      icon: AlertTriangle,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Expiring (90d)",
      value: Number(stats.ExpiringIn90Days ?? 0),
      sub:
        Number(stats.ExpiredBatches ?? 0) > 0
          ? `${Number(stats.ExpiredBatches)} already expired`
          : "Review soon",
      icon: CalendarClock,
      tone: "bg-orange-50 text-orange-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Users className="h-3.5 w-3.5 text-primary" />
          <span>
            Active staff accounts: <strong className="text-foreground">{Number(stats.ActiveStaffCount ?? 0)}</strong>
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* 5 Live KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="hover:shadow-sm transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {card.label}
                </CardTitle>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                  {card.value.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{card.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Public Storefront Link + QR */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Public Store Availability URL</CardTitle>
            <CardDescription>
              Customers visiting this link can check live medicine availability at {storeName}.
            </CardDescription>
          </div>
          {canUploadExcel && (
            <Link
              href="/store/imports"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium hover:bg-secondary"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Bulk Excel Upload
            </Link>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 truncate rounded-lg border border-border bg-slate-50 px-3 py-2 text-xs font-mono">
              {publicUrl}
            </code>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(publicUrl);
                  toast.success("Public store link copied.");
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowQr((v) => !v)}>
                <QrCode className="h-3.5 w-3.5" />
                QR
              </Button>
              <a
                href={`/store/${storeSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-teal-800"
              >
                Open
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
          {showQr && (
            <div className="w-fit rounded-xl border border-border bg-white p-3">
              <QRCodeSVG value={publicUrl} size={140} level="M" includeMargin />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Low Stock + Expiring Alerts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Low Stock Medicines</CardTitle>
              <CardDescription>Items at or below reorder threshold.</CardDescription>
            </div>
            <Link href="/store/inventory" className="text-xs font-medium text-primary hover:underline">
              Manage
            </Link>
          </CardHeader>
          <CardContent>
            {lowStockItems.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No low-stock medicines right now.</p>
            ) : (
              <ul className="divide-y divide-border">
                {lowStockItems.map((item) => (
                  <li key={item.StoreMedicineId} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <Link
                        href={`/store/inventory/${item.StoreMedicineId}`}
                        className="truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {item.BrandName}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.GenericName} {item.BatchNumber ? `Â· Batch ${item.BatchNumber}` : ""}
                      </p>
                    </div>
                    <Badge variant="warning" className="tabular-nums">
                      {item.Quantity} left
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Expiring Soon (90 Days)</CardTitle>
              <CardDescription>Review batches approaching expiry.</CardDescription>
            </div>
            <Link href="/store/reports" className="text-xs font-medium text-primary hover:underline">
              Reports
            </Link>
          </CardHeader>
          <CardContent>
            {expiringSoonItems.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No batches expiring within 90 days.</p>
            ) : (
              <ul className="divide-y divide-border">
                {expiringSoonItems.map((item) => (
                  <li key={item.StoreMedicineId} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <Link
                        href={`/store/inventory/${item.StoreMedicineId}`}
                        className="truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {item.BrandName}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        Batch {item.BatchNumber || "â€”"} Â· Qty {item.Quantity}
                      </p>
                    </div>
                    <Badge variant="danger">{formatDate(item.ExpiryDate)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Inventory Updates */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Inventory Updates</CardTitle>
          <CardDescription>Latest stock or price changes inside {storeName}.</CardDescription>
        </CardHeader>
        <CardContent>
          {recentUpdates.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No inventory records yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {recentUpdates.map((row) => (
                <div
                  key={row.StoreMedicineId}
                  className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/store/inventory/${row.StoreMedicineId}`}
                      className="truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {row.BrandName}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {row.GenericName} {row.BatchNumber ? `Â· Batch ${row.BatchNumber}` : ""} Â· by{" "}
                      {row.UpdatedByName || "Store User"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="font-medium text-foreground">Qty {row.Quantity}</span>
                    <span className="text-muted-foreground">{formatCurrency(row.SellingPrice)}</span>
                    <span className="text-muted-foreground whitespace-nowrap">
                      {formatDateTime(row.UpdatedAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
