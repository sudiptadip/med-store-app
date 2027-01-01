import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  SITE_EMAIL,
  SITE_PHONE,
  SITE_PHONE_HREF,
  SITE_SUPPORT_HOURS,
  SITE_UNIT,
} from "@/lib/seo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-teal-50/60 via-background to-background px-4 py-12">
      <Link href="/" className="mb-8">
        <BrandLogo size="lg" subtitle={SITE_UNIT} />
      </Link>
      <div className="w-full max-w-lg">{children}</div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-600" aria-hidden="true" />
          {SITE_SUPPORT_HOURS}
        </span>
        <a
          href={SITE_PHONE_HREF}
          className="inline-flex items-center gap-1 transition-colors hover:text-[#0b1622]"
        >
          <Phone className="h-3.5 w-3.5 text-teal-700" />
          {SITE_PHONE}
        </a>
        <a
          href={`mailto:${SITE_EMAIL}`}
          className="inline-flex items-center gap-1 transition-colors hover:text-[#0b1622]"
        >
          <Mail className="h-3.5 w-3.5 text-teal-700" />
          {SITE_EMAIL}
        </a>
      </div>
    </div>
  );
}
