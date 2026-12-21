"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  Ban,
  Pill,
  Package,
  FileSpreadsheet,
  ExternalLink,
  ArrowRight,
  Activity,
  RefreshCw,
} from "lucide-react";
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
import { formatDate, formatDateTime } from "@/lib/utils";

interface DashboardResponse {
  success: boolean;
  data: {
    stats: {
      TotalStores: number;
      ActiveStores: number;
      InactiveStores: number;
      ActiveUsers: number;
      CatalogMedicines: number;
      TotalInventoryBatches: number;
      TotalExcelUploads: number;
      AuditEventsLast7Days: number;
    };
    recentStores: Array<{
      StoreId: string;
      StoreName: string;
      OwnerName: string | null;
      Slug: string;
      City: string | null;
      State: string | null;
      IsActive: boolean;
      IsPublicVisible: boolean;
      InventoryCount: number;
      CreatedAt: string;
    }>;
    recentUploads: Array<{
      UploadId: string;
      FileName: string;
      Status: string;
      TotalRows: number;
      ErrorCount: number;
      CreatedAt: string;
      StoreName: string;
    }>;
  };
}

export function SuperAdminOverview() {
  const { data, isLoading, isError, refetch, isFetching } = useQuery<DashboardResponse>({
    queryKey: ["v1-super-admin-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/v1/dashboard/super-admin");
      if (!res.ok) throw new Error("Failed to load dashboard statistics");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-600">
          Unable to load live platform statistics from SQL Server.
        </p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
          Retry
        </Button>
      </Card>
    );
  }

  const { stats, recentStores, recentUploads } = data.data;
  const totalStores = Number(stats.TotalStores ?? 0);
  const activeStores = Number(stats.ActiveStores ?? 0);
  const inactiveStores = Number(stats.InactiveStores ?? 0);
  const activeRatio = totalStores > 0 ? Math.round((activeStores / totalStores) * 100) : 0;

  const kpis = [
    {
      label: "Total Stores",
      value: totalStores,
      sub: `${stats.ActiveUsers} active users`,
      icon: Building2,
      tone: "bg-teal-50 text-primary",
    },
    {
      label: "Active Stores",
      value: activeStores,
      sub: `${activeRatio}% operational`,
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Inactive Stores",
      value: inactiveStores,
      sub: "Suspended / disabled",
      icon: Ban,
      tone: "bg-rose-50 text-rose-700",
    },
    {
      label: "Registered Medicines",
      value: Number(stats.CatalogMedicines ?? 0),
      sub: "Master catalog items",
      icon: Pill,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "Inventory Records",
      value: Number(stats.TotalInventoryBatches ?? 0),
      sub: `${stats.TotalExcelUploads} Excel imports`,
      icon: Package,
      tone: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          Refresh live stats
        </Button>
      </div>

      {/* 5 Live KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="transition-shadow hover:shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {kpi.label}
                </CardTitle>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                  {kpi.value.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Store Health Bar + Activity Snapshot */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Store Status Distribution</CardTitle>
              <CardDescription>Live ratio of active vs inactive medical stores.</CardDescription>
            </div>
            <Badge variant="info">{activeRatio}% Active</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 flex">
              <div
                className="bg-emerald-500 transition-all duration-500"
                style={{ width: `${activeRatio}%` }}
              />
              <div
                className="bg-rose-400 transition-all duration-500"
                style={{ width: `${totalStores > 0 ? 100 - activeRatio : 0}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-6 text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Active: <strong className="text-foreground tabular-nums">{activeStores}</strong>
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                Inactive: <strong className="text-foreground tabular-nums">{inactiveStores}</strong>
              </span>
              <span className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                Audit events (7d):{" "}
                <strong className="text-foreground tabular-nums">
                  {Number(stats.AuditEventsLast7Days ?? 0)}
                </strong>
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common platform administration tasks.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <Link
              href="/admin/stores/new"
              className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium hover:bg-secondary"
            >
              Register medical store
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link
              href="/admin/users"
              className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium hover:bg-secondary"
            >
              Manage store users
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link
              href="/admin/reports"
              className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 text-sm font-medium hover:bg-secondary"
            >
              View inventory reports
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Recent Store Registrations */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Store Registrations</CardTitle>
            <CardDescription>Newest onboarded independent medical stores.</CardDescription>
          </div>
          <Link href="/admin/stores" className="text-sm font-medium text-primary hover:underline">
            View all stores
          </Link>
        </CardHeader>
        {recentStores.length === 0 ? (
          <CardContent className="pb-8 text-center text-sm text-muted-foreground">
            No medical stores registered yet.
          </CardContent>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Store</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Public URL</TableHead>
                <TableHead>Inventory</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Registered</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentStores.map((store) => (
                <TableRow key={store.StoreId}>
                  <TableCell>
                    <Link
                      href={`/admin/stores/${store.StoreId}`}
                      className="font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {store.StoreName}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {[store.City, store.State].filter(Boolean).join(", ") || "—"}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm">{store.OwnerName || "—"}</TableCell>
                  <TableCell>
                    <a
                      href={`/store/${store.Slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
                    >
                      /store/{store.Slug}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </TableCell>
                  <TableCell className="tabular-nums font-medium">
                    {Number(store.InventoryCount ?? 0)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={store.IsActive ? "success" : "danger"}>
                      {store.IsActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDate(store.CreatedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Recent Excel Uploads */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              Recent Excel Uploads
            </CardTitle>
            <CardDescription>Latest bulk inventory imports across all stores.</CardDescription>
          </div>
          <Link href="/admin/reports" className="text-sm font-medium text-primary hover:underline">
            Full reports
          </Link>
        </CardHeader>
        <CardContent>
          {recentUploads.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No uploads recorded yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {recentUploads.map((up) => (
                <div
                  key={up.UploadId}
                  className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{up.FileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {up.StoreName} · {up.TotalRows} rows · {up.ErrorCount} errors ·{" "}
                      {formatDateTime(up.CreatedAt)}
                    </p>
                  </div>
                  <Badge
                    variant={
                      up.Status === "COMPLETED"
                        ? "success"
                        : up.Status === "PARTIAL"
                          ? "warning"
                          : up.Status === "FAILED"
                            ? "danger"
                            : "info"
                    }
                  >
                    {up.Status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
