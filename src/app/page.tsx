import Link from "next/link";
import {
  Activity,
  Building2,
  FileSpreadsheet,
  Search,
  ShieldCheck,
  Store,
  ArrowRight,
  CheckCircle2,
  Lock,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-base font-semibold tracking-tight text-foreground">
              MedVerify
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-teal-800"
            >
              Sign in
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-teal-50/70 via-white to-slate-50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                Multi-Tenant Pharmacy Inventory Platform
              </span>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Real-time medicine availability for every independent medical store.
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-slate-600">
                Register stores centrally, keep every pharmacy&apos;s inventory strictly isolated,
                bulk-update stock from Excel, and give customers an instant public search link
                for their neighborhood store.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-teal-800"
                >
                  Open Admin / Store Portal
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-input bg-card px-6 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-secondary"
                >
                  How it works
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Three Roles */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Built for three distinct roles
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Strict role-based access control and database-level tenant scoping ensure every store
              sees only its own private inventory.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-primary">
                <Building2 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">Super Admin</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Onboards independent medical stores, provisions store admin credentials, toggles
                store visibility, and monitors platform-wide audit logs.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-primary">
                <Store className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">Medical Store Admin</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Manages medicines manually or uploads thousands of rows via Excel with preview,
                validation, and row-level error reporting.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-primary">
                <Search className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">Public Customers</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Visit a store&apos;s unique URL (<code className="text-xs font-mono bg-slate-100 px-1 py-0.5 rounded">/s/store-slug</code>)
                or scan its counter QR code to check medicine availability instantly.
              </p>
            </div>
          </div>
        </section>

        {/* Key Capabilities */}
        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Lock,
                  title: "Isolated Multi-Tenant Data",
                  text: "Every inventory query is locked to the authenticated store's verified tenant context.",
                },
                {
                  icon: FileSpreadsheet,
                  title: "Two-Step Excel Imports",
                  text: "Downloadable .xlsx template, preview validation, upsert or replace stock modes, and error exports.",
                },
                {
                  icon: CheckCircle2,
                  title: "Privacy-First Storefronts",
                  text: "Rack locations, batch numbers, and expiry dates stay private; stores control price and quantity visibility.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex gap-3.5">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-background py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>MedVerify Multi-Tenant Medicine Availability Platform</p>
          <p>Powered by Next.js 16 &amp; Microsoft SQL Server</p>
        </div>
      </footer>
    </div>
  );
}
