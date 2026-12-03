import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createEventForOwner, listEventsForOwner } from "@/lib/event-service";
import type { OccasionType, ThemeSlug } from "@/lib/types";
import { OCCASIONS } from "@/themes/occasions";
import { THEMES } from "@/themes/registry";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const events = await listEventsForOwner(user.id);
  return NextResponse.json({ events });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const occasion: OccasionType =
    body.occasion in OCCASIONS ? body.occasion : "wedding";
  const theme: ThemeSlug | undefined = THEMES.some((t) => t.slug === body.theme)
    ? body.theme
    : undefined;

  const event = await createEventForOwner(user.id, occasion, theme);
  return NextResponse.json({ event }, { status: 201 });
}
