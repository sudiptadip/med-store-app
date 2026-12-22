"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  Search,
  Package,
  Plus,
  Pencil,
  Trash2,
  FileSpreadsheet,
  SlidersHorizontal,
  History,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AvailabilityBadge } from "@/components/shared/availability-badge";
import { formatCurrency, formatDate, formatDateTime, type AvailabilityStatus } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

interface InventoryRow {
  StoreMedicineId: string;
  MedicineId: string;
  StoreSku: string | null;
  BrandName: string;
  GenericName: string;
  CompanyName: string | null;
  CategoryName: string | null;
  DosageForm: string | null;
  Strength: string | null;
  PackSize: string | null;
  RequiresPrescription: boolean;
  BatchNumber: string | null;
  ExpiryDate: string | null;
  Quantity: number;
  LowStockThreshold: number;
  MRP: number | null;
  PTR: number | null;
  SellingPrice: number | null;
  IsAvailable: boolean;
  AvailabilityStatus: AvailabilityStatus;
  RackLocation: string | null;
}

function getExpiryTone(expiryDate: string | null): "expired" | "soon" | "ok" | null {
  if (!expiryDate) return null;
  const d = new Date(expiryDate);
  if (Number.isNaN(d.getTime())) return null;
  const diffDays = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return "expired";
  if (diffDays <= 90) return "soon";
  return "ok";
}

