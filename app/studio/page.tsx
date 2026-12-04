import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  createEventForOwner,
  listEventSummariesForOwner,
} from "@/lib/event-service";
import type { OccasionType, ThemeSlug } from "@/lib/types";
import { OCCASIONS } from "@/themes/occasions";
import { THEMES } from "@/themes/registry";

export const dynamic = "force-dynamic";

export default async function StudioEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ occasion?: string; theme?: string }>;
}) {
  const user = await getSessionUser();
  const params = await searchParams;

  if (!user) {
    const qs = new URLSearchParams();
    if (params.occasion) qs.set("occasion", params.occasion);
    if (params.theme) qs.set("theme", params.theme);
    const query = qs.toString();
    redirect(query ? `/login?${query}` : "/login");
  }

  const events = await listEventSummariesForOwner(user.id);
  if (events.length > 0 && !params.occasion && !params.theme) {
    redirect(`/studio/${events[0].id}`);
  }

  const occasion: OccasionType =
    params.occasion && params.occasion in OCCASIONS
      ? (params.occasion as OccasionType)
      : "wedding";
  const theme: ThemeSlug | undefined =
    params.theme && THEMES.some((t) => t.slug === params.theme)
      ? (params.theme as ThemeSlug)
      : undefined;

  const created = await createEventForOwner(user.id, occasion, theme);
  redirect(`/studio/${created.id}`);
}
