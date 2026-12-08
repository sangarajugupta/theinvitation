"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ScrollablePhoneFrameProps {
  children: React.ReactNode;
  frameClassName: string;
  frameStyle?: React.CSSProperties;
  viewportClassName: string;
  viewportStyle?: React.CSSProperties;
  interactive?: boolean;
  compact?: boolean;
  showNotch?: boolean;
  hintLabel?: string;
  resetKey?: string;
}

/**
 * Wraps an invite preview inside a phone bezel with visible scrollbar styling,
 * a subtle bottom fade, and an interactive scroll-down cue pill until the user scrolls.
 */
export function ScrollablePhoneFrame({
  children,
  frameClassName,
  frameStyle,
  viewportClassName,
  viewportStyle,
  interactive = true,
  compact = false,
  showNotch = false,
  hintLabel,
  resetKey,
}: ScrollablePhoneFrameProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [hasScrolled, setHasScrolled] = useState(false);

  const syncScrollState = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    setHasScrolled(el.scrollTop > 16);
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.scrollTop = 0;
    setHasScrolled(false);
  }, [resetKey]);

  const handleScrollDownClick = () => {
    const el = viewportRef.current;
    if (!el) return;
    el.scrollBy({ top: compact ? 180 : 240, behavior: "smooth" });
  };

  const pillText = hintLabel ?? (compact ? "Scroll" : "Scroll inside");

  return (
    <div className={frameClassName} style={frameStyle}>
      {showNotch && (
        <div className="pointer-events-none absolute top-0 left-1/2 z-20 h-[26px] w-[120px] -translate-x-1/2 rounded-b-2xl bg-[#111]" />
      )}

      <div
        ref={viewportRef}
        onScroll={interactive ? syncScrollState : undefined}
        className={`${viewportClassName} ${
          interactive ? "preview-phone-scroll" : "pointer-events-none"
        }`}
        style={viewportStyle}
      >
        {children}
      </div>

      {interactive && !hasScrolled && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent ${
              compact ? "h-11" : "h-16"
            }`}
          />
          <button
            type="button"
            onClick={handleScrollDownClick}
            aria-label="Scroll down inside invite preview"
            className={`absolute left-1/2 z-30 -translate-x-1/2 inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/25 bg-[#1d1b1a]/88 font-semibold text-white shadow-lg backdrop-blur-md transition hover:bg-black whitespace-nowrap ${
              compact
                ? "bottom-1.5 px-2 py-0.5 text-[10px]"
                : "bottom-3 px-3 py-1 text-[11px]"
            }`}
          >
            <span className="inline-block animate-ti-scroll-nudge" aria-hidden="true">
              ↓
            </span>
            <span>{pillText}</span>
          </button>
        </>
      )}
    </div>
  );
}
