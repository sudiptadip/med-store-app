"use client";

import * as React from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  LogOut,
  ExternalLink,
  ShieldCheck,
  Store,
  LayoutDashboard,
  Building2,
  ClipboardList,
  Package,
  FileSpreadsheet,
  Settings,
  Users,
  Tags,
  Factory,
  BarChart3,
  BookOpen,
  PlusCircle,
  Loader2,
} from "lucide-react";
import { toast } from "react-toastify";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useNavigationProgress } from "@/components/shared/navigation-progress";

function NavLinkPendingSpinner() {
  const { pending } = useLinkStatus();
  return (
    <Loader2
      aria-hidden="true"
      data-pending={pending ? "true" : "false"}
      className="mv-link-pending ml-auto h-3.5 w-3.5 shrink-0 animate-spin text-teal-600"
    />
  );
}

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  stores: Building2,
  users: Users,
  categories: Tags,
  companies: Factory,
  reports: BarChart3,
  blog: BookOpen,
  audit: ClipboardList,
  inventory: Package,
  add: PlusCircle,
  imports: FileSpreadsheet,
  settings: Settings,
  external: ExternalLink,
} as const;

export type NavIconKey = keyof typeof NAV_ICONS;

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  exact?: boolean;
  external?: boolean;
}

export interface ShellUser {
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "STORE_ADMIN" | "STORE_STAFF";
  storeName?: string | null;
  storeSlug?: string | null;
  storeLogoUrl?: string | null;
}

export function DashboardShell({
  portalLabel,
  navItems,
  user,
  children,
}: {
  portalLabel: string;
  navItems: NavItem[];
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { isSlowNavigating, start: startProgress } = useNavigationProgress();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      toast.success("Signed out successfully.");
      startProgress();
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out. Please try again.");
      setSigningOut(false);
    }
  }

  function isActive(item: NavItem) {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-border px-5">
        <BrandLogo size="md" subtitle={portalLabel} />
      </div>

      {user.storeName && (
        <div className="mx-3 mt-4 rounded-lg border border-teal-200 bg-teal-50/70 p-3">
          <div className="flex items-center gap-2.5">
            {user.storeLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.storeLogoUrl}
                alt={user.storeName}
                className="h-9 w-9 shrink-0 rounded-md border border-teal-200 bg-white object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-teal-100 text-teal-800">
                <Store className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-teal-900">{user.storeName}</p>
              {user.storeSlug && (
                <Link
                  href={`/store/${user.storeSlug}`}
                  target="_blank"
                  className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-teal-700 hover:underline"
                >
                  View public page
                  <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          if (item.external) {
            return (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                <ExternalLink className="h-3.5 w-3.5 opacity-60" />
              </a>
            );
          }
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
              <NavLinkPendingSpinner />
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{user.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground hover:text-rose-700 hover:bg-rose-50"
          onClick={handleSignOut}
          isLoading={signingOut}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-muted-foreground hover:bg-secondary cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-foreground hover:bg-secondary cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold">{portalLabel}</span>
          </div>
          {user.storeSlug && (
            <Link
              href={`/store/${user.storeSlug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary"
            >
              Public page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </header>

        <main
          className={cn(
            "mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8 transition-opacity duration-200",
            isSlowNavigating && "opacity-60 pointer-events-none"
          )}
          aria-busy={isSlowNavigating || undefined}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
