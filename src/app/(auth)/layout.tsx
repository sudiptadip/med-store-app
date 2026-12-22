import Link from "next/link";
import { Activity } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-teal-50/60 via-background to-background px-4 py-12">
      <Link href="/login" className="mb-8 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
          <Activity className="h-5 w-5" />
        </div>
        <div>
          <p className="text-lg font-semibold leading-none tracking-tight text-foreground">
            MedVerify
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Medicine Availability Platform</p>
        </div>
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
