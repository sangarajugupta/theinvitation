import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAdminOrders,
  updateAdminOrderStatus,
  type AdminOrderRow,
} from "@/lib/admin-service";

const VALID_STATUSES = new Set<AdminOrderRow["status"]>([
  "created",
  "paid",
  "failed",
  "refunded",
]);

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const orders = await getAdminOrders();
  return NextResponse.json({ orders });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const orderId = String(body.orderId || "").trim();
  const status = String(body.status || "") as AdminOrderRow["status"];

  if (!orderId || !VALID_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "Valid orderId and status are required." },
      { status: 400 }
    );
  }

  const ok = await updateAdminOrderStatus(orderId, status);
  if (!ok) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
