import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — ${SITE_TAGLINE}`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7f8",
    theme_color: "#0f766e",
    icons: [
      {
        src: "/brand/upgrade-pharma-logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
