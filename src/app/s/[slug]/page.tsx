import { Suspense } from "react";
import { redirect } from "next/navigation";

export default function LegacyPublicStoreRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f7f8]" />}>
      <RedirectLoader params={params} />
    </Suspense>
  );
}

async function RedirectLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<null> {
  const { slug } = await params;
  redirect(`/store/${encodeURIComponent(slug)}`);
}
