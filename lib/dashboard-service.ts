import { getDevStore } from "@/lib/dev-store";
import { getEventForOwner, listEventsForOwner } from "@/lib/event-service";
import { createServiceSupabaseClient } from "@/lib/supabase";
import type { OccasionType, ThemeSlug } from "@/lib/types";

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

export interface UserOrderItem {
  id: string;
  eventId: string;
  eventTitle: string;
  occasion: OccasionType;
  amount: number;
  status: "created" | "paid" | "failed" | "refunded";
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface UserDashboardEventItem {
  id: string;
  title: string;
  type: OccasionType;
  themeSlug: ThemeSlug;
  status: "draft" | "published" | "archived";
  dateDisplay: string;
  city: string;
  publishedAt: string | null;
  updatedAt: string;
  opensCount: number;
  rsvpsCount: number;
  comingHeadcount: number;
  wishesCount: number;
  shareLinks: Array<{
    id: string;
    label: string;
    slug: string;
    active: boolean;
  }>;
  latestPaidOrder: {
    id: string;
    amount: number;
    razorpayOrderId: string | null;
    razorpayPaymentId: string | null;
    paidAt: string | null;
  } | null;
}

export interface UserAccountDashboard {
  events: UserDashboardEventItem[];
  purchasedEvents: UserDashboardEventItem[];
  draftEvents: UserDashboardEventItem[];
  orders: UserOrderItem[];
  totals: {
    purchasedCount: number;
    draftCount: number;
    totalOpens: number;
    totalComingHeadcount: number;
    totalPaidInr: number;
  };
}

export interface DashboardSummary {
  eventId: string;
  eventTitle: string;
  occasion: OccasionType;
  themeSlug: ThemeSlug;
  dateDisplay: string;
  city: string;
  status: "draft" | "published" | "archived";
  publishedAt: string | null;
  latestPaidOrder: {
    id: string;
    amount: number;
    razorpayOrderId: string | null;
    razorpayPaymentId: string | null;
    paidAt: string | null;
  } | null;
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

  let latestPaidOrder: DashboardSummary["latestPaidOrder"] = null;
  if (!supabase) {
    const paid = getDevStore()
      .orders.filter((o) => o.eventId === event.id && o.status === "paid")
      .sort((a, b) => (b.paidAt ?? b.createdAt).localeCompare(a.paidAt ?? a.createdAt))[0];
    if (paid) {
      latestPaidOrder = {
        id: paid.id,
        amount: paid.amount,
        razorpayOrderId: paid.razorpayOrderId,
        razorpayPaymentId: paid.razorpayPaymentId,
        paidAt: paid.paidAt,
      };
    }
  } else {
    const { data: paidRow } = await supabase
      .from("orders")
      .select("id, amount, razorpay_order_id, razorpay_payment_id, paid_at, created_at")
      .eq("event_id", event.id)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (paidRow) {
      latestPaidOrder = {
        id: paidRow.id,
        amount: paidRow.amount,
        razorpayOrderId: paidRow.razorpay_order_id,
        razorpayPaymentId: paidRow.razorpay_payment_id,
        paidAt: paidRow.paid_at,
      };
    }
  }

