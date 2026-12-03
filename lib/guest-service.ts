import crypto from "crypto";
import { getDevStore } from "@/lib/dev-store";
import { hashClientIp } from "@/lib/rate-limit";
import { createServiceSupabaseClient } from "@/lib/supabase";

interface ResolvedLiveLink {
  linkId: string;
  eventId: string;
  subEventIds: string[];
}

async function resolveActiveLink(slug: string): Promise<ResolvedLiveLink | null> {
  const normalized = slug.trim();
  if (!normalized || normalized.startsWith("demo-")) return null;

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    for (const ev of getDevStore().events.values()) {
      const link = ev.shareLinks.find((l) => l.slug === normalized && l.active);
      if (link) {
        return {
          linkId: link.id,
          eventId: ev.id,
          subEventIds:
            link.subEventIds.length > 0
              ? link.subEventIds
              : ev.subEvents.map((se) => se.id),
        };
      }
    }
    return null;
  }

  const { data: link } = await supabase
    .from("share_links")
    .select("id, event_id, sub_event_ids, active, events!inner(status)")
    .eq("slug", normalized)
    .eq("active", true)
    .eq("events.status", "published")
    .maybeSingle();

  if (!link) return null;

  let subEventIds: string[] = Array.isArray(link.sub_event_ids)
    ? link.sub_event_ids
    : [];
  if (subEventIds.length === 0) {
    const { data: subs } = await supabase
      .from("sub_events")
      .select("id")
      .eq("event_id", link.event_id);
    subEventIds = (subs ?? []).map((s) => s.id);
  }

  return {
    linkId: link.id,
    eventId: link.event_id,
    subEventIds,
  };
}

export async function recordInviteVisit(
  linkId: string,
  ip: string,
  userAgent: string | null
): Promise<void> {
  const ipHash = hashClientIp(ip);
  const ua = userAgent ? userAgent.slice(0, 300) : null;
  const supabase = createServiceSupabaseClient();

  if (!supabase) {
    getDevStore().visits.push({
      id: crypto.randomUUID(),
      linkId,
      ipHash,
      userAgent: ua,
      createdAt: new Date().toISOString(),
    });
    return;
  }

  await supabase.from("visits").insert({
    link_id: linkId,
    ip_hash: ipHash,
    user_agent: ua,
  });
}

export async function createGuestRsvp(
  slug: string,
  input: {
    guestName: string;
    phone?: string;
    status: "yes" | "maybe" | "no";
    headcount: number;
    subEventIds?: string[];
  }
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const link = await resolveActiveLink(slug);
  if (!link) {
    return { ok: false, status: 404, error: "Invite link not found." };
  }

  const subEventIds =
    input.subEventIds && input.subEventIds.length > 0
      ? input.subEventIds.filter((id) => link.subEventIds.includes(id))
      : link.subEventIds;

  const safeHeadcount = Math.max(1, Math.min(50, Math.round(input.headcount || 1)));
  const supabase = createServiceSupabaseClient();

  if (!supabase) {
    const id = crypto.randomUUID();
    getDevStore().rsvps.push({
      id,
      linkId: link.linkId,
      guestName: input.guestName,
      phone: input.phone ?? null,
      status: input.status,
      headcount: safeHeadcount,
      subEventIds,
      createdAt: new Date().toISOString(),
    });
    return { ok: true, id };
  }

  const { data, error } = await supabase
    .from("rsvps")
    .insert({
      link_id: link.linkId,
      guest_name: input.guestName,
      phone: input.phone ?? null,
      status: input.status,
      headcount: safeHeadcount,
      sub_event_ids: subEventIds,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, status: 500, error: "Could not save RSVP." };
  }
  return { ok: true, id: data.id };
}

export async function createGuestWish(
  slug: string,
  input: { name: string; message: string }
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const link = await resolveActiveLink(slug);
  if (!link) {
    return { ok: false, status: 404, error: "Invite link not found." };
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const id = crypto.randomUUID();
    getDevStore().wishes.push({
      id,
      linkId: link.linkId,
      name: input.name,
      message: input.message,
      approved: true,
      createdAt: new Date().toISOString(),
    });
    return { ok: true, id };
  }

  const { data, error } = await supabase
    .from("wishes")
    .insert({
      link_id: link.linkId,
      name: input.name,
      message: input.message,
      approved: true,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, status: 500, error: "Could not post wish." };
  }
  return { ok: true, id: data.id };
}
