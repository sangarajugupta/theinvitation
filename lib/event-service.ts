import crypto from "crypto";
import {
  buildDefaultEventPayload,
  generateUnguessableSlug,
  getDevStore,
  type StudioEventRecord,
  type StudioShareLink,
} from "@/lib/dev-store";
import { createServiceSupabaseClient } from "@/lib/supabase";
import type {
  InvitePhoto,
  InviteSectionsConfig,
  InviteSubEvent,
  OccasionType,
  ThemeSlug,
} from "@/lib/types";
import { THEMES } from "@/themes/registry";

const DEFAULT_SECTIONS: InviteSectionsConfig = {
  countdown: true,
  photos: true,
  video: true,
  events: true,
  rsvp: true,
  gifts: true,
  wishes: true,
};

const VALID_THEMES = new Set<string>(THEMES.map((t) => t.slug));
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatDateDisplayFromIso(isoOrDate: string): string {
  if (!isoOrDate) return "";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "long" }).toUpperCase();
  return `${day} · ${month} · ${d.getFullYear()}`;
}

async function resolveThemeMap(
  supabase: NonNullable<ReturnType<typeof createServiceSupabaseClient>>
) {
  const { data } = await supabase.from("themes").select("id, slug");
  const slugToId = new Map<string, string>();
  const idToSlug = new Map<string, ThemeSlug>();
  for (const row of data ?? []) {
    slugToId.set(row.slug, row.id);
    if (VALID_THEMES.has(row.slug)) {
      idToSlug.set(row.id, row.slug as ThemeSlug);
    }
  }
  return { slugToId, idToSlug };
}

export interface EventSummaryItem {
  id: string;
  title: string;
  type: OccasionType;
  status: "draft" | "published" | "archived";
}

export async function listEventSummariesForOwner(
  ownerId: string
): Promise<EventSummaryItem[]> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return Array.from(getDevStore().events.values())
      .filter((e) => e.ownerId === ownerId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((e) => ({
        id: e.id,
        title: `${e.line1} ${e.ampText || "&"} ${e.line2}`.trim(),
        type: e.type,
        status: e.status,
      }));
  }

  const { data: rows } = await supabase
    .from("events")
    .select("id, line1, amp_text, line2, type, status")
    .eq("owner_id", ownerId)
    .order("updated_at", { ascending: false });

  return (rows ?? []).map((r) => ({
    id: r.id,
    title: `${r.line1} ${r.amp_text || "&"} ${r.line2}`.trim(),
    type: r.type as OccasionType,
    status: r.status as "draft" | "published" | "archived",
  }));
}

