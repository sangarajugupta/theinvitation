import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEventForOwner } from "@/lib/event-service";
import { MAX_EVENT_PHOTOS, MAX_UPLOAD_BYTES } from "@/lib/image-compress";
import { createServiceSupabaseClient } from "@/lib/supabase";

const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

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
  const kind = body.kind === "qr" || body.kind === "cover" ? body.kind : "photo";
  if (kind === "photo" && event.photos.length >= MAX_EVENT_PHOTOS + 4) {
    return NextResponse.json(
      { error: `Maximum ${MAX_EVENT_PHOTOS} photos allowed per invitation. Save or remove existing photos first.` },
      { status: 400 }
    );
  }
  if (
    typeof body.sizeBytes === "number" &&
    body.sizeBytes > MAX_UPLOAD_BYTES
  ) {
    return NextResponse.json(
      { error: "Image must be 2 MB or smaller after compression." },
      { status: 400 }
    );
  }

  const contentType = String(body.contentType || "image/webp");
  const ext = ALLOWED_MIME_EXT[contentType];
  if (!ext) {
    return NextResponse.json(
      { error: "Only WebP, JPEG, or PNG images are supported." },
      { status: 400 }
    );
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase Storage is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.",
      },
      { status: 501 }
    );
  }

  const objectPath = `${event.id}/${kind}/${crypto.randomUUID()}.${ext}`;
  const { data: signed, error } = await supabase.storage
    .from("invite-media")
    .createSignedUploadUrl(objectPath);

  if (error || !signed) {
    return NextResponse.json(
      { error: error?.message || "Could not create upload ticket." },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = supabase.storage
    .from("invite-media")
    .getPublicUrl(objectPath);

  return NextResponse.json({
    uploadUrl: signed.signedUrl,
    token: signed.token,
    path: signed.path,
    publicUrl: publicUrlData.publicUrl,
  });
}
