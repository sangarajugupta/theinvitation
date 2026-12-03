import crypto from "crypto";
import { getDevStore } from "@/lib/dev-store";
import { getEventForOwner } from "@/lib/event-service";
import { createServiceSupabaseClient } from "@/lib/supabase";

export const LAUNCH_PRICE_INR = 199;
export const LAUNCH_PRICE_PAISE = LAUNCH_PRICE_INR * 100;

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export async function createCheckoutOrder(
  userId: string,
  eventId: string
): Promise<
  | {
      orderId: string;
      razorpayOrderId: string;
      amountPaise: number;
      currency: "INR";
      keyId: string | null;
      mode: "live" | "dev";
    }
  | { error: string; status: number }
> {
  const event = await getEventForOwner(eventId, userId);
  if (!event) {
    return { error: "Event not found.", status: 404 };
  }
  if (event.status === "published") {
    return { error: "This event is already published.", status: 400 };
  }

  const supabase = createServiceSupabaseClient();
  let razorpayOrderId = `order_dev_${crypto.randomBytes(6).toString("hex")}`;
  let mode: "live" | "dev" = "dev";
  const keyId = process.env.RAZORPAY_KEY_ID || null;
  const keySecret = process.env.RAZORPAY_KEY_SECRET || null;

  if (keyId && keySecret) {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: LAUNCH_PRICE_PAISE,
        currency: "INR",
        receipt: `evt_${eventId.slice(0, 16)}_${Date.now().toString(36)}`,
        notes: {
          event_id: eventId,
          user_id: userId,
          plan: "launch-199",
        },
      }),
    });

    if (!rpRes.ok) {
      const text = await rpRes.text().catch(() => "");
      return {
        error: `Razorpay order creation failed (${rpRes.status}): ${text.slice(0, 180)}`,
        status: 502,
      };
    }

    const rpData = (await rpRes.json()) as { id: string };
    razorpayOrderId = rpData.id;
    mode = "live";
  } else if (process.env.NODE_ENV === "production") {
    return { error: "Razorpay keys are not configured.", status: 500 };
  }

  if (!supabase) {
    const orderId = crypto.randomUUID();
    getDevStore().orders.push({
      id: orderId,
      userId,
      eventId,
      amount: LAUNCH_PRICE_INR,
      razorpayOrderId,
      razorpayPaymentId: null,
      status: "created",
      paidAt: null,
      createdAt: new Date().toISOString(),
    });
    return {
      orderId,
      razorpayOrderId,
      amountPaise: LAUNCH_PRICE_PAISE,
      currency: "INR",
      keyId,
      mode,
    };
  }

  const { data: planRow } = await supabase
    .from("plans")
    .select("id, price")
    .eq("slug", "launch-199")
    .maybeSingle();

  if (!planRow) {
    return { error: "Launch plan not seeded in database.", status: 500 };
  }

  const { data: orderRow, error: orderErr } = await supabase
    .from("orders")
    .insert({
      user_id: userId,
      event_id: eventId,
      plan_id: planRow.id,
      amount: planRow.price,
      razorpay_order_id: razorpayOrderId,
      status: "created",
    })
    .select("id")
    .single();

  if (orderErr || !orderRow) {
    return { error: "Could not save order.", status: 500 };
  }

  return {
    orderId: orderRow.id,
    razorpayOrderId,
    amountPaise: LAUNCH_PRICE_PAISE,
    currency: "INR",
    keyId,
    mode,
  };
}

export function verifyRazorpayPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  const actualBuf = Buffer.from(razorpaySignature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const actualBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export async function markOrderPaidAndPublish(params: {
  orderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId: string;
}): Promise<{ ok: boolean; eventId?: string; error?: string }> {
  const nowIso = new Date().toISOString();
  const supabase = createServiceSupabaseClient();

  if (!supabase) {
    const dev = getDevStore();
    const order = dev.orders.find((o) =>
      params.orderId
        ? o.id === params.orderId
        : o.razorpayOrderId === params.razorpayOrderId
    );
    if (!order) return { ok: false, error: "Order not found" };

    if (order.status !== "paid") {
      order.status = "paid";
      order.razorpayPaymentId = params.razorpayPaymentId;
      order.paidAt = nowIso;
    }

    const ev = dev.events.get(order.eventId);
    if (ev) {
      ev.status = "published";
      ev.publishedAt = ev.publishedAt ?? nowIso;
      ev.updatedAt = nowIso;
    }
    return { ok: true, eventId: order.eventId };
  }

  let query = supabase
    .from("orders")
    .select("id, user_id, event_id, status");
  if (params.orderId) {
    query = query.eq("id", params.orderId);
  } else if (params.razorpayOrderId) {
    query = query.eq("razorpay_order_id", params.razorpayOrderId);
  } else {
    return { ok: false, error: "Order identifier required" };
  }

  const { data: order } = await query.maybeSingle();
  if (!order) return { ok: false, error: "Order not found" };

  if (order.status !== "paid") {
    await supabase
      .from("orders")
      .update({
        status: "paid",
        razorpay_payment_id: params.razorpayPaymentId,
        paid_at: nowIso,
      })
      .eq("id", order.id);

    await supabase
      .from("events")
      .update({ status: "published", published_at: nowIso })
      .eq("id", order.event_id);
  }

  return { ok: true, eventId: order.event_id };
}
