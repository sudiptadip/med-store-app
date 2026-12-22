"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Package, Plus, Trash2, Pencil, Download, FileSpreadsheet } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { MEDICINE_CATEGORIES } from "@/modules/medicines/medicine.schemas";
import {
  deleteMedicineAction,
  toggleMedicineAvailabilityAction,
} from "@/modules/medicines/medicine.actions";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PaginatedResponse, StoreMedicineDTO } from "@/types";

export function InventoryTable() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [availability, setAvailability] = React.useState("all");
  const [sort, setSort] = React.useState("updated_desc");
  const [page, setPage] = React.useState(1);
  const [deleteTarget, setDeleteTarget] = React.useState<StoreMedicineDTO | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading, isError } = useQuery<PaginatedResponse<StoreMedicineDTO>>({
    queryKey: ["store-medicines", debouncedQ, category, availability, sort, page],
    queryFn: async () => {
      const sp = new URLSearchParams({
        availability,
        sort,
        page: String(page),
        pageSize: "20",
      });
      if (debouncedQ) sp.set("q", debouncedQ);
      if (category !== "all") sp.set("category", category);
      const res = await fetch(`/api/store/medicines?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load inventory");
      return res.json();
    },
  });

  async function handleToggle(med: StoreMedicineDTO, next: boolean) {
    if (next && med.stockQty === 0) {
      toast.warning("Increase stock quantity before marking this medicine available.");
      return;
    }
    const res = await toggleMedicineAvailabilityAction(med.id, next);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(res.message || "Availability updated.");
    queryClient.invalidateQueries({ queryKey: ["store-medicines"] });
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteMedicineAction(deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Medicine removed from inventory.");
    queryClient.invalidateQueries({ queryKey: ["store-medicines"] });
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search brand, generic salt, SKU, or manufacturer..."
            className="pl-9"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="w-40"
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All stock states</option>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </Select>

          <Select
            className="w-44"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All categories</option>
            {MEDICINE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <Select
            className="w-40"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="updated_desc">Recently updated</option>
            <option value="name_asc">Name (Aâ€“Z)</option>
            <option value="name_desc">Name (Zâ€“A)</option>
            <option value="stock_asc">Stock (Lowâ†’High)</option>
            <option value="stock_desc">Stock (Highâ†’Low)</option>
          </Select>

          <a
            href="/api/store/medicines/export"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-input bg-card px-3 text-sm font-medium hover:bg-secondary"
          >
            <Download className="h-4 w-4" />
            Export
          </a>
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-sm text-rose-600">
            Could not load inventory. Please refresh the page.
          </div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState
            className="border-0 rounded-none"
            icon={<Package className="h-6 w-6" />}
            title="No medicines found"
            description={
              debouncedQ || availability !== "all" || category !== "all"
                ? "Try adjusting your search or filters."
                : "Add medicines manually or upload an Excel file to populate your inventory."
            }
            action={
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
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Form / Pack</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Price (Sell / MRP)</TableHead>
                  <TableHead>Rack / Expiry</TableHead>
                  <TableHead>Live</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((med) => (
                  <TableRow key={med.id}>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-foreground">{med.brandName}</span>
                        {med.requiresPrescription && (
                          <Badge variant="info" className="px-1.5 py-0 text-[10px]">
                            Rx
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{med.genericName}</p>
                      {med.medicineCode && (
                        <p className="font-mono text-[11px] text-slate-400">
                          SKU: {med.medicineCode}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <p className="text-foreground">
                        {[med.dosageForm, med.strength].filter(Boolean).join(" Â· ") || "â€”"}
                      </p>
                      <p>{med.packSize || ""}</p>
                    </TableCell>
                    <TableCell className="tabular-nums font-semibold text-foreground">
                      {med.stockQty}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        / min {med.lowStockThreshold}
                      </span>
                    </TableCell>
                    <TableCell>
                      <AvailabilityBadge status={med.availabilityStatus} />
                    </TableCell>
                    <TableCell className="text-xs tabular-nums whitespace-nowrap">
                      <p className="font-medium text-foreground">
                        {formatCurrency(med.sellingPrice)}
                      </p>
                      {med.mrp !== null && (
                        <p className="text-muted-foreground">MRP {formatCurrency(med.mrp)}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      <p>{med.rackLocation ? `Rack ${med.rackLocation}` : "â€”"}</p>
                      <p>{med.expiryDate ? `Exp ${formatDate(med.expiryDate)}` : ""}</p>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={med.isAvailable}
                        onCheckedChange={(v) => handleToggle(med, v)}
                        aria-label={`Toggle availability for ${med.brandName}`}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/store/inventory/${med.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                          title="Edit medicine"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                          onClick={() => setDeleteTarget(med)}
                          title="Remove medicine"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="border-t border-border p-4">
              <Pagination meta={data.meta} onPageChange={setPage} />
            </div>
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove medicine?"
        description={`"${deleteTarget?.brandName ?? ""}" will be removed from your active inventory and hidden from customers.`}
        confirmLabel="Remove"
        destructive
        isLoading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
