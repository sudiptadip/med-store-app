import Link from "next/link";
import { Store, ArrowLeft } from "lucide-react";

export default function StoreNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-muted-foreground">
          <Store className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">Medical store not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This store link may be incorrect, temporarily hidden, or no longer active. Please double-check
          the URL with your pharmacy.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-teal-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