export async function listEventsForOwner(
  ownerId: string
): Promise<StudioEventRecord[]> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return Array.from(getDevStore().events.values())
      .filter((e) => e.ownerId === ownerId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  const [{ data: rows }, { idToSlug }] = await Promise.all([
    supabase
      .from("events")
      .select("*")
      .eq("owner_id", ownerId)
      .order("updated_at", { ascending: false }),
    resolveThemeMap(supabase),
  ]);

  const eventsList = rows ?? [];
  if (eventsList.length === 0) return [];

  const eventIds = eventsList.map((e) => e.id);
  const [{ data: subRows }, { data: mediaRows }, { data: linkRows }] =
    await Promise.all([
      supabase
        .from("sub_events")
        .select("*")
        .in("event_id", eventIds)
        .order("sort_order", { ascending: true }),
      supabase
        .from("media")
        .select("*")
        .in("event_id", eventIds)
        .eq("kind", "photo")
        .order("sort_order", { ascending: true }),
      supabase
        .from("share_links")
        .select("*")
        .in("event_id", eventIds)
        .order("created_at", { ascending: true }),
    ]);

  return eventsList.map((event) => {
    const defaultThemeSlug =
      (event.default_theme_id ? idToSlug.get(event.default_theme_id) : undefined) ??
      "royal";

    return {
      id: event.id,
      ownerId: event.owner_id,
      type: event.type as OccasionType,
      line1: event.line1,
      line2: event.line2,
      smallText: event.small_text || "",
      ampText: event.amp_text || "",
      dateDisplay:
        event.date_display || formatDateDisplayFromIso(event.event_date || ""),
      eventDate: event.event_date || "",
      city: event.city || "",
      upiId: event.upi_id || "",
      upiQrUrl: event.upi_qr_url || "",
      giftText: event.gift_text || "",
      videoUrl: event.video_url || "",
      defaultThemeSlug,
      status: event.status,
      publishedAt: event.published_at ?? undefined,
      subEvents: (subRows ?? [])
        .filter((se) => se.event_id === event.id)
        .map((se) => ({
          id: se.id,
          name: se.name,
          when: se.starts_at,
          where: se.venue_name,
          note: se.note || undefined,
          mapsQuery: se.maps_query,
        })),
      photos: (mediaRows ?? [])
        .filter((m) => m.event_id === event.id)
        .map((m) => ({
          id: m.id,
          url: m.url,
          caption: m.caption || "",
        })),
      shareLinks: (linkRows ?? [])
        .filter((l) => l.event_id === event.id)
        .map((l) => ({
          id: l.id,
          eventId: l.event_id,
          slug: l.slug,
          label: l.label,
          themeSlug:
            (l.theme_id ? idToSlug.get(l.theme_id) : undefined) ??
            defaultThemeSlug,
          subEventIds: Array.isArray(l.sub_event_ids) ? l.sub_event_ids : [],
          sections: {
            ...DEFAULT_SECTIONS,
            ...((l.sections as Partial<InviteSectionsConfig> | null) ?? {}),
          },
          active: Boolean(l.active),
        })),
      updatedAt: event.updated_at,
    };
  });
}

export async function getEventForOwner(
  eventId: string,
  ownerId: string
): Promise<StudioEventRecord | null> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const ev = getDevStore().events.get(eventId);
    if (!ev || ev.ownerId !== ownerId) return null;
    return ev;
  }

  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .eq("owner_id", ownerId)
    .maybeSingle();

  if (!event) return null;

  const [{ idToSlug }, { data: subRows }, { data: mediaRows }, { data: linkRows }] =
    await Promise.all([
      resolveThemeMap(supabase),
      supabase
        .from("sub_events")
        .select("*")
        .eq("event_id", event.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("media")
        .select("*")
        .eq("event_id", event.id)
        .eq("kind", "photo")
        .order("sort_order", { ascending: true }),
      supabase
        .from("share_links")
        .select("*")
        .eq("event_id", event.id)
        .order("created_at", { ascending: true }),
    ]);

  const defaultThemeSlug =
    (event.default_theme_id ? idToSlug.get(event.default_theme_id) : undefined) ??
    "royal";

  return {
    id: event.id,
    ownerId: event.owner_id,
    type: event.type as OccasionType,
    line1: event.line1,
    line2: event.line2,
    smallText: event.small_text || "",
    ampText: event.amp_text || "",
    dateDisplay: event.date_display || formatDateDisplayFromIso(event.event_date || ""),
    eventDate: event.event_date || "",
    city: event.city || "",
    upiId: event.upi_id || "",
    upiQrUrl: event.upi_qr_url || "",
    giftText: event.gift_text || "",
    videoUrl: event.video_url || "",
    defaultThemeSlug,
    status: event.status,
    publishedAt: event.published_at ?? undefined,
    subEvents: (subRows ?? []).map((se) => ({
      id: se.id,
      name: se.name,
      when: se.starts_at,
      where: se.venue_name,
      note: se.note || undefined,
      mapsQuery: se.maps_query,
    })),
    photos: (mediaRows ?? []).map((m) => ({
      id: m.id,
      url: m.url,
      caption: m.caption || "",
    })),
    shareLinks: (linkRows ?? []).map((l) => ({
      id: l.id,
      eventId: l.event_id,
      slug: l.slug,
      label: l.label,
      themeSlug:
        (l.theme_id ? idToSlug.get(l.theme_id) : undefined) ?? defaultThemeSlug,
      subEventIds: Array.isArray(l.sub_event_ids) ? l.sub_event_ids : [],
      sections: {
        ...DEFAULT_SECTIONS,
        ...((l.sections as Partial<InviteSectionsConfig> | null) ?? {}),
      },
      active: Boolean(l.active),
    })),
    updatedAt: event.updated_at,
  };
}

