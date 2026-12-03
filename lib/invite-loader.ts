import { getDevStore } from "@/lib/dev-store";
import { createPublicSupabaseClient, createServiceSupabaseClient } from "@/lib/supabase";
import type {
  InviteData,
  InviteSectionsConfig,
  OccasionType,
  ThemeSlug,
} from "@/lib/types";
import { OCCASIONS } from "@/themes/occasions";
import { buildDemoInvite, THEMES } from "@/themes/registry";

const DEFAULT_SECTIONS: InviteSectionsConfig = {
  countdown: true,
  photos: true,
  video: true,
  events: true,
  rsvp: true,
  gifts: true,
  wishes: true,
};

export function extractYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const match = String(url).match(
    /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/
  );
  return match ? match[1] : null;
}

function formatDateDisplay(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = String(date.getDate()).padStart(2, "0");
  const month = date
    .toLocaleString("en-US", { month: "long" })
    .toUpperCase();
  const year = date.getFullYear();
  return `${day} · ${month} · ${year}`;
}

const VALID_THEME_SLUGS = new Set<string>(THEMES.map((t) => t.slug));

export async function getInviteBySlug(slug: string): Promise<InviteData | null> {
  const normalized = slug.trim();
  if (!normalized) return null;

  // Support demo invites immediately without requiring database setup:
  // /i/demo-royal, /i/demo-floral, ..., /i/demo-classic
  if (normalized.startsWith("demo-")) {
    const themeSlug = normalized.slice(5);
    if (VALID_THEME_SLUGS.has(themeSlug)) {
      return buildDemoInvite(themeSlug);
    }
  }

  const supabase =
    createServiceSupabaseClient() ?? createPublicSupabaseClient();
  if (!supabase) {
    // Local dev fallback: check in-memory studio events
    const devStore = getDevStore();
    for (const ev of devStore.events.values()) {
      const link = ev.shareLinks.find((l) => l.slug === normalized && l.active);
      if (!link) continue;
      const occasionCfg = OCCASIONS[ev.type] ?? OCCASIONS.other;
      const filteredEvents = ev.subEvents.filter((se) =>
        link.subEventIds.length > 0 ? link.subEventIds.includes(se.id) : true
      );
      const devWishes = devStore.wishes
        .filter((w) => w.linkId === link.id && w.approved)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((w) => ({
          id: w.id,
          who: w.name,
          msg: w.message,
          createdAt: w.createdAt,
        }));
      return {
        slug: link.slug,
        linkId: link.id,
        occasion: ev.type,
        themeSlug: link.themeSlug || ev.defaultThemeSlug,
        small: ev.smallText || occasionCfg.sample.small,
        n1: ev.line1,
        amp: ev.ampText || occasionCfg.sample.amp,
        n2: ev.line2,
        date: ev.dateDisplay || formatDateDisplay(ev.eventDate) || occasionCfg.sample.date,
        iso: ev.eventDate || occasionCfg.sample.iso,
        city: ev.city,
        heads: occasionCfg.heads,
        events: filteredEvents,
        photos: ev.photos,
        youtubeUrl: ev.videoUrl || undefined,
        giftText: ev.giftText || occasionCfg.sample.giftText,
        upiId: ev.upiId || undefined,
        upiQrUrl: ev.upiQrUrl || undefined,
        wishes: devWishes,
        sections: link.sections,
        isDemo: false,
      };
    }
    return null;
  }

  const { data: link, error: linkErr } = await supabase
    .from("share_links")
    .select(
      "id, slug, theme_id, sub_event_ids, sections, active, event_id, themes:theme_id(slug)"
    )
    .eq("slug", normalized)
    .eq("active", true)
    .maybeSingle();

  if (linkErr || !link) return null;

  const { data: event, error: eventErr } = await supabase
    .from("events")
    .select(
      "id, type, line1, line2, small_text, amp_text, date_display, event_date, city, upi_id, upi_qr_url, gift_text, video_url, status, themes:default_theme_id(slug)"
    )
    .eq("id", link.event_id)
    .eq("status", "published")
    .maybeSingle();

  if (eventErr || !event) return null;

  const occasion = (
    event.type in OCCASIONS ? event.type : "other"
  ) as OccasionType;
  const occasionCfg = OCCASIONS[occasion];

  const linkThemeRel = link.themes as unknown as { slug?: string } | null;
  const eventThemeRel = event.themes as unknown as { slug?: string } | null;
  const rawThemeSlug =
    linkThemeRel?.slug ?? eventThemeRel?.slug ?? "royal";
  const themeSlug = (
    VALID_THEME_SLUGS.has(rawThemeSlug) ? rawThemeSlug : "royal"
  ) as ThemeSlug;

  const [{ data: subEvents }, { data: mediaRows }, { data: wishRows }] =
    await Promise.all([
      supabase
        .from("sub_events")
        .select("id, name, starts_at, venue_name, address, maps_query, note, sort_order")
        .eq("event_id", event.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("media")
        .select("id, kind, url, caption, sort_order")
        .eq("event_id", event.id)
        .eq("kind", "photo")
        .order("sort_order", { ascending: true }),
      supabase
        .from("wishes")
        .select("id, name, message, created_at")
        .eq("link_id", link.id)
        .eq("approved", true)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const allowedSubEventIds = Array.isArray(link.sub_event_ids)
    ? (link.sub_event_ids as string[])
    : [];
  const filteredSubEvents = (subEvents ?? []).filter((se) =>
    allowedSubEventIds.length > 0 ? allowedSubEventIds.includes(se.id) : true
  );

  const sections: InviteSectionsConfig = {
    ...DEFAULT_SECTIONS,
    ...((link.sections as Partial<InviteSectionsConfig> | null) ?? {}),
  };

  return {
    slug: link.slug,
    linkId: link.id,
    occasion,
    themeSlug,
    small: event.small_text || occasionCfg.sample.small,
    n1: event.line1,
    amp: event.amp_text || occasionCfg.sample.amp,
    n2: event.line2,
    date:
      event.date_display ||
      formatDateDisplay(event.event_date) ||
      occasionCfg.sample.date,
    iso: event.event_date || occasionCfg.sample.iso,
    city: event.city || "",
    heads: occasionCfg.heads,
    events: filteredSubEvents.map((se) => ({
      id: se.id,
      name: se.name,
      when: se.starts_at,
      where: se.address ? `${se.venue_name}, ${se.address}` : se.venue_name,
      note: se.note || undefined,
      mapsQuery: se.maps_query,
    })),
    photos: (mediaRows ?? []).map((m) => ({
      id: m.id,
      url: m.url,
      caption: m.caption || "",
    })),
    youtubeUrl: event.video_url || undefined,
    giftText: event.gift_text || occasionCfg.sample.giftText,
    upiId: event.upi_id || undefined,
    upiQrUrl: event.upi_qr_url || undefined,
    wishes: (wishRows ?? []).map((w) => ({
      id: w.id,
      who: w.name,
      msg: w.message,
      createdAt: w.created_at,
    })),
    sections,
    isDemo: false,
  };
}
