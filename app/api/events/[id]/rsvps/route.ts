import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  formatRsvpsAsCsv,
  getEventDashboardData,
} from "@/lib/dashboard-service";

export async function GET(
  request: Request,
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

  const format = new URL(request.url).searchParams.get("format");
  if (format === "csv") {
    const csv = formatRsvpsAsCsv(summary.rsvps);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="rsvps-${id.slice(0, 8)}.csv"`,
      },
    });
  }

  return NextResponse.json({
    comingCount: summary.comingCount,
    maybeCount: summary.maybeCount,
    cantComeCount: summary.cantComeCount,
    totalHeadcount: summary.totalHeadcount,
    headcountBySubEvent: summary.headcountBySubEvent,
    rsvps: summary.rsvps,
  });
}