  return {
    eventId: event.id,
    eventTitle: `${event.line1} ${event.ampText || "&"} ${event.line2}`.trim(),
    occasion: event.type,
    themeSlug: event.defaultThemeSlug,
    dateDisplay: event.dateDisplay,
    city: event.city,
    status: event.status,
    publishedAt: event.publishedAt ?? null,
    latestPaidOrder,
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

export async function getUserAccountDashboard(
  ownerId: string
): Promise<UserAccountDashboard> {
  const events = await listEventsForOwner(ownerId);
  const eventMap = new Map(events.map((ev) => [ev.id, ev]));
  const linkToEventId = new Map<string, string>();
  const allLinkIds: string[] = [];

  for (const ev of events) {
    for (const link of ev.shareLinks) {
      linkToEventId.set(link.id, ev.id);
      allLinkIds.push(link.id);
    }
  }

  const supabase = createServiceSupabaseClient();

  let rawVisits: Array<{ linkId: string }> = [];
  let rawRsvps: Array<{ linkId: string; status: string; headcount: number }> = [];
  let rawWishes: Array<{ linkId: string }> = [];
  let rawOrders: Array<{
    id: string;
    eventId: string;
    amount: number;
    status: "created" | "paid" | "failed" | "refunded";
    razorpayOrderId: string | null;
    razorpayPaymentId: string | null;
    paidAt: string | null;
    createdAt: string;
  }> = [];

  if (!supabase) {
    const dev = getDevStore();
    const linkSet = new Set(allLinkIds);
    rawVisits = dev.visits.filter((v) => linkSet.has(v.linkId));
    rawRsvps = dev.rsvps.filter((r) => linkSet.has(r.linkId));
    rawWishes = dev.wishes.filter((w) => linkSet.has(w.linkId));
    rawOrders = dev.orders
      .filter((o) => o.userId === ownerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => ({
        id: o.id,
        eventId: o.eventId,
        amount: o.amount,
        status: o.status,
        razorpayOrderId: o.razorpayOrderId,
        razorpayPaymentId: o.razorpayPaymentId,
        paidAt: o.paidAt,
        createdAt: o.createdAt,
      }));
  } else {
    const [{ data: orderRows }, engagement] = await Promise.all([
      supabase
        .from("orders")
        .select(
          "id, event_id, amount, status, razorpay_order_id, razorpay_payment_id, paid_at, created_at"
        )
        .eq("user_id", ownerId)
        .order("created_at", { ascending: false }),
      allLinkIds.length > 0
        ? Promise.all([
            supabase.from("visits").select("link_id").in("link_id", allLinkIds),
            supabase
              .from("rsvps")
              .select("link_id, status, headcount")
              .in("link_id", allLinkIds),
            supabase.from("wishes").select("link_id").in("link_id", allLinkIds),
          ])
        : Promise.resolve([{ data: [] }, { data: [] }, { data: [] }]),
    ]);

    const [visitRes, rsvpRes, wishRes] = engagement;
    rawVisits = (visitRes.data ?? []).map((v) => ({ linkId: v.link_id }));
    rawRsvps = (rsvpRes.data ?? []).map((r) => ({
      linkId: r.link_id,
      status: r.status,
      headcount: r.headcount,
    }));
    rawWishes = (wishRes.data ?? []).map((w) => ({ linkId: w.link_id }));
    rawOrders = (orderRows ?? []).map((o) => ({
      id: o.id,
      eventId: o.event_id,
      amount: o.amount,
      status: o.status as "created" | "paid" | "failed" | "refunded",
      razorpayOrderId: o.razorpay_order_id,
      razorpayPaymentId: o.razorpay_payment_id,
      paidAt: o.paid_at,
      createdAt: o.created_at,
    }));
  }

  const opensByEvent = new Map<string, number>();
  for (const v of rawVisits) {
    const eventId = linkToEventId.get(v.linkId);
    if (eventId) {
      opensByEvent.set(eventId, (opensByEvent.get(eventId) ?? 0) + 1);
    }
  }

  const rsvpsByEvent = new Map<string, number>();
  const headcountByEvent = new Map<string, number>();
  for (const r of rawRsvps) {
    const eventId = linkToEventId.get(r.linkId);
    if (!eventId) continue;
    rsvpsByEvent.set(eventId, (rsvpsByEvent.get(eventId) ?? 0) + 1);
    if (r.status === "yes") {
      headcountByEvent.set(
        eventId,
        (headcountByEvent.get(eventId) ?? 0) + (r.headcount || 0)
      );
    }
  }

  const wishesByEvent = new Map<string, number>();
  for (const w of rawWishes) {
    const eventId = linkToEventId.get(w.linkId);
    if (eventId) {
      wishesByEvent.set(eventId, (wishesByEvent.get(eventId) ?? 0) + 1);
    }
  }

  const paidOrderByEvent = new Map<
    string,
    UserDashboardEventItem["latestPaidOrder"]
  >();
  for (const o of rawOrders) {
    if (o.status === "paid" && !paidOrderByEvent.has(o.eventId)) {
      paidOrderByEvent.set(o.eventId, {
        id: o.id,
        amount: o.amount,
        razorpayOrderId: o.razorpayOrderId,
        razorpayPaymentId: o.razorpayPaymentId,
        paidAt: o.paidAt,
      });
    }
  }

  const dashboardEvents: UserDashboardEventItem[] = events.map((ev) => ({
    id: ev.id,
    title: `${ev.line1} ${ev.ampText || "&"} ${ev.line2}`.trim(),
    type: ev.type,
    themeSlug: ev.defaultThemeSlug,
    status: ev.status,
    dateDisplay: ev.dateDisplay,
    city: ev.city,
    publishedAt: ev.publishedAt ?? null,
    updatedAt: ev.updatedAt,
    opensCount: opensByEvent.get(ev.id) ?? 0,
    rsvpsCount: rsvpsByEvent.get(ev.id) ?? 0,
    comingHeadcount: headcountByEvent.get(ev.id) ?? 0,
    wishesCount: wishesByEvent.get(ev.id) ?? 0,
    shareLinks: ev.shareLinks.map((l) => ({
      id: l.id,
      label: l.label,
      slug: l.slug,
      active: l.active,
    })),
    latestPaidOrder: paidOrderByEvent.get(ev.id) ?? null,
  }));

  const purchasedEvents = dashboardEvents.filter(
    (ev) => ev.status === "published" || ev.latestPaidOrder !== null
  );
  const draftEvents = dashboardEvents.filter(
    (ev) => ev.status !== "published" && ev.latestPaidOrder === null
  );

  const orders: UserOrderItem[] = rawOrders.map((o) => {
    const ev = eventMap.get(o.eventId);
    return {
      id: o.id,
      eventId: o.eventId,
      eventTitle: ev
        ? `${ev.line1} ${ev.ampText || "&"} ${ev.line2}`.trim()
        : "Invitation",
      occasion: ev?.type ?? "wedding",
      amount: o.amount,
      status: o.status,
      razorpayOrderId: o.razorpayOrderId,
      razorpayPaymentId: o.razorpayPaymentId,
      paidAt: o.paidAt,
      createdAt: o.createdAt,
    };
  });

  return {
    events: dashboardEvents,
    purchasedEvents,
    draftEvents,
    orders,
    totals: {
      purchasedCount: purchasedEvents.length,
      draftCount: draftEvents.length,
      totalOpens: rawVisits.length,
      totalComingHeadcount: dashboardEvents.reduce(
        (sum, ev) => sum + ev.comingHeadcount,
        0
      ),
      totalPaidInr: rawOrders
        .filter((o) => o.status === "paid")
        .reduce((sum, o) => sum + o.amount, 0),
    },
  };
}
