import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getEventForOwner, listEventsForOwner } from "@/lib/event-service";
import { StudioEditor } from "@/components/studio/StudioEditor";

export const dynamic = "force-dynamic";

export default async function StudioEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const { eventId } = await params;
  const [event, allEvents] = await Promise.all([
    getEventForOwner(eventId, user.id),
    listEventsForOwner(user.id),
  ]);
  if (!event) {
    notFound();
  }

  const eventOptions = allEvents.map((ev) => ({
    id: ev.id,
    title: `${ev.line1} ${ev.ampText || "&"} ${ev.line2}`.trim(),
    type: ev.type,
    status: ev.status,
  }));

  return (
    <StudioEditor
      initialEvent={event}
      allEvents={eventOptions}
      userLabel={user.email || user.name || "Host"}
      userEmail={user.email || ""}
    />
  );
}
