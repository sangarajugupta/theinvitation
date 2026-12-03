import { NextResponse } from "next/server";
import { OCCASION_LIST } from "@/themes/occasions";
import { THEMES } from "@/themes/registry";

export async function GET() {
  return NextResponse.json({
    plan: {
      slug: "launch-199",
      name: "Launch Offer — All Themes & Unlimited Share Links",
      priceInr: 199,
      originalPriceInr: 999,
    },
    occasions: OCCASION_LIST.map((o) => ({
      type: o.type,
      label: o.label,
      emoji: o.emoji,
      fieldLabels: o.fieldLabels,
    })),
    themes: THEMES.map((t) => ({
      slug: t.slug,
      occasion: t.occasion,
      name: t.name,
      desc: t.desc,
      swatchColors: t.swatchColors,
    })),
  });
}
