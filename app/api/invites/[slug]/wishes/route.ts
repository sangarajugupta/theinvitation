import { NextResponse } from "next/server";
import { createGuestWish } from "@/lib/guest-service";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIp(request);
  const limit = checkRateLimit(`wish:${slug}:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many wishes posted recently. Please wait a bit." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "A loved one").trim().slice(0, 80);
  const message = String(body.message || "").trim().slice(0, 500);

  if (!message) {
    return NextResponse.json(
      { error: "Please write a wish before posting." },
      { status: 400 }
    );
  }

  const result = await createGuestWish(slug, { name, message });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true, id: result.id }, { status: 201 });
}
