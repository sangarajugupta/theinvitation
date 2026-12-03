import { getDevStore } from "@/lib/dev-store";
import { getEventForOwner } from "@/lib/event-service";
import { createServiceSupabaseClient } from "@/lib/supabase";

export interface DashboardRsvpItem {
  id: string;
  guestName: string;
  phone: string | null;
  linkId: string;
  linkLabel: string;
  status: "yes" | "maybe" | "no";
  headcount: number;
  subEventIds: string[];
  createdAt: string;
}

export interface DashboardWishItem {
  id: string;
  linkId: string;
  linkLabel: string;
  name: string;
  message: string;
  approved: boolean;
  createdAt: string;
}

export interface DashboardLinkStat {
  linkId: string;
  label: string;
  slug: string;
  opens: number;
}

export interface DashboardSubEventStat {
  subEventId: string;
  name: string;
  headcount: number;
}

export interface DashboardSummary {
  eventId: string;
  eventTitle: string;
  status: "draft" | "published" | "archived";
  totalOpens: number;
  comingCount: number;
  maybeCount: number;
  cantComeCount: number;
  totalHeadcount: number;
  rsvps: DashboardRsvpItem[];
  wishes: DashboardWishItem[];
  opensByLink: DashboardLinkStat[];
  headcountBySubEvent: DashboardSubEventStat[];
}

export async function getEventDashboardData(
  eventId: string,
  ownerId: string
): Promise<DashboardSummary | null> {
  const event = await getEventForOwner(eventId, ownerId);
  if (!event) return null;

  const linkMap = new Map(event.shareLinks.map((l) => [l.id, l]));
  const linkIds = event.shareLinks.map((l) => l.id);

  let rawRsvps: Array<{
    id: string;
    linkId: string;
    guestName: string;
    phone: string | null;
    status: "yes" | "maybe" | "no";
    headcount: number;
    subEventIds: string[];
    createdAt: string;
  }> = [];

  let rawWishes: Array<{
    id: string;
    linkId: string;
    name: string;
    message: string;
    approved: boolean;
    createdAt: string;
  }> = [];

  let rawVisits: Array<{ linkId: string }> = [];

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const dev = getDevStore();
    const idSet = new Set(linkIds);
    rawRsvps = dev.rsvps
      .filter((r) => idSet.has(r.linkId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    rawWishes = dev.wishes
      .filter((w) => idSet.has(w.linkId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    rawVisits = dev.visits.filter((v) => idSet.has(v.linkId));
  } else if (linkIds.length > 0) {
    const [{ data: rsvpRows }, { data: wishRows }, { data: visitRows }] =
      await Promise.all([
        supabase
          .from("rsvps")
          .select("id, link_id, guest_name, phone, status, headcount, sub_event_ids, created_at")
          .in("link_id", linkIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("wishes")
          .select("id, link_id, name, message, approved, created_at")
          .in("link_id", linkIds)
          .order("created_at", { ascending: false }),
        supabase.from("visits").select("link_id").in("link_id", linkIds),
      ]);

    rawRsvps = (rsvpRows ?? []).map((r) => ({
      id: r.id,
      linkId: r.link_id,
      guestName: r.guest_name,
      phone: r.phone,
      status: r.status as "yes" | "maybe" | "no",
      headcount: r.headcount,
      subEventIds: Array.isArray(r.sub_event_ids) ? r.sub_event_ids : [],
      createdAt: r.created_at,
    }));
    rawWishes = (wishRows ?? []).map((w) => ({
      id: w.id,
      linkId: w.link_id,
      name: w.name,
      message: w.message,
      approved: Boolean(w.approved),
      createdAt: w.created_at,
    }));
    rawVisits = (visitRows ?? []).map((v) => ({ linkId: v.link_id }));
  }

  let comingCount = 0;
  let maybeCount = 0;
  let cantComeCount = 0;
  let totalHeadcount = 0;

  for (const r of rawRsvps) {
    if (r.status === "yes") {
      comingCount += 1;
      totalHeadcount += r.headcount;
    } else if (r.status === "maybe") {
      maybeCount += 1;
    } else {
      cantComeCount += 1;
    }
  }

  const visitCounts = new Map<string, number>();
  for (const v of rawVisits) {
    visitCounts.set(v.linkId, (visitCounts.get(v.linkId) ?? 0) + 1);
  }

  const opensByLink: DashboardLinkStat[] = event.shareLinks.map((l) => ({
    linkId: l.id,
    label: l.label,
    slug: l.slug,
    opens: visitCounts.get(l.id) ?? 0,
  }));

  const headcountBySubEvent: DashboardSubEventStat[] = event.subEvents.map(
    (se) => {
      let sum = 0;
      for (const r of rawRsvps) {
        if (r.status !== "yes") continue;
        if (r.subEventIds.length === 0 || r.subEventIds.includes(se.id)) {
          sum += r.headcount;
        }
      }
      return { subEventId: se.id, name: se.name, headcount: sum };
    }
  );

  return {
    eventId: event.id,
    eventTitle: `${event.line1} ${event.ampText || "&"} ${event.line2}`.trim(),
    status: event.status,
    totalOpens: rawVisits.length,
    comingCount,
    maybeCount,
    cantComeCount,
    totalHeadcount,
    rsvps: rawRsvps.map((r) => ({
      ...r,
      linkLabel: linkMap.get(r.linkId)?.label ?? "Link",
      headcount: r.status === "no" ? 0 : r.headcount,
    })),
    wishes: rawWishes.map((w) => ({
      ...w,
      linkLabel: linkMap.get(w.linkId)?.label ?? "Link",
    })),
    opensByLink,
    headcountBySubEvent,
  };
}

export function formatRsvpsAsCsv(rsvps: DashboardRsvpItem[]): string {
  const esc = (val: string | number | null) => {
    const s = String(val ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ["Guest", "Phone", "Link", "Status", "People", "Submitted At"]
    .map(esc)
    .join(",");
  const rows = rsvps.map((r) =>
    [
      r.guestName,
      r.phone ?? "",
      r.linkLabel,
      r.status,
      r.headcount,
      r.createdAt,
    ]
      .map(esc)
      .join(",")
  );
  return [header, ...rows].join("\n");
}

export async function toggleWishApprovalForOwner(
  eventId: string,
  ownerId: string,
  wishId: string,
  approved: boolean
): Promise<boolean> {
  const event = await getEventForOwner(eventId, ownerId);
  if (!event) return false;

  const linkIdSet = new Set(event.shareLinks.map((l) => l.id));
  const supabase = createServiceSupabaseClient();

  if (!supabase) {
    const wish = getDevStore().wishes.find(
      (w) => w.id === wishId && linkIdSet.has(w.linkId)
    );
    if (!wish) return false;
    wish.approved = approved;
    return true;
  }

  const { error } = await supabase
    .from("wishes")
    .update({ approved })
    .eq("id", wishId)
    .in("link_id", Array.from(linkIdSet));

  return !error;
}
