import { redirect } from "next/navigation";

export default async function DashboardEventRedirectPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  redirect(`/account/${encodeURIComponent(eventId)}`);
}
