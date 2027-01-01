import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";
import { getServerActor } from "@/lib/auth/server-session";
import { hasRole } from "@/lib/auth/guards";
import { HomeHeader } from "@/components/home/home-header";
import { BrandLogo } from "@/components/ui/brand-logo";
import { BlogShareActions } from "@/components/blog/blog-share-actions";
import { BlogMarkdown } from "@/modules/blog/markdown";
import { parseTags } from "@/modules/blog/blog.schemas";
import {
  getPublishedBlogPostBySlug,
  getRelatedBlogPosts,
  incrementBlogPostViews,
} from "@/modules/blog/blog.service";
import {
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONE,
  SITE_PHONE_HREF,
  SITE_SUPPORT_HOURS,
  SITE_UNIT,
  getSiteUrl,
} from "@/lib/seo";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function formatDate(value: string | Date | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);
  if (!post) {
    return {
      title: "Article Not Found",
      robots: { index: false, follow: false },
    };
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = post.CanonicalUrl || `${siteUrl}/blog/${post.Slug}`;
  const title = post.MetaTitle || post.Title;
  const description =
    post.MetaDescription ||
    post.Excerpt ||
    `Read ${post.Title} on ${SITE_NAME} — ${SITE_UNIT}.`;
  const keywords = post.MetaKeywords
    ? parseTags(post.MetaKeywords)
    : parseTags(post.Tags);
  const publishedIso = new Date(post.PublishedAt || post.CreatedAt).toISOString();
  const modifiedIso = new Date(post.UpdatedAt).toISOString();
  const explicitImage = post.OgImageUrl || post.CoverImageUrl;

  return {
    title,
    description,
    keywords: keywords.length > 0 ? keywords : undefined,
    authors: [{ name: post.AuthorName }],
    creator: post.AuthorName,
    publisher: SITE_NAME,
    category: post.Category || undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      locale: "en_IN",
      url: canonicalUrl,
      siteName: SITE_NAME,
      title,
      description,
      publishedTime: publishedIso,
      modifiedTime: modifiedIso,
      authors: [post.AuthorName],
      section: post.Category || undefined,
      tags: parseTags(post.Tags),
      ...(explicitImage
        ? {
            images: [
              {
                url: explicitImage,
                alt: post.CoverImageAlt || post.Title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(explicitImage ? { images: [explicitImage] } : {}),
    },
    robots: post.NoIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
  };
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

function BlogPostFallback() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6">
      <div className="h-3 w-40 animate-pulse rounded bg-slate-200/70" />
      <div className="h-10 w-4/5 animate-pulse rounded bg-slate-200/70" />
      <div className="h-5 w-full animate-pulse rounded bg-slate-200/60" />
      <div className="mt-8 space-y-3 rounded-2xl border border-slate-200 bg-white p-8">
        <div className="h-4 w-full animate-pulse rounded bg-slate-200/60" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-slate-200/60" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200/60" />
      </div>
    </div>
  );
}

export default function BlogPostPage({ params }: PageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f8] text-slate-900">
      <Suspense fallback={<HomeHeader dashboardHref={null} userName={null} />}>
        <AuthAwareHeader />
      </Suspense>

      <main className="flex-1">
        <Suspense fallback={<BlogPostFallback />}>
          <BlogPostContent params={params} />
        </Suspense>
      </main>

      <footer className="border-t border-slate-800 bg-[#08111b] py-8 text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs sm:flex-row sm:items-center sm:px-6">
          <BrandLogo size="sm" theme="dark" subtitle={SITE_UNIT} />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-300">
            <span className="font-semibold text-teal-300">{SITE_SUPPORT_HOURS}</span>
            <a href={SITE_PHONE_HREF} className="inline-flex items-center gap-1 hover:text-white">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              {SITE_PHONE}
            </a>
            <a href={`mailto:${SITE_EMAIL}`} className="inline-flex items-center gap-1 hover:text-white">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              {SITE_EMAIL}
            </a>
          </div>
          <p className="text-slate-500">
            © 2026 {SITE_NAME} · {SITE_UNIT}.
          </p>
        </div>
      </footer>
    </div>
  );
}

