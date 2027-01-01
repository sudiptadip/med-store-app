import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSiteUrl } from "@/lib/seo";
import { listPublishedBlogSitemapEntries } from "@/modules/blog/blog.service";

/**
 * Only public platform marketing pages and published (indexable) blog posts are listed here.
 * Individual medical store (/store/<slug>) URLs remain intentionally omitted
 * so tenants cannot be enumerated or discovered across stores.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Always generate live sitemap from SQL Server at request time (never prerender empty during CI build).
  await connection();
  const baseUrl = getSiteUrl();
  const lastModified = new Date("2026-12-30T00:00:00.000Z");
  const blogEntries = await listPublishedBlogSitemapEntries();

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/register`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified:
        blogEntries[0]?.UpdatedAt ? new Date(blogEntries[0].UpdatedAt) : lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const blogPostPages: MetadataRoute.Sitemap = blogEntries.map((entry) => ({
    url: `${baseUrl}/blog/${entry.Slug}`,
    lastModified: new Date(entry.UpdatedAt || entry.PublishedAt || lastModified),
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...staticPages, ...blogPostPages];
}
