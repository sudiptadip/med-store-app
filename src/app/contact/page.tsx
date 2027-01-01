import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Building2,
  Clock,
  FileBadge2,
  FileSpreadsheet,
  Headphones,
  Mail,
  Phone,
  ShieldCheck,
  Store,
} from "lucide-react";
import { getServerActor } from "@/lib/auth/server-session";
import { hasRole } from "@/lib/auth/guards";
import { HomeHeader } from "@/components/home/home-header";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONE,
  SITE_PHONE_HREF,
  SITE_SUPPORT_HOURS,
  SITE_UNIT,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Contact ${SITE_NAME} (${SITE_UNIT}) for 24×7 pharmacy portal support, onboarding, Excel stock upload help, and drug licence setup. Call ${SITE_PHONE} or email ${SITE_EMAIL}.`,
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: `Contact Us | ${SITE_NAME}`,
    description: `24×7 Support for medical stores and pharmacies. Call ${SITE_PHONE} or email ${SITE_EMAIL}.`,
    url: "/contact",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `Contact Us | ${SITE_NAME}`,
    description: `24×7 Support for medical stores and pharmacies. Call ${SITE_PHONE} or email ${SITE_EMAIL}.`,
  },
};

const HELP_TOPICS = [
  {
    icon: Store,
    title: "New store onboarding",
    body: "Need help registering your pharmacy, choosing your dedicated link (/store/your-pharmacy), or launching your storefront? Our team walks you through setup step by step.",
  },
  {
    icon: FileSpreadsheet,
    title: "Excel stock upload assistance",
    body: "Having trouble formatting your medicine sheet, matching the 10-column template, or fixing flagged rows? Email your query or call us anytime for quick guidance.",
  },
  {
    icon: FileBadge2,
    title: "Drug licence & pharmacist display",
    body: "Get support publishing your Form 20/21 drug licence details, validity dates, registered pharmacist registration number, and duty timings clearly online.",
  },
  {
    icon: Headphones,
    title: "Account & technical support",
    body: "Password resets, staff login permissions, MRP/PTR/PTC price visibility controls, QR code printing, or any issue with your dashboard — we're here 24×7.",
  },
];

async function AuthAwareHeader() {
  const actor = await getServerActor();
  if (!actor) {
    return <HomeHeader dashboardHref={null} userName={null} />;
  }
  const dashboardHref = actor.mustChangePassword
    ? "/change-password"
    : hasRole(actor, "SUPER_ADMIN")
      ? "/admin"
      : "/store";
  return <HomeHeader dashboardHref={dashboardHref} userName={actor.fullName} />;
}

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f8] text-slate-900">
      <Suspense fallback={<HomeHeader dashboardHref={null} userName={null} />}>
        <AuthAwareHeader />
      </Suspense>

      <main className="flex-1">
        {/* Hero */}
        <section className="ledger-bg border-b border-slate-200">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0f766e]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e]" aria-hidden="true" />
                {SITE_SUPPORT_HOURS}
              </div>

              <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-[#0b1622] sm:text-4xl">
                Contact {SITE_NAME}
              </h1>
              <p className="mt-1 text-sm font-medium text-[#0f766e]">{SITE_UNIT}</p>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600 sm:text-base">
                Need help setting up your pharmacy portal, uploading your medicine stock
                sheet, or updating your drug licence disclosure? Reach out directly by phone
                or email — our support team is available round the clock, 24×7.
              </p>
            </div>

            {/* Direct Contact Cards */}
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <a
                href={SITE_PHONE_HREF}
                className="group rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#0f766e]/50 hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-[#0f766e] border border-teal-200/80">
                  <Phone className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Phone Helpline
                </p>
                <p className="mt-1 text-lg font-bold tracking-tight text-[#0b1622] group-hover:text-[#0f766e]">
                  {SITE_PHONE}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Direct support for onboarding, Excel uploads &amp; urgent queries.
                </p>
              </a>

              <a
                href={`mailto:${SITE_EMAIL}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#0f766e]/50 hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-[#0f766e] border border-teal-200/80">
                  <Mail className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Email Support
                </p>
                <p className="mt-1 break-all text-sm font-bold text-[#0b1622] group-hover:text-[#0f766e]">
                  {SITE_EMAIL}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Share spreadsheets, licence queries, or partnership requests.
                </p>
              </a>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-[#0f766e] border border-teal-200/80">
                  <Clock className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Support Hours
                </p>
                <p className="mt-1 text-lg font-bold tracking-tight text-[#0b1622]">
                  {SITE_SUPPORT_HOURS}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Monday – Sunday, round-the-clock assistance across India.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-[#0f766e] border border-teal-200/80">
                  <Building2 className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Organization
                </p>
                <p className="mt-1 text-base font-bold tracking-tight text-[#0b1622]">
                  {SITE_NAME}
                </p>
                <p className="mt-1 text-xs font-medium text-[#0f766e]">{SITE_UNIT}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Digital pharmacy stock &amp; drug licence disclosure platform.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How we can help */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f766e]">
              Dedicated Pharmacy Support
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.025em] text-[#0b1622] sm:text-3xl">
              How we can help your medical store
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Whether you are launching your very first online stock page or managing
              weekly updates for a busy hospital pharmacy, we respond promptly.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {HELP_TOPICS.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="flex gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#0f766e]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0b1622]">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{body}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Helpful note before reaching out */}
          <div className="mt-8 rounded-xl border border-teal-200/80 bg-teal-50/70 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0f766e]" />
              <div className="text-sm text-slate-700">
                <p className="font-semibold text-[#0b1622]">
                  For faster resolution, please keep ready:
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
                  <li>Your medical store name and store URL (e.g., `/store/your-pharmacy`).</li>
                  <li>Registered email address used to sign in to your dashboard.</li>
                  <li>A screenshot or brief note of any Excel row error or portal question.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA band */}
        <section className="bg-[#0b1622] py-12 text-white sm:py-14">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
                Ready to get started with {SITE_NAME}?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Create your store account in minutes or reach us directly on{" "}
                <a
                  href={SITE_PHONE_HREF}
                  className="font-medium text-teal-300 hover:text-white hover:underline"
                >
                  {SITE_PHONE}
                </a>{" "}
                ({SITE_SUPPORT_HOURS}).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0f766e] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0d9488]"
              >
                Register your store
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-lg border border-slate-600 px-4 text-sm font-medium text-slate-100 transition-colors hover:border-slate-400 hover:bg-slate-800"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800 bg-[#08111b] py-8 text-slate-400">
        <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <BrandLogo size="sm" theme="dark" subtitle={SITE_UNIT} />

            <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium">
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <Link href="/blog" className="hover:text-white transition-colors">
                Blog
              </Link>
              <Link href="/register" className="hover:text-white transition-colors">
                Register store
              </Link>
              <Link href="/login" className="hover:text-white transition-colors">
                Sign in
              </Link>
              <Link href="/contact" className="text-white transition-colors">
                Contact
              </Link>
            </nav>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-5 text-xs sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold text-teal-300">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
                {SITE_SUPPORT_HOURS}
              </span>
              <a
                href={SITE_PHONE_HREF}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
              >
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                {SITE_PHONE}
              </a>
              <a
                href={`mailto:${SITE_EMAIL}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
              >
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                {SITE_EMAIL}
              </a>
            </div>

            <p className="text-slate-500">
              © 2026 {SITE_NAME} · {SITE_UNIT}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
