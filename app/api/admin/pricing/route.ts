import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAdminPricingPlan,
  updateAdminPricingPlan,
} from "@/lib/admin-service";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const plan = await getAdminPricingPlan();
  return NextResponse.json({ plan });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const ok = await updateAdminPricingPlan({
    name: typeof body.name === "string" ? body.name.trim() : undefined,
    price: typeof body.price === "number" ? body.price : undefined,
    originalPrice:
      typeof body.originalPrice === "number" ? body.originalPrice : undefined,
  });

  if (!ok) {
    return NextResponse.json(
      { error: "Could not update pricing plan." },
      { status: 500 }
    );
  }
  const plan = await getAdminPricingPlan();
  return NextResponse.json({ ok: true, plan });
}
