import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEventForOwner, updateEventForOwner } from "@/lib/event-service";
import type { InviteSubEvent } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const event = await getEventForOwner(id, user.id);
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  return NextResponse.json({ subEvents: event.subEvents });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const event = await getEventForOwner(id, user.id);
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const newItem: InviteSubEvent = {
    id: crypto.randomUUID(),
    name: String(body.name || "New Function").trim(),
    when: String(body.when || "Date & Time").trim(),
    where: String(body.where || "Venue").trim(),
    note: body.note ? String(body.note).trim() : undefined,
    mapsQuery: String(body.mapsQuery || body.where || "").trim(),
  };

  const updated = await updateEventForOwner(id, user.id, {
    subEvents: [...event.subEvents, newItem],
  });
  return NextResponse.json({ subEvents: updated?.subEvents ?? [] }, { status: 201 });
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
  if (!Array.isArray(body.subEvents)) {
    return NextResponse.json({ error: "subEvents array required" }, { status: 400 });
  }

  const updated = await updateEventForOwner(id, user.id, {
    subEvents: body.subEvents,
  });
  if (!updated) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  return NextResponse.json({ subEvents: updated.subEvents });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const event = await getEventForOwner(id, user.id);
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const subEventId = new URL(request.url).searchParams.get("subEventId");
  if (!subEventId) {
    return NextResponse.json({ error: "subEventId required" }, { status: 400 });
  }

  const updated = await updateEventForOwner(id, user.id, {
    subEvents: event.subEvents.filter((se) => se.id !== subEventId),
  });
  return NextResponse.json({ subEvents: updated?.subEvents ?? [] });
}
