"use client";

import { useEffect, useState } from "react";
import type { SectionHeading as SectionHeadingType } from "@/lib/types";
import type { ThemeConfig } from "@/themes/registry";
import { SectionHeading } from "@/components/invite/SectionHeading";

interface CountdownProps {
  iso: string;
  heading: SectionHeadingType;
  theme: ThemeConfig;
}

interface TimeParts {
  days: number;
  hrs: number;
  min: number;
  sec: number;
}

function computeParts(iso: string): TimeParts {
  const target = new Date(iso).getTime();
  const ms = Number.isNaN(target) ? 0 : Math.max(0, target - Date.now());
  return {
    days: Math.floor(ms / 86_400_000),
    hrs: Math.floor(ms / 3_600_000) % 24,
    min: Math.floor(ms / 60_000) % 60,
    sec: Math.floor(ms / 1000) % 60,
  };
}

export function Countdown({ iso, heading, theme }: CountdownProps) {
  const [parts, setParts] = useState<TimeParts | null>(null);

  useEffect(() => {
    const update = () => setParts(computeParts(iso));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [iso]);

  const items: Array<[string, string]> = parts
    ? [
        [String(parts.days).padStart(2, "0"), "Days"],
        [String(parts.hrs).padStart(2, "0"), "Hrs"],
        [String(parts.min).padStart(2, "0"), "Min"],
        [String(parts.sec).padStart(2, "0"), "Sec"],
      ]
    : [
        ["--", "Days"],
        ["--", "Hrs"],
        ["--", "Min"],
        ["--", "Sec"],
      ];

  return (
    <section>
      <SectionHeading heading={heading} theme={theme} />
      <div className="count" data-iso={iso}>
        {items.map(([val, label]) => (
          <div key={label}>
            <b>{val}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
