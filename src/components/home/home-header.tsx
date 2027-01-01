"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";

interface HomeHeaderProps {
  dashboardHref: string | null;
  userName: string | null;
}

export function HomeHeader({ dashboardHref, userName }: HomeHeaderProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      {/* Grounded top utility strip matching the storefront */}
      <div className="bg-[#0b1622] px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-slate-200">
        Upgrade Pharma · A Unit of Krishna Industries · Built for retail &amp; hospital medical stores
      </div>

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <BrandLogo size="md" subtitle="A Unit of Krishna Industries" />
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
          <a href="#preview" className="hover:text-[#0b1622] transition-colors">
            Preview
          </a>
          <a href="#how-it-works" className="hover:text-[#0b1622] transition-colors">
            How it works
          </a>
          <a href="#features" className="hover:text-[#0b1622] transition-colors">
            Features
          </a>
          <a href="#faq" className="hover:text-[#0b1622] transition-colors">
            FAQ
          </a>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {dashboardHref ? (
            <>
              {userName && (
                <span className="text-xs text-slate-500 truncate max-w-[140px]">
                  {userName}
                </span>
              )}
              <Link
                href={dashboardHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0f766e] px-4 text-sm font-medium text-white transition-colors hover:bg-[#115e59]"
              >
                Open dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0b1622]"
              >
                Sign in
              </Link>
              <a
                href="#register"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0f766e] px-4 text-sm font-medium text-white transition-colors hover:bg-[#115e59]"
              >
                Register store
              </a>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 md:hidden">
          <nav className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            {[
              { href: "#preview", label: "Preview" },
              { href: "#how-it-works", label: "How it works" },
              { href: "#features", label: "Features" },
              { href: "#faq", label: "FAQ" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-slate-50"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#0f766e] px-4 text-sm font-medium text-white"
              >
                Open dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <a
                  href="#register"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0f766e] px-4 text-sm font-medium text-white"
                >
                  Register store
                </a>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
