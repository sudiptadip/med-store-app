import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerActor } from "@/lib/auth/server-session";
import { hasRole } from "@/lib/auth/guards";

/**
 * There is intentionally no public home page or store directory.
 * Each medical store (franchise) operates on its own isolated URL (/store/<slug>)
 * and authenticated portal (/store). Super Admin uses /admin.
 */
export default function RootEntryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <RootRedirect />
    </Suspense>
  );
}

async function RootRedirect(): Promise<null> {
  const actor = await getServerActor();

  if (!actor) {
    redirect("/login");
  }

  if (actor.mustChangePassword) {
    redirect("/change-password");
  }

  if (hasRole(actor, "SUPER_ADMIN")) {
    redirect("/admin");
  }

  redirect("/store");
}
