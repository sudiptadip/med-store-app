import { NextResponse, connection } from "next/server";
import { SITE_NAME, SITE_UNIT, getSiteUrl } from "@/lib/seo";
import { listPublishedBlogPosts } from "@/modules/blog/blog.service";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  // Always render live RSS from SQL Server at request time (never prerender during CI build).
  await connection();
  const siteUrl = getSiteUrl();
  const { items } = await listPublishedBlogPosts({ page: 1, pageSize: 50 });

  const rssItems = items
    .filter((post) => !post.NoIndex)
    .map((post) => {
      const link = `${siteUrl}/blog/${post.Slug}`;
      const pubDate = new Date(post.PublishedAt || post.CreatedAt).toUTCString();
      const description = post.MetaDescription || post.Excerpt || post.Title;
      const category = post.Category
        ? `\n      <category>${escapeXml(post.Category)}</category>`
        : "";
      return `    <item>
      <title>${escapeXml(post.Title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(description)}</description>
      <pubDate>${pubDate}</pubDate>${category}
      <author>${escapeXml(post.AuthorName)}</author>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE_NAME} Blog`)}</title>
    <link>${escapeXml(`${siteUrl}/blog`)}</link>
    <description>${escapeXml(`Pharmacy guides, Form 20/21 compliance updates, and stock management articles by ${SITE_NAME} (${SITE_UNIT}).`)}</description>
    <language>en-in</language>
    <atom:link href="${escapeXml(`${siteUrl}/blog/rss.xml`)}" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
