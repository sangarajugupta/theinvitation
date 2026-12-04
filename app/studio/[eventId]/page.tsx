import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  getEventForOwner,
  listEventSummariesForOwner,
} from "@/lib/event-service";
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
  const [event, eventOptions] = await Promise.all([
    getEventForOwner(eventId, user.id),
    listEventSummariesForOwner(user.id),
  ]);
  if (!event) {
    notFound();
  }

  return (
    <StudioEditor
      initialEvent={event}
      allEvents={eventOptions}
      user={user}
    />
  );
}