async function BlogPostContent({ params }: PageProps) {
  await io();
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);
  if (!post) notFound();

  const related = await getRelatedBlogPosts({
    category: post.Category,
    excludeSlug: post.Slug,
    limit: 3,
  });

  // Fire-and-forget view increment
  void incrementBlogPostViews(post.PostId);

  const siteUrl = getSiteUrl();
  const postUrl = `${siteUrl}/blog/${post.Slug}`;
  const canonicalUrl = post.CanonicalUrl || postUrl;
  const tags = parseTags(post.Tags);
  const publishedIso = new Date(post.PublishedAt || post.CreatedAt).toISOString();
  const modifiedIso = new Date(post.UpdatedAt).toISOString();
  const wordCount = post.Content.trim().split(/\s+/).filter(Boolean).length;
  const ogImage = post.OgImageUrl || post.CoverImageUrl || `${siteUrl}/blog/${post.Slug}/opengraph-image`;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${canonicalUrl}#article`,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonicalUrl,
        },
        headline: post.Title,
        description: post.MetaDescription || post.Excerpt || post.Title,
        image: [ogImage],
        datePublished: publishedIso,
        dateModified: modifiedIso,
        inLanguage: "en-IN",
        wordCount,
        timeRequired: `PT${post.ReadingTimeMinutes}M`,
        articleSection: post.Category || "Pharmacy Guides",
        keywords: post.MetaKeywords || post.Tags || undefined,
        author: {
          "@type": "Organization",
          name: post.AuthorName,
        },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: siteUrl,
          logo: {
            "@type": "ImageObject",
            url: `${siteUrl}/brand/upgrade-pharma-logo.png`,
          },
          parentOrganization: {
            "@type": "Organization",
            name: "Krishna Industries",
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}/blog` },
          { "@type": "ListItem", position: 3, name: post.Title, item: canonicalUrl },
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
      {/* Article Header */}
        <article>
          <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-14">
              {/* Breadcrumb */}
              <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <Link href="/" className="hover:text-[#0f766e]">
                  Home
                </Link>
                <span>/</span>
                <Link href="/blog" className="hover:text-[#0f766e]">
                  Blog
                </Link>
                {post.Category && (
                  <>
                    <span>/</span>
                    <Link
                      href={`/blog?category=${encodeURIComponent(post.Category)}`}
                      className="text-[#0f766e] hover:underline"
                    >
                      {post.Category}
                    </Link>
                  </>
                )}
              </nav>

              <h1 className="text-3xl font-bold leading-[1.18] tracking-[-0.03em] text-[#0b1622] sm:text-4xl">
                {post.Title}
              </h1>

              {post.Excerpt && (
                <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                  {post.Excerpt}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#0b1622]">
                  <UserRound className="h-3.5 w-3.5 text-[#0f766e]" />
                  {post.AuthorName}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <time dateTime={publishedIso}>
                    {formatDate(post.PublishedAt || post.CreatedAt)}
                  </time>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {post.ReadingTimeMinutes} min read
                </span>
              </div>
            </div>
          </header>

          {/* Article Body */}
          <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-12">
            {post.CoverImageUrl && (
              <figure className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.CoverImageUrl}
                  alt={post.CoverImageAlt || post.Title}
                  className="aspect-[16/9] w-full object-cover"
                />
                {post.CoverImageAlt && (
                  <figcaption className="px-4 py-2.5 text-xs text-slate-500">
                    {post.CoverImageAlt}
                  </figcaption>
                )}
              </figure>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-10">
              <BlogMarkdown content={post.Content} />

              {/* Tags + Share Footer */}
              <div className="mt-10 flex flex-col gap-5 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/blog?tag=${encodeURIComponent(tag)}`}
                      className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-[#0f766e]"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
                <BlogShareActions title={post.Title} url={postUrl} />
              </div>
            </div>

            {/* Back to Blog */}
            <div className="mt-6">
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0f766e] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to all articles
              </Link>
            </div>
          </div>
        </article>

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="border-t border-slate-200 bg-white py-12">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <h2 className="text-xl font-bold tracking-tight text-[#0b1622]">
                Related Articles
              </h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => (
                  <Link
                    key={item.PostId}
                    href={`/blog/${item.Slug}`}
                    className="group flex flex-col rounded-xl border border-slate-200 bg-[#f6f7f8] p-5 transition-all hover:border-[#0f766e]/40 hover:bg-white hover:shadow-sm"
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      {item.Category && (
                        <span className="font-semibold text-[#0f766e]">{item.Category}</span>
                      )}
                      <span>· {item.ReadingTimeMinutes} min read</span>
                    </div>
                    <h3 className="mt-2 font-semibold leading-snug text-[#0b1622] group-hover:text-[#0f766e]">
                      {item.Title}
                    </h3>
                    {item.Excerpt && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {item.Excerpt}
                      </p>
                    )}
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0f766e]">
                      Read more
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CTA Band */}
        <section className="bg-[#0b1622] py-12 text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight">
                Put your medical store online with {SITE_NAME}
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                {SITE_UNIT} · Need help? {SITE_SUPPORT_HOURS}: {SITE_PHONE} · {SITE_EMAIL}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0f766e] px-5 text-sm font-medium text-white hover:bg-[#0d9488]"
              >
                Register your store
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-10 items-center rounded-lg border border-slate-600 px-4 text-sm font-medium text-slate-100 hover:bg-slate-800"
              >
                Contact us
              </Link>
            </div>
          </div>
        </section>
    </>
  );
}