export async function createEventForOwner(
  ownerId: string,
  occasion: OccasionType = "wedding",
  preferredTheme?: ThemeSlug
): Promise<StudioEventRecord> {
  const draft = buildDefaultEventPayload(ownerId, occasion, preferredTheme);
  const supabase = createServiceSupabaseClient();

  if (!supabase) {
    getDevStore().events.set(draft.id, draft);
    return draft;
  }

  const { slugToId } = await resolveThemeMap(supabase);
  const themeId = slugToId.get(draft.defaultThemeSlug) ?? null;

  const { data: insertedEvent, error: evErr } = await supabase
    .from("events")
    .insert({
      owner_id: ownerId,
      type: draft.type,
      line1: draft.line1,
      line2: draft.line2,
      small_text: draft.smallText,
      amp_text: draft.ampText,
      date_display: draft.dateDisplay,
      event_date: draft.eventDate || null,
      city: draft.city,
      upi_id: draft.upiId,
      gift_text: draft.giftText,
      video_url: draft.videoUrl,
      default_theme_id: themeId,
      status: "draft",
    })
    .select("id")
    .single();

  if (evErr || !insertedEvent) {
    throw new Error(evErr?.message || "Failed to create event");
  }

  const { data: subInserted } = await supabase
    .from("sub_events")
    .insert(
      draft.subEvents.map((se, idx) => ({
        event_id: insertedEvent.id,
        name: se.name,
        starts_at: se.when,
        venue_name: se.where,
        maps_query: se.mapsQuery,
        note: se.note ?? null,
        sort_order: idx,
      }))
    )
    .select("id");

  const nowIso = new Date().toISOString();
  const [{ data: mediaInserted }, { data: linkInserted }] = await Promise.all([
    draft.photos.length > 0
      ? supabase
          .from("media")
          .insert(
            draft.photos.map((p, idx) => ({
              event_id: insertedEvent.id,
              kind: "photo",
              url: p.url,
              caption: p.caption,
              sort_order: idx,
            }))
          )
          .select("id, url, caption")
      : Promise.resolve({ data: [] as Array<{ id: string; url: string; caption: string | null }> }),
    supabase
      .from("share_links")
      .insert({
        event_id: insertedEvent.id,
        slug: generateUnguessableSlug(12),
        label: "All Guests",
        theme_id: themeId,
        sub_event_ids: (subInserted ?? []).map((r) => r.id),
        sections: DEFAULT_SECTIONS,
        active: true,
      })
      .select("id, event_id, slug, label, sub_event_ids, sections, active")
      .single(),
  ]);

  return {
    ...draft,
    id: insertedEvent.id,
    subEvents: draft.subEvents.map((se, idx) => ({
      ...se,
      id: subInserted?.[idx]?.id ?? se.id,
    })),
    photos: (mediaInserted ?? []).map((m) => ({
      id: m.id,
      url: m.url,
      caption: m.caption || "",
    })),
    shareLinks: linkInserted
      ? [
          {
            id: linkInserted.id,
            eventId: linkInserted.event_id,
            slug: linkInserted.slug,
            label: linkInserted.label,
            themeSlug: draft.defaultThemeSlug,
            subEventIds: Array.isArray(linkInserted.sub_event_ids)
              ? linkInserted.sub_event_ids
              : [],
            sections: DEFAULT_SECTIONS,
            active: Boolean(linkInserted.active),
          },
        ]
      : [],
    updatedAt: nowIso,
  };
}

