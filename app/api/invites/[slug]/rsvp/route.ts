import { NextResponse } from "next/server";
import { createGuestRsvp } from "@/lib/guest-service";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const VALID_STATUSES = new Set(["yes", "maybe", "no"]);

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIp(request);
  const limit = checkRateLimit(`rsvp:${slug}:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many RSVP requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const body = await request.json().catch(() => ({}));
  const guestName = String(body.guestName || "").trim().slice(0, 100);
  const status = String(body.status || "").toLowerCase();
  const headcount = Number(body.headcount) || 1;
  const phone = body.phone ? String(body.phone).trim().slice(0, 20) : undefined;
  const subEventIds = Array.isArray(body.subEventIds)
    ? body.subEventIds.map(String)
    : undefined;

  if (!guestName) {
    return NextResponse.json(
      { error: "Please enter your name." },
      { status: 400 }
    );
  }

  if (!VALID_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "RSVP status must be yes, maybe, or no." },
      { status: 400 }
    );
  }

  const result = await createGuestRsvp(slug, {
    guestName,
    phone,
    status: status as "yes" | "maybe" | "no",
    headcount,
    subEventIds,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true, id: result.id }, { status: 201 });
}
