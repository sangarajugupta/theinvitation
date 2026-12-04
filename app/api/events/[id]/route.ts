import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEventForOwner, updateEventForOwner } from "@/lib/event-service";
import { MAX_EVENT_PHOTOS } from "@/lib/image-compress";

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
  return NextResponse.json({ event });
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

  if (Array.isArray(body.photos) && body.photos.length > MAX_EVENT_PHOTOS) {
    return NextResponse.json(
      { error: `Maximum ${MAX_EVENT_PHOTOS} photos allowed per invitation.` },
      { status: 400 }
    );
  }

  const updated = await updateEventForOwner(id, user.id, {
    type: body.type,
    line1: body.line1,
    line2: body.line2,
    smallText: body.smallText,
    ampText: body.ampText,
    dateDisplay: body.dateDisplay,
    eventDate: body.eventDate,
    city: body.city,
    upiId: body.upiId,
    upiQrUrl: body.upiQrUrl,
    giftText: body.giftText,
    videoUrl: body.videoUrl,
    defaultThemeSlug: body.defaultThemeSlug,
    subEvents: Array.isArray(body.subEvents) ? body.subEvents : undefined,
    photos: Array.isArray(body.photos) ? body.photos : undefined,
  });

  if (!updated) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  return NextResponse.json({ event: updated });
}
