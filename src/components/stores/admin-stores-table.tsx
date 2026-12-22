"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Building2, ExternalLink, Plus, Power, Copy, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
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
import { formatDate } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

interface V1StoreRow {
  StoreId: string;
  StoreName: string;
  OwnerName: string | null;
  Slug: string;
  GstNumber: string | null;
  Phone: string | null;
  Email: string | null;
  City: string | null;
  State: string | null;
  PostalCode: string | null;
  IsActive: boolean;
  IsPublicVisible: boolean;
  InventoryCount: number;
  StaffCount: number;
  CreatedAt: string;
}

export function AdminStoresTable() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [status, setStatus] = React.useState<"all" | "true" | "false">("all");
  const [sortBy, setSortBy] = React.useState("createdAt");
  const [page, setPage] = React.useState(1);
  const [toggleTarget, setToggleTarget] = React.useState<V1StoreRow | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<V1StoreRow | null>(null);
  const [mutating, setMutating] = React.useState(false);

  React.useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading, isError } = useQuery<{
    success: boolean;
    data: V1StoreRow[];
    meta: PaginationMeta;
  }>({
    queryKey: ["v1-admin-stores", debouncedQ, status, sortBy, page],
    queryFn: async () => {
      const sp = new URLSearchParams({
        page: String(page),
        pageSize: "10",
        sortBy,
        sortDir: sortBy === "storeName" ? "asc" : "desc",
      });
      if (debouncedQ) sp.set("q", debouncedQ);
      if (status !== "all") sp.set("isActive", status);
      const res = await fetch(`/api/v1/admin/stores?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load stores");
      return res.json();
    },
  });

  async function handleConfirmToggle() {
    if (!toggleTarget) return;
    setMutating(true);
    try {
      const res = await fetch(`/api/v1/stores/${toggleTarget.StoreId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !toggleTarget.IsActive }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to update status.");
      } else {
        toast.success(
          !toggleTarget.IsActive
            ? `${toggleTarget.StoreName} activated.`
            : `${toggleTarget.StoreName} deactivated and sessions revoked.`
        );
        queryClient.invalidateQueries({ queryKey: ["v1-admin-stores"] });
        queryClient.invalidateQueries({ queryKey: ["v1-super-admin-dashboard"] });
      }
    } finally {
      setMutating(false);
      setToggleTarget(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setMutating(true);
    try {
      const res = await fetch(`/api/v1/stores/${deleteTarget.StoreId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to delete store.");
      } else {
        toast.success(`${deleteTarget.StoreName} removed.`);
        queryClient.invalidateQueries({ queryKey: ["v1-admin-stores"] });
        queryClient.invalidateQueries({ queryKey: ["v1-super-admin-dashboard"] });
      }
    } finally {
      setMutating(false);
      setDeleteTarget(null);
    }
  }

  async function copyUrl(slug: string) {
    const url = `${window.location.origin}/store/${slug}`;
    await navigator.clipboard.writeText(url);
    toast.success(`Copied ${url}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by store name, slug, city, or license..."
            className="pl-9"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="w-36"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "all" | "true" | "false");
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="true">Active only</option>
            <option value="false">Inactive only</option>
          </Select>

          <Select
            className="w-40"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="createdAt">Newest first</option>
            <option value="storeName">Name (Aâ€“Z)</option>
            <option value="city">City</option>
            <option value="updatedAt">Recently updated</option>
          </Select>
        </div>
      </div>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-sm text-rose-600">
            Could not load medical stores from SQL Server.
          </div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState
            className="border-0 rounded-none"
            icon={<Building2 className="h-6 w-6" />}
            title="No medical stores found"
            description={
              debouncedQ || status !== "all"
                ? "Try clearing your search or status filter."
                : "Register your first medical store to create its login credentials and public URL."
            }
            action={
              <Link
                href="/admin/stores/new"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-teal-800"
              >
                <Plus className="h-4 w-4" />
                Register store
              </Link>
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Store &amp; Location</TableHead>
                  <TableHead>Owner / Contact</TableHead>
                  <TableHead>Public URL</TableHead>
                  <TableHead>Inventory / Staff</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((store) => (
                  <TableRow key={store.StoreId}>
                    <TableCell>
                      <Link
                        href={`/admin/stores/${store.StoreId}`}
                        className="font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {store.StoreName}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {[store.City, store.State, store.PostalCode].filter(Boolean).join(", ") ||
                          "Location unset"}
                      </p>
                      {store.GstNumber && (
                        <p className="font-mono text-[11px] text-slate-400">
                          GST: {store.GstNumber}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-foreground">{store.OwnerName || "â€”"}</p>
                      <p className="text-xs text-muted-foreground">
                        {store.Email || store.Phone || "â€”"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`/store/${store.Slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
                        >
                          /store/{store.Slug}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => copyUrl(store.Slug)}
                          className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                          title="Copy public store URL"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      <span className="font-semibold text-foreground">
                        {Number(store.InventoryCount ?? 0)}
                      </span>{" "}
                      items Â·{" "}
                      <span className="font-medium text-foreground">
                        {Number(store.StaffCount ?? 0)}
                      </span>{" "}
                      staff
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={store.IsActive ? "success" : "danger"}>
                          {store.IsActive ? "Active" : "Inactive"}
                        </Badge>
                        {!store.IsPublicVisible && <Badge variant="secondary">Hidden</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(store.CreatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setToggleTarget(store)}
                          title={store.IsActive ? "Deactivate store" : "Activate store"}
                        >
                          <Power
                            className={
                              store.IsActive
                                ? "h-4 w-4 text-amber-600"
                                : "h-4 w-4 text-emerald-600"
                            }
                          />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                          onClick={() => setDeleteTarget(store)}
                          title="Delete store"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Link
                          href={`/admin/stores/${store.StoreId}`}
                          className="inline-flex h-8 items-center justify-center rounded-md border border-input bg-card px-3 text-xs font-medium hover:bg-secondary"
                        >
                          Manage
                        </Link>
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
        open={Boolean(toggleTarget)}
        title={toggleTarget?.IsActive ? "Deactivate medical store?" : "Activate medical store?"}
        description={
          toggleTarget?.IsActive
            ? `Deactivating "${toggleTarget.StoreName}" immediately revokes active staff sessions and hides its public medicine page.`
            : `Activating "${toggleTarget?.StoreName}" restores store login access and public availability.`
        }
        confirmLabel={toggleTarget?.IsActive ? "Deactivate" : "Activate"}
        destructive={Boolean(toggleTarget?.IsActive)}
        isLoading={mutating}
        onConfirm={handleConfirmToggle}
        onClose={() => setToggleTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete medical store?"
        description={`"${deleteTarget?.StoreName ?? ""}" will be soft-deleted, deactivated, and hidden from all portals. Audit logs and inventory history are preserved.`}
        confirmLabel="Delete store"
        destructive
        isLoading={mutating}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
