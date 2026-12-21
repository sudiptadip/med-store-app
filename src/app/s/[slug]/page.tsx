import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, Phone, Clock, Activity, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicSearchPanel } from "@/components/medicines/public-search-panel";
import { getPublicStoreBySlug } from "@/modules/stores/store.service";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await getPublicStoreBySlug(slug);
  if (!store) {
    return { title: "Store Not Found" };
  }
  return {
    title: `${store.name} — Check Medicine Availability`,
    description: `Search real-time medicine availability at ${store.name}${store.city ? `, ${store.city}` : ""}.`,
  };
}

export default function PublicStorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Compact brand bar */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Activity className="h-4 w-4 text-primary" />
            MedVerify
          </Link>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Verified Store Availability
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Suspense
          fallback={
            <div className="space-y-6">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-32 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
              </div>
            </div>
          }
        >
          <PublicStoreContent params={params} />
        </Suspense>
      </main>

      <footer className="border-t border-border bg-card py-4">
        <div className="mx-auto max-w-5xl px-4 text-center text-xs text-muted-foreground sm:px-6">
          Availability is updated by the medical store and may vary at the counter. Please confirm
          prescription medicines before purchase.
        </div>
      </footer>
    </div>
  );
}

async function PublicStoreContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getPublicStoreBySlug(slug);

  if (!store) {
    notFound();
  }

  const fullAddress = [store.address, store.city, store.state, store.postalCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      {/* Store Profile Header */}
      <section className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-white p-5 sm:p-7 shadow-xs">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {store.name}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Check if a medicine is currently available at this store before visiting.
        </p>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600">
          {fullAddress && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-primary shrink-0" />
              {fullAddress}
            </span>
          )}
          {store.phone && (
            <a
              href={`tel:${store.phone}`}
              className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
            >
              <Phone className="h-4 w-4 shrink-0" />
              {store.phone}
            </a>
          )}
          {store.openingHours && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary shrink-0" />
              {store.openingHours}
            </span>
          )}
        </div>
      </section>

      {/* Search & Live Availability */}
      <PublicSearchPanel
        slug={store.slug}
        storeName={store.name}
        storePhone={store.phone}
        showPricesPublicly={store.showPricesPublicly}
        showExactQtyPublicly={store.showExactQtyPublicly}
      />
    </div>
  );
}
