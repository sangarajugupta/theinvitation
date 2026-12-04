import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getEventDashboardData } from "@/lib/dashboard-service";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function AccountEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const { eventId } = await params;
  const summary = await getEventDashboardData(eventId, user.id);
  if (!summary) {
    notFound();
  }

  return <DashboardClient initialSummary={summary} user={user} />;
}
