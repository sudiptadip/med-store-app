import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Activity, MapPin, Phone, Clock, Pill, Mail, User, FileBadge2, ReceiptText, Store } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicStoreClient } from "@/components/public/public-store-client";
import {
  getPublicStoreBySlugV1,
  searchPublicStoreMedicinesV1,
} from "@/modules/public-store/public-store-v1.service";
import { formatDate } from "@/lib/utils";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    category?: string;
    inStockOnly?: string;
    sortBy?: string;
    sortDir?: string;
    page?: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const store = await getPublicStoreBySlugV1(slug);

  if (!store) {
    return {
      title: "Medical Store Not Found | MedVerify",
      description: "The requested medical store could not be found or is currently unavailable.",
      robots: { index: false, follow: false },
    };
  }

  const cityPart = store.city ? ` in ${store.city}` : "";
  const title = `${store.storeName}${cityPart} — Medicine Availability | MedVerify`;
  const description = `Check live medicine availability, categories, and stock status at ${store.storeName}${cityPart}. Search by medicine name, generic salt, or company.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/store/${store.slug}`,
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: `/store/${store.slug}`,
    },
  };
}

export default function PublicStorePage({ params, searchParams }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-44 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <PublicStoreLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PublicStoreLoader({ params, searchParams }: PageProps) {
  await io();
  const [{ slug }, sp] = await Promise.all([params, searchParams]);

  const store = await getPublicStoreBySlugV1(slug);
  if (!store) {
    notFound();
  }

  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 120) : "";
  const category = typeof sp.category === "string" && sp.category.trim() ? sp.category.trim().toLowerCase() : "all";
  const inStockOnly = sp.inStockOnly === "true";
  const sortBy: "brandName" | "sellingPrice" =
    sp.sortBy === "sellingPrice" && store.showPricesPublicly ? "sellingPrice" : "brandName";
  const sortDir: "asc" | "desc" = sp.sortDir === "desc" ? "desc" : "asc";
  const pageNum = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);

  const searchResult = await searchPublicStoreMedicinesV1(store.slug, {
    q: q || undefined,
    category: category !== "all" ? category : undefined,
    inStockOnly,
    sortBy,
    sortDir,
    page: pageNum,
    pageSize: 12,
  });

  if (!searchResult) {
    notFound();
  }

  const addressParts = [
    store.addressLine1,
    store.addressLine2,
    store.city,
    store.state,
    store.postalCode,
  ].filter(Boolean);
  const fullAddress = addressParts.join(", ");

  // Safe JSON-LD Pharmacy structured data for local SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Pharmacy",
    name: store.storeName,
    ...(fullAddress
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: [store.addressLine1, store.addressLine2].filter(Boolean).join(", "),
            addressLocality: store.city ?? undefined,
            addressRegion: store.state ?? undefined,
            postalCode: store.postalCode ?? undefined,
            addressCountry: store.country ?? "IN",
          },
        }
      : {}),
    ...(store.phone ? { telephone: store.phone } : {}),
    ...(store.openingHours ? { openingHours: store.openingHours } : {}),
  };

  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Minimal Public Header (No login/admin chrome) */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Activity className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold text-foreground">MedVerify</span>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              · Live Medicine Availability
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-800">
            <Pill className="h-3 w-3" />
            {store.totalMedicines} Listed
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Store Profile Banner */}
        <section className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-slate-50 p-5 sm:p-7">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4">
              {store.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={store.logoUrl}
                  alt={`${store.storeName} logo`}
                  className="h-16 w-16 shrink-0 rounded-xl border border-teal-200 bg-white object-cover shadow-xs sm:h-20 sm:w-20"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-100/70 text-primary sm:h-20 sm:w-20">
                  <Store className="h-8 w-8" />
                </div>
              )}

              <div className="space-y-2.5 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Medical Store Availability Page
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {store.storeName}
                </h1>

                <div className="flex flex-col gap-2 pt-1 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
                  {fullAddress && (
                    <p className="inline-flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{fullAddress}</span>
                    </p>
                  )}
                  {store.phone && (
                    <a
                      href={`tel:${store.phone.replace(/[^+\d]/g, "")}`}
                      className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary hover:underline"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-primary" />
                      {store.phone}
                    </a>
                  )}
                  {store.email && (
                    <a
                      href={`mailto:${store.email}`}
                      className="inline-flex items-center gap-1.5 hover:text-primary hover:underline"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-primary" />
                      {store.email}
                    </a>
                  )}
                  {store.openingHours && (
                    <p className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 shrink-0 text-primary" />
                      {store.openingHours}
                    </p>
                  )}
                </div>

                {(store.ownerName || store.licenseNumber || store.gstNumber) && (
                  <div className="flex flex-wrap gap-2 pt-1 text-xs">
                    {store.ownerName && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-white/90 px-2.5 py-1 text-foreground">
                        <User className="h-3.5 w-3.5 text-primary" />
                        Owner: <strong>{store.ownerName}</strong>
                      </span>
                    )}
                    {store.licenseNumber && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-white/90 px-2.5 py-1 text-foreground">
                        <FileBadge2 className="h-3.5 w-3.5 text-primary" />
                        Drug Lic: <strong className="font-mono">{store.licenseNumber}</strong>
                      </span>
                    )}
                    {store.gstNumber && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-white/90 px-2.5 py-1 text-foreground">
                        <ReceiptText className="h-3.5 w-3.5 text-primary" />
                        GST: <strong className="font-mono">{store.gstNumber}</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 rounded-xl border border-border bg-card/90 px-4 py-2.5 text-left md:text-right">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                Last updated
              </p>
              <p className="text-sm font-semibold text-foreground">
                {formatDate(store.updatedAt)}
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Search, Categories, Medicines & Pagination */}
        <PublicStoreClient
          store={store}
          initialItems={searchResult.items}
          initialMeta={searchResult.meta}
          initialFilters={{
            q,
            category,
            inStockOnly,
            sortBy,
            sortDir,
            page: searchResult.meta.page,
          }}
        />
      </main>

      <footer className="mt-10 border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-muted-foreground sm:px-6">
          <p>
            Availability information for <strong>{store.storeName}</strong> is updated by the store
            and may change rapidly. Please call the store before visiting for urgent or
            prescription-only medicines.
          </p>
        </div>
      </footer>
    </div>
  );
}
