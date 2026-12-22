import type { MetadataRoute } from "next";

/**
 * Intentionally empty so independent medical store (franchise) URLs
 * cannot be enumerated or discovered across tenants.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [];
}
