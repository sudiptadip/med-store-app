import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Mail,
  Phone,
  Rss,
  Search,
  Star,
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
  getSiteUrl,
} from "@/lib/seo";
import { listPublishedBlogPosts, type BlogPostSummary } from "@/modules/blog/blog.service";
import { parseTags } from "@/modules/blog/blog.schemas";

export const metadata: Metadata = {
  title: "Blog — Pharmacy Guides, Drug Licence & Compliance Insights",
  description: `Practical guides for Indian medical stores on Form 20/21 drug licence disclosure, Excel stock uploads, MRP/PTR/PTC pricing, and digital pharmacy management by ${SITE_NAME}.`,
  keywords: [
    "pharmacy blog India",
    "medical store compliance guides",
    "form 20 form 21 drug licence",
    "pharmacy excel stock upload",
    "MRP PTR PTC guide",
    "Upgrade Pharma blog",
  ],
  alternates: {
    canonical: "/blog",
    types: {
      "application/rss+xml": "/blog/rss.xml",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/blog",
    siteName: SITE_NAME,
    title: `Blog | ${SITE_NAME} — ${SITE_UNIT}`,
    description:
      "Practical guides for Indian pharmacies on drug licence compliance, Excel inventory uploads, pricing transparency, and online visibility.",
  },
  twitter: {
    card: "summary_large_image",
    title: `Blog | ${SITE_NAME}`,
    description:
      "Practical guides for Indian pharmacies on drug licence compliance, Excel inventory uploads, and pricing transparency.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

function formatDate(value: string | Date | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

async function AuthAwareHeader() {
  const actor = await getServerActor();
  if (!actor) return <HomeHeader dashboardHref={null} userName={null} />;
  const dashboardHref = actor.mustChangePassword
    ? "/change-password"
    : hasRole(actor, "SUPER_ADMIN")
      ? "/admin"
      : "/store";
  return <HomeHeader dashboardHref={dashboardHref} userName={actor.fullName} />;
}

function CoverFallback({ category }: { category: string | null }) {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#0b1622] via-[#0f3d42] to-[#0f766e] p-5 text-white">
      <span className="inline-flex w-fit items-center rounded-full border border-teal-300/30 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-teal-100">
        {category || "Pharmacy Guide"}
      </span>
      <div className="flex items-center gap-2 text-xs text-teal-100/80">
        <BookOpen className="h-4 w-4" />
        <span>{SITE_NAME}</span>
      </div>
    </div>
  );
}

function PostCard({ post }: { post: BlogPostSummary }) {
  const tags = parseTags(post.Tags).slice(0, 3);
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-all hover:border-[#0f766e]/40 hover:shadow-md">
      <Link href={`/blog/${post.Slug}`} className="relative block aspect-[16/9] overflow-hidden bg-slate-100">
        {post.CoverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.CoverImageUrl}
            alt={post.CoverImageAlt || post.Title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <CoverFallback category={post.Category} />
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {post.Category && (
            <span className="font-semibold text-[#0f766e]">{post.Category}</span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.ReadingTimeMinutes} min read
          </span>
          {(post.PublishedAt || post.CreatedAt) && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(post.PublishedAt || post.CreatedAt)}
            </span>
          )}
        </div>

        <h2 className="mt-2.5 text-lg font-bold leading-snug tracking-tight text-[#0b1622] group-hover:text-[#0f766e]">
          <Link href={`/blog/${post.Slug}`}>{post.Title}</Link>
        </h2>

        {post.Excerpt && (
          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
            {post.Excerpt}
          </p>
        )}

        {tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-[#0f766e]"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
          <span className="font-medium text-slate-500">{post.AuthorName}</span>
          <Link
            href={`/blog/${post.Slug}`}
            className="inline-flex items-center gap-1 font-semibold text-[#0f766e] group-hover:translate-x-0.5 transition-transform"
          >
            Read article
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

interface BlogPageProps {
  searchParams: Promise<{ q?: string; category?: string; tag?: string; page?: string }>;
}

function BlogFeedFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <div className="aspect-[16/9] animate-pulse bg-slate-200/70" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-24 animate-pulse rounded bg-slate-200/70" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200/70" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-200/60" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200/60" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BlogPage({ searchParams }: BlogPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f8] text-slate-900">
      <Suspense fallback={<HomeHeader dashboardHref={null} userName={null} />}>
        <AuthAwareHeader />
      </Suspense>

      <main className="flex-1">
        <Suspense fallback={<BlogFeedFallback />}>
          <BlogFeedContent searchParams={searchParams} />
        </Suspense>
      </main>

      <footer className="border-t border-slate-800 bg-[#08111b] py-8 text-slate-400">
        <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <BrandLogo size="sm" theme="dark" subtitle={SITE_UNIT} />
            <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium">
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <Link href="/blog" className="text-white transition-colors">
                Blog
              </Link>
              <Link href="/register" className="hover:text-white transition-colors">
                Register store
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
              <a href={SITE_PHONE_HREF} className="inline-flex items-center gap-1.5 hover:text-white">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                {SITE_PHONE}
              </a>
              <a href={`mailto:${SITE_EMAIL}`} className="inline-flex items-center gap-1.5 hover:text-white">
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

async function BlogFeedContent({ searchParams }: BlogPageProps) {
  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const category = sp.category?.trim() || "";
  const tag = sp.tag?.trim() || "";
  const page = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);
  const pageSize = 9;

  const { items, total, categories, tableMissing } = await listPublishedBlogPosts({
    q: q || undefined,
    category: category || undefined,
    tag: tag || undefined,
    page,
    pageSize,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const isFiltered = Boolean(q || category || tag || page > 1);
  const featured = !isFiltered ? items.find((p) => p.IsFeatured) ?? null : null;
  const gridPosts = featured ? items.filter((p) => p.PostId !== featured.PostId) : items;

  const siteUrl = getSiteUrl();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${siteUrl}/blog#blog`,
        name: `${SITE_NAME} Blog`,
        description:
          "Pharmacy compliance, drug licence display, Excel inventory guides, and insights for Indian medical stores.",
        url: `${siteUrl}/blog`,
        inLanguage: "en-IN",
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          logo: {
            "@type": "ImageObject",
            url: `${siteUrl}/brand/upgrade-pharma-logo.png`,
          },
          parentOrganization: {
            "@type": "Organization",
            name: "Krishna Industries",
          },
        },
        blogPost: items.slice(0, 10).map((post) => ({
          "@type": "BlogPosting",
          headline: post.Title,
          url: `${siteUrl}/blog/${post.Slug}`,
          datePublished: post.PublishedAt
            ? new Date(post.PublishedAt).toISOString()
            : new Date(post.CreatedAt).toISOString(),
          author: { "@type": "Organization", name: post.AuthorName },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}/blog` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      {/* Hero */}
        <section className="ledger-bg border-b border-slate-200">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0f766e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e]" aria-hidden="true" />
                  {SITE_NAME} Resources · {SITE_UNIT}
                </div>
                <h1 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-[#0b1622] sm:text-4xl">
                  Pharmacy Guides &amp; Blog
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-600 sm:text-base">
                  Actionable guides on Form 20/21 drug licence disclosure, bulk Excel stock
                  management, MRP/PTR/PTC pricing clarity, and growing trust with patients online.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <form action="/blog" method="GET" className="relative">
                  {category && <input type="hidden" name="category" value={category} />}
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="search"
                    name="q"
                    defaultValue={q}
                    placeholder="Search articles..."
                    aria-label="Search blog articles"
                    className="h-9 w-60 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0f766e] focus:outline-none"
                  />
                </form>
                <a
                  href="/blog/rss.xml"
                  title="RSS Feed"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Rss className="h-3.5 w-3.5 text-amber-600" />
                  RSS
                </a>
              </div>
            </div>

            {/* Category filter pills */}
            {categories.length > 0 && (
              <div className="mt-7 flex flex-wrap items-center gap-2">
                <Link
                  href="/blog"
                  className={`rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                    !category && !tag
                      ? "border-[#0f766e] bg-[#0f766e] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0b1622]"
                  }`}
                >
                  All Articles
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.Category}
                    href={`/blog?category=${encodeURIComponent(cat.Category)}`}
                    className={`rounded-full border px-3.5 py-1 text-xs font-medium transition-colors ${
                      category === cat.Category
                        ? "border-[#0f766e] bg-[#0f766e] text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0b1622]"
                    }`}
                  >
                    {cat.Category} ({cat.PostCount})
                  </Link>
                ))}
              </div>
            )}

            {(q || tag) && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>
                  Showing results
                  {q ? ` for "${q}"` : ""}
                  {tag ? ` tagged #${tag}` : ""} ({total})
                </span>
                <Link href="/blog" className="font-semibold text-[#0f766e] hover:underline">
                  Clear filters
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Content */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          {tableMissing ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-amber-600" />
              <h2 className="mt-3 text-lg font-semibold text-amber-950">
                Blog database setup pending
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-sm text-amber-900/80">
                Run{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                  database/11_create_blog_tables.sql
                </code>{" "}
                on <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">MedStorePlatformDb</code>{" "}
                to enable blog articles and the Super Admin blog editor.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
              <h2 className="mt-3 text-lg font-semibold text-[#0b1622]">No articles found</h2>
              <p className="mt-1.5 text-sm text-slate-500">
                {isFiltered
                  ? "Try clearing your search or choosing another category."
                  : "Fresh pharmacy guides and compliance updates are coming soon."}
              </p>
              {isFiltered && (
                <Link
                  href="/blog"
                  className="mt-4 inline-flex h-9 items-center rounded-lg bg-[#0f766e] px-4 text-sm font-medium text-white hover:bg-[#115e59]"
                >
                  View all articles
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-10">
              {/* Featured post hero */}
              {featured && (
                <article className="group grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12">
                  <Link
                    href={`/blog/${featured.Slug}`}
                    className="relative block min-h-[240px] bg-slate-100 lg:col-span-6"
                  >
                    {featured.CoverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={featured.CoverImageUrl}
                        alt={featured.CoverImageAlt || featured.Title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <CoverFallback category={featured.Category} />
                    )}
                  </Link>
                  <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 font-semibold text-amber-700">
                        <Star className="h-3 w-3 fill-amber-500" />
                        Featured
                      </span>
                      {featured.Category && (
                        <span className="font-semibold text-[#0f766e]">{featured.Category}</span>
                      )}
                      <span className="text-slate-500">
                        {featured.ReadingTimeMinutes} min read
                      </span>
                    </div>
                    <h2 className="mt-3 text-2xl font-bold leading-tight tracking-[-0.02em] text-[#0b1622] group-hover:text-[#0f766e] sm:text-3xl">
                      <Link href={`/blog/${featured.Slug}`}>{featured.Title}</Link>
                    </h2>
                    {featured.Excerpt && (
                      <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                        {featured.Excerpt}
                      </p>
                    )}
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
                      <span>
                        By <strong className="text-slate-700">{featured.AuthorName}</strong> ·{" "}
                        {formatDate(featured.PublishedAt || featured.CreatedAt)}
                      </span>
                      <Link
                        href={`/blog/${featured.Slug}`}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#0f766e]"
                      >
                        Read full guide
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              )}

              {/* Grid */}
              {gridPosts.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {gridPosts.map((post) => (
                    <PostCard key={post.PostId} post={post} />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <nav
                  aria-label="Blog pagination"
                  className="flex items-center justify-center gap-2 pt-4"
                >
                  {page > 1 && (
                    <Link
                      href={`/blog?${new URLSearchParams({
                        ...(q ? { q } : {}),
                        ...(category ? { category } : {}),
                        ...(tag ? { tag } : {}),
                        page: String(page - 1),
                      }).toString()}`}
                      className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      « Previous
                    </Link>
                  )}
                  <span className="px-3 text-xs text-slate-500">
                    Page {page} of {totalPages}
                  </span>
                  {page < totalPages && (
                    <Link
                      href={`/blog?${new URLSearchParams({
                        ...(q ? { q } : {}),
                        ...(category ? { category } : {}),
                        ...(tag ? { tag } : {}),
                        page: String(page + 1),
                      }).toString()}`}
                      className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Next »
                    </Link>
                  )}
                </nav>
              )}
            </div>
          )}
        </section>
    </>
  );
}
