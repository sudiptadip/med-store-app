import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/register", "/contact", "/blog", "/blog/"],
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/login",
          "/change-password",
          "/unauthorized",
          "/s/",
          "/store/",
          "/store",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
