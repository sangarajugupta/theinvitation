import { NextResponse } from "next/server";
import { getDevStore } from "@/lib/dev-store";
import {
  markOrderPaidAndPublish,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";
import { createServiceSupabaseClient } from "@/lib/supabase";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string } };
      order?: { entity?: { id?: string } };
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const eventType = payload.event || "";
  const paymentEntity = payload.payload?.payment?.entity;
  const orderEntity = payload.payload?.order?.entity;
  const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;
  const razorpayPaymentId = paymentEntity?.id || `pay_wh_${Date.now()}`;

  if (
    (eventType === "payment.captured" || eventType === "order.paid") &&
    razorpayOrderId
  ) {
    await markOrderPaidAndPublish({ razorpayOrderId, razorpayPaymentId });
  } else if (eventType === "payment.failed" && razorpayOrderId) {
    const supabase = createServiceSupabaseClient();
    if (supabase) {
      await supabase
        .from("orders")
        .update({ status: "failed" })
        .eq("razorpay_order_id", razorpayOrderId)
        .eq("status", "created");
    } else {
      const order = getDevStore().orders.find(
        (o) => o.razorpayOrderId === razorpayOrderId && o.status === "created"
      );
      if (order) order.status = "failed";
    }
  } else if (eventType === "refund.processed" && razorpayOrderId) {
    const supabase = createServiceSupabaseClient();
    if (supabase) {
      await supabase
        .from("orders")
        .update({ status: "refunded" })
        .eq("razorpay_order_id", razorpayOrderId);
    } else {
      const order = getDevStore().orders.find(
        (o) => o.razorpayOrderId === razorpayOrderId
      );
      if (order) order.status = "refunded";
    }
  }

  return NextResponse.json({ ok: true });
}
