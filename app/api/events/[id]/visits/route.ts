import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getEventDashboardData } from "@/lib/dashboard-service";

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

  return NextResponse.json({
    totalOpens: summary.totalOpens,
    opensByLink: summary.opensByLink,
  });
}
