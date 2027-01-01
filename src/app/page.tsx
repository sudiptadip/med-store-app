import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Check,
  FileBadge2,
  FileSpreadsheet,
  Globe,
  History,
  Languages,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  QrCode,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getServerActor } from "@/lib/auth/server-session";
import { hasRole } from "@/lib/auth/guards";
import { StoreRegisterForm } from "@/components/auth/store-register-form";
import { HomeHeader } from "@/components/home/home-header";
import { StorePreview } from "@/components/home/store-preview";
import { HomeFaq } from "@/components/home/home-faq";
import { BrandLogo } from "@/components/ui/brand-logo";
import { HOME_FAQ_ITEMS } from "@/lib/home-content";
import {
  SITE_DESCRIPTION,
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONE,
  SITE_PHONE_HREF,
  SITE_SUPPORT_HOURS,
  SITE_TITLE,
  SITE_UNIT,
  getSiteUrl,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

const STEPS = [
  {
    num: "01",
    title: "Register your store",
    body: "Enter your shop name, email, and password to claim your own private URL — like /store/your-pharmacy. Your dashboard opens right away.",
  },
  {
    num: "02",
    title: "Upload your Excel stock file",
    body: "Use our 10-column spreadsheet template to add or update hundreds of medicines at once. Bad rows are flagged before anything goes live.",
  },
  {
    num: "03",
    title: "Share your link & counter QR",
    body: "Put your link on WhatsApp or paste the printed QR near your billing counter so patients check availability, MRP, PTR & PTC on their own.",
  },
];

const FEATURES = [
  {
    icon: Globe,
    title: "Your own isolated store link",
    body: "No public marketplace and no competing shops beside yours. Visitors only see your pharmacy details and medicine stock.",
  },
  {
    icon: FileBadge2,
    title: "Drug licence & pharmacist panel",
    body: "List Form 20, Form 21, 20B or 21B licences with validity dates, GSTIN, and your registered pharmacist profile with duty hours.",
  },
  {
    icon: FileSpreadsheet,
    title: "Excel bulk upload with safety checks",
    body: "Preview every row before saving, skip duplicates automatically, and download a clear Excel error report for any invalid lines.",
  },
  {
    icon: Lock,
    title: "Price & quantity privacy controls",
    body: "Show MRP, PTR & PTC publicly or turn prices off anytime. Choose between exact stock counts or simple In Stock / Out of Stock labels.",
  },
  {
    icon: QrCode,
    title: "Counter QR code ready to print",
    body: "Download the QR code pointing straight to your store page so walk-in patients can scan and verify stock without waiting.",
  },
  {
    icon: Users,
    title: "Staff accounts with permissions",
    body: "Invite pharmacists or clerks with separate logins. Control who can update stock, upload Excel sheets, or edit store settings.",
  },
  {
    icon: Languages,
    title: "English & Hindi customer view",
    body: "Public store pages include a one-tap English / हिन्दी switch so local patients can read stock and licence notices comfortably.",
  },
  {
    icon: History,
    title: "Audit trail & feedback box",
    body: "Every stock edit and upload is logged with who changed what and when. Customers can also send feedback or complaints straight from your page.",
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

async function AuthAwareRegisterCard() {
  const actor = await getServerActor();
  if (actor) {
    const dashboardHref = actor.mustChangePassword
      ? "/change-password"
      : hasRole(actor, "SUPER_ADMIN")
        ? "/admin"
        : "/store";
    const store = actor.stores[0];

    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_10px_30px_rgba(11,22,34,0.06)] sm:p-7">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0f766e]">
          <ShieldCheck className="h-4 w-4" />
          Signed in
        </div>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#0b1622]">
          Welcome back, {actor.fullName}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Your account is active and ready. Open your dashboard to manage medicine stock,
          Excel uploads, and store settings.
        </p>

        <div className="mt-6 space-y-2.5">
          <Link
            href={dashboardHref}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0f766e] px-4 text-sm font-medium text-white transition-colors hover:bg-[#115e59]"
          >
            Open dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
          {store?.storeSlug && (
            <Link
              href={`/store/${store.storeSlug}`}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
            >
              View public page (/store/{store.storeSlug})
            </Link>
          )}
        </div>

        <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
          Registering a different medical store?{" "}
          <Link href="/register" className="font-semibold text-[#0f766e] hover:underline">
            Open registration page
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_rgba(11,22,34,0.06)] sm:p-6">
      <div className="mb-4 border-b border-slate-100 pb-3.5">
        <h2 className="text-lg font-semibold tracking-tight text-[#0b1622]">
          Register your pharmacy
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Instant setup — create your account and start adding stock right away.
        </p>
      </div>
      <StoreRegisterForm compact idPrefix="hero-reg" />
    </div>
  );
}

export default function HomePage() {
  const siteUrl = getSiteUrl();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: SITE_NAME,
        url: siteUrl,
        logo: `${siteUrl}/brand/upgrade-pharma-logo.png`,
        parentOrganization: {
          "@type": "Organization",
          name: "Krishna Industries",
        },
        contactPoint: {
          "@type": "ContactPoint",
          telephone: `+91-${SITE_PHONE}`,
          email: SITE_EMAIL,
          contactType: "customer support",
          areaServed: "IN",
          hoursAvailable: {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday",
            ],
            opens: "00:00",
            closes: "23:59",
          },
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: "en-IN",
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: siteUrl,
        description: SITE_DESCRIPTION,
        areaServed: {
          "@type": "Country",
          name: "India",
        },
        featureList: [
          "Isolated public medical store URL (/store/your-pharmacy)",
          "Excel bulk medicine stock import with validation",
          "Form 20/21 drug licence and pharmacist disclosure",
          "MRP, PTR and PTC pricing privacy controls",
          "Printable store counter QR code",
          "English and Hindi public view",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: HOME_FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#f6f7f8] text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense fallback={<HomeHeader dashboardHref={null} userName={null} />}>
        <AuthAwareHeader />
      </Suspense>

      <main>
        {/* Hero with direct registration form */}
        <section
          id="register"
          className="ledger-bg relative border-b border-slate-200 scroll-mt-24"
        >
          <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-10 sm:px-6 md:py-14 lg:grid-cols-12 lg:gap-12 lg:py-16">
            {/* Left copy column */}
            <div className="lg:col-span-6 lg:pt-4">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f766e]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e]" aria-hidden="true" />
                For Indian Medical Stores &amp; Pharmacies
              </div>

              <h1 className="mt-4 text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-[#0b1622] sm:text-4xl lg:text-[2.75rem]">
                Put your pharmacy stock online. Share one clean link.
              </h1>

              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
                Upload your Excel sheet, display your drug licence and registered pharmacist
                details, and let customers check medicine availability &amp; prices right from
                their phone — without calling your counter.
              </p>

              <ul className="mt-7 space-y-3 border-t border-slate-200/80 pt-6 text-sm text-slate-700">
                {[
                  "Dedicated link for your shop only (/store/your-name) — zero competitor listings",
                  "Bulk Excel import with MRP, PTR & PTC pricing and automatic error checking",
                  "Printable counter QR code, English / Hindi page switch, and staff logins",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[#0f766e] border border-teal-200/80">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#preview"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
                >
                  Try interactive store preview
                  <ArrowRight className="h-4 w-4 text-slate-500" />
                </a>
                <Link
                  href="/login"
                  className="text-sm font-medium text-slate-600 hover:text-[#0f766e] transition-colors"
                >
                  Already have an account? Sign in
                </Link>
              </div>
            </div>

            {/* Right direct registration card */}
            <div className="lg:col-span-6">
              <Suspense
                fallback={
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_rgba(11,22,34,0.06)] sm:p-6">
                    <div className="mb-4 border-b border-slate-100 pb-3.5">
                      <h2 className="text-lg font-semibold tracking-tight text-[#0b1622]">
                        Register your pharmacy
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Instant setup — create your account and start adding stock right away.
                      </p>
                    </div>
                    <StoreRegisterForm compact idPrefix="hero-reg" />
                  </div>
                }
              >
                <AuthAwareRegisterCard />
              </Suspense>
            </div>
          </div>
        </section>

        {/* Interactive store preview */}
        <section id="preview" className="border-b border-slate-200 bg-white py-14 sm:py-18 scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f766e]">
                What your customers see
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.025em] text-[#0b1622] sm:text-3xl">
                A clear, readable stock page — built like a real pharmacy register.
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                Try searching by medicine or salt below, or switch tabs to inspect the drug
                licence panel and Excel validation step.
              </p>
            </div>

            <div className="mt-8">
              <StorePreview />
            </div>
          </div>
        </section>

        {/* How it works — 3-step horizontal ledger */}
        <section id="how-it-works" className="border-b border-slate-200 bg-[#f6f7f8] py-14 sm:py-18 scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f766e]">
                How it works
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.025em] text-[#0b1622] sm:text-3xl">
                From signup to live store page in three simple steps.
              </h2>
            </div>

            <div className="mt-8 grid overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
              {STEPS.map((step) => (
                <div key={step.num} className="p-6 sm:p-7">
                  <span className="font-mono text-xs font-semibold text-[#0f766e]">
                    STEP {step.num}
                  </span>
                  <h3 className="mt-3 text-base font-semibold tracking-tight text-[#0b1622]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features — clean editorial matrix */}
        <section id="features" className="border-b border-slate-200 bg-white py-14 sm:py-18 scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f766e]">
                  Built for daily store operations
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-[-0.025em] text-[#0b1622] sm:text-3xl">
                  Everything included in your portal.
                </h2>
              </div>
              <a
                href="#register"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0f766e] hover:underline"
              >
                Create your store account
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-8 grid border-t border-slate-200 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, body }, i) => (
                <div
                  key={title}
                  className={`border-b border-slate-200 py-6 sm:px-5 ${
                    i % 2 === 1 ? "sm:border-l" : ""
                  } lg:border-l lg:first:border-l-0 lg:[&:nth-child(5)]:border-l-0`}
                >
                  <Icon className="h-5 w-5 text-[#0f766e]" strokeWidth={1.8} />
                  <h3 className="mt-3.5 text-[15px] font-semibold tracking-tight text-[#0b1622]">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Practical FAQ */}
        <section id="faq" className="border-b border-slate-200 bg-[#f6f7f8] py-14 sm:py-18 scroll-mt-24">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f766e]">
                Common questions
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.025em] text-[#0b1622]">
                Before you register
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Quick answers to the questions pharmacy owners usually ask before putting
                their stock list online.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 text-xs text-slate-500">
                <MessageSquare className="h-3.5 w-3.5 text-[#0f766e]" />
                Feedback &amp; complaint drawer built into every store page.
              </div>
            </div>
            <div className="lg:col-span-8">
              <HomeFaq />
            </div>
          </div>
        </section>

        {/* Bottom CTA band */}
        <section className="bg-[#0b1622] py-14 text-white sm:py-16">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
                Ready to put your medical store online?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Register your pharmacy now, claim your store URL, and upload your first
                medicine sheet in minutes.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/40 bg-teal-500/10 px-2.5 py-1 font-semibold text-teal-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
                  {SITE_SUPPORT_HOURS}
                </span>
                <a
                  href={SITE_PHONE_HREF}
                  className="inline-flex items-center gap-1.5 font-medium text-slate-200 transition-colors hover:text-white"
                >
                  <Phone className="h-3.5 w-3.5 text-teal-400" />
                  {SITE_PHONE}
                </a>
                <a
                  href={`mailto:${SITE_EMAIL}`}
                  className="inline-flex items-center gap-1.5 font-medium text-slate-200 transition-colors hover:text-white"
                >
                  <Mail className="h-3.5 w-3.5 text-teal-400" />
                  {SITE_EMAIL}
                </a>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="#register"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0f766e] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0d9488]"
              >
                Register your store
                <ArrowRight className="h-4 w-4" />
              </a>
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
            <BrandLogo
              size="sm"
              theme="dark"
              subtitle={SITE_UNIT}
            />

            <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium">
              <Link href="/register" className="hover:text-white transition-colors">
                Register store
              </Link>
              <Link href="/login" className="hover:text-white transition-colors">
                Sign in
              </Link>
              <a href="#preview" className="hover:text-white transition-colors">
                Live preview
              </a>
              <a href="#how-it-works" className="hover:text-white transition-colors">
                How it works
              </a>
              <a href="#faq" className="hover:text-white transition-colors">
                FAQ
              </a>
              <Link href="/blog" className="hover:text-white transition-colors">
                Blog
              </Link>
              <Link href="/contact" className="hover:text-white transition-colors">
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
