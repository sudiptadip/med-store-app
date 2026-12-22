"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Factory, RefreshCw, Plus, Pencil, Trash2, X, Globe } from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

interface CompanyRow {
  CompanyId: string;
  CompanyName: string;
  Slug: string;
  ShortCode: string | null;
  Country: string | null;
  WebsiteUrl: string | null;
  StoreId: string | null;
  IsActive: boolean;
}

export function StoreCompaniesClient({
  storeId,
  canManage,
}: {
  storeId: string;
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CompanyRow | null>(null);
  const [companyName, setCompanyName] = React.useState("");
  const [shortCode, setShortCode] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [websiteUrl, setWebsiteUrl] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<CompanyRow | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const companiesQuery = useQuery<{ data: CompanyRow[] }>({
    queryKey: ["v1-medicine-companies", storeId],
    queryFn: async () => {
      const res = await fetch("/api/v1/medicine-companies");
      if (!res.ok) throw new Error("Failed to load companies");
      return res.json();
    },
  });

  const companies = React.useMemo(() => {
    const list = companiesQuery.data?.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (c) =>
        c.CompanyName.toLowerCase().includes(term) ||
        (c.ShortCode ?? "").toLowerCase().includes(term) ||
        (c.Country ?? "").toLowerCase().includes(term)
    );
  }, [companiesQuery.data, search]);

  function openCreate() {
    setEditing(null);
    setCompanyName("");
    setShortCode("");
    setCountry("India");
    setWebsiteUrl("");
    setModalOpen(true);
  }

  function openEdit(comp: CompanyRow) {
    setEditing(comp);
    setCompanyName(comp.CompanyName);
    setShortCode(comp.ShortCode ?? "");
    setCountry(comp.Country ?? "");
    setWebsiteUrl(comp.WebsiteUrl ?? "");
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!companyName.trim()) return;
    setSaving(true);
    try {
      const url = editing
        ? `/api/v1/medicine-companies/${editing.CompanyId}`
        : "/api/v1/medicine-companies";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: companyName.trim(),
          shortCode: shortCode.trim() || null,
          country: country.trim() || null,
          websiteUrl: websiteUrl.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save company.");
        return;
      }
      toast.success(
        editing ? "Company updated." : "Store company created (private to your store)."
      );
      setModalOpen(false);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["v1-medicine-companies"] }),
        qc.invalidateQueries({ queryKey: ["v1-medicine-companies", storeId] }),
      ]);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/medicine-companies/${deleteTarget.CompanyId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to delete company.");
        return;
      }
      toast.success("Company removed.");
      setDeleteTarget(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["v1-medicine-companies"] }),
        qc.invalidateQueries({ queryKey: ["v1-medicine-companies", storeId] }),
      ]);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter medicine companies..."
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => companiesQuery.refetch()}
            disabled={companiesQuery.isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${companiesQuery.isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {canManage && (
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Company
            </Button>
          )}
        </div>
      </div>

      {companiesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : companiesQuery.isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-rose-600">Failed to load medicine companies.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => companiesQuery.refetch()}>
            Retry
          </Button>
        </Card>
      ) : companies.length === 0 ? (
        <EmptyState
          icon={<Factory className="h-6 w-6" />}
          title="No companies found"
          description="Add a pharmaceutical manufacturer private to your store or clear your filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((comp) => {
            const isOwnStore =
              Boolean(comp.StoreId) && comp.StoreId!.toLowerCase() === storeId.toLowerCase();
            return (
              <Card key={comp.CompanyId} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-primary">
                      <Factory className="h-4 w-4" />
                    </div>
                    <Badge variant={isOwnStore ? "info" : "outline"} className="text-[10px]">
                      {isOwnStore ? "Store Only" : "Global"}
                    </Badge>
                  </div>
                  <CardTitle className="mt-3 text-base">{comp.CompanyName}</CardTitle>
                  <CardDescription>
                    {[comp.ShortCode, comp.Country].filter(Boolean).join(" Â· ") || `Slug: ${comp.Slug}`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  {comp.WebsiteUrl ? (
                    <a
                      href={comp.WebsiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline truncate max-w-[180px]"
                    >
                      <Globe className="h-3 w-3 shrink-0" />
                      Website
                    </a>
                  ) : (
                    <span className="text-muted-foreground">â€”</span>
                  )}

                  {canManage && isOwnStore ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(comp)}
                        className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                        title="Edit company"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(comp)}
                        className="rounded p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Delete company"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}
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
                  {editing ? "Edit Store Company" : "Add Store Company"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Companies you create are private and visible only to your store.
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
                <Label htmlFor="compName">Company / Manufacturer Name *</Label>
                <Input
                  id="compName"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Sun Pharma"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="compCode">Short Code</Label>
                  <Input
                    id="compCode"
                    value={shortCode}
                    onChange={(e) => setShortCode(e.target.value)}
                    placeholder="e.g. SUN"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="compCountry">Country</Label>
                  <Input
                    id="compCountry"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="India"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compUrl">Website URL (Optional)</Label>
                <Input
                  id="compUrl"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={saving}>
                  {editing ? "Save Changes" : "Create Company"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete store company?"
        description={`"${deleteTarget?.CompanyName ?? ""}" will be deactivated and hidden from your store.`}
        confirmLabel="Delete"
        destructive
        isLoading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