export async function updateEventForOwner(
  eventId: string,
  ownerId: string,
  patch: Partial<{
    type: OccasionType;
    line1: string;
    line2: string;
    smallText: string;
    ampText: string;
    dateDisplay: string;
    eventDate: string;
    city: string;
    upiId: string;
    upiQrUrl: string;
    giftText: string;
    videoUrl: string;
    defaultThemeSlug: ThemeSlug;
    subEvents: InviteSubEvent[];
    photos: InvitePhoto[];
  }>
): Promise<StudioEventRecord | null> {
  const supabase = createServiceSupabaseClient();

  if (!supabase) {
    const store = getDevStore();
    const existing = store.events.get(eventId);
    if (!existing || existing.ownerId !== ownerId) return null;

    const updated: StudioEventRecord = {
      ...existing,
      ...(patch.type !== undefined ? { type: patch.type } : {}),
      ...(patch.line1 !== undefined ? { line1: patch.line1 } : {}),
      ...(patch.line2 !== undefined ? { line2: patch.line2 } : {}),
      ...(patch.smallText !== undefined ? { smallText: patch.smallText } : {}),
      ...(patch.ampText !== undefined ? { ampText: patch.ampText } : {}),
      ...(patch.dateDisplay !== undefined
        ? { dateDisplay: patch.dateDisplay }
        : {}),
      ...(patch.eventDate !== undefined ? { eventDate: patch.eventDate } : {}),
      ...(patch.city !== undefined ? { city: patch.city } : {}),
      ...(patch.upiId !== undefined ? { upiId: patch.upiId } : {}),
      ...(patch.upiQrUrl !== undefined ? { upiQrUrl: patch.upiQrUrl } : {}),
      ...(patch.giftText !== undefined ? { giftText: patch.giftText } : {}),
      ...(patch.videoUrl !== undefined ? { videoUrl: patch.videoUrl } : {}),
      ...(patch.defaultThemeSlug !== undefined
        ? { defaultThemeSlug: patch.defaultThemeSlug }
        : {}),
      ...(patch.subEvents !== undefined
        ? (() => {
            const oldIds = new Set(existing.subEvents.map((se) => se.id));
            const nextSubEvents = patch.subEvents.map((se) => ({
              ...se,
              id: se.id || crypto.randomUUID(),
              mapsQuery: (se.mapsQuery ?? "").trim() || se.where,
            }));
            const nextIdSet = new Set(nextSubEvents.map((se) => se.id));
            const addedIds = nextSubEvents
              .filter((se) => !oldIds.has(se.id))
              .map((se) => se.id);
            const nextShareLinks = existing.shareLinks.map((link) => {
              const filtered = link.subEventIds.filter((id) =>
                nextIdSet.has(id)
              );
              const merged =
                link.subEventIds.length === 0
                  ? nextSubEvents.map((s) => s.id)
                  : Array.from(new Set([...filtered, ...addedIds]));
              return { ...link, subEventIds: merged };
            });
            return { subEvents: nextSubEvents, shareLinks: nextShareLinks };
          })()
        : {}),
      ...(patch.photos !== undefined
        ? {
            photos: patch.photos.map((p) => ({
              ...p,
              id: p.id || crypto.randomUUID(),
            })),
          }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    store.events.set(eventId, updated);
    return updated;
  }

  const existing = await getEventForOwner(eventId, ownerId);
  if (!existing) return null;

  const { slugToId } = await resolveThemeMap(supabase);
  const updateFields: Record<string, unknown> = {};
  if (patch.type !== undefined) updateFields.type = patch.type;
  if (patch.line1 !== undefined) updateFields.line1 = patch.line1;
  if (patch.line2 !== undefined) updateFields.line2 = patch.line2;
  if (patch.smallText !== undefined) updateFields.small_text = patch.smallText;
  if (patch.ampText !== undefined) updateFields.amp_text = patch.ampText;
  if (patch.dateDisplay !== undefined)
    updateFields.date_display = patch.dateDisplay;
  if (patch.eventDate !== undefined)
    updateFields.event_date = patch.eventDate || null;
  if (patch.city !== undefined) updateFields.city = patch.city;
  if (patch.upiId !== undefined) updateFields.upi_id = patch.upiId;
  if (patch.upiQrUrl !== undefined) updateFields.upi_qr_url = patch.upiQrUrl;
  if (patch.giftText !== undefined) updateFields.gift_text = patch.giftText;
  if (patch.videoUrl !== undefined) updateFields.video_url = patch.videoUrl;
  if (patch.defaultThemeSlug !== undefined) {
    updateFields.default_theme_id =
      slugToId.get(patch.defaultThemeSlug) ?? null;
  }

  if (Object.keys(updateFields).length > 0) {
    await supabase
      .from("events")
      .update(updateFields)
      .eq("id", eventId)
      .eq("owner_id", ownerId);
  }

  if (patch.subEvents !== undefined) {
    const oldIds = new Set(existing.subEvents.map((se) => se.id));
    const normalizedSubEvents = patch.subEvents.map((se) => ({
      ...se,
      id: UUID_REGEX.test(se.id) ? se.id : crypto.randomUUID(),
      mapsQuery: (se.mapsQuery ?? "").trim() || se.where,
    }));

    const { error: delErr } = await supabase
      .from("sub_events")
      .delete()
      .eq("event_id", eventId);
    if (delErr) {
      throw new Error(delErr.message);
    }

    if (normalizedSubEvents.length > 0) {
      const { error: insErr } = await supabase.from("sub_events").insert(
        normalizedSubEvents.map((se, idx) => ({
          id: se.id,
          event_id: eventId,
          name: se.name,
          starts_at: se.when,
          venue_name: se.where,
          maps_query: se.mapsQuery,
          note: se.note ?? null,
          sort_order: idx,
        }))
      );
      if (insErr) {
        throw new Error(insErr.message);
      }
    }

    // Keep share_links.sub_event_ids synced when events are added or removed
    const nextIdSet = new Set(normalizedSubEvents.map((se) => se.id));
    const addedIds = normalizedSubEvents
      .filter((se) => !oldIds.has(se.id))
      .map((se) => se.id);

    await Promise.all(
      existing.shareLinks.map((link) => {
        const filtered = link.subEventIds.filter((id) => nextIdSet.has(id));
        const nextIds =
          link.subEventIds.length === 0
            ? normalizedSubEvents.map((s) => s.id)
            : Array.from(new Set([...filtered, ...addedIds]));
        return supabase
          .from("share_links")
          .update({ sub_event_ids: nextIds })
          .eq("id", link.id)
          .eq("event_id", eventId);
      })
    );
  }

  if (patch.photos !== undefined) {
    await supabase
      .from("media")
      .delete()
      .eq("event_id", eventId)
      .eq("kind", "photo");
    if (patch.photos.length > 0) {
      await supabase.from("media").insert(
        patch.photos.map((p, idx) => ({
          event_id: eventId,
          kind: "photo",
          url: p.url,
          caption: p.caption,
          sort_order: idx,
        }))
      );
    }
  }

  return getEventForOwner(eventId, ownerId);
}

export async function createShareLinkForOwner(
  eventId: string,
  ownerId: string,
  input: {
    label: string;
    themeSlug?: ThemeSlug;
    subEventIds?: string[];
    sections?: Partial<InviteSectionsConfig>;
  }
): Promise<StudioShareLink | null> {
  const existing = await getEventForOwner(eventId, ownerId);
  if (!existing) return null;

  const themeSlug = input.themeSlug ?? existing.defaultThemeSlug;
  const sections: InviteSectionsConfig = {
    ...DEFAULT_SECTIONS,
    ...(input.sections ?? {}),
  };
  const subEventIds =
    input.subEventIds ?? existing.subEvents.map((se) => se.id);
  const slug = generateUnguessableSlug(12);

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const newLink: StudioShareLink = {
      id: crypto.randomUUID(),
      eventId,
      slug,
      label: input.label || "New Link",
      themeSlug,
      subEventIds,
      sections,
      active: true,
    };
    existing.shareLinks.push(newLink);
    existing.updatedAt = new Date().toISOString();
    return newLink;
  }

  const { slugToId } = await resolveThemeMap(supabase);
  const { data: inserted, error } = await supabase
    .from("share_links")
    .insert({
      event_id: eventId,
      slug,
      label: input.label || "New Link",
      theme_id: slugToId.get(themeSlug) ?? null,
      sub_event_ids: subEventIds,
      sections,
      active: true,
    })
    .select("*")
    .single();

  if (error || !inserted) return null;
  return {
    id: inserted.id,
    eventId: inserted.event_id,
    slug: inserted.slug,
    label: inserted.label,
    themeSlug,
    subEventIds: inserted.sub_event_ids ?? [],
    sections,
    active: Boolean(inserted.active),
  };
}

export async function updateShareLinkForOwner(
  eventId: string,
  ownerId: string,
  linkId: string,
  patch: Partial<{
    label: string;
    themeSlug: ThemeSlug;
    subEventIds: string[];
    sections: InviteSectionsConfig;
    active: boolean;
  }>
): Promise<StudioShareLink | null> {
  const existing = await getEventForOwner(eventId, ownerId);
  if (!existing) return null;

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const target = existing.shareLinks.find((l) => l.id === linkId);
    if (!target) return null;
    if (patch.label !== undefined) target.label = patch.label;
    if (patch.themeSlug !== undefined) target.themeSlug = patch.themeSlug;
    if (patch.subEventIds !== undefined) target.subEventIds = patch.subEventIds;
    if (patch.sections !== undefined) target.sections = patch.sections;
    if (patch.active !== undefined) target.active = patch.active;
    existing.updatedAt = new Date().toISOString();
    return target;
  }

  const { slugToId } = await resolveThemeMap(supabase);
  const updateFields: Record<string, unknown> = {};
  if (patch.label !== undefined) updateFields.label = patch.label;
  if (patch.themeSlug !== undefined)
    updateFields.theme_id = slugToId.get(patch.themeSlug) ?? null;
  if (patch.subEventIds !== undefined)
    updateFields.sub_event_ids = patch.subEventIds;
  if (patch.sections !== undefined) updateFields.sections = patch.sections;
  if (patch.active !== undefined) updateFields.active = patch.active;

  const { data: updated, error } = await supabase
    .from("share_links")
    .update(updateFields)
    .eq("id", linkId)
    .eq("event_id", eventId)
    .select("*")
    .maybeSingle();

  if (error || !updated) return null;
  return {
    id: updated.id,
    eventId: updated.event_id,
    slug: updated.slug,
    label: updated.label,
    themeSlug: patch.themeSlug ?? existing.defaultThemeSlug,
    subEventIds: updated.sub_event_ids ?? [],
    sections: {
      ...DEFAULT_SECTIONS,
      ...((updated.sections as Partial<InviteSectionsConfig> | null) ?? {}),
    },
    active: Boolean(updated.active),
  };
}

export async function deleteShareLinkForOwner(
  eventId: string,
  ownerId: string,
  linkId: string
): Promise<boolean> {
  const existing = await getEventForOwner(eventId, ownerId);
  if (!existing) return false;

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const before = existing.shareLinks.length;
    existing.shareLinks = existing.shareLinks.filter((l) => l.id !== linkId);
    return existing.shareLinks.length < before;
  }

  const { error } = await supabase
    .from("share_links")
    .delete()
    .eq("id", linkId)
    .eq("event_id", eventId);

  return !error;
}
