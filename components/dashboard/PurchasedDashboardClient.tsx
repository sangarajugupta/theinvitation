"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import type { UserAccountDashboard } from "@/lib/dashboard-service";
import type { AuthUserSummary, OccasionType } from "@/lib/types";
import { OCCASIONS } from "@/themes/occasions";
import { getThemeBySlug } from "@/themes/registry";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  hydrateAccountDashboard,
  setAccountTab,
  setCreatingOccasion,
  type AccountTab,
} from "@/store/slices/accountSlice";
import { clearAuthUser, setAuthUser } from "@/store/slices/authSlice";

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatProviderLabel(provider: string | null | undefined): string {
  if (provider === "google") return "Google Account";
  if (provider === "apple") return "Apple ID";
  if (provider === "dev") return "Dev Preview Session";
  return "Social Login";
}

export function PurchasedDashboardClient({
  initialData,
  user,
  initialTab = "dashboard",
}: {
  initialData: UserAccountDashboard;
  user: AuthUserSummary;
  initialTab?: AccountTab;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const activeTab = useAppSelector((s) => s.account.activeTab);
  const storeDashboard = useAppSelector((s) => s.account.dashboard);
  const creatingOccasion = useAppSelector((s) => s.account.creatingOccasion);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    dispatch(setAuthUser(user));
    dispatch(
      hydrateAccountDashboard({ dashboard: initialData, tab: initialTab })
    );
  }, [dispatch, user, initialData, initialTab]);

  const accountData = storeDashboard ?? initialData;

  const copyShareUrl = (slug: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/i/${slug}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    setCopiedSlug(slug);
    setTimeout(() => {
      setCopiedSlug((prev) => (prev === slug ? null : prev));
    }, 2200);
  };

  const getWhatsAppHref = (title: string, slug: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const text = `You're invited to ${title}! Open the invite here: ${origin}/i/${slug}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const handleQuickCreate = async (occasion: OccasionType) => {
    dispatch(setCreatingOccasion(occasion));
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ occasion }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.event?.id) {
        router.push(`/studio/${data.event.id}`);
        router.refresh();
      }
    } finally {
      dispatch(setCreatingOccasion(null));
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      dispatch(clearAuthUser());
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const latestEvent =
    accountData.purchasedEvents[0] ?? accountData.events[0] ?? null;

  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader user={user} />

      <main className="max-w-[1140px] mx-auto px-5 sm:px-6 pb-20">
        <h1 className="pt-8 pb-7 text-center font-serif text-[32px] font-bold tracking-tight sm:text-[38px]">
          My Account
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Left Account Navigation */}
          <aside className="bg-white border border-[#eee4da] rounded-[20px] overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.04)]">
            <nav aria-label="Account sections" className="divide-y divide-[#f3eae0]">
              <button
                type="button"
                onClick={() => dispatch(setAccountTab("dashboard"))}
                className={`w-full px-5 py-3.5 text-left text-sm flex items-center justify-between transition cursor-pointer ${
                  activeTab === "dashboard"
                    ? "bg-[#fbe9e2]/70 text-[#b4453a] font-semibold"
                    : "text-[#1d1b1a] hover:bg-[#fffaf5] font-medium"
                }`}
              >
                <span>Dashboard</span>
              </button>

              <button
                type="button"
                onClick={() => dispatch(setAccountTab("invites"))}
                className={`w-full px-5 py-3.5 text-left text-sm flex items-center justify-between transition cursor-pointer ${
                  activeTab === "invites"
                    ? "bg-[#fbe9e2]/70 text-[#b4453a] font-semibold"
                    : "text-[#1d1b1a] hover:bg-[#fffaf5] font-medium"
                }`}
              >
                <span>My Invitations</span>
                {accountData.events.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-[#fffaf5] border border-[#eee4da] text-[#6b6560]">
                    {accountData.events.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => dispatch(setAccountTab("orders"))}
                className={`w-full px-5 py-3.5 text-left text-sm flex items-center justify-between transition cursor-pointer ${
                  activeTab === "orders"
                    ? "bg-[#fbe9e2]/70 text-[#b4453a] font-semibold"
                    : "text-[#1d1b1a] hover:bg-[#fffaf5] font-medium"
                }`}
              >
                <span>Orders &amp; Receipts</span>
                {accountData.orders.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-[#fffaf5] border border-[#eee4da] text-[#6b6560]">
                    {accountData.orders.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => dispatch(setAccountTab("account"))}
                className={`w-full px-5 py-3.5 text-left text-sm flex items-center justify-between transition cursor-pointer ${
                  activeTab === "account"
                    ? "bg-[#fbe9e2]/70 text-[#b4453a] font-semibold"
                    : "text-[#1d1b1a] hover:bg-[#fffaf5] font-medium"
                }`}
              >
                <span>Account details</span>
              </button>

              <Link
                href="/themes"
                className="block w-full px-5 py-3.5 text-left text-sm font-medium text-[#1d1b1a] hover:bg-[#fffaf5] transition"
              >
                Browse Invitations
              </Link>

              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="w-full px-5 py-3.5 text-left text-sm font-medium text-[#6b6560] hover:text-[#b4453a] hover:bg-[#fffaf5] transition cursor-pointer disabled:opacity-60"
              >
                {signingOut ? "Logging out…" : "Log out"}
              </button>
            </nav>
          </aside>

          {/* Right Main Content Panel */}
          <div className="bg-white border border-[#eee4da] rounded-[24px] p-5 sm:p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            {activeTab === "dashboard" && (
              <div className="space-y-7">
                {/* Welcome Banner */}
                <div className="rounded-[18px] bg-[#1f425d] text-white p-6 sm:p-8">
                  <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight">
                    Welcome back 👋
                  </h2>
                  <p className="text-sm text-white/85 mt-1.5 max-w-xl">
                    Ready to create something memorable? Browse our designs,
                    customize free, or manage your live invitations and RSVPs.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href="/themes"
                      className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#b4453a] text-white text-sm font-semibold hover:opacity-95"
                    >
                      Browse All Invitations →
                    </Link>
                    <button
                      type="button"
                      disabled={creatingOccasion !== null}
                      onClick={() => void handleQuickCreate("wedding")}
                      className="inline-flex items-center px-5 py-2.5 rounded-full bg-white/15 border border-white/25 text-white text-sm font-semibold hover:bg-white/20 cursor-pointer disabled:opacity-60"
                    >
                      {creatingOccasion
                        ? "Creating…"
                        : "+ Create New Invite"}
                    </button>
                  </div>
                </div>

                {/* 3 Highlight Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <button
                    type="button"
                    onClick={() => dispatch(setAccountTab("orders"))}
                    className="text-left rounded-[16px] border border-[#eee4da] bg-[#fffaf5]/60 hover:bg-[#fff4ef]/60 p-4 flex items-center gap-3.5 transition cursor-pointer"
                  >
                    <span className="text-2xl">📦</span>
                    <div>
                      <strong className="block text-base font-bold text-[#1d1b1a]">
                        {accountData.totals.purchasedCount}
                      </strong>
                      <span className="text-xs text-[#6b6560]">
                        Purchased Invites
                      </span>
                    </div>
                  </button>

                  <div className="rounded-[16px] border border-[#eee4da] bg-[#fffaf5]/60 p-4 flex items-center gap-3.5">
                    <span className="text-2xl">✏️</span>
                    <div>
                      <strong className="block text-base font-bold text-[#1d1b1a]">
                        Free
                      </strong>
                      <span className="text-xs text-[#6b6560]">
                        Live Preview &amp; Edits
                      </span>
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-[#eee4da] bg-[#fffaf5]/60 p-4 flex items-center gap-3.5">
                    <span className="text-2xl">📲</span>
                    <div>
                      <strong className="block text-base font-bold text-[#1d1b1a]">
                        Instant
                      </strong>
                      <span className="text-xs text-[#6b6560]">
                        WhatsApp &amp; RSVP Link
                      </span>
                    </div>
                  </div>
                </div>

                {/* Browse by Category */}
                <div>
                  <h3 className="text-[15px] font-bold text-[#1d1b1a] pb-2.5 border-b border-[#eee4da]">
                    Browse by Category
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
                    {(
                      [
                        { type: "wedding", label: "Wedding", emoji: "💍" },
                        { type: "birthday", label: "Birthday", emoji: "🎂" },
                        {
                          type: "housewarming",
                          label: "Housewarming",
                          emoji: "🏡",
                        },
                        { type: "other", label: "Any Event", emoji: "🎊" },
                      ] as Array<{
                        type: OccasionType;
                        label: string;
                        emoji: string;
                      }>
                    ).map((cat) => (
                      <Link
                        key={cat.type}
                        href={`/themes?category=${cat.type}`}
                        className="rounded-[14px] border border-[#eee4da] bg-white hover:border-[#b4453a] hover:bg-[#fffaf5] py-4 px-3 text-center transition"
                      >
                        <span className="text-2xl block">{cat.emoji}</span>
                        <span className="block text-xs font-semibold text-[#1d1b1a] mt-2">
                          {cat.label}
                        </span>
                      </Link>
                    ))}
                    <Link
                      href="/themes"
                      className="rounded-[14px] bg-[#b4453a] text-white py-4 px-3 text-center hover:opacity-95 transition col-span-2 sm:col-span-1 flex flex-col items-center justify-center"
                    >
                      <span className="text-2xl block">🎨</span>
                      <span className="block text-xs font-semibold mt-2">
                        View All
                      </span>
                    </Link>
                  </div>
                </div>

                {/* Quick Actions */}
                <div>
                  <h3 className="text-[15px] font-bold text-[#1d1b1a] pb-2.5 border-b border-[#eee4da]">
                    Quick Actions
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => dispatch(setAccountTab("invites"))}
                      className="rounded-[14px] border border-[#eee4da] bg-white hover:bg-[#fffaf5] p-4 text-left cursor-pointer transition"
                    >
                      <div className="font-semibold text-sm text-[#1d1b1a]">
                        🔗 My Live Links &amp; Drafts
                      </div>
                      <div className="text-xs text-[#6b6560] mt-1">
                        {accountData.totals.purchasedCount} live ·{" "}
                        {accountData.totals.draftCount} saved{" "}
                        {accountData.totals.draftCount === 1 ? "draft" : "drafts"}
                      </div>
                    </button>

                    {latestEvent ? (
                      <Link
                        href={`/account/${latestEvent.id}`}
                        className="rounded-[14px] border border-[#eee4da] bg-white hover:bg-[#fffaf5] p-4 text-left transition"
                      >
                        <div className="font-semibold text-sm text-[#1d1b1a]">
                          📊 View RSVPs &amp; Guests
                        </div>
                        <div className="text-xs text-[#6b6560] mt-1">
                          {accountData.totals.totalComingHeadcount} confirmed ·{" "}
                          {accountData.totals.totalOpens} opens
                        </div>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleQuickCreate("wedding")}
                        className="rounded-[14px] border border-[#eee4da] bg-white hover:bg-[#fffaf5] p-4 text-left cursor-pointer transition"
                      >
                        <div className="font-semibold text-sm text-[#1d1b1a]">
                          ✨ Create First Invite
                        </div>
                        <div className="text-xs text-[#6b6560] mt-1">
                          Build a full website preview free
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => dispatch(setAccountTab("orders"))}
                      className="rounded-[14px] border border-[#eee4da] bg-white hover:bg-[#fffaf5] p-4 text-left cursor-pointer transition"
                    >
                      <div className="font-semibold text-sm text-[#1d1b1a]">
                        🧾 Payment Receipts
                      </div>
                      <div className="text-xs text-[#6b6560] mt-1">
                        ₹{accountData.totals.totalPaidInr} total paid across{" "}
                        {accountData.orders.length}{" "}
                        {accountData.orders.length === 1 ? "order" : "orders"}
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "invites" && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#eee4da]">
                  <div>
                    <h2 className="text-xl font-bold">My Invitations</h2>
                    <p className="text-xs text-[#6b6560] mt-0.5">
                      Copy live WhatsApp links, track RSVPs, or customize any
                      invitation.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={creatingOccasion !== null}
                    onClick={() => void handleQuickCreate("wedding")}
                    className="px-4 py-2 rounded-full bg-[#b4453a] text-white text-xs sm:text-sm font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
                  >
                    {creatingOccasion ? "Creating…" : "+ Create New Invite"}
                  </button>
                </div>

                {/* Purchased & Live */}
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[#6b6560] mb-3">
                    Purchased &amp; Live ({accountData.purchasedEvents.length})
                  </h3>

                  {accountData.purchasedEvents.length === 0 ? (
                    <div className="rounded-[18px] border border-[#eee4da] bg-[#fffaf5] p-6 text-center">
                      <p className="text-sm text-[#6b6560]">
                        No purchased live invitations yet.
                        {accountData.draftEvents.length > 0
                          ? " Customize one of your drafts below and publish for ₹199 to unlock WhatsApp links."
                          : " Pick a theme to create your first invitation preview free."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {accountData.purchasedEvents.map((ev) => {
                        const occ = OCCASIONS[ev.type] ?? OCCASIONS.wedding;
                        const theme = getThemeBySlug(ev.themeSlug);
                        return (
                          <div
                            key={ev.id}
                            className="border border-[#eee4da] rounded-[20px] p-5 bg-[#fffaf5]/40"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eaf7ee] text-[#1f7a3d] text-xs font-semibold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#1f7a3d]" />
                                  Purchased · Live
                                </span>
                                <span className="px-2.5 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-xs font-semibold">
                                  {occ.emoji} {occ.label}
                                </span>
                                <span className="px-2.5 py-1 rounded-full border border-[#eee4da] bg-white text-[#6b6560] text-xs">
                                  {theme.name}
                                </span>
                              </div>
                              {ev.latestPaidOrder && (
                                <span className="text-xs font-semibold text-[#1f7a3d]">
                                  Paid ₹{ev.latestPaidOrder.amount}
                                </span>
                              )}
                            </div>

                            <h4 className="mt-3 font-serif text-2xl font-semibold">
                              {ev.title}
                            </h4>
                            <p className="text-xs text-[#6b6560] mt-0.5">
                              {ev.dateDisplay || "Date TBD"}
                              {ev.city ? ` · ${ev.city}` : ""}
                              {ev.publishedAt
                                ? ` · Live since ${formatShortDate(ev.publishedAt)}`
                                : ""}
                            </p>

                            <div className="grid grid-cols-4 gap-2 my-4 p-3 rounded-2xl bg-white border border-[#eee4da] text-center">
                              <div>
                                <div className="text-base font-extrabold">
                                  {ev.opensCount}
                                </div>
                                <div className="text-[11px] text-[#6b6560]">
                                  Opens
                                </div>
                              </div>
                              <div>
                                <div className="text-base font-extrabold">
                                  {ev.rsvpsCount}
                                </div>
                                <div className="text-[11px] text-[#6b6560]">
                                  RSVPs
                                </div>
                              </div>
                              <div>
                                <div className="text-base font-extrabold text-[#1f7a3d]">
                                  {ev.comingHeadcount}
                                </div>
                                <div className="text-[11px] text-[#6b6560]">
                                  Coming
                                </div>
                              </div>
                              <div>
                                <div className="text-base font-extrabold">
                                  {ev.wishesCount}
                                </div>
                                <div className="text-[11px] text-[#6b6560]">
                                  Wishes
                                </div>
                              </div>
                            </div>

                            <div className="space-y-2">
                              {ev.shareLinks.map((link) => (
                                <div
                                  key={link.id}
                                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-[#eee4da] bg-white text-xs"
                                >
                                  <div className="min-w-0">
                                    <span className="font-semibold text-[#1d1b1a]">
                                      {link.label}
                                    </span>
                                    <span className="text-[#6b6560] ml-2 font-mono">
                                      /i/{link.slug}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => copyShareUrl(link.slug)}
                                      className="px-2.5 py-1 rounded-full bg-[#fffaf5] border border-[#ddd3c8] font-semibold hover:bg-[#fff4ef] cursor-pointer"
                                    >
                                      {copiedSlug === link.slug
                                        ? "Copied!"
                                        : "Copy"}
                                    </button>
                                    <a
                                      href={`/i/${link.slug}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2.5 py-1 rounded-full bg-[#fffaf5] border border-[#ddd3c8] font-semibold hover:bg-[#fff4ef]"
                                    >
                                      Open ↗
                                    </a>
                                    <a
                                      href={getWhatsAppHref(
                                        ev.title,
                                        link.slug
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2.5 py-1 rounded-full bg-[#1f7a3d] text-white font-semibold"
                                    >
                                      WhatsApp
                                    </a>
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="mt-4 pt-3.5 border-t border-[#eee4da] flex flex-wrap gap-2.5">
                              <Link
                                href={`/account/${ev.id}`}
                                className="px-4 py-2 rounded-full bg-[#b4453a] text-white text-xs font-semibold hover:opacity-95"
                              >
                                RSVPs &amp; Analytics →
                              </Link>
                              <Link
                                href={`/studio/${ev.id}`}
                                className="px-4 py-2 rounded-full border border-[#eee4da] bg-white text-xs font-semibold hover:bg-[#fffaf5]"
                              >
                                ✏️ Edit Invite
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Drafts */}
                {accountData.draftEvents.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-[#6b6560] mb-3">
                      Saved Drafts ({accountData.draftEvents.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {accountData.draftEvents.map((ev) => {
                        const occ = OCCASIONS[ev.type] ?? OCCASIONS.wedding;
                        const theme = getThemeBySlug(ev.themeSlug);
                        return (
                          <div
                            key={ev.id}
                            className="border border-[#eee4da] rounded-[18px] p-4 bg-[#fffaf5]/40 flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-[#fff4e0] text-[#a86a00] text-xs font-semibold">
                                  Draft
                                </span>
                                <span className="text-xs text-[#6b6560]">
                                  {occ.emoji} {occ.label} · {theme.name}
                                </span>
                              </div>
                              <h4 className="mt-2 font-serif text-lg font-semibold">
                                {ev.title}
                              </h4>
                              <p className="text-xs text-[#6b6560] mt-0.5">
                                {ev.dateDisplay || "Date not set"}
                                {ev.city ? ` · ${ev.city}` : ""}
                              </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[#eee4da] flex items-center gap-2">
                              <Link
                                href={`/studio/${ev.id}`}
                                className="flex-1 text-center px-3.5 py-2 rounded-full bg-[#1d1b1a] text-white text-xs font-semibold hover:opacity-90"
                              >
                                Edit &amp; Publish (₹199)
                              </Link>
                              <Link
                                href={`/account/${ev.id}`}
                                className="px-3.5 py-2 rounded-full border border-[#eee4da] bg-white text-xs font-semibold hover:bg-[#fffaf5]"
                              >
                                Stats
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "orders" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#eee4da]">
                  <div>
                    <h2 className="text-xl font-bold">
                      Orders &amp; Payment Receipts
                    </h2>
                    <p className="text-xs text-[#6b6560] mt-0.5">
                      Razorpay checkout history for your published invitations.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#fffaf5] border border-[#eee4da] text-xs font-semibold">
                    Total Paid: ₹{accountData.totals.totalPaidInr}
                  </span>
                </div>

                {accountData.orders.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-sm text-[#6b6560]">
                      No orders yet. Once you publish an invitation for ₹199,
                      your Razorpay receipt will appear here.
                    </p>
                    <Link
                      href="/themes"
                      className="inline-flex items-center mt-4 px-5 py-2.5 rounded-full bg-[#b4453a] text-white text-sm font-semibold"
                    >
                      Browse Themes →
                    </Link>
                  </div>
                ) : (
                  <div className="overflow-x-auto mt-4">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-[#eee4da] text-left text-xs uppercase tracking-wider text-[#6b6560]">
                          <th className="py-2.5 px-2">Invitation</th>
                          <th className="py-2.5 px-2">Amount</th>
                          <th className="py-2.5 px-2">Status</th>
                          <th className="py-2.5 px-2">Payment / Order ID</th>
                          <th className="py-2.5 px-2">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {accountData.orders.map((order) => (
                          <tr
                            key={order.id}
                            className="border-b border-[#eee4da]"
                          >
                            <td className="py-3 px-2 font-medium">
                              <Link
                                href={`/account/${order.eventId}`}
                                className="hover:text-[#b4453a] hover:underline"
                              >
                                {order.eventTitle}
                              </Link>
                            </td>
                            <td className="py-3 px-2 font-semibold">
                              ₹{order.amount}
                            </td>
                            <td className="py-3 px-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                  order.status === "paid"
                                    ? "bg-[#eaf7ee] text-[#1f7a3d]"
                                    : order.status === "created"
                                      ? "bg-[#fff4e0] text-[#a86a00]"
                                      : "bg-[#fdeaea] text-[#b3261e]"
                                }`}
                              >
                                {order.status}
                              </span>
                            </td>
                            <td className="py-3 px-2 font-mono text-xs text-[#6b6560]">
                              {order.razorpayPaymentId ||
                                order.razorpayOrderId ||
                                order.id.slice(0, 12)}
                            </td>
                            <td className="py-3 px-2 text-xs text-[#6b6560]">
                              {formatShortDate(order.paidAt || order.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === "account" && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-[#eee4da]">
                  <h2 className="text-xl font-bold">Account details</h2>
                  <p className="text-xs text-[#6b6560] mt-0.5">
                    Your active social login session for managing invitations.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-[16px] border border-[#eee4da] bg-[#fffaf5]/60 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#6b6560]">
                      Signed-in Email
                    </div>
                    <div className="text-sm font-semibold text-[#1d1b1a] mt-1 break-all">
                      {user.email || "No email on session"}
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-[#eee4da] bg-[#fffaf5]/60 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#6b6560]">
                      Sign-in Method
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1f7a3d] mt-1">
                      <span className="w-2 h-2 rounded-full bg-[#1f7a3d]" />
                      {formatProviderLabel(user.provider)}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="px-5 py-2.5 rounded-full bg-[#b4453a] text-white text-sm font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
                  >
                    {signingOut ? "Logging out…" : "Log out"}
                  </button>
                  <Link
                    href="/login"
                    className="px-5 py-2.5 rounded-full border border-[#eee4da] bg-white text-sm font-semibold hover:bg-[#fffaf5]"
                  >
                    Switch account
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
