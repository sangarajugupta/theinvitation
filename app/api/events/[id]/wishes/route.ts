import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getEventDashboardData,
  toggleWishApprovalForOwner,
} from "@/lib/dashboard-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const summary = await getEventDashboardData(id, user.id);
  if (!summary) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  return NextResponse.json({ wishes: summary.wishes });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  if (!body.wishId || typeof body.approved !== "boolean") {
    return NextResponse.json(
      { error: "wishId and approved boolean are required." },
      { status: 400 }
    );
  }

  const ok = await toggleWishApprovalForOwner(
    id,
    user.id,
    String(body.wishId),
    body.approved
  );
  if (!ok) {
    return NextResponse.json({ error: "Wish not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
