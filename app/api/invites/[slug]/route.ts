import { NextResponse } from "next/server";
import { getInviteBySlug } from "@/lib/invite-loader";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const invite = await getInviteBySlug(slug);

  if (!invite) {
    return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  }

  return NextResponse.json(invite, {
    headers: { "Cache-Control": "no-store" },
  });
}
