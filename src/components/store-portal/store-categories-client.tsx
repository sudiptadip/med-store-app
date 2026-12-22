"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Tags, ArrowRight, RefreshCw, Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

interface CategoryRow {
  CategoryId: string;
  CategoryName: string;
  Slug: string;
  Description: string | null;
  StoreId: string | null;
  IsActive: boolean;
}

interface InventoryRow {
  StoreMedicineId: string;
  CategoryName: string | null;
  Quantity: number;
  IsAvailable: boolean;
}

export function StoreCategoriesClient({
  storeId,
  canManage,
}: {
  storeId: string;
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CategoryRow | null>(null);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const categoriesQuery = useQuery<{ data: CategoryRow[] }>({
    queryKey: ["v1-medicine-categories", storeId],
    queryFn: async () => {
      const res = await fetch("/api/v1/medicine-categories");
      if (!res.ok) throw new Error("Failed to load categories");
      return res.json();
    },
  });

  const inventoryQuery = useQuery<{ data: InventoryRow[]; meta?: { total: number } }>({
    queryKey: ["v1-store-inventory-cat-summary", storeId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/stores/${storeId}/inventory?page=1&pageSize=100`);
      if (!res.ok) throw new Error("Failed to load store inventory");
      return res.json();
    },
  });

  const countByCategory = React.useMemo(() => {
    const map = new Map<string, { total: number; inStock: number }>();
    for (const item of inventoryQuery.data?.data ?? []) {
      const key = item.CategoryName || "Uncategorized";
      const prev = map.get(key) ?? { total: 0, inStock: 0 };
      prev.total += 1;
      if (item.IsAvailable && item.Quantity > 0) prev.inStock += 1;
      map.set(key, prev);
    }
    return map;
  }, [inventoryQuery.data]);

  const categories = React.useMemo(() => {
    const list = categoriesQuery.data?.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (c) =>
        c.CategoryName.toLowerCase().includes(term) ||
        (c.Description ?? "").toLowerCase().includes(term)
    );
  }, [categoriesQuery.data, search]);

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setModalOpen(true);
  }

  function openEdit(cat: CategoryRow) {
    setEditing(cat);
    setName(cat.CategoryName);
    setDescription(cat.Description ?? "");
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const url = editing
        ? `/api/v1/medicine-categories/${editing.CategoryId}`
        : "/api/v1/medicine-categories";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryName: name.trim(),
          description: description.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save category.");
        return;
      }
      toast.success(editing ? "Category updated." : "Store category created (visible only to your store).");
      setModalOpen(false);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["v1-medicine-categories"] }),
        qc.invalidateQueries({ queryKey: ["v1-medicine-categories", storeId] }),
      ]);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/medicine-categories/${deleteTarget.CategoryId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to delete category.");
        return;
      }
      toast.success("Category removed.");
      setDeleteTarget(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["v1-medicine-categories"] }),
        qc.invalidateQueries({ queryKey: ["v1-medicine-categories", storeId] }),
      ]);
    } finally {
      setDeleting(false);
    }
  }

  const totalSampled = inventoryQuery.data?.meta?.total ?? 0;
  const isTruncated = totalSampled > 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter medicine categories..."
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              categoriesQuery.refetch();
              inventoryQuery.refetch();
            }}
            disabled={categoriesQuery.isFetching || inventoryQuery.isFetching}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                categoriesQuery.isFetching || inventoryQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            Refresh
          </Button>
          {canManage && (
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Category
            </Button>
          )}
        </div>
      </div>

      {isTruncated && (
        <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-800">
          Store item counts below reflect the most recent 100 inventory records out of{" "}
          {totalSampled}. Use the Medicine Inventory filter to inspect all records in a category.
        </p>
      )}

      {categoriesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : categoriesQuery.isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-rose-600">Failed to load medicine categories.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => categoriesQuery.refetch()}>
            Retry
          </Button>
        </Card>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-6 w-6" />}
          title="No categories found"
          description="Create a custom category private to your store or clear your search filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const counts = countByCategory.get(cat.CategoryName) ?? { total: 0, inStock: 0 };
            const isOwnStore =
              Boolean(cat.StoreId) && cat.StoreId!.toLowerCase() === storeId.toLowerCase();
            return (
              <Card key={cat.CategoryId} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-primary">
                      <Tags className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={isOwnStore ? "info" : "outline"} className="text-[10px]">
                        {isOwnStore ? "Store Only" : "Global"}
                      </Badge>
                      <Badge variant={counts.total > 0 ? "success" : "secondary"} className="tabular-nums">
                        {counts.total} batch{counts.total === 1 ? "" : "es"}
                      </Badge>
                    </div>
                  </div>
                  <CardTitle className="mt-3 text-base">{cat.CategoryName}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {cat.Description || `Slug: ${cat.Slug}`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="text-muted-foreground tabular-nums">
                    {counts.inStock} in stock
                  </span>
                  <div className="flex items-center gap-2">
                    {canManage && isOwnStore && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                          title="Edit category"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          className="rounded p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Delete category"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <Link
                      href="/store/inventory"
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      Inventory
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <Card className="w-full max-w-md shadow-xl">
            <div className="flex items-start justify-between border-b border-border p-5">
              <div>
                <h3 className="text-base font-semibold">
                  {editing ? "Edit Store Category" : "Add Store Category"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Categories you create are private and visible only to your store.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-secondary cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <Label htmlFor="catName">Category Name *</Label>
                <Input
                  id="catName"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Homeopathy, Baby Care"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="catDesc">Description (Optional)</Label>
                <Input
                  id="catDesc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short note about this category"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={saving}>
                  {editing ? "Save Changes" : "Create Category"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete store category?"
        description={`"${deleteTarget?.CategoryName ?? ""}" will be deactivated and hidden from your store's category list.`}
        confirmLabel="Delete"
        destructive
        isLoading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
