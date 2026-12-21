import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/store/"],
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/login",
          "/change-password",
          "/unauthorized",
          "/store/inventory",
          "/store/imports",
          "/store/categories",
          "/store/companies",
          "/store/staff",
          "/store/reports",
          "/store/settings",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
