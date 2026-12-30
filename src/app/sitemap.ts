import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

/**
 * Only public platform marketing pages are listed here.
 * Individual medical store (/store/<slug>) URLs remain intentionally omitted
 * so tenants cannot be enumerated or discovered across stores.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date("2026-12-30T00:00:00.000Z");

  return [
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
  ];
}
