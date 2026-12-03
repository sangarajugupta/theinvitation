"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  AdminOrderRow,
  AdminPricingPlan,
  AdminStats,
  AdminThemeRow,
} from "@/lib/admin-service";
import { SiteHeader } from "@/components/SiteHeader";

interface AdminDashboardProps {
  adminEmail: string;
  initialStats: AdminStats;
  initialOrders: AdminOrderRow[];
  initialThemes: AdminThemeRow[];
  initialPlan: AdminPricingPlan;
}

export function AdminDashboard({
  adminEmail,
  initialStats,
  initialOrders,
  initialThemes,
  initialPlan,
}: AdminDashboardProps) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [themes, setThemes] = useState(initialThemes);
  const [plan, setPlan] = useState(initialPlan);
  const [toast, setToast] = useState<string | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleOrderStatusChange = async (
    orderId: string,
    status: AdminOrderRow["status"]
  ) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) showToast(`Order updated to ${status}`);
  };

  const handleToggleTheme = async (slug: string, currentActive: boolean) => {
    const nextActive = !currentActive;
    setThemes((prev) =>
      prev.map((t) => (t.slug === slug ? { ...t, active: nextActive } : t))
    );
    const res = await fetch("/api/admin/themes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, active: nextActive }),
    });
    if (res.ok) {
      showToast(`${slug} ${nextActive ? "enabled" : "disabled"}`);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlan(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: plan.name,
          price: Number(plan.price),
          originalPrice: Number(plan.originalPrice),
        }),
      });
      if (res.ok) {
        showToast("Pricing updated");
      } else {
        showToast("Failed to update pricing");
      }
    } finally {
      setSavingPlan(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader
        rightSlot={
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-[#6b6560]">
              {adminEmail}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-full border border-[#eee4da] bg-white text-xs font-medium cursor-pointer"
            >
              Logout
            </button>
          </div>
        }
      />

      <main className="max-w-[1120px] mx-auto px-6 pb-16">
        <div className="pt-7 mb-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#1d1b1a] text-white text-xs font-semibold">
            Admin Console
          </span>
          <h1
            className="text-3xl font-semibold mt-1.5"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Platform Overview
          </h1>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-8">
          {[
            ["Revenue", `₹${initialStats.revenueInr}`],
            ["Paid Orders", initialStats.paidOrdersCount],
            ["Published", initialStats.publishedEventsCount],
            ["Total Events", initialStats.eventsCount],
            ["Hosts", initialStats.usersCount],
            ["RSVPs / Opens", `${initialStats.rsvpsCount} / ${initialStats.visitsCount}`],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="bg-white border border-[#eee4da] rounded-[18px] p-4"
            >
              <strong className="text-2xl font-extrabold block">{val}</strong>
              <span className="text-xs text-[#6b6560]">{label}</span>
            </div>
          ))}
        </div>

        {/* Orders */}
        <section className="bg-white border border-[#eee4da] rounded-[20px] p-6 mb-6">
          <h2 className="text-base font-semibold mb-4">Orders</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-[#6b6560]">No orders recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#eee4da] text-left text-xs uppercase text-[#6b6560]">
                    <th className="py-2.5 px-2">Event</th>
                    <th className="py-2.5 px-2">Host</th>
                    <th className="py-2.5 px-2">Amount</th>
                    <th className="py-2.5 px-2">Razorpay Order</th>
                    <th className="py-2.5 px-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b border-[#eee4da]">
                      <td className="py-3 px-2 font-medium">{o.eventTitle}</td>
                      <td className="py-3 px-2">{o.hostWhatsapp}</td>
                      <td className="py-3 px-2">₹{o.amount}</td>
                      <td className="py-3 px-2 font-mono text-xs text-[#6b6560]">
                        {o.razorpayOrderId || "—"}
                      </td>
                      <td className="py-3 px-2">
                        <select
                          value={o.status}
                          onChange={(e) =>
                            void handleOrderStatusChange(
                              o.id,
                              e.target.value as AdminOrderRow["status"]
                            )
                          }
                          className="border border-[#eee4da] rounded-lg px-2 py-1 text-xs bg-white"
                        >
                          <option value="created">created</option>
                          <option value="paid">paid</option>
                          <option value="failed">failed</option>
                          <option value="refunded">refunded</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Themes */}
          <section className="bg-white border border-[#eee4da] rounded-[20px] p-6">
            <h2 className="text-base font-semibold mb-4">Themes (11)</h2>
            <div className="divide-y divide-[#eee4da]">
              {themes.map((t) => (
                <div
                  key={t.slug}
                  className="py-2.5 flex items-center justify-between text-sm"
                >
                  <div>
                    <strong>{t.name}</strong>{" "}
                    <span className="text-xs text-[#6b6560] capitalize">
                      ({t.occasion})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleTheme(t.slug, t.active)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      t.active
                        ? "bg-[#eaf7ee] text-[#1f7a3d]"
                        : "bg-[#f3eeea] text-[#6b6560]"
                    }`}
                  >
                    {t.active ? "Active" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Pricing */}
          <section className="bg-white border border-[#eee4da] rounded-[20px] p-6 h-fit">
            <h2 className="text-base font-semibold mb-4">Launch Pricing</h2>
            <form onSubmit={handleSavePlan} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#6b6560] mb-1">
                  Plan Name
                </label>
                <input
                  value={plan.name}
                  onChange={(e) =>
                    setPlan((p) => ({ ...p, name: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={plan.price}
                    onChange={(e) =>
                      setPlan((p) => ({ ...p, price: Number(e.target.value) }))
                    }
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1">
                    Strikethrough (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={plan.originalPrice}
                    onChange={(e) =>
                      setPlan((p) => ({
                        ...p,
                        originalPrice: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingPlan}
                className="px-5 py-2.5 rounded-full bg-[#1d1b1a] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {savingPlan ? "Saving…" : "Update pricing"}
              </button>
            </form>
          </section>
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1d1b1a] text-white px-5 py-3 rounded-2xl text-sm shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
