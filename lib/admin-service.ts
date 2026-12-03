import { getDevStore } from "@/lib/dev-store";
import { LAUNCH_PRICE_INR } from "@/lib/razorpay";
import { createServiceSupabaseClient } from "@/lib/supabase";
import { THEMES } from "@/themes/registry";

export interface AdminStats {
  usersCount: number;
  eventsCount: number;
  publishedEventsCount: number;
  paidOrdersCount: number;
  revenueInr: number;
  rsvpsCount: number;
  visitsCount: number;
}

export interface AdminOrderRow {
  id: string;
  eventId: string;
  eventTitle: string;
  hostWhatsapp: string;
  amount: number;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  status: "created" | "paid" | "failed" | "refunded";
  paidAt: string | null;
  createdAt: string;
}

export interface AdminThemeRow {
  slug: string;
  occasion: string;
  name: string;
  active: boolean;
  sortOrder: number;
}

export interface AdminPricingPlan {
  slug: string;
  name: string;
  price: number;
  originalPrice: number;
  active: boolean;
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const dev = getDevStore();
    const events = Array.from(dev.events.values());
    const paidOrders = dev.orders.filter((o) => o.status === "paid");
    return {
      usersCount: dev.users.size,
      eventsCount: events.length,
      publishedEventsCount: events.filter((e) => e.status === "published").length,
      paidOrdersCount: paidOrders.length,
      revenueInr: paidOrders.reduce((s, o) => s + o.amount, 0),
      rsvpsCount: dev.rsvps.length,
      visitsCount: dev.visits.length,
    };
  }

  const [
    { count: usersCount },
    { count: eventsCount },
    { count: publishedEventsCount },
    { data: paidOrders },
    { count: rsvpsCount },
    { count: visitsCount },
  ] = await Promise.all([
    supabase.from("users").select("id", { count: "exact", head: true }),
    supabase.from("events").select("id", { count: "exact", head: true }),
    supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase.from("orders").select("amount").eq("status", "paid"),
    supabase.from("rsvps").select("id", { count: "exact", head: true }),
    supabase.from("visits").select("id", { count: "exact", head: true }),
  ]);

  const paid = paidOrders ?? [];
  return {
    usersCount: usersCount ?? 0,
    eventsCount: eventsCount ?? 0,
    publishedEventsCount: publishedEventsCount ?? 0,
    paidOrdersCount: paid.length,
    revenueInr: paid.reduce((s, o) => s + (o.amount || 0), 0),
    rsvpsCount: rsvpsCount ?? 0,
    visitsCount: visitsCount ?? 0,
  };
}

export async function getAdminOrders(): Promise<AdminOrderRow[]> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const dev = getDevStore();
    const usersById = new Map(
      Array.from(dev.users.values()).map((u) => [
        u.id,
        u.email || u.whatsappNumber || u.name || "Unknown",
      ])
    );
    return [...dev.orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => {
        const ev = dev.events.get(o.eventId);
        return {
          id: o.id,
          eventId: o.eventId,
          eventTitle: ev
            ? `${ev.line1} ${ev.ampText || "&"} ${ev.line2}`
            : o.eventId,
          hostWhatsapp: usersById.get(o.userId) ?? "Unknown",
          amount: o.amount,
          razorpayOrderId: o.razorpayOrderId,
          razorpayPaymentId: o.razorpayPaymentId,
          status: o.status,
          paidAt: o.paidAt,
          createdAt: o.createdAt,
        };
      });
  }

  const { data: rows } = await supabase
    .from("orders")
    .select(
      "id, event_id, amount, razorpay_order_id, razorpay_payment_id, status, paid_at, created_at, users:user_id(email, whatsapp_number), events:event_id(line1, amp_text, line2)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  return (rows ?? []).map((r) => {
    const u = r.users as unknown as {
      email?: string;
      whatsapp_number?: string;
    } | null;
    const e = r.events as unknown as {
      line1?: string;
      amp_text?: string;
      line2?: string;
    } | null;
    return {
      id: r.id,
      eventId: r.event_id,
      eventTitle: e
        ? `${e.line1 ?? ""} ${e.amp_text || "&"} ${e.line2 ?? ""}`.trim()
        : r.event_id,
      hostWhatsapp: u?.email || u?.whatsapp_number || "Unknown",
      amount: r.amount,
      razorpayOrderId: r.razorpay_order_id,
      razorpayPaymentId: r.razorpay_payment_id,
      status: r.status as AdminOrderRow["status"],
      paidAt: r.paid_at,
      createdAt: r.created_at,
    };
  });
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: AdminOrderRow["status"]
): Promise<boolean> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const order = getDevStore().orders.find((o) => o.id === orderId);
    if (!order) return false;
    order.status = status;
    return true;
  }

  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId);
  return !error;
}

export async function getAdminThemes(): Promise<AdminThemeRow[]> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return THEMES.map((t, idx) => ({
      slug: t.slug,
      occasion: t.occasion,
      name: t.name,
      active: true,
      sortOrder: idx + 1,
    }));
  }

  const { data } = await supabase
    .from("themes")
    .select("slug, occasion, name, active, sort_order")
    .order("sort_order", { ascending: true });

  return (data ?? []).map((t) => ({
    slug: t.slug,
    occasion: t.occasion,
    name: t.name,
    active: Boolean(t.active),
    sortOrder: t.sort_order,
  }));
}

export async function toggleAdminThemeActive(
  slug: string,
  active: boolean
): Promise<boolean> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) return true;
  const { error } = await supabase
    .from("themes")
    .update({ active })
    .eq("slug", slug);
  return !error;
}

export async function getAdminPricingPlan(): Promise<AdminPricingPlan> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return {
      slug: "launch-199",
      name: "Launch Offer — All Themes & Unlimited Share Links",
      price: LAUNCH_PRICE_INR,
      originalPrice: 999,
      active: true,
    };
  }

  const { data } = await supabase
    .from("plans")
    .select("slug, name, price, original_price, active")
    .eq("slug", "launch-199")
    .maybeSingle();

  if (!data) {
    return {
      slug: "launch-199",
      name: "Launch Offer — All Themes & Unlimited Share Links",
      price: LAUNCH_PRICE_INR,
      originalPrice: 999,
      active: true,
    };
  }

  return {
    slug: data.slug,
    name: data.name,
    price: data.price,
    originalPrice: data.original_price ?? 999,
    active: Boolean(data.active),
  };
}

export async function updateAdminPricingPlan(patch: {
  name?: string;
  price?: number;
  originalPrice?: number;
}): Promise<boolean> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) return true;
  const fields: Record<string, unknown> = {};
  if (patch.name !== undefined) fields.name = patch.name;
  if (patch.price !== undefined) fields.price = Math.max(1, Math.round(patch.price));
  if (patch.originalPrice !== undefined)
    fields.original_price = Math.max(1, Math.round(patch.originalPrice));

  const { error } = await supabase
    .from("plans")
    .update(fields)
    .eq("slug", "launch-199");
  return !error;
}
