"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  Search,
  Pill,
  Building2,
  Tags,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  PublicAvailabilityStatus,
  PublicMedicineItem,
  PublicStoreProfile,
} from "@/modules/public-store/public-store-v1.service";

interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const STATUS_META: Record<
  PublicAvailabilityStatus,
  {
    label: string;
    className: string;
    icon: React.ElementType;
  }
> = {
  IN_STOCK: {
    label: "In Stock",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: CheckCircle2,
  },
  LIMITED_STOCK: {
    label: "Limited Stock",
    className: "border-amber-200 bg-amber-50 text-amber-800",
    icon: AlertTriangle,
  },
  OUT_OF_STOCK: {
    label: "Out of Stock",
    className: "border-rose-200 bg-rose-50 text-rose-800",
    icon: XCircle,
  },
  UNKNOWN: {
    label: "Availability Unknown",
    className: "border-slate-200 bg-slate-100 text-slate-700",
    icon: HelpCircle,
  },
};

function buildPageHref(
  slug: string,
  state: {
    q: string;
    category: string;
    inStockOnly: boolean;
    sortBy: string;
    sortDir: string;
    page: number;
  }
) {
  const sp = new URLSearchParams();
  if (state.q.trim()) sp.set("q", state.q.trim());
  if (state.category && state.category !== "all") sp.set("category", state.category);
  if (state.inStockOnly) sp.set("inStockOnly", "true");
  if (state.sortBy !== "brandName" || state.sortDir !== "asc") {
    sp.set("sortBy", state.sortBy);
    sp.set("sortDir", state.sortDir);
  }
  if (state.page > 1) sp.set("page", String(state.page));
  const qs = sp.toString();
  return qs ? `/store/${encodeURIComponent(slug)}?${qs}` : `/store/${encodeURIComponent(slug)}`;
}

