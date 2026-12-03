import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAdminOrders,
  getAdminPricingPlan,
  getAdminStats,
  getAdminThemes,
} from "@/lib/admin-service";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await getAdminSession();
  if (!admin) {
    redirect("/admin/login");
  }

  const [stats, orders, themes, plan] = await Promise.all([
    getAdminStats(),
    getAdminOrders(),
    getAdminThemes(),
    getAdminPricingPlan(),
  ]);

  return (
    <AdminDashboard
      adminEmail={admin.email}
      initialStats={stats}
      initialOrders={orders}
      initialThemes={themes}
      initialPlan={plan}
    />
  );
}