export function StoreInventoryClient({
  storeId,
  canUpdateStock,
  canDelete,
  canCreate,
}: {
  storeId: string;
  canUpdateStock: boolean;
  canDelete: boolean;
  canCreate: boolean;
}) {
  const qc = useQueryClient();
  const [searchInput, setSearchInput] = React.useState("");
  const [q, setQ] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("all");
  const [availability, setAvailability] = React.useState("all");
  const [expiry, setExpiry] = React.useState("all");
  const [sortBy, setSortBy] = React.useState("updatedAt");
  const [page, setPage] = React.useState(1);

  const [deleteTarget, setDeleteTarget] = React.useState<InventoryRow | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const [quickEdit, setQuickEdit] = React.useState<InventoryRow | null>(null);
  const [qeQty, setQeQty] = React.useState("0");
  const [qeMrp, setQeMrp] = React.useState("");
  const [qePtr, setQePtr] = React.useState("");
  const [qePrice, setQePrice] = React.useState("");
  const [qeSaving, setQeSaving] = React.useState(false);

  const [historyTarget, setHistoryTarget] = React.useState<InventoryRow | null>(null);

  const historyQuery = useQuery<{
    data: {
      item: { StoreMedicineId: string; BrandName: string; BatchNumber: string | null; Quantity: number };
      history: Array<{
        auditLogId: string;
        action: string;
        actorName: string;
        actorEmail: string | null;
        oldQuantity: number | null;
        newQuantity: number | null;
        quantityDelta: number | null;
        createdAt: string;
      }>;
    };
  }>({
    queryKey: ["v1-inventory-history", storeId, historyTarget?.StoreMedicineId],
    enabled: Boolean(historyTarget),
    staleTime: 15_000,
    queryFn: async () => {
      const res = await fetch(
        `/api/v1/stores/${storeId}/inventory/${historyTarget!.StoreMedicineId}/history`
      );
      if (!res.ok) throw new Error("Failed to load stock history");
      return res.json();
    },
  });

  React.useEffect(() => {
    const id = setTimeout(() => {
      setQ(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(id);
  }, [searchInput]);

  const categoriesQuery = useQuery<{
    data: Array<{ CategoryId: string; CategoryName: string }>;
  }>({
    queryKey: ["v1-medicine-categories"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const res = await fetch("/api/v1/medicine-categories");
      if (!res.ok) return { data: [] };
      return res.json();
    },
  });

  const inventoryQuery = useQuery<{
    data: InventoryRow[];
    meta: PaginationMeta;
  }>({
    queryKey: ["v1-store-inventory", storeId, q, categoryId, availability, expiry, sortBy, page],
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const sp = new URLSearchParams({
        availability,
        expiry,
        sortBy,
        sortDir: sortBy === "brandName" || sortBy === "expiryDate" ? "asc" : "desc",
        page: String(page),
        pageSize: "15",
      });
      if (q) sp.set("q", q);
      if (categoryId !== "all") sp.set("categoryId", categoryId);
      const res = await fetch(`/api/v1/stores/${storeId}/inventory?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load inventory");
      return res.json();
    },
  });

  async function handleToggleAvailable(row: InventoryRow, next: boolean) {
    if (!canUpdateStock) return;
    if (next && row.Quantity === 0) {
      toast.warning("Update stock quantity above 0 before marking available.");
      return;
    }
    const res = await fetch(`/api/v1/stores/${storeId}/inventory/${row.StoreMedicineId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: next }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(json?.error?.message || "Failed to update availability.");
      return;
    }
    toast.success(next ? "Marked available." : "Marked out of stock.");
    qc.invalidateQueries({ queryKey: ["v1-store-inventory", storeId] });
    qc.invalidateQueries({ queryKey: ["v1-store-dashboard", storeId] });
  }

  function openQuickEdit(row: InventoryRow) {
    setQuickEdit(row);
    setQeQty(String(row.Quantity));
    setQeMrp(row.MRP !== null ? String(row.MRP) : "");
    setQePtr(row.PTR !== null && row.PTR !== undefined ? String(row.PTR) : "");
    setQePrice(row.SellingPrice !== null ? String(row.SellingPrice) : "");
  }

  async function saveQuickEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!quickEdit) return;
    setQeSaving(true);
    try {
      const res = await fetch(`/api/v1/stores/${storeId}/inventory/${quickEdit.StoreMedicineId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quantity: Number(qeQty),
          mrp: qeMrp === "" ? null : Number(qeMrp),
          ptr: qePtr === "" ? null : Number(qePtr),
          sellingPrice: qePrice === "" ? null : Number(qePrice),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Could not update stock/price.");
        return;
      }
      toast.success(`Updated ${quickEdit.BrandName}.`);
      setQuickEdit(null);
      qc.invalidateQueries({ queryKey: ["v1-store-inventory", storeId] });
      qc.invalidateQueries({ queryKey: ["v1-store-dashboard", storeId] });
    } finally {
      setQeSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/stores/${storeId}/inventory/${deleteTarget.StoreMedicineId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to deactivate medicine.");
      } else {
        toast.success(`${deleteTarget.BrandName} removed from active inventory.`);
        qc.invalidateQueries({ queryKey: ["v1-store-inventory", storeId] });
        qc.invalidateQueries({ queryKey: ["v1-store-dashboard", storeId] });
      }
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search medicine, generic salt, company, batch, or SKU..."
            className="pl-9"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="w-40"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All categories</option>
            {(categoriesQuery.data?.data ?? []).map((c) => (
              <option key={c.CategoryId} value={c.CategoryId}>
                {c.CategoryName}
              </option>
            ))}
          </Select>

          <Select
            className="w-36"
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All availability</option>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </Select>

          <Select
            className="w-40"
            value={expiry}
            onChange={(e) => {
              setExpiry(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All expiry dates</option>
            <option value="expiring_30">Expiring in 30d</option>
            <option value="expiring_90">Expiring in 90d</option>
            <option value="expired">Expired</option>
          </Select>

          <Select
            className="w-40"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="updatedAt">Recently updated</option>
            <option value="brandName">Medicine (Aâ€“Z)</option>
            <option value="quantity">Quantity</option>
            <option value="sellingPrice">Selling Price</option>
            <option value="expiryDate">Expiry Date</option>
          </Select>
        </div>
      </div>

      {/* Inventory Table */}
      <Card className="overflow-hidden">
        {inventoryQuery.isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : inventoryQuery.isError ? (
          <div className="p-8 text-center text-sm text-rose-600">
            Could not load inventory from SQL Server.
          </div>
        ) : !inventoryQuery.data || inventoryQuery.data.data.length === 0 ? (
          <EmptyState
            className="border-0 rounded-none"
            icon={<Package className="h-6 w-6" />}
            title="No medicines found"
            description={
              q || categoryId !== "all" || availability !== "all" || expiry !== "all"
                ? "Try clearing your search or filters."
                : "Add your first medicine or upload an Excel file to stock your store."
            }
            action={
              canCreate ? (
                <div className="flex flex-wrap justify-center gap-2">
                  <Link
                    href="/store/inventory/new"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-teal-800"
                  >
                    <Plus className="h-4 w-4" />
                    Add medicine
                  </Link>
                  <Link
                    href="/store/imports"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Upload Excel
                  </Link>
                </div>
              ) : undefined
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Generic Name</TableHead>
                  <TableHead>Company / Category</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>MRP</TableHead>
                  <TableHead>PTR</TableHead>
                  <TableHead>PTC (Price)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryQuery.data.data.map((row) => {
                  const expTone = getExpiryTone(row.ExpiryDate);
                  return (
                    <TableRow key={row.StoreMedicineId}>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-foreground">{row.BrandName}</span>
                          {row.RequiresPrescription && (
                            <Badge variant="info" className="px-1.5 py-0 text-[10px]">Rx</Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {[row.Strength, row.DosageForm, row.PackSize].filter(Boolean).join(" Â· ")}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {row.GenericName}
                      </TableCell>
                      <TableCell className="text-xs">
                        <p className="text-foreground">{row.CompanyName || "â€”"}</p>
                        <p className="text-muted-foreground">{row.CategoryName || "Uncategorized"}</p>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {row.BatchNumber || "â€”"}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {row.ExpiryDate ? (
                          <div className="flex flex-col gap-1">
                            <span
                              className={
                                expTone === "expired"
                                  ? "font-semibold text-rose-600"
                                  : expTone === "soon"
                                    ? "font-medium text-amber-700"
                                    : "text-muted-foreground"
                              }
                            >
                              {formatDate(row.ExpiryDate)}
                            </span>
                            {expTone === "expired" && (
                              <Badge variant="danger" className="w-fit text-[10px]">
                                Expired
                              </Badge>
                            )}
                          </div>
                        ) : (
                          "â€”"
                        )}
                      </TableCell>
                      <TableCell className="tabular-nums font-semibold text-foreground">
                        {row.Quantity}
                      </TableCell>
                      <TableCell className="tabular-nums text-xs text-muted-foreground whitespace-nowrap">
                        {formatCurrency(row.MRP)}
                      </TableCell>
                      <TableCell className="tabular-nums text-xs text-muted-foreground whitespace-nowrap">
                        {formatCurrency(row.PTR)}
                      </TableCell>
                      <TableCell className="tabular-nums text-xs font-medium text-foreground whitespace-nowrap">
                        {formatCurrency(row.SellingPrice)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <AvailabilityBadge status={row.AvailabilityStatus} />
                          {canUpdateStock && (
                            <Switch
                              checked={row.IsAvailable}
                              onCheckedChange={(v) => handleToggleAvailable(row, v)}
                              aria-label={`Toggle availability for ${row.BrandName}`}
                            />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:bg-secondary hover:text-foreground"
                            onClick={() => setHistoryTarget(row)}
                            title="View stock update history"
                          >
                            <History className="h-4 w-4" />
                          </Button>
                          {canUpdateStock && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-primary hover:bg-teal-50"
                              onClick={() => openQuickEdit(row)}
                              title="Quick update quantity & price"
                            >
                              <SlidersHorizontal className="h-4 w-4" />
                            </Button>
                          )}
                          {canUpdateStock && (
                            <Link
                              href={`/store/inventory/${row.StoreMedicineId}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                              title="Edit full details"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                              onClick={() => setDeleteTarget(row)}
                              title="Deactivate medicine"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <div className="border-t border-border p-4">
              <Pagination meta={inventoryQuery.data.meta} onPageChange={setPage} />
            </div>
          </>
        )}
      </Card>

      {/* Quick Update Quantity & Price Modal */}
      {quickEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <Card className="w-full max-w-md shadow-xl">
            <div className="flex items-start justify-between border-b border-border p-5">
              <div>
                <h3 className="text-base font-semibold">Quick Update â€” {quickEdit.BrandName}</h3>
                <p className="text-xs text-muted-foreground">
                  Batch {quickEdit.BatchNumber || "â€”"} Â· {quickEdit.GenericName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickEdit(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-secondary cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveQuickEdit} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <Label htmlFor="qeQty">Available Quantity *</Label>
                <Input
                  id="qeQty"
                  type="number"
                  min={0}
                  value={qeQty}
                  onChange={(e) => setQeQty(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="qeMrp">MRP (â‚¹)</Label>
                  <Input
                    id="qeMrp"
                    type="number"
                    step="0.01"
                    min={0}
                    value={qeMrp}
                    onChange={(e) => setQeMrp(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qePtr">PTR (â‚¹)</Label>
                  <Input
                    id="qePtr"
                    type="number"
                    step="0.01"
                    min={0}
                    value={qePtr}
                    onChange={(e) => setQePtr(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qePrice">PTC / Price (â‚¹)</Label>
                  <Input
                    id="qePrice"
                    type="number"
                    step="0.01"
                    min={0}
                    value={qePrice}
                    onChange={(e) => setQePrice(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setQuickEdit(null)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={qeSaving}>
                  Save update
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Stock Update History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <Card className="w-full max-w-lg shadow-xl">
            <div className="flex items-start justify-between border-b border-border p-5">
              <div>
                <h3 className="text-base font-semibold">Stock History â€” {historyTarget.BrandName}</h3>
                <p className="text-xs text-muted-foreground">
                  Batch {historyTarget.BatchNumber || "â€”"} Â· Current qty {historyTarget.Quantity}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-secondary cursor-pointer"
                aria-label="Close history modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-5">
              {historyQuery.isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : historyQuery.isError ? (
                <p className="text-sm text-rose-600">Failed to load stock update history.</p>
              ) : (historyQuery.data?.data?.history ?? []).length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                  No audit history recorded for this batch yet.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {(historyQuery.data?.data?.history ?? []).map((entry) => (
                    <li key={entry.auditLogId} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          {entry.action}
                        </Badge>
                        <span className="text-muted-foreground">
                          {formatDateTime(entry.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-foreground">
                        By <strong>{entry.actorName}</strong>
                        {entry.oldQuantity !== null && entry.newQuantity !== null && (
                          <span className="ml-2 tabular-nums">
                            Qty: {entry.oldQuantity} â†’ <strong>{entry.newQuantity}</strong>{" "}
                            <span
                              className={
                                (entry.quantityDelta ?? 0) >= 0
                                  ? "text-emerald-700"
                                  : "text-rose-600"
                              }
                            >
                              ({(entry.quantityDelta ?? 0) >= 0 ? "+" : ""}
                              {entry.quantityDelta})
                            </span>
                          </span>
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Deactivate medicine?"
        description={`"${deleteTarget?.BrandName ?? ""}" (Batch ${deleteTarget?.BatchNumber || "â€”"}) will be removed from your active inventory and hidden from customers.`}
        confirmLabel="Deactivate"
        destructive
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
