import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDevStore } from "@/lib/dev-store";
import {
  isRazorpayConfigured,
  markOrderPaidAndPublish,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay";
import { createServiceSupabaseClient } from "@/lib/supabase";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: orderId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const razorpayOrderId = String(body.razorpayOrderId || "").trim();
  const razorpayPaymentId = String(body.razorpayPaymentId || "").trim();
  const razorpaySignature = String(body.razorpaySignature || "").trim();

  // Verify the order belongs to the authenticated user
  const supabase = createServiceSupabaseClient();
  if (supabase) {
    const { data: order } = await supabase
      .from("orders")
      .select("id, user_id, razorpay_order_id")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (
      razorpayOrderId &&
      order.razorpay_order_id &&
      razorpayOrderId !== order.razorpay_order_id
    ) {
      return NextResponse.json(
        { error: "Order ID mismatch." },
        { status: 400 }
      );
    }
  } else {
    const devOrder = getDevStore().orders.find(
      (o) => o.id === orderId && o.userId === user.id
    );
    if (!devOrder) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
  }

  if (isRazorpayConfigured()) {
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: "Missing Razorpay payment verification fields." },
        { status: 400 }
      );
    }
    const valid = verifyRazorpayPaymentSignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid payment signature." },
        { status: 400 }
      );
    }
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Razorpay keys are not configured." },
      { status: 500 }
    );
  }

  const published = await markOrderPaidAndPublish({
    orderId,
    razorpayPaymentId: razorpayPaymentId || `pay_dev_${Date.now()}`,
  });

  if (!published.ok) {
    return NextResponse.json(
      { error: published.error || "Could not verify payment." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, eventId: published.eventId });
}
