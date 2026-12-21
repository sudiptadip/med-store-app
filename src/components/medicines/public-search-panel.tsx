"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Pill, PhoneCall, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { AvailabilityBadge } from "@/components/shared/availability-badge";
import { formatCurrency } from "@/lib/utils";
import type { PaginatedResponse, PublicMedicineDTO } from "@/types";

type PublicSearchResponse = PaginatedResponse<PublicMedicineDTO> & {
  categories: string[];
};

export function PublicSearchPanel({
  slug,
  storeName,
  storePhone,
  showPricesPublicly,
  showExactQtyPublicly,
}: {
  slug: string;
  storeName: string;
  storePhone: string | null;
  showPricesPublicly: boolean;
  showExactQtyPublicly: boolean;
}) {
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [inStockOnly, setInStockOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading, isError, isFetching } = useQuery<PublicSearchResponse>({
    queryKey: ["public-medicines", slug, debouncedQ, category, inStockOnly, page],
    queryFn: async () => {
      const sp = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        inStockOnly: inStockOnly ? "true" : "false",
      });
      if (debouncedQ) sp.set("q", debouncedQ);
      if (category !== "all") sp.set("category", category);
      const res = await fetch(`/api/public/stores/${encodeURIComponent(slug)}/medicines?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to search medicines");
      return res.json();
    },
  });

  const categories = data?.categories ?? [];

  return (
    <div className="space-y-5">
      {/* Search Box */}
      <Card className="p-4 sm:p-5 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-muted-foreground" />
          <Input
            type="search"
            autoFocus
            placeholder={`Search medicines, generic salt, or strength at ${storeName}...`}
            className="h-12 pl-11 pr-10 text-base rounded-xl border-slate-300"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-3.5 rounded-full p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setInStockOnly((v) => !v);
              setPage(1);
            }}
            className={`inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
              inStockOnly
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-secondary"
            }`}
          >
            In stock only
          </button>

          {categories.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setPage(1);
                }}
                className={`inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  category === "all"
                    ? "border-teal-300 bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary"
                }`}
              >
                All
              </button>
              {categories.slice(0, 8).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                    category === cat
                      ? "border-teal-300 bg-accent text-accent-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </>
          )}
        </div>
      </Card>

      {/* Results Header */}
      <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
        <span>
          {isLoading
            ? "Checking availability..."
            : `${data?.meta.total ?? 0} ${
                (data?.meta.total ?? 0) === 1 ? "medicine" : "medicines"
              } found${debouncedQ ? ` for "${debouncedQ}"` : ""}`}
        </span>
        {isFetching && !isLoading && <span className="text-primary">Updating...</span>}
      </div>

      {/* Results List */}
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-8 text-center text-sm text-rose-600">
          Unable to check availability right now. Please try again in a moment.
        </Card>
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={<Pill className="h-6 w-6" />}
          title="No matching medicines found"
          description={
            debouncedQ
              ? `We couldn't find "${debouncedQ}" in ${storeName}'s online list. Try searching by generic salt name or call the store directly.`
              : "This store has not published matching medicines yet."
          }
          action={
            storePhone ? (
              <a
                href={`tel:${storePhone}`}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-teal-800"
              >
                <PhoneCall className="h-4 w-4" />
                Call {storePhone}
              </a>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.data.map((med) => (
              <Card
                key={med.id}
                className="flex flex-col justify-between p-4 transition-colors hover:border-teal-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-base font-semibold text-foreground">{med.brandName}</h3>
                        {med.requiresPrescription && (
                          <Badge variant="info" className="px-1.5 py-0 text-[10px]">
                            Rx Required
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">{med.genericName}</p>
                    </div>
                    <AvailabilityBadge status={med.availabilityStatus} />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {med.strength && <span>Strength: <strong className="text-foreground">{med.strength}</strong></span>}
                    {med.dosageForm && <span>{med.dosageForm}</span>}
                    {med.packSize && <span>{med.packSize}</span>}
                  </div>
                  {med.manufacturer && (
                    <p className="mt-1 text-xs text-slate-400">By {med.manufacturer}</p>
                  )}
                </div>

                {(showPricesPublicly || showExactQtyPublicly) && (
                  <div className="mt-3.5 flex items-center justify-between border-t border-border pt-3 text-xs">
                    {showPricesPublicly ? (
                      <div className="flex items-baseline gap-2 tabular-nums">
                        {med.sellingPrice !== null && (
                          <span className="text-sm font-semibold text-foreground">
                            {formatCurrency(med.sellingPrice)}
                          </span>
                        )}
                        {med.mrp !== null && med.mrp !== med.sellingPrice && (
                          <span className="text-muted-foreground line-through">
                            {formatCurrency(med.mrp)}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span />
                    )}

                    {showExactQtyPublicly && med.stockQty !== null && (
                      <span className="font-medium text-muted-foreground tabular-nums">
                        Qty: {med.stockQty}
                      </span>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>

          <Card className="p-4">
            <Pagination meta={data.meta} onPageChange={setPage} />
          </Card>
        </>
      )}
    </div>
  );
}
