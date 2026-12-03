"use client";

import { useEffect, useRef } from "react";
import type { ThemeConfig } from "@/themes/registry";

interface HeroProps {
  theme: ThemeConfig;
  small: string;
  n1: string;
  amp: string;
  n2: string;
  date: string;
  city: string;
}

export function Hero({ theme, small, n1, amp, n2, date, city }: HeroProps) {
  const n1Ref = useRef<HTMLHeadingElement>(null);
  const n2Ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const fit = (el: HTMLHeadingElement | null) => {
      if (!el) return;
      el.style.fontSize = "";
      const len = (el.textContent || "").trim().length;
      if (len > 10) {
        const baseSize = parseFloat(getComputedStyle(el).fontSize);
        if (!Number.isNaN(baseSize)) {
          el.style.fontSize = `${baseSize * Math.max(0.5, 10 / len)}px`;
        }
      }
    };
    const runFit = () => {
      fit(n1Ref.current);
      fit(n2Ref.current);
    };
    runFit();
    if (document.fonts?.ready) {
      document.fonts.ready.then(runFit).catch(() => {});
    }
  }, [n1, n2, theme.slug]);

  return (
    <section className="hero">
      <div className={`hero-inner${theme.frame ? " frame" : ""}`}>
        <div className="ornament">
          {theme.ornKind === "line" ? (
            <div className="line" />
          ) : theme.ornKind === "houseSvg" ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V21h14V9.5" />
              <path d="M10 21v-6h4v6" />
            </svg>
          ) : (
            theme.ornText
          )}
        </div>
        <p className="small">{small}</p>
        <h1 ref={n1Ref} className="names n1">
          {n1}
        </h1>
        <div className="amp">{amp}</div>
        <h1 ref={n2Ref} className="names n2">
          {n2}
        </h1>
        {theme.heroDivider !== "" && (
          <p className="divider">{theme.heroDivider || "✦ ✦ ✦"}</p>
        )}
        <p className="date">{date}</p>
        {city && <p className="small city">{city}</p>}
      </div>
    </section>
  );
}
