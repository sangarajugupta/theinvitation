import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createCheckoutOrder } from "@/lib/razorpay";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const eventId = String(body.eventId || "").trim();
  if (!eventId) {
    return NextResponse.json(
      { error: "eventId is required." },
      { status: 400 }
    );
  }

  const result = await createCheckoutOrder(user.id, eventId);
  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json(result, { status: 201 });
}
