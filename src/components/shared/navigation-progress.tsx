"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

interface NavigationProgressContextValue {
  /** Whether a page-to-page navigation is currently in flight. */
  isNavigating: boolean;
  /** True only after a short grace delay so fast clicks stay crisp. */
  isSlowNavigating: boolean;
  /** Manually trigger the navigation loader (useful before router.push). */
  start: () => void;
  /** Manually complete/clear the navigation loader. */
  done: () => void;
}

const NavigationProgressContext = React.createContext<NavigationProgressContextValue>({
  isNavigating: false,
  isSlowNavigating: false,
  start: () => {},
  done: () => {},
});

export function useNavigationProgress() {
  return React.useContext(NavigationProgressContext);
}

const SLOW_INDICATOR_DELAY_MS = 280;
const SAFETY_TIMEOUT_MS = 15_000;
const COMPLETE_FADE_MS = 240;

function shouldTrackAnchorClick(event: MouseEvent): boolean {
  if (event.defaultPrevented) return false;
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;

  const target = event.target;
  if (!(target instanceof Element)) return false;

  const anchor = target.closest("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  if (anchor.hasAttribute("data-no-progress")) return false;
  if (anchor.hasAttribute("download")) return false;

  const targetAttr = anchor.getAttribute("target");
  if (targetAttr && targetAttr !== "_self") return false;

  const rawHref = anchor.getAttribute("href");
  if (!rawHref) return false;
  if (
    rawHref.startsWith("#") ||
    rawHref.startsWith("mailto:") ||
    rawHref.startsWith("tel:") ||
    rawHref.startsWith("javascript:")
  ) {
    return false;
  }

  let nextUrl: URL;
  try {
    nextUrl = new URL(anchor.href, window.location.href);
  } catch {
    return false;
  }

  // Only track same-origin navigations
  if (nextUrl.origin !== window.location.origin) return false;

  // Skip API downloads and RSS feed links
  if (nextUrl.pathname.startsWith("/api/")) return false;
  if (nextUrl.pathname.endsWith(".xml")) return false;

  // Skip clicking a link to the exact same path + query
  const currentKey = `${window.location.pathname}${window.location.search}`;
  const nextKey = `${nextUrl.pathname}${nextUrl.search}`;
  if (currentKey === nextKey) return false;

  return true;
}

function RouteChangeWatcher({ onRouteChange }: { onRouteChange: (routeKey: string) => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchStr = searchParams.toString();
  const routeKey = searchStr ? `${pathname}?${searchStr}` : pathname;

  React.useEffect(() => {
    onRouteChange(routeKey);
  }, [routeKey, onRouteChange]);

  return null;
}

export function NavigationProgressProvider({ children }: { children: React.ReactNode }) {
  const [isNavigating, setIsNavigating] = React.useState(false);
  const [isSlowNavigating, setIsSlowNavigating] = React.useState(false);
  const [barVisible, setBarVisible] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  const activeRef = React.useRef(false);
  const lastRouteKeyRef = React.useRef<string | null>(null);
  const trickleTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const slowTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = React.useCallback(() => {
    if (trickleTimerRef.current) {
      clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (slowTimerRef.current) {
      clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const done = React.useCallback(() => {
    clearTimers();
    if (!activeRef.current) return;
    activeRef.current = false;

    setProgress(100);
    setIsSlowNavigating(false);

    hideTimerRef.current = setTimeout(() => {
      setBarVisible(false);
      setIsNavigating(false);
      setProgress(0);
    }, COMPLETE_FADE_MS);
  }, [clearTimers]);

  const start = React.useCallback(() => {
    clearTimers();
    activeRef.current = true;
    setIsNavigating(true);
    setIsSlowNavigating(false);
    setBarVisible(true);
    setProgress((prev) => (prev > 12 && prev < 90 ? prev : 18));

    trickleTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 92) return prev;
        if (prev < 40) return prev + Math.random() * 9 + 4;
        if (prev < 70) return prev + Math.random() * 5 + 2;
        return prev + Math.random() * 2 + 0.6;
      });
    }, 260);

    slowTimerRef.current = setTimeout(() => {
      if (activeRef.current) {
        setIsSlowNavigating(true);
      }
    }, SLOW_INDICATOR_DELAY_MS);

    safetyTimerRef.current = setTimeout(() => {
      done();
    }, SAFETY_TIMEOUT_MS);
  }, [clearTimers, done]);

  const handleRouteChange = React.useCallback(
    (routeKey: string) => {
      if (lastRouteKeyRef.current === null) {
        lastRouteKeyRef.current = routeKey;
        return;
      }
      if (lastRouteKeyRef.current !== routeKey) {
        lastRouteKeyRef.current = routeKey;
        done();
      }
    },
    [done]
  );

  // Listen for internal link clicks & browser history navigation
  React.useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (shouldTrackAnchorClick(event)) {
        start();
      }
    };

    const handlePopState = () => {
      const currentKey = window.location.search
        ? `${window.location.pathname}${window.location.search}`
        : window.location.pathname;
      if (lastRouteKeyRef.current !== null && lastRouteKeyRef.current !== currentKey) {
        start();
      }
    };

    document.addEventListener("click", handleClick);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleClick);
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
  }, [start, clearTimers]);

  const contextValue = React.useMemo<NavigationProgressContextValue>(
    () => ({ isNavigating, isSlowNavigating, start, done }),
    [isNavigating, isSlowNavigating, start, done]
  );

  return (
    <NavigationProgressContext.Provider value={contextValue}>
      <React.Suspense fallback={null}>
        <RouteChangeWatcher onRouteChange={handleRouteChange} />
      </React.Suspense>

      {/* Top edge progress bar */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[10000] h-[3px] transition-opacity duration-200 ${
          barVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="mv-progress-bar-shine relative h-full overflow-hidden bg-gradient-to-r from-[#0f766e] via-[#0d9488] to-[#2dd4bf] shadow-[0_0_10px_rgba(13,148,136,0.55)] transition-[width] duration-200 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>

      {/* Delayed floating status pill shown when server response is slow */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={`pointer-events-none fixed left-1/2 top-4 z-[9999] -translate-x-1/2 transition-all duration-200 ${
          isSlowNavigating
            ? "translate-y-0 opacity-100 scale-100"
            : "-translate-y-2 opacity-0 scale-95"
        }`}
      >
        {isSlowNavigating && (
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/90 bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-teal-900 shadow-lg shadow-slate-900/10 backdrop-blur-md">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0f766e]" />
            <span>Loading page…</span>
          </div>
        )}
      </div>

      {children}
    </NavigationProgressContext.Provider>
  );
}
