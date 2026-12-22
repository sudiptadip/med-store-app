import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        disallow: [
          "/",
          "/admin",
          "/admin/",
          "/api/",
          "/login",
          "/change-password",
          "/unauthorized",
          "/s/",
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
  };
}
