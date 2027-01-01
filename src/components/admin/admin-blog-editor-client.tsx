"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bold,
  Code,
  ExternalLink,
  Eye,
  Globe,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  PenLine,
  Quote,
  Save,
} from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { BlogMarkdown } from "@/modules/blog/markdown";

export interface BlogPostEditorData {
  PostId?: string;
  Title: string;
  Slug: string;
  Excerpt: string | null;
  Content: string;
  CoverImageUrl: string | null;
  CoverImageAlt: string | null;
  Category: string | null;
  Tags: string | null;
  AuthorName: string;
  Status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  IsFeatured: boolean;
  ReadingTimeMinutes: number;
  MetaTitle: string | null;
  MetaDescription: string | null;
  MetaKeywords: string | null;
  CanonicalUrl: string | null;
  OgImageUrl: string | null;
  NoIndex: boolean;
  PublishedAt: string | null;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

function estimateReadingMinutes(text: string): number {
  const words = text
    .replace(/[#>*_`\-\[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function AdminBlogEditorClient({
  mode,
  initialPost,
}: {
  mode: "create" | "edit";
  initialPost?: BlogPostEditorData;
}) {
  const router = useRouter();
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const [slugTouched, setSlugTouched] = React.useState(mode === "edit");
  const [previewTab, setPreviewTab] = React.useState<"write" | "preview">("write");
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState(initialPost?.Title ?? "");
  const [slug, setSlug] = React.useState(initialPost?.Slug ?? "");
  const [excerpt, setExcerpt] = React.useState(initialPost?.Excerpt ?? "");
  const [content, setContent] = React.useState(initialPost?.Content ?? "");
  const [coverImageUrl, setCoverImageUrl] = React.useState(initialPost?.CoverImageUrl ?? "");
  const [coverImageAlt, setCoverImageAlt] = React.useState(initialPost?.CoverImageAlt ?? "");
  const [category, setCategory] = React.useState(initialPost?.Category ?? "Guides");
  const [tags, setTags] = React.useState(initialPost?.Tags ?? "");
  const [authorName, setAuthorName] = React.useState(
    initialPost?.AuthorName ?? "Upgrade Pharma Editorial"
  );
  const [status, setStatus] = React.useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">(
    initialPost?.Status ?? "DRAFT"
  );
  const [isFeatured, setIsFeatured] = React.useState(Boolean(initialPost?.IsFeatured));

  // SEO fields
  const [metaTitle, setMetaTitle] = React.useState(initialPost?.MetaTitle ?? "");
  const [metaDescription, setMetaDescription] = React.useState(
    initialPost?.MetaDescription ?? ""
  );
  const [metaKeywords, setMetaKeywords] = React.useState(initialPost?.MetaKeywords ?? "");
  const [canonicalUrl, setCanonicalUrl] = React.useState(initialPost?.CanonicalUrl ?? "");
  const [ogImageUrl, setOgImageUrl] = React.useState(initialPost?.OgImageUrl ?? "");
  const [noIndex, setNoIndex] = React.useState(Boolean(initialPost?.NoIndex));

  const effectiveSlug = slug.trim() || slugify(title);
  const readingMinutes = estimateReadingMinutes(content);
  const previewTitle = metaTitle.trim() || title.trim() || "Your Article Headline";
  const previewDesc =
    metaDescription.trim() ||
    excerpt.trim() ||
    "Add a compelling meta description (120–160 characters) to improve click-through rates from Google Search.";

  function insertSnippet(before: string, after = "", placeholder = "text") {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  async function handleSubmit(e: React.FormEvent, overrideStatus?: "DRAFT" | "PUBLISHED") {
    e.preventDefault();
    if (title.trim().length < 3) {
      toast.error("Title must be at least 3 characters.");
      return;
    }
    if (content.trim().length < 20) {
      toast.error("Content must be at least 20 characters.");
      return;
    }

    const payload = {
      title: title.trim(),
      slug: effectiveSlug,
      excerpt: excerpt.trim() || null,
      content: content.trim(),
      coverImageUrl: coverImageUrl.trim() || null,
      coverImageAlt: coverImageAlt.trim() || null,
      category: category.trim() || null,
      tags: tags.trim() || null,
      authorName: authorName.trim() || "Upgrade Pharma Editorial",
      status: overrideStatus ?? status,
      isFeatured,
      readingTimeMinutes: readingMinutes,
      metaTitle: metaTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
      metaKeywords: metaKeywords.trim() || null,
      canonicalUrl: canonicalUrl.trim() || null,
      ogImageUrl: ogImageUrl.trim() || null,
      noIndex,
    };

    setSaving(true);
    try {
      const url =
        mode === "edit" && initialPost?.PostId
          ? `/api/v1/admin/blog/${initialPost.PostId}`
          : "/api/v1/admin/blog";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fieldMsg = json?.error?.fieldErrors
          ? Object.values(json.error.fieldErrors).flat().join(" ")
          : null;
        toast.error(fieldMsg || json?.error?.message || "Failed to save blog post.");
        return;
      }

      toast.success(
        mode === "create"
          ? "Blog post created successfully!"
          : "Blog post updated successfully!"
      );
      if (mode === "create" && json?.data?.PostId) {
        router.push(`/admin/blog/${json.data.PostId}`);
      } else {
        setStatus(payload.status);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => handleSubmit(e)} className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/blog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blog Posts
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {mode === "edit" && status === "PUBLISHED" && effectiveSlug && (
            <Link href={`/blog/${effectiveSlug}`} target="_blank">
              <Button type="button" variant="outline" size="sm">
                <ExternalLink className="mr-1.5 h-4 w-4" />
                View Live
              </Button>
            </Link>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={(e) => handleSubmit(e, "DRAFT")}
          >
            Save Draft
          </Button>
          <Button
            type="button"
            size="sm"
            isLoading={saving}
            onClick={(e) => handleSubmit(e, "PUBLISHED")}
          >
            <Save className="mr-1.5 h-4 w-4" />
            {status === "PUBLISHED" ? "Update & Publish" : "Publish Now"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Article Content</CardTitle>
              <CardDescription>
                Supports Markdown headings, bold, italic, lists, quotes, code blocks, links, and tables.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="blog-title">Title *</Label>
                <Input
                  id="blog-title"
                  value={title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setTitle(nextTitle);
                    if (!slugTouched) setSlug(slugify(nextTitle));
                  }}
                  placeholder="e.g., How to Display Form 20 & 21 Drug Licences Online"
                  maxLength={200}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-slug">URL Slug *</Label>
                <div className="flex items-center rounded-md border border-input bg-muted/40">
                  <span className="px-3 text-xs text-muted-foreground font-mono">/blog/</span>
                  <Input
                    id="blog-slug"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugify(e.target.value));
                    }}
                    placeholder="form-20-21-drug-licence-guide"
                    className="border-0 bg-transparent font-mono text-sm focus-visible:ring-0"
                    maxLength={180}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-excerpt">Excerpt / Summary</Label>
                <Textarea
                  id="blog-excerpt"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Short 1–2 sentence summary shown on the blog listing page and social cards..."
                  rows={2}
                  maxLength={500}
                />
                <p className="text-right text-[11px] text-muted-foreground">
                  {excerpt.length}/500
                </p>
              </div>

              {/* Content Editor + Live Preview Tabs */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="blog-content">Body (Markdown) *</Label>
                  <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewTab("write")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        previewTab === "write"
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground"
                      }`}
                    >
                      <PenLine className="h-3.5 w-3.5" />
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab("preview")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        previewTab === "preview"
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground"
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                  </div>
                </div>

                {previewTab === "write" ? (
                  <>
                    <div className="flex flex-wrap items-center gap-1 rounded-t-md border border-b-0 border-input bg-muted/30 p-1.5">
                      {[
                        { icon: Heading2, label: "H2", before: "\n## ", after: "", ph: "Section Heading" },
                        { icon: Heading3, label: "H3", before: "\n### ", after: "", ph: "Subheading" },
                        { icon: Bold, label: "Bold", before: "**", after: "**", ph: "bold text" },
                        { icon: Italic, label: "Italic", before: "*", after: "*", ph: "italic text" },
                        { icon: List, label: "List", before: "\n- ", after: "", ph: "List item" },
                        { icon: Quote, label: "Quote", before: "\n> ", after: "", ph: "Important note" },
                        { icon: Code, label: "Code", before: "`", after: "`", ph: "code" },
                        { icon: Link2, label: "Link", before: "[", after: "](https://)", ph: "Link text" },
                      ].map(({ icon: Icon, label, before, after, ph }) => (
                        <button
                          key={label}
                          type="button"
                          title={label}
                          onClick={() => insertSnippet(before, after, ph)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-background text-slate-700 cursor-pointer"
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                      <span className="ml-auto px-2 text-[11px] text-muted-foreground">
                        ~{readingMinutes} min read
                      </span>
                    </div>
                    <Textarea
                      ref={textareaRef}
                      id="blog-content"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Write your article in Markdown..."
                      rows={18}
                      className="rounded-t-none font-mono text-sm leading-relaxed"
                      required
                    />
                  </>
                ) : (
                  <div className="min-h-[360px] rounded-md border border-input bg-white p-6">
                    {content.trim() ? (
                      <BlogMarkdown content={content} />
                    ) : (
                      <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* SEO & Social Metadata Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                SEO &amp; Social Metadata
              </CardTitle>
              <CardDescription>
                Optimize how this article appears in Google Search, WhatsApp, and social media previews.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Live Google SERP Preview */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Search Result Preview
                </p>
                <p className="mt-2 truncate text-xs text-slate-600">
                  upgradepharma › blog › {effectiveSlug || "your-post-slug"}
                </p>
                <p className="mt-0.5 line-clamp-1 text-lg font-medium text-[#1a0dab]">
                  {previewTitle}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#4d5156]">
                  {previewDesc}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="seo-title">Meta Title</Label>
                  <span
                    className={`text-[11px] ${
                      metaTitle.length > 60 ? "text-amber-600 font-medium" : "text-muted-foreground"
                    }`}
                  >
                    {metaTitle.length}/60 recommended
                  </span>
                </div>
                <Input
                  id="seo-title"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder={title || "Custom Google search title"}
                  maxLength={160}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="seo-desc">Meta Description</Label>
                  <span
                    className={`text-[11px] ${
                      metaDescription.length > 160
                        ? "text-amber-600 font-medium"
                        : "text-muted-foreground"
                    }`}
                  >
                    {metaDescription.length}/160 recommended
                  </span>
                </div>
                <Textarea
                  id="seo-desc"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Concise summary for search engines (120–160 characters)..."
                  rows={3}
                  maxLength={320}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="seo-keywords">Meta Keywords</Label>
                <Input
                  id="seo-keywords"
                  value={metaKeywords}
                  onChange={(e) => setMetaKeywords(e.target.value)}
                  placeholder="form 20 drug licence, pharmacy excel upload, medical store website"
                  maxLength={500}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="seo-canonical">Canonical URL (optional)</Label>
                  <Input
                    id="seo-canonical"
                    value={canonicalUrl}
                    onChange={(e) => setCanonicalUrl(e.target.value)}
                    placeholder="https://example.com/blog/..."
                    maxLength={500}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seo-og">OpenGraph Image URL (optional)</Label>
                  <Input
                    id="seo-og"
                    value={ogImageUrl}
                    onChange={(e) => setOgImageUrl(e.target.value)}
                    placeholder="Defaults to dynamic OG card"
                    maxLength={500}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium">Hide from search engines (noindex)</p>
                  <p className="text-xs text-muted-foreground">
                    Excludes this post from Google indexing and sitemap.xml.
                  </p>
                </div>
                <Switch checked={noIndex} onCheckedChange={setNoIndex} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Publishing Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="blog-status">Status</Label>
                <select
                  id="blog-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "DRAFT" | "PUBLISHED" | "ARCHIVED")
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium">Featured Post</p>
                  <p className="text-xs text-muted-foreground">
                    Highlight at the top of /blog.
                  </p>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-author">Author Name</Label>
                <Input
                  id="blog-author"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  maxLength={120}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-category">Category</Label>
                <Input
                  id="blog-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Compliance, Guides, Pharmacy Insights"
                  maxLength={100}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-tags">Tags (comma separated)</Label>
                <Input
                  id="blog-tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="Form 20, Excel, MRP, India"
                  maxLength={500}
                />
              </div>

              <Button type="submit" className="w-full" isLoading={saving}>
                <Save className="mr-1.5 h-4 w-4" />
                Save Changes
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cover Image</CardTitle>
              <CardDescription>Optional hero image URL and alt text for SEO.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cover-url">Image URL</Label>
                <Input
                  id="cover-url"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://... or /images/..."
                  maxLength={500}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cover-alt">Alt Text (accessibility &amp; SEO)</Label>
                <Input
                  id="cover-alt"
                  value={coverImageAlt}
                  onChange={(e) => setCoverImageAlt(e.target.value)}
                  placeholder="Describe the image clearly"
                  maxLength={200}
                />
              </div>
              {coverImageUrl.trim() && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={coverImageUrl.trim()}
                  alt={coverImageAlt || title || "Cover preview"}
                  className="aspect-video w-full rounded-lg border border-border object-cover"
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
