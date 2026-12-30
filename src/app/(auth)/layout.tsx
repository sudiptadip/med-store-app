import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-teal-50/60 via-background to-background px-4 py-12">
      <Link href="/" className="mb-8">
        <BrandLogo size="lg" subtitle="Pharmacy Stock & Licence Portal" />
      </Link>
      <div className="w-full max-w-lg">{children}</div>
    </div>
  );
}
