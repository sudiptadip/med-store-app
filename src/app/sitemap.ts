import type { MetadataRoute } from "next";
import { io } from "next/cache";
import { queryMany } from "@/lib/db/mssql";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await io();
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  try {
    const stores = await queryMany<{ Slug: string; UpdatedAt: Date }>(
      `SELECT [Slug], [UpdatedAt]
       FROM [dbo].[MedicalStores]
       WHERE [IsActive] = 1 AND [IsPublicVisible] = 1 AND [DeletedAt] IS NULL
       ORDER BY [UpdatedAt] DESC`
    );

    for (const store of stores) {
      entries.push({
        url: `${baseUrl}/store/${encodeURIComponent(store.Slug)}`,
        lastModified: store.UpdatedAt ? new Date(store.UpdatedAt) : undefined,
        changeFrequency: "daily",
        priority: 0.9,
      });
    }
  } catch (err) {
    console.error("[SITEMAP_ERROR]", err);
  }

  return entries;
}
