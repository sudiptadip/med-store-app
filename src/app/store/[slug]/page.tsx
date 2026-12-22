import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicStoreClient } from "@/components/public/public-store-client";
import {
  getPublicStoreBySlugV1,
  searchPublicStoreMedicinesV1,
} from "@/modules/public-store/public-store-v1.service";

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
      title: "Medical Store Not Found",
      description: "The requested medical store could not be found or is currently unavailable.",
      robots: { index: false, follow: false },
    };
  }

  const cityPart = store.city ? ` in ${store.city}` : "";
  const title = `${store.storeName}${cityPart} — Medicine Stock & Prices`;
  const description = `View drug licence, registered pharmacist, and weekly medicine stock with MRP, PTR & PTC prices at ${store.storeName}${cityPart}.`;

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
        <div className="min-h-screen bg-[#f5f7f8]">
          <div className="h-9 w-full bg-[#0b1622]" />
          <div className="h-16 w-full border-b border-slate-200 bg-white" />
          <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
            <Skeleton className="h-52 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-96 w-full rounded-2xl" />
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
  const category =
    typeof sp.category === "string" && sp.category.trim()
      ? sp.category.trim().toLowerCase()
      : "all";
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

  const fullAddress = [
    store.addressLine1,
    store.addressLine2,
    store.city,
    store.state,
    store.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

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
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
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
    </>
  );
}