export function PublicStoreClient({
  store,
  initialItems,
  initialMeta,
  initialFilters,
}: {
  store: PublicStoreProfile;
  initialItems: PublicMedicineItem[];
  initialMeta: PaginationMeta;
  initialFilters: {
    q: string;
    category: string;
    inStockOnly: boolean;
    sortBy: "brandName" | "sellingPrice";
    sortDir: "asc" | "desc";
    page: number;
  };
}) {
  const router = useRouter();
  const [searchInput, setSearchInput] = React.useState(initialFilters.q);
  const [q, setQ] = React.useState(initialFilters.q);
  const [category, setCategory] = React.useState(initialFilters.category || "all");
  const [inStockOnly, setInStockOnly] = React.useState(initialFilters.inStockOnly);
  const [sortBy, setSortBy] = React.useState<"brandName" | "sellingPrice">(
    initialFilters.sortBy
  );
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">(initialFilters.sortDir);
  const [page, setPage] = React.useState(initialFilters.page);
  const pageSize = initialMeta.pageSize || 12;
  const isInitialFilterState =
    q === initialFilters.q &&
    category === (initialFilters.category || "all") &&
    inStockOnly === initialFilters.inStockOnly &&
    sortBy === initialFilters.sortBy &&
    sortDir === initialFilters.sortDir &&
    page === initialFilters.page;

  const isFirstRender = React.useRef(true);

  // Debounce search text
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== q) {
        setQ(next);
        setPage(1);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput, q]);

  // Keep shareable URL in sync with active filters
  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const nextHref = buildPageHref(store.slug, {
      q,
      category,
      inStockOnly,
      sortBy,
      sortDir,
      page,
    });
    router.replace(nextHref, { scroll: false });
  }, [q, category, inStockOnly, sortBy, sortDir, page, store.slug, router]);

  // Cached public search via TanStack Query (re-visiting searches/categories is instant)
  const searchQuery = useQuery<{
    data: PublicMedicineItem[];
    meta: PaginationMeta;
  }>({
    queryKey: [
      "v1-public-store-medicines",
      store.slug,
      q,
      category,
      inStockOnly,
      sortBy,
      sortDir,
      page,
      pageSize,
    ],
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    initialData: isInitialFilterState
      ? { data: initialItems, meta: initialMeta }
      : undefined,
    queryFn: async ({ signal }) => {
      const apiSp = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        sortBy,
        sortDir,
      });
      if (q) apiSp.set("q", q);
      if (category && category !== "all") apiSp.set("category", category);
      if (inStockOnly) apiSp.set("inStockOnly", "true");

      const res = await fetch(
        `/api/v1/public/stores/${encodeURIComponent(store.slug)}/medicines?${apiSp.toString()}`,
        { signal }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || "Unable to search medicines right now.");
      }
      return json as { data: PublicMedicineItem[]; meta: PaginationMeta };
    },
  });

  const items = searchQuery.data?.data ?? initialItems;
  const meta = searchQuery.data?.meta ?? initialMeta;
  const loading = searchQuery.isFetching && !searchQuery.isPending;
  const errorMsg = searchQuery.isError
    ? (searchQuery.error as Error)?.message || "Network error while loading medicines."
    : null;

  function clearFilters() {
    setSearchInput("");
    setQ("");
    setCategory("all");
    setInStockOnly(false);
    setSortBy("brandName");
    setSortDir("asc");
    setPage(1);
  }

  const hasActiveFilters = Boolean(q || category !== "all" || inStockOnly);

  return (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by medicine name, generic name, or company..."
              aria-label="Search medicines"
              className="h-11 pl-10 pr-9 text-sm sm:text-base"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setQ("");
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setInStockOnly((v) => !v);
              setPage(1);
            }}
            className={cn(
              "inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors cursor-pointer",
              inStockOnly
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-input bg-card text-foreground hover:bg-secondary"
            )}
          >
            <CheckCircle2 className={cn("h-4 w-4", inStockOnly ? "text-emerald-700" : "text-muted-foreground")} />
            In Stock Only
          </button>

          <Select
            value={`${sortBy}:${sortDir}`}
            aria-label="Sort medicines"
            className="h-11 md:w-48"
            onChange={(e) => {
              const [field, dir] = e.target.value.split(":") as [
                "brandName" | "sellingPrice",
                "asc" | "desc",
              ];
              setSortBy(field);
              setSortDir(dir);
              setPage(1);
            }}
          >
            <option value="brandName:asc">Name: A to Z</option>
            <option value="brandName:desc">Name: Z to A</option>
            {store.showPricesPublicly && (
              <>
                <option value="sellingPrice:asc">Price: Low to High</option>
                <option value="sellingPrice:desc">Price: High to Low</option>
              </>
            )}
          </Select>
        </div>

        {/* Category Filter Chips */}
        {store.categories.length > 0 && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setPage(1);
              }}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                category === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              All ({store.totalMedicines})
            </button>
            {store.categories.map((cat) => {
              const active = category === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setCategory(cat.slug);
                    setPage(1);
                  }}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  {cat.name} ({cat.count})
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted-foreground">
          {loading ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Searching medicines...
            </span>
          ) : (
            <>
              Showing <strong className="text-foreground">{items.length}</strong> of{" "}
              <strong className="text-foreground">{meta.total}</strong> medicine
              {meta.total === 1 ? "" : "s"}
              {q ? (
                <>
                  {" "}
                  for &ldquo;<strong className="text-foreground">{q}</strong>&rdquo;
                </>
              ) : null}
            </>
          )}
        </p>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="h-3.5 w-3.5" />
            Clear filters
          </Button>
        )}
      </div>

      {errorMsg && (
        <Card className="border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-800">
          {errorMsg}
        </Card>
      )}

      {/* Results Grid */}
      {items.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-muted-foreground">
            <Pill className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-foreground">No medicines found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try searching a different medicine name, generic salt, or company, or contact{" "}
            {store.storeName} directly.
          </p>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
              Show all medicines
            </Button>
          )}
        </Card>
      ) : (
        <div
          className={cn(
            "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 transition-opacity",
            loading ? "opacity-60" : "opacity-100"
          )}
        >
          {items.map((med) => {
            const st = STATUS_META[med.availabilityStatus] ?? STATUS_META.UNKNOWN;
            const StatusIcon = st.icon;
            const hasDiscount =
              store.showPricesPublicly &&
              med.mrp !== null &&
              med.sellingPrice !== null &&
              med.sellingPrice < med.mrp;

            return (
              <Card
                key={med.medicineId}
                className="flex flex-col justify-between p-5 transition-shadow hover:shadow-sm"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold leading-snug text-foreground">
                      {med.brandName}
                    </h2>
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        st.className
                      )}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {st.label}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {med.genericName}
                    {med.strength ? ` · ${med.strength}` : ""}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {med.companyName && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />
                        {med.companyName}
                      </span>
                    )}
                    {med.categoryName && (
                      <span className="inline-flex items-center gap-1">
                        <Tags className="h-3.5 w-3.5" />
                        {med.categoryName}
                      </span>
                    )}
                  </div>

                  {(med.dosageForm || med.packSize || med.requiresPrescription) && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {med.dosageForm && (
                        <Badge variant="secondary" className="text-[10px]">
                          {med.dosageForm}
                        </Badge>
                      )}
                      {med.packSize && (
                        <Badge variant="outline" className="text-[10px]">
                          {med.packSize}
                        </Badge>
                      )}
                      {med.requiresPrescription && (
                        <Badge variant="warning" className="text-[10px]">
                          <ShieldCheck className="mr-1 h-2.5 w-2.5" />
                          Rx Required
                        </Badge>
                      )}
                    </div>
                  )}
                </div>

                {(store.showPricesPublicly || store.showExactQtyPublicly) && (
                  <div className="mt-4 flex items-end justify-between gap-2 border-t border-border pt-3">
                    {store.showPricesPublicly ? (
                      <div>
                        <p className="text-lg font-bold tabular-nums text-foreground">
                          {formatCurrency(med.sellingPrice ?? med.mrp)}
                        </p>
                        {hasDiscount && (
                          <p className="text-xs text-muted-foreground tabular-nums">
                            MRP <span className="line-through">{formatCurrency(med.mrp)}</span>
                          </p>
                        )}
                      </div>
                    ) : (
                      <span />
                    )}

                    {store.showExactQtyPublicly && med.quantity !== null && (
                      <p className="text-xs font-medium text-muted-foreground tabular-nums">
                        {med.quantity > 0 ? `${med.quantity} available` : "0 available"}
                      </p>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* SEO-friendly Pagination */}
      {meta.totalPages > 1 && (
        <nav
          aria-label="Medicine results pagination"
          className="flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row"
        >
          <p className="text-xs text-muted-foreground">
            Page <strong className="text-foreground">{meta.page}</strong> of{" "}
            <strong className="text-foreground">{meta.totalPages}</strong> ({meta.total} total)
          </p>
          <div className="flex items-center gap-2">
            {meta.page > 1 ? (
              <Link
                href={buildPageHref(store.slug, {
                  q,
                  category,
                  inStockOnly,
                  sortBy,
                  sortDir,
                  page: meta.page - 1,
                })}
                onClick={(e) => {
                  e.preventDefault();
                  setPage(meta.page - 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-input bg-card px-3 text-sm font-medium hover:bg-secondary"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Link>
            ) : (
              <span className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-slate-50 px-3 text-sm font-medium text-muted-foreground/60">
                <ChevronLeft className="h-4 w-4" />
                Previous
              </span>
            )}

            {meta.page < meta.totalPages ? (
              <Link
                href={buildPageHref(store.slug, {
                  q,
                  category,
                  inStockOnly,
                  sortBy,
                  sortDir,
                  page: meta.page + 1,
                })}
                onClick={(e) => {
                  e.preventDefault();
                  setPage(meta.page + 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-input bg-card px-3 text-sm font-medium hover:bg-secondary"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <span className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-slate-50 px-3 text-sm font-medium text-muted-foreground/60">
                Next
                <ChevronRight className="h-4 w-4" />
              </span>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
