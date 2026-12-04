"use client";

import { Suspense, useCallback, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  decrementRequests,
  incrementRequests,
  startNavigation,
  stopNavigation,
} from "@/store/slices/uiSlice";

function RouteChangeWatcher({
  onRouteSettled,
}: {
  onRouteSettled: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? "";

  useEffect(() => {
    onRouteSettled();
  }, [pathname, searchKey, onRouteSettled]);

  return null;
}

function isNextPrefetchFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): boolean {
  const headers =
    init?.headers ?? (input instanceof Request ? input.headers : undefined);
  if (!headers) return false;

  if (headers instanceof Headers) {
    return (
      headers.has("Next-Router-Prefetch") ||
      headers.has("x-ti-silent") ||
      headers.get("purpose") === "prefetch"
    );
  }
  if (Array.isArray(headers)) {
    return headers.some(
      ([k, v]) =>
        k.toLowerCase() === "next-router-prefetch" ||
        k.toLowerCase() === "x-ti-silent" ||
        (k.toLowerCase() === "purpose" && v.toLowerCase() === "prefetch")
    );
  }
  const record = headers as Record<string, string>;
  return Boolean(
    record["Next-Router-Prefetch"] ||
      record["next-router-prefetch"] ||
      record["x-ti-silent"] ||
      record["purpose"] === "prefetch"
  );
}

export function GlobalLoader() {
  const dispatch = useAppDispatch();
  const navigating = useAppSelector((state) => state.ui.navigating);
  const activeRequests = useAppSelector((state) => state.ui.activeRequests);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSafetyTimer = () => {
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  const beginNavLoader = useCallback(() => {
    dispatch(startNavigation());
    clearSafetyTimer();
    safetyTimerRef.current = setTimeout(() => {
      dispatch(stopNavigation());
      safetyTimerRef.current = null;
    }, 10000);
  }, [dispatch]);

  const clearNavigation = useCallback(() => {
    clearSafetyTimer();
    dispatch(stopNavigation());
  }, [dispatch]);

  // Clear loader on back/forward cache restore or history pop
  useEffect(() => {
    const handleClear = () => clearNavigation();
    window.addEventListener("popstate", handleClear);
    window.addEventListener("pageshow", handleClear);
    return () => {
      window.removeEventListener("popstate", handleClear);
      window.removeEventListener("pageshow", handleClear);
    };
  }, [clearNavigation]);

  // Intercept internal <a> / <Link> clicks immediately
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") ?? "";
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;

        const currentPathAndQuery =
          window.location.pathname + window.location.search;
        const nextPathAndQuery = dest.pathname + dest.search;
        if (nextPathAndQuery === currentPathAndQuery) return;

        beginNavLoader();
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [beginNavLoader]);

  // Track user-initiated fetch requests via Redux uiSlice
  useEffect(() => {
    const originalFetch = window.fetch.bind(window);

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      if (isNextPrefetchFetch(input, init)) {
        return originalFetch(input, init);
      }

      dispatch(incrementRequests());
      try {
        return await originalFetch(input, init);
      } finally {
        dispatch(decrementRequests());
      }
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [dispatch]);

  useEffect(() => () => clearSafetyTimer(), []);

  const isVisible = navigating || activeRequests > 0;

  return (
    <>
      <Suspense fallback={null}>
        <RouteChangeWatcher onRouteSettled={clearNavigation} />
      </Suspense>

      {isVisible && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-x-0 top-0 z-[9999] h-[3px] overflow-hidden bg-[#fbe9e2]/70 pointer-events-none"
          >
            <div className="h-full w-1/2 bg-gradient-to-r from-[#b4453a] via-[#d98b3a] to-[#b4453a] animate-ti-loader" />
          </div>

          <div
            role="status"
            aria-live="polite"
            className="fixed left-1/2 top-4 z-[9999] inline-flex -translate-x-1/2 items-center gap-2.5 rounded-full bg-[#1d1b1a]/95 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-sm pointer-events-none"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            <span>{navigating ? "Loading page…" : "Working…"}</span>
          </div>
        </>
      )}
    </>
  );
}
