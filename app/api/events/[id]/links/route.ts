import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  createShareLinkForOwner,
  deleteShareLinkForOwner,
  getEventForOwner,
  updateShareLinkForOwner,
} from "@/lib/event-service";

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
  return NextResponse.json({ links: event.shareLinks });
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
  const body = await request.json().catch(() => ({}));

  const link = await createShareLinkForOwner(id, user.id, {
    label: String(body.label || "New Group").trim(),
    themeSlug: body.themeSlug,
    subEventIds: Array.isArray(body.subEventIds) ? body.subEventIds : undefined,
    sections: body.sections,
  });

  if (!link) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  return NextResponse.json({ link }, { status: 201 });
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
  if (!body.linkId) {
    return NextResponse.json({ error: "linkId is required" }, { status: 400 });
  }

  const link = await updateShareLinkForOwner(id, user.id, String(body.linkId), {
    label: body.label,
    themeSlug: body.themeSlug,
    subEventIds: Array.isArray(body.subEventIds) ? body.subEventIds : undefined,
    sections: body.sections,
    active: typeof body.active === "boolean" ? body.active : undefined,
  });

  if (!link) {
    return NextResponse.json({ error: "Share link not found" }, { status: 404 });
  }
  return NextResponse.json({ link });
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
  const linkId = new URL(request.url).searchParams.get("linkId");
  if (!linkId) {
    return NextResponse.json({ error: "linkId is required" }, { status: 400 });
  }

  const ok = await deleteShareLinkForOwner(id, user.id, linkId);
  if (!ok) {
    return NextResponse.json({ error: "Share link not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
