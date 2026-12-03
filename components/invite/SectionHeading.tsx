import type { SectionHeading as SectionHeadingType } from "@/lib/types";
import type { ThemeConfig } from "@/themes/registry";

interface SectionHeadingProps {
  heading: SectionHeadingType;
  theme: ThemeConfig;
}

export function SectionHeading({ heading, theme }: SectionHeadingProps) {
  return (
    <>
      <h3>{heading.title}</h3>
      {theme.h2 && <h2 className="h2">{heading.subtitle}</h2>}
      {theme.divider && <p className="divider">{theme.divider}</p>}
    </>
  );
}
