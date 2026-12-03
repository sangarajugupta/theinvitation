import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getAdminThemes, toggleAdminThemeActive } from "@/lib/admin-service";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const themes = await getAdminThemes();
  return NextResponse.json({ themes });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const slug = String(body.slug || "").trim();
  if (!slug || typeof body.active !== "boolean") {
    return NextResponse.json(
      { error: "slug and active boolean are required." },
      { status: 400 }
    );
  }

  const ok = await toggleAdminThemeActive(slug, body.active);
  if (!ok) {
    return NextResponse.json({ error: "Theme update failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
