import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { CreateStoreForm } from "@/components/stores/create-store-form";

export default function NewStorePage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/stores"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to medical stores
      </Link>
      <PageHeader
        title="Register Medical Store"
        description="Create a new isolated pharmacy tenant with its own login credentials and unique public URL."
      />
      <CreateStoreForm />
    </div>
  );
}
