"use client";

import { useState } from "react";
import Link from "next/link";
import type { DashboardSummary } from "@/lib/dashboard-service";
import type { AuthUserSummary } from "@/lib/types";
import { SiteHeader } from "@/components/SiteHeader";

interface DashboardClientProps {
  initialSummary: DashboardSummary;
  user: AuthUserSummary;
}

export function DashboardClient({
  initialSummary,
  user,
}: DashboardClientProps) {
  const [summary, setSummary] = useState<DashboardSummary>(initialSummary);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const maxOpens = Math.max(
    1,
    ...summary.opensByLink.map((item) => item.opens)
  );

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

  const getWhatsAppHref = (slug: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const text = `You're invited to ${summary.eventTitle}! Open the invite here: ${origin}/i/${slug}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const toggleWish = async (wishId: string, currentApproved: boolean) => {
    const nextApproved = !currentApproved;
    setSummary((prev) => ({
      ...prev,
      wishes: prev.wishes.map((w) =>
        w.id === wishId ? { ...w, approved: nextApproved } : w
      ),
    }));

    await fetch(`/api/events/${encodeURIComponent(summary.eventId)}/wishes`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wishId, approved: nextApproved }),
    }).catch(() => {});
  };

  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader user={user} />

      <main className="max-w-[1120px] mx-auto px-6 pb-16">
        <div className="pt-6">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6b6560] hover:text-[#b4453a]"
          >
            ← Back to My Account
          </Link>
        </div>

        <div className="flex flex-wrap justify-between items-center pt-3 gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                  summary.status === "published"
                    ? "bg-[#eaf7ee] text-[#1f7a3d]"
                    : "bg-[#fbe9e2] text-[#b4453a]"
                }`}
              >
                {summary.status === "published"
                  ? "✓ Purchased · Live"
                  : `Draft · ${summary.status}`}
              </span>
              {summary.latestPaidOrder && (
                <span className="inline-block px-3 py-1 rounded-full border border-[#dcefe2] bg-white text-[#1f7a3d] text-xs font-semibold">
                  Paid ₹{summary.latestPaidOrder.amount}
                  {summary.latestPaidOrder.razorpayPaymentId
                    ? ` · ${summary.latestPaidOrder.razorpayPaymentId}`
                    : ""}
                </span>
              )}
            </div>
            <h1 className="mt-1.5 font-serif text-[28px] font-semibold sm:text-[32px]">
              {summary.eventTitle}
            </h1>
            {(summary.dateDisplay || summary.city) && (
              <p className="text-xs text-[#6b6560] mt-0.5">
                {summary.dateDisplay}
                {summary.dateDisplay && summary.city ? " · " : ""}
                {summary.city}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {summary.status !== "published" && (
              <Link
                href={`/studio/${summary.eventId}`}
                className="px-5 py-2.5 rounded-full bg-[#b4453a] text-white font-semibold text-sm hover:opacity-95"
              >
                Publish · ₹199
              </Link>
            )}
            <Link
              href={`/studio/${summary.eventId}`}
              className="px-5 py-2.5 rounded-full bg-white border border-[#eee4da] font-semibold text-sm hover:bg-[#fff4ef]"
            >
              ✏️ Edit invite
            </Link>
          </div>
        </div>

        {/* Share Links Strip for Live/Published Events */}
        {summary.opensByLink.length > 0 && (
          <div className="mt-5 bg-white border border-[#eee4da] rounded-[20px] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold">
                {summary.status === "published"
                  ? "Live Invite Links"
                  : "Share Links (Publish to go live)"}
              </h2>
              <span className="text-xs text-[#6b6560]">
                {summary.opensByLink.length}{" "}
                {summary.opensByLink.length === 1 ? "link" : "links"}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {summary.opensByLink.map((link) => (
                <div
                  key={link.linkId}
                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#fffaf5] border border-[#eee4da] text-xs"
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
                      className="px-2.5 py-1 rounded-full bg-white border border-[#ddd3c8] font-semibold hover:bg-[#fff4ef] cursor-pointer"
                    >
                      {copiedSlug === link.slug ? "Copied!" : "Copy"}
                    </button>
                    {summary.status === "published" && (
                      <>
                        <a
                          href={`/i/${link.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-full bg-white border border-[#ddd3c8] font-semibold hover:bg-[#fff4ef]"
                        >
                          Open ↗
                        </a>
                        <a
                          href={getWhatsAppHref(link.slug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-full bg-[#1f7a3d] text-white font-semibold"
                        >
                          WhatsApp
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5 Summary Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 my-6">
          <div className="bg-white border border-[#eee4da] rounded-[18px] p-5">
            <strong className="text-[30px] block font-extrabold">
              {summary.totalOpens}
            </strong>
            <span className="text-[13px] text-[#6b6560]">👀 Opened</span>
          </div>
          <div className="bg-white border border-[#eee4da] rounded-[18px] p-5">
            <strong className="text-[30px] block font-extrabold text-[#1f7a3d]">
              {summary.comingCount}
            </strong>
            <span className="text-[13px] text-[#6b6560]">✅ Coming</span>
          </div>
          <div className="bg-white border border-[#eee4da] rounded-[18px] p-5">
            <strong className="text-[30px] block font-extrabold text-[#a86a00]">
              {summary.maybeCount}
            </strong>
            <span className="text-[13px] text-[#6b6560]">🤔 Maybe</span>
          </div>
          <div className="bg-white border border-[#eee4da] rounded-[18px] p-5">
            <strong className="text-[30px] block font-extrabold text-[#b3261e]">
              {summary.cantComeCount}
            </strong>
            <span className="text-[13px] text-[#6b6560]">❌ Can&apos;t come</span>
          </div>
          <div className="bg-white border border-[#eee4da] rounded-[18px] p-5 col-span-2 sm:col-span-1">
            <strong className="text-[30px] block font-extrabold">
              {summary.totalHeadcount}
            </strong>
            <span className="text-[13px] text-[#6b6560]">
              👥 Total headcount
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
          {/* RSVPs Table */}
          <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-semibold">Latest RSVPs</h2>
              <a
                href={`/api/events/${encodeURIComponent(
                  summary.eventId
                )}/rsvps?format=csv`}
                className="px-3 py-1.5 rounded-full border border-[#eee4da] bg-white text-xs font-semibold hover:bg-[#fffaf5]"
              >
                ⬇ Export CSV
              </a>
            </div>

            {summary.rsvps.length === 0 ? (
              <p className="text-sm text-[#6b6560] py-6 text-center">
                No RSVPs yet. Share your invite link on WhatsApp to start
                collecting responses.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#eee4da] text-left text-xs uppercase tracking-wider text-[#6b6560]">
                      <th className="py-2.5 px-2">Guest</th>
                      <th className="py-2.5 px-2">Link</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2">People</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.rsvps.map((r) => (
                      <tr key={r.id} className="border-b border-[#eee4da]">
                        <td className="py-3 px-2 font-medium">{r.guestName}</td>
                        <td className="py-3 px-2 text-[#6b6560]">
                          {r.linkLabel}
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                              r.status === "yes"
                                ? "bg-[#eaf7ee] text-[#1f7a3d]"
                                : r.status === "maybe"
                                  ? "bg-[#fff4e0] text-[#a86a00]"
                                  : "bg-[#fdeaea] text-[#b3261e]"
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 px-2">{r.headcount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right column: Opens by link, Headcount per event, Wishes */}
          <div className="space-y-4">
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <h2 className="text-base font-semibold mb-4">Opens by link</h2>
              {summary.opensByLink.length === 0 ? (
                <p className="text-sm text-[#6b6560]">No share links yet.</p>
              ) : (
                <div className="space-y-3.5">
                  {summary.opensByLink.map((link) => {
                    const pct = Math.round((link.opens / maxOpens) * 100);
                    return (
                      <div key={link.linkId}>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span>{link.label}</span>
                          <strong>{link.opens}</strong>
                        </div>
                        <div className="h-2 bg-[#f3eeea] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#b4453a] rounded-full"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <h2 className="text-base font-semibold mb-3">
                Headcount per event
              </h2>
              <table className="w-full text-sm">
                <tbody>
                  {summary.headcountBySubEvent.map((se) => (
                    <tr key={se.subEventId} className="border-b border-[#eee4da]">
                      <td className="py-2.5">{se.name}</td>
                      <td className="py-2.5 text-right font-bold">
                        {se.headcount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <h2 className="text-base font-semibold mb-3">Recent wishes</h2>
              {summary.wishes.length === 0 ? (
                <p className="text-sm text-[#6b6560]">No guest wishes yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {summary.wishes.map((w) => (
                    <div
                      key={w.id}
                      className="p-3 rounded-xl bg-[#fffaf5] border border-[#eee4da] text-sm flex justify-between gap-2 items-start"
                    >
                      <div>
                        <strong>{w.name}:</strong> {w.message}
                        <div className="text-[11px] text-[#6b6560] mt-0.5">
                          via {w.linkLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void toggleWish(w.id, w.approved)}
                        className="text-xs px-2.5 py-1 rounded-full border border-[#eee4da] bg-white cursor-pointer shrink-0"
                      >
                        {w.approved ? "Visible" : "Hidden"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
