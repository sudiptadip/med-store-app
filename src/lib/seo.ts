export const SITE_NAME = "Upgrade Pharma";
export const SITE_UNIT = "A Unit of Krishna Industries";
export const SITE_EMAIL = "upgradedigital1989@gmail.com";
export const SITE_PHONE = "7980373694";
export const SITE_PHONE_HREF = "tel:+917980373694";
export const SITE_SUPPORT_HOURS = "24×7 Support";
export const SITE_TAGLINE = "Pharmacy Stock & Drug Licence Portal";
export const SITE_TITLE = "Upgrade Pharma — Put Your Medical Store Stock & Drug Licence Online";
export const SITE_DESCRIPTION =
  "Register your pharmacy in under a minute, upload your Excel stock sheet, display Form 20/21 drug licences and registered pharmacist details, and share one clean link with customers.";

export const SITE_KEYWORDS = [
  "pharmacy stock online",
  "medical store inventory software",
  "medicine availability link",
  "drug licence disclosure portal",
  "form 20 form 21 pharmacy portal",
  "excel medicine stock upload",
  "MRP PTR PTC display",
  "pharmacy QR code India",
  "registered pharmacist display",
  "medical store website India",
  "Upgrade Pharma",
  "Krishna Industries",
];

/**
 * Resolves the canonical public origin for metadataBase, sitemap, robots, and JSON-LD.
 */
export function getSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);

  if (!configured) {
    return "http://localhost:3000";
  }

  return configured.trim().replace(/\/+$/, "");
}
