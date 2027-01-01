import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shared skeleton for the PageHeader band (title, subtitle, optional action buttons).
 */
export function PageHeaderSkeleton({ actions = 2 }: { actions?: number }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56 rounded-lg" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {actions > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: actions }).map((_, idx) => (
            <Skeleton
              key={idx}
              className={`h-9 rounded-lg ${idx === actions - 1 ? "w-32" : "w-28"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Full shell skeleton shown while (store-admin) or (super-admin) layout auth guard streams.
 */
export function DashboardShellSkeleton() {
  return (
    <div
      className="flex min-h-screen bg-background"
      role="status"
      aria-label="Loading workspace"
    >
      {/* Desktop sidebar skeleton */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">
        <div className="flex h-screen flex-col">
          <div className="flex h-16 items-center gap-3 border-b border-border px-5">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-2.5 w-20" />
            </div>
          </div>

          <div className="mx-3 mt-4 rounded-lg border border-border/70 bg-slate-50/60 p-3">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-9 w-9 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-2.5 w-20" />
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-2 px-3 py-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 px-3 py-2">
                <Skeleton className="h-4 w-4 shrink-0 rounded" />
                <Skeleton className={`h-3.5 ${idx % 2 === 0 ? "w-32" : "w-24"}`} />
              </div>
            ))}
          </div>

          <div className="border-t border-border p-3 space-y-2">
            <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2.5">
              <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-2.5 w-32" />
              </div>
            </div>
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
        </div>
      </aside>

      {/* Main area skeleton */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-4 w-20" />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <DashboardContentSkeleton />
        </main>
      </div>
      <span className="sr-only">Loading workspace…</span>
    </div>
  );
}

/**
 * Dashboard home content skeleton (KPI cards + overview widgets + recent table).
 */
export function DashboardContentSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <PageHeaderSkeleton actions={2} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 border-t border-border/60 pt-3 first:border-t-0 first:pt-0"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-3.5 w-2/5" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-28 w-full rounded-lg" />
          <div className="space-y-2.5">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

/**
 * Table / list management page skeleton (search bar + filter pills + data rows).
 */
export function TablePageSkeleton({
  rows = 6,
  actions = 1,
}: {
  rows?: number;
  actions?: number;
}) {
  return (
    <div className="space-y-6" role="status" aria-label="Loading page">
      <PageHeaderSkeleton actions={actions} />

      <div className="rounded-xl border border-border bg-card shadow-2xs overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-9 w-full sm:w-72 rounded-lg" />
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>

        {/* Table header */}
        <div className="hidden grid-cols-12 gap-4 border-b border-border bg-slate-50/70 px-4 py-3 sm:grid">
          <Skeleton className="col-span-4 h-3 w-24" />
          <Skeleton className="col-span-2 h-3 w-16" />
          <Skeleton className="col-span-2 h-3 w-14" />
          <Skeleton className="col-span-2 h-3 w-16" />
          <Skeleton className="col-span-2 h-3 w-12 justify-self-end" />
        </div>

        {/* Rows */}
        <div className="divide-y divide-border/70">
          {Array.from({ length: rows }).map((_, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 items-center gap-3 px-4 py-3.5 sm:grid-cols-12 sm:gap-4"
            >
              <div className="sm:col-span-4 space-y-1.5">
                <Skeleton className={`h-4 ${idx % 2 === 0 ? "w-4/5" : "w-3/5"}`} />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <div className="hidden sm:block sm:col-span-2">
                <Skeleton className="h-3.5 w-20" />
              </div>
              <div className="hidden sm:block sm:col-span-2">
                <Skeleton className="h-3.5 w-16" />
              </div>
              <div className="hidden sm:block sm:col-span-2">
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <div className="flex justify-end sm:col-span-2">
                <Skeleton className="h-8 w-16 rounded-lg" />
              </div>
            </div>
          ))}
        </div>

        {/* Footer pagination */}
        <div className="flex items-center justify-between border-t border-border px-4 py-3">
          <Skeleton className="h-3.5 w-32" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-20 rounded-lg" />
            <Skeleton className="h-8 w-20 rounded-lg" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading table…</span>
    </div>
  );
}

/**
 * Form / editor / settings page skeleton.
 */
export function FormPageSkeleton({ showBackLink = true }: { showBackLink?: boolean }) {
  return (
    <div className="space-y-6" role="status" aria-label="Loading form">
      {showBackLink && <Skeleton className="h-4 w-36" />}
      <PageHeaderSkeleton actions={0} />

      <div className="rounded-xl border border-border bg-card p-6 shadow-2xs space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>
      <span className="sr-only">Loading form…</span>
    </div>
  );
}

/**
 * Auth card skeleton (login, register, change-password).
 */
export function AuthCardSkeleton() {
  return (
    <div
      className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5"
      role="status"
      aria-label="Loading form"
    >
      <div className="flex flex-col items-center space-y-2 text-center">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <div className="space-y-4 pt-1">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/**
 * Public blog feed skeleton.
 */
export function BlogFeedSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f8]" role="status" aria-label="Loading blog">
      <div className="h-8 w-full bg-[#0b1622]" />
      <div className="h-16 w-full border-b border-slate-200 bg-white" />

      <div className="border-b border-slate-200 bg-white/70">
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-12 sm:px-6 md:py-16">
          <Skeleton className="h-3.5 w-44 rounded-full" />
          <Skeleton className="h-10 w-80 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-full max-w-2xl" />
          <div className="flex flex-wrap gap-2 pt-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-7 w-24 rounded-full" />
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <Skeleton className="aspect-[16/9] w-full rounded-none" />
              <div className="space-y-3 p-5">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-2/3" />
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading articles…</span>
    </div>
  );
}

/**
 * Public blog post detail skeleton.
 */
export function BlogPostSkeleton() {
  return (
    <div
      className="min-h-screen flex flex-col bg-[#f6f7f8]"
      role="status"
      aria-label="Loading article"
    >
      <div className="h-8 w-full bg-[#0b1622]" />
      <div className="h-16 w-full border-b border-slate-200 bg-white" />

      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6 md:py-14">
          <Skeleton className="h-3.5 w-44" />
          <Skeleton className="h-10 w-5/6 rounded-lg" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-3/4" />
          <div className="flex gap-4 border-t border-slate-100 pt-5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 space-y-6">
        <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton
              key={idx}
              className={`h-4 ${idx % 4 === 3 ? "w-3/5" : "w-full"}`}
            />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading article…</span>
    </div>
  );
}

/**
 * Public pharmacy storefront skeleton (/store/[slug]).
 */
export function PublicStoreSkeleton() {
  return (
    <div className="min-h-screen bg-[#f5f7f8]" role="status" aria-label="Loading store page">
      <div className="h-9 w-full bg-[#0b1622]" />
      <div className="h-16 w-full border-b border-slate-200 bg-white" />
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        <Skeleton className="h-52 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-10 w-full sm:w-80 rounded-lg" />
            <div className="flex gap-2">
              <Skeleton className="h-10 w-28 rounded-lg" />
              <Skeleton className="h-10 w-28 rounded-lg" />
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-4">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-56 max-w-full" />
                  <Skeleton className="h-3 w-36" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Loading store…</span>
    </div>
  );
}

/**
 * Contact page skeleton.
 */
export function ContactPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f8]" role="status" aria-label="Loading contact page">
      <div className="h-8 w-full bg-[#0b1622]" />
      <div className="h-16 w-full border-b border-slate-200 bg-white" />
      <div className="border-b border-slate-200 bg-white/70">
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 md:py-16">
          <div className="max-w-2xl space-y-3">
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-10 w-72 max-w-full rounded-lg" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Loading contact page…</span>
    </div>
  );
}

/**
 * Lightweight centered loader used only as the root fallback when no segment-specific loading.tsx applies.
 */
export function RootPageSkeleton() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-background px-4"
      role="status"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-teal-200 bg-teal-50/80 shadow-xs">
          <Loader2 className="h-5 w-5 animate-spin text-[#0f766e]" />
        </div>
        <p className="text-sm font-medium text-muted-foreground">Loading…</p>
      </div>
    </div>
  );
}
