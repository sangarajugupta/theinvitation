"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StudioEventRecord, StudioShareLink } from "@/lib/dev-store";
import type {
  InviteData,
  InviteSectionsConfig,
  InviteSubEvent,
  OccasionType,
  ThemeSlug,
} from "@/lib/types";
import { OCCASION_LIST, OCCASIONS } from "@/themes/occasions";
import { getThemesByOccasion, THEMES } from "@/themes/registry";
import { InviteView } from "@/components/invite/InviteView";
import { SiteHeader } from "@/components/SiteHeader";
import { compressImageToWebp } from "@/lib/image-compress";

interface EventOption {
  id: string;
  title: string;
  type: OccasionType;
  status: string;
}

interface StudioEditorProps {
  initialEvent: StudioEventRecord;
  allEvents: EventOption[];
  userLabel: string;
  userEmail: string;
}

const SECTION_KEYS: Array<[keyof InviteSectionsConfig, string]> = [
  ["countdown", "Countdown"],
  ["photos", "Photos"],
  ["video", "Video"],
  ["events", "Schedule"],
  ["rsvp", "RSVP"],
  ["gifts", "Gifts"],
  ["wishes", "Wishes"],
];

function formatDateDisplay(isoOrDate: string): string {
  if (!isoOrDate) return "";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "long" }).toUpperCase();
  return `${day} · ${month} · ${d.getFullYear()}`;
}

export function StudioEditor({
  initialEvent,
  allEvents,
  userLabel,
  userEmail,
}: StudioEditorProps) {
  const router = useRouter();
  const [event, setEvent] = useState<StudioEventRecord>(initialEvent);
  const [selectedLinkId, setSelectedLinkId] = useState<string>(
    initialEvent.shareLinks[0]?.id ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [newPhotoCaption, setNewPhotoCaption] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [paying, setPaying] = useState(false);
  const photoFileRef = useRef<HTMLInputElement>(null);
  const qrFileRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const occasionCfg = OCCASIONS[event.type] ?? OCCASIONS.wedding;
  const occasionThemes = getThemesByOccasion(event.type);

  const activeLink: StudioShareLink | undefined =
    event.shareLinks.find((l) => l.id === selectedLinkId) ??
    event.shareLinks[0];

  const liveInviteData: InviteData = useMemo(() => {
    const linkSubIds = activeLink?.subEventIds ?? [];
    const filteredEvents = event.subEvents.filter((se) =>
      linkSubIds.length > 0 ? linkSubIds.includes(se.id) : true
    );
    return {
      slug: activeLink?.slug ?? "preview",
      occasion: event.type,
      themeSlug: activeLink?.themeSlug ?? event.defaultThemeSlug,
      small: event.smallText || occasionCfg.sample.small,
      n1: event.line1 || occasionCfg.sample.n1,
      amp: event.ampText || occasionCfg.sample.amp,
      n2: event.line2 || occasionCfg.sample.n2,
      date:
        event.dateDisplay ||
        formatDateDisplay(event.eventDate) ||
        occasionCfg.sample.date,
      iso: event.eventDate || occasionCfg.sample.iso,
      city: event.city,
      heads: occasionCfg.heads,
      events: filteredEvents,
      photos: event.photos,
      youtubeUrl: event.videoUrl || undefined,
      giftText: event.giftText || occasionCfg.sample.giftText,
      upiId: event.upiId || undefined,
      upiQrUrl: event.upiQrUrl || undefined,
      wishes: occasionCfg.sample.wishes,
      sections: activeLink?.sections ?? {
        countdown: true,
        photos: true,
        video: true,
        events: true,
        rsvp: true,
        gifts: true,
        wishes: true,
      },
      isDemo: true,
    };
  }, [event, activeLink, occasionCfg]);

  const handleSave = async (overrideEvent?: StudioEventRecord) => {
    const target = overrideEvent ?? event;
    setSaving(true);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(target.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: target.type,
          line1: target.line1,
          line2: target.line2,
          smallText: target.smallText,
          ampText: target.ampText,
          dateDisplay: target.dateDisplay,
          eventDate: target.eventDate,
          city: target.city,
          upiId: target.upiId,
          upiQrUrl: target.upiQrUrl,
          giftText: target.giftText,
          videoUrl: target.videoUrl,
          defaultThemeSlug: target.defaultThemeSlug,
          subEvents: target.subEvents,
          photos: target.photos,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Could not save changes.");
        return;
      }
      if (data.event) setEvent(data.event);
      showToast("Saved!");
    } catch {
      showToast("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleOccasionChange = (nextType: OccasionType) => {
    const nextOcc = OCCASIONS[nextType];
    const nextTheme = getThemesByOccasion(nextType)[0].slug;
    setEvent((prev) => ({
      ...prev,
      type: nextType,
      defaultThemeSlug: nextTheme,
      smallText: nextOcc.sample.small,
      ampText: nextOcc.sample.amp,
      giftText: nextOcc.sample.giftText,
      shareLinks: prev.shareLinks.map((l) =>
        l.id === activeLink?.id ? { ...l, themeSlug: nextTheme } : l
      ),
    }));
  };

  const handleThemeSelect = async (slug: ThemeSlug) => {
    setEvent((prev) => ({
      ...prev,
      defaultThemeSlug: slug,
      shareLinks: prev.shareLinks.map((l) =>
        l.id === activeLink?.id ? { ...l, themeSlug: slug } : l
      ),
    }));
    if (activeLink) {
      await fetch(`/api/events/${encodeURIComponent(event.id)}/links`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkId: activeLink.id, themeSlug: slug }),
      }).catch(() => {});
    }
  };

  const updateSubEvent = (
    idx: number,
    key: keyof InviteSubEvent,
    val: string
  ) => {
    setEvent((prev) => {
      const next = [...prev.subEvents];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, subEvents: next };
    });
  };

  const addSubEvent = () => {
    const id = `se-${Date.now()}`;
    setEvent((prev) => ({
      ...prev,
      subEvents: [
        ...prev.subEvents,
        {
          id,
          name: "New Function",
          when: "Date & Time",
          where: "Venue",
          note: "",
          mapsQuery: "",
        },
      ],
    }));
  };

  const removeSubEvent = (idx: number) => {
    setEvent((prev) => ({
      ...prev,
      subEvents: prev.subEvents.filter((_, i) => i !== idx),
    }));
  };

  const handleUploadImage = async (
    rawFile: File,
    kind: "photo" | "qr"
  ): Promise<string | null> => {
    const file = await compressImageToWebp(rawFile, {
      maxWidth: kind === "qr" ? 600 : 1200,
      quality: kind === "qr" ? 0.9 : 0.82,
    });
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/uploads/ticket`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind, contentType: file.type || "image/webp" }),
        }
      );
      if (res.ok) {
        const ticket = await res.json();
        const putRes = await fetch(ticket.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type || "image/webp" },
          body: file,
        });
        if (putRes.ok && ticket.publicUrl) {
          return ticket.publicUrl as string;
        }
      }
    } catch {
      // Fallback below for local preview without Supabase Storage
    }

    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  };

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await handleUploadImage(file, "photo");
    if (url) {
      setEvent((prev) => ({
        ...prev,
        photos: [...prev.photos, { url, caption: file.name.replace(/\.[^.]+$/, "") }],
      }));
      showToast("Photo added (remember to Save)");
    }
    e.target.value = "";
  };

  const handleQrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await handleUploadImage(file, "qr");
    if (url) {
      setEvent((prev) => ({ ...prev, upiQrUrl: url }));
      showToast("UPI QR updated (remember to Save)");
    }
    e.target.value = "";
  };

  const handleCreateLink = async () => {
    const label = newLinkLabel.trim() || `Group ${event.shareLinks.length + 1}`;
    const res = await fetch(`/api/events/${encodeURIComponent(event.id)}/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label,
        themeSlug: event.defaultThemeSlug,
        subEventIds: event.subEvents.map((se) => se.id),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.link) {
      setEvent((prev) => ({
        ...prev,
        shareLinks: [...prev.shareLinks, data.link],
      }));
      setSelectedLinkId(data.link.id);
      setNewLinkLabel("");
      showToast(`Created "${data.link.label}" link`);
    }
  };

  const updateActiveLink = async (
    patch: Partial<{
      label: string;
      sections: InviteSectionsConfig;
      subEventIds: string[];
      active: boolean;
    }>
  ) => {
    if (!activeLink) return;
    setEvent((prev) => ({
      ...prev,
      shareLinks: prev.shareLinks.map((l) =>
        l.id === activeLink.id ? { ...l, ...patch } : l
      ),
    }));
    await fetch(`/api/events/${encodeURIComponent(event.id)}/links`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ linkId: activeLink.id, ...patch }),
    }).catch(() => {});
  };

  const handleRenameLink = async (linkId: string, label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    setEvent((prev) => ({
      ...prev,
      shareLinks: prev.shareLinks.map((l) =>
        l.id === linkId ? { ...l, label: trimmed } : l
      ),
    }));
    await fetch(`/api/events/${encodeURIComponent(event.id)}/links`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ linkId, label: trimmed }),
    }).catch(() => {});
  };

  const handleToggleLinkActive = async (linkId: string, current: boolean) => {
    const nextActive = !current;
    setEvent((prev) => ({
      ...prev,
      shareLinks: prev.shareLinks.map((l) =>
        l.id === linkId ? { ...l, active: nextActive } : l
      ),
    }));
    await fetch(`/api/events/${encodeURIComponent(event.id)}/links`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ linkId, active: nextActive }),
    }).catch(() => {});
    showToast(nextActive ? "Link activated" : "Link paused");
  };

  const handleDeleteLink = async (linkId: string) => {
    if (event.shareLinks.length <= 1) {
      showToast("Keep at least one share link.");
      return;
    }
    const res = await fetch(
      `/api/events/${encodeURIComponent(event.id)}/links?linkId=${encodeURIComponent(
        linkId
      )}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      const remaining = event.shareLinks.filter((l) => l.id !== linkId);
      setEvent((prev) => ({ ...prev, shareLinks: remaining }));
      if (selectedLinkId === linkId && remaining[0]) {
        setSelectedLinkId(remaining[0].id);
      }
      showToast("Share link removed");
    }
  };

  const handleCreateNewEvent = async () => {
    setCreatingEvent(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ occasion: event.type }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.event?.id) {
        router.push(`/studio/${data.event.id}`);
        router.refresh();
      }
    } finally {
      setCreatingEvent(false);
    }
  };

  const getShareUrl = (slug: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/i/${slug}`;
  };

  const getWhatsAppShareHref = (slug: string) => {
    const text = `You're invited to ${event.line1} ${event.ampText || "&"} ${event.line2}! Open the invite here: ${getShareUrl(slug)}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const toggleSection = (key: keyof InviteSectionsConfig) => {
    if (!activeLink) return;
    const nextSections = {
      ...activeLink.sections,
      [key]: !activeLink.sections[key],
    };
    void updateActiveLink({ sections: nextSections });
  };

  const toggleLinkSubEvent = (subEventId: string) => {
    if (!activeLink) return;
    const exists = activeLink.subEventIds.includes(subEventId);
    const nextIds = exists
      ? activeLink.subEventIds.filter((id) => id !== subEventId)
      : [...activeLink.subEventIds, subEventId];
    void updateActiveLink({ subEventIds: nextIds });
  };

  const copyShareUrl = (slug: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/i/${slug}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    showToast("Invite link copied — ready to paste on WhatsApp!");
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const loadRazorpayScript = (): Promise<boolean> => {
    if (typeof window === "undefined") return Promise.resolve(false);
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayWithRazorpay = async () => {
    setPaying(true);
    try {
      await handleSave();
      const orderRes = await fetch("/api/checkout/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id }),
      });
      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) {
        showToast(orderData.error || "Could not create checkout order.");
        setPaying(false);
        return;
      }

      if (orderData.mode === "dev" || !orderData.keyId) {
        const verifyRes = await fetch(
          `/api/checkout/orders/${encodeURIComponent(orderData.orderId)}/verify`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpayOrderId: orderData.razorpayOrderId,
            }),
          }
        );
        if (!verifyRes.ok) {
          const vErr = await verifyRes.json().catch(() => ({}));
          showToast(vErr.error || "Could not publish invite.");
          setPaying(false);
          return;
        }
        setPayModalOpen(false);
        setEvent((prev) => ({ ...prev, status: "published" }));
        showToast("🎉 Payment verified (dev mode)! Your invite is live.");
        setTimeout(() => router.push(`/dashboard/${event.id}`), 1100);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        showToast("Could not load Razorpay Checkout.");
        setPaying(false);
        return;
      }

      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (opts: Record<string, unknown>) => {
            open: () => void;
          };
        }
      ).Razorpay;

      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency,
        name: "theInvitation",
        description: `${event.line1} ${event.ampText || "&"} ${event.line2}`,
        order_id: orderData.razorpayOrderId,
        prefill: userEmail ? { email: userEmail } : undefined,
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch(
            `/api/checkout/orders/${encodeURIComponent(orderData.orderId)}/verify`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            }
          );
          if (verifyRes.ok) {
            setPayModalOpen(false);
            setEvent((prev) => ({ ...prev, status: "published" }));
            showToast("🎉 Payment successful! Your invite is live.");
            setTimeout(() => router.push(`/dashboard/${event.id}`), 1100);
          } else {
            showToast("Payment verification failed. Contact support.");
          }
          setPaying(false);
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      });
      rzp.open();
    } catch {
      showToast("Network error during checkout.");
      setPaying(false);
    }
  };

  const dateInputVal = event.eventDate ? event.eventDate.slice(0, 10) : "";

  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader
        rightSlot={
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-[#6b6560]">
              {userLabel}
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

      <div className="max-w-[1120px] mx-auto px-6">
        <div className="flex flex-wrap justify-between items-center pt-7 gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-xs font-semibold">
                Your studio · {event.status}
              </span>
              {allEvents.length > 1 && (
                <select
                  aria-label="Switch invite"
                  value={event.id}
                  onChange={(e) => {
                    router.push(`/studio/${e.target.value}`);
                  }}
                  className="px-3 py-1 rounded-full border border-[#eee4da] bg-white text-xs font-semibold text-[#1d1b1a]"
                >
                  {allEvents.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.title} ({opt.status})
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={creatingEvent}
                onClick={() => void handleCreateNewEvent()}
                className="px-3 py-1 rounded-full border border-[#eee4da] bg-white text-xs font-semibold hover:bg-[#fff4ef] cursor-pointer disabled:opacity-60"
              >
                {creatingEvent ? "Creating…" : "+ New invite"}
              </button>
            </div>
            <h1
              className="text-[28px] sm:text-[32px] font-semibold mt-1.5"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              {event.line1} {event.ampText || "&"} {event.line2}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/dashboard/${event.id}`}
              className="px-4 py-2.5 rounded-full bg-white border border-[#eee4da] font-semibold text-sm hover:bg-[#fff4ef]"
            >
              📊 Dashboard
            </Link>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="px-4 py-2.5 rounded-full bg-white border border-[#eee4da] font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving…" : "💾 Save changes"}
            </button>
            {event.status === "published" ? (
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="px-5 py-2.5 rounded-full bg-[#1f7a3d] text-white font-semibold text-sm cursor-pointer"
              >
                Published ✓ · Share
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPayModalOpen(true)}
                className="px-5 py-2.5 rounded-full bg-[#b4453a] text-white font-semibold text-sm cursor-pointer"
              >
                Publish · ₹199
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 pt-6 pb-16 items-start">
          {/* LEFT: EDITOR PANELS */}
          <div className="space-y-4">
            {/* Occasion */}
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <h2 className="text-base font-semibold mb-3.5">🎊 Occasion</h2>
              <div className="flex flex-wrap gap-2.5">
                {OCCASION_LIST.map((occ) => (
                  <button
                    key={occ.type}
                    type="button"
                    onClick={() => handleOccasionChange(occ.type)}
                    className={`flex-1 min-w-[120px] p-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                      event.type === occ.type
                        ? "border-[#1d1b1a] bg-[#fff4ef] outline-2 outline-[#1d1b1a] outline-offset-2"
                        : "border-[#eee4da] bg-white"
                    }`}
                  >
                    {occ.emoji} {occ.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Event details */}
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <h2 className="text-base font-semibold mb-3.5">
                {occasionCfg.emoji} {occasionCfg.label} details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                    {occasionCfg.fieldLabels.line1}
                  </label>
                  <input
                    value={event.line1}
                    onChange={(e) =>
                      setEvent((p) => ({ ...p, line1: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                    {occasionCfg.fieldLabels.line2}
                  </label>
                  <input
                    value={event.line2}
                    onChange={(e) =>
                      setEvent((p) => ({ ...p, line2: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                    {occasionCfg.fieldLabels.small}
                  </label>
                  <input
                    value={event.smallText}
                    onChange={(e) =>
                      setEvent((p) => ({ ...p, smallText: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                    {occasionCfg.fieldLabels.amp}
                  </label>
                  <input
                    value={event.ampText}
                    onChange={(e) =>
                      setEvent((p) => ({ ...p, ampText: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                    {occasionCfg.fieldLabels.date}
                  </label>
                  <input
                    type="date"
                    value={dateInputVal}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEvent((p) => ({
                        ...p,
                        eventDate: v ? `${v}T09:30:00` : "",
                        dateDisplay: v ? formatDateDisplay(v) : p.dateDisplay,
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                    {occasionCfg.fieldLabels.city}
                  </label>
                  <input
                    value={event.city}
                    onChange={(e) =>
                      setEvent((p) => ({ ...p, city: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
              </div>
            </div>

            {/* Theme picker */}
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <div className="flex justify-between items-center mb-3.5">
                <h2 className="text-base font-semibold">
                  🎨 Theme{" "}
                  <span className="text-xs font-normal text-[#6b6560]">
                    (for {activeLink?.label || "invite"})
                  </span>
                </h2>
                <Link
                  href="/themes"
                  target="_blank"
                  className="text-xs underline text-[#6b6560]"
                >
                  Compare all 11 ↗
                </Link>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {occasionThemes.map((t) => {
                  const isOn =
                    (activeLink?.themeSlug ?? event.defaultThemeSlug) === t.slug;
                  return (
                    <button
                      key={t.slug}
                      type="button"
                      onClick={() => void handleThemeSelect(t.slug)}
                      style={{
                        backgroundColor: t.swatchColors[0],
                        color: t.swatchColors[2],
                      }}
                      className={`flex-1 min-w-[130px] p-3 rounded-xl border border-[#e5ddd3] text-sm font-semibold cursor-pointer ${
                        isOn ? "outline-2 outline-[#1d1b1a] outline-offset-2" : ""
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
              <details className="mt-3 text-xs text-[#6b6560]">
                <summary className="cursor-pointer font-medium">
                  Or choose from any of the 11 themes
                </summary>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {THEMES.map((t) => (
                    <button
                      key={t.slug}
                      type="button"
                      onClick={() => void handleThemeSelect(t.slug)}
                      className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                        (activeLink?.themeSlug ?? event.defaultThemeSlug) ===
                        t.slug
                          ? "bg-[#1d1b1a] text-white border-[#1d1b1a]"
                          : "bg-white border-[#eee4da] text-[#1d1b1a]"
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </details>
            </div>

            {/* Sub-events */}
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <div className="flex justify-between items-center mb-3.5">
                <h2 className="text-base font-semibold">📅 Events / Schedule</h2>
                <button
                  type="button"
                  onClick={addSubEvent}
                  className="px-3 py-1.5 rounded-full border border-[#eee4da] text-xs font-semibold cursor-pointer hover:bg-[#fffaf5]"
                >
                  + Add event
                </button>
              </div>
              <div className="space-y-3">
                {event.subEvents.map((se, idx) => (
                  <div
                    key={se.id}
                    className="p-3 rounded-xl border border-[#eee4da] bg-[#fffdfb] space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        placeholder="Function name"
                        value={se.name}
                        onChange={(e) =>
                          updateSubEvent(idx, "name", e.target.value)
                        }
                        className="px-3 py-2 border border-[#eee4da] rounded-lg text-sm bg-white"
                      />
                      <input
                        placeholder="When (e.g. Sun, 14 Feb · 9:30 AM)"
                        value={se.when}
                        onChange={(e) =>
                          updateSubEvent(idx, "when", e.target.value)
                        }
                        className="px-3 py-2 border border-[#eee4da] rounded-lg text-sm bg-white"
                      />
                      <input
                        placeholder="Venue"
                        value={se.where}
                        onChange={(e) =>
                          updateSubEvent(idx, "where", e.target.value)
                        }
                        className="px-3 py-2 border border-[#eee4da] rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      <input
                        placeholder="Dress code / note"
                        value={se.note ?? ""}
                        onChange={(e) =>
                          updateSubEvent(idx, "note", e.target.value)
                        }
                        className="flex-1 min-w-[160px] px-3 py-2 border border-[#eee4da] rounded-lg text-xs bg-white"
                      />
                      <input
                        placeholder="Google Maps search query"
                        value={se.mapsQuery}
                        onChange={(e) =>
                          updateSubEvent(idx, "mapsQuery", e.target.value)
                        }
                        className="flex-1 min-w-[160px] px-3 py-2 border border-[#eee4da] rounded-lg text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeSubEvent(idx)}
                        className="text-xs text-[#b3261e] px-2 py-1 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Photos & Video */}
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <h2 className="text-base font-semibold mb-3.5">
                📸 Photos &amp; video
              </h2>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {event.photos.map((photo, idx) => (
                  <div
                    key={photo.id ?? idx}
                    className="relative aspect-square rounded-xl overflow-hidden bg-[#f3eeea] group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.caption || `Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() =>
                        setEvent((prev) => ({
                          ...prev,
                          photos: prev.photos.filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white text-xs cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => photoFileRef.current?.click()}
                  className="aspect-square rounded-xl border-2 border-dashed border-[#eee4da] grid place-items-center text-2xl text-[#6b6560] cursor-pointer hover:border-[#b4453a]"
                >
                  +
                </button>
                <input
                  ref={photoFileRef}
                  type="file"
                  accept="image/webp,image/jpeg,image/png"
                  onChange={handlePhotoFile}
                  className="hidden"
                />
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                <input
                  placeholder="Or paste photo URL"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  className="flex-1 min-w-[180px] px-3 py-2 border border-[#eee4da] rounded-xl text-xs bg-[#fffdfb]"
                />
                <input
                  placeholder="Caption"
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                  className="w-40 px-3 py-2 border border-[#eee4da] rounded-xl text-xs bg-[#fffdfb]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newPhotoUrl.trim()) return;
                    setEvent((p) => ({
                      ...p,
                      photos: [
                        ...p.photos,
                        { url: newPhotoUrl.trim(), caption: newPhotoCaption.trim() },
                      ],
                    }));
                    setNewPhotoUrl("");
                    setNewPhotoCaption("");
                  }}
                  className="px-3 py-2 rounded-xl border border-[#eee4da] text-xs font-semibold cursor-pointer"
                >
                  Add URL
                </button>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                  YouTube video link
                </label>
                <input
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={event.videoUrl}
                  onChange={(e) =>
                    setEvent((p) => ({ ...p, videoUrl: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                />
              </div>
            </div>

            {/* Gifts */}
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <h2 className="text-base font-semibold mb-3.5">💸 Gifts (UPI)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                    UPI ID
                  </label>
                  <input
                    value={event.upiId}
                    onChange={(e) =>
                      setEvent((p) => ({ ...p, upiId: e.target.value }))
                    }
                    placeholder="yourname@upi"
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                    Upload UPI QR image
                  </label>
                  <button
                    type="button"
                    onClick={() => qrFileRef.current?.click()}
                    className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm text-left bg-[#fffdfb] cursor-pointer"
                  >
                    {event.upiQrUrl ? "QR uploaded ✓ (replace)" : "Choose QR image…"}
                  </button>
                  <input
                    ref={qrFileRef}
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    onChange={handleQrFile}
                    className="hidden"
                  />
                </div>
              </div>
              <div className="mt-3">
                <label className="block text-xs font-semibold text-[#6b6560] mb-1.5">
                  Blessings note
                </label>
                <input
                  value={event.giftText}
                  onChange={(e) =>
                    setEvent((p) => ({ ...p, giftText: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                />
              </div>
            </div>

            {/* Share links */}
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <div className="flex flex-wrap justify-between items-center gap-2 mb-3.5">
                <h2 className="text-base font-semibold">🔗 Share links</h2>
                <div className="flex gap-2">
                  <input
                    placeholder="Group name (e.g. Office)"
                    value={newLinkLabel}
                    onChange={(e) => setNewLinkLabel(e.target.value)}
                    className="px-3 py-1.5 border border-[#eee4da] rounded-full text-xs bg-[#fffdfb]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCreateLink()}
                    className="px-3 py-1.5 rounded-full border border-[#eee4da] text-xs font-semibold cursor-pointer"
                  >
                    + New link
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#eee4da]">
                {event.shareLinks.map((link) => {
                  const selected = link.id === activeLink?.id;
                  return (
                    <div
                      key={link.id}
                      onClick={() => setSelectedLinkId(link.id)}
                      className={`py-3 px-2 rounded-xl flex flex-wrap items-center justify-between gap-2 cursor-pointer ${
                        selected ? "bg-[#fff4ef]" : ""
                      } ${!link.active ? "opacity-60" : ""}`}
                    >
                      <div className="min-w-[160px]">
                        <input
                          value={link.label}
                          aria-label="Share link label"
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEvent((prev) => ({
                              ...prev,
                              shareLinks: prev.shareLinks.map((l) =>
                                l.id === link.id ? { ...l, label: val } : l
                              ),
                            }));
                          }}
                          onBlur={(e) =>
                            void handleRenameLink(link.id, e.target.value)
                          }
                          className="text-sm font-semibold bg-transparent border-b border-transparent focus:border-[#b4453a] outline-none px-0.5 py-0.5"
                        />
                        <div className="text-xs text-[#b4453a] font-mono">
                          /i/{link.slug}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-xs font-semibold">
                          {link.themeSlug}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleToggleLinkActive(link.id, link.active);
                          }}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                            link.active
                              ? "bg-[#eaf7ee] text-[#1f7a3d]"
                              : "bg-[#f3eeea] text-[#6b6560]"
                          }`}
                        >
                          {link.active ? "Active" : "Paused"}
                        </button>
                        <Link
                          href={`/i/${link.slug}`}
                          target="_blank"
                          onClick={(e) => e.stopPropagation()}
                          className="px-3 py-1.5 rounded-full border border-[#eee4da] bg-white text-xs font-semibold"
                        >
                          Open ↗
                        </Link>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyShareUrl(link.slug);
                          }}
                          className="px-3 py-1.5 rounded-full border border-[#eee4da] bg-white text-xs font-semibold cursor-pointer"
                        >
                          Copy
                        </button>
                        <a
                          href={getWhatsAppShareHref(link.slug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="px-3 py-1.5 rounded-full bg-[#25d366] text-white text-xs font-semibold"
                        >
                          WhatsApp
                        </a>
                        {event.shareLinks.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Delete ${link.label}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDeleteLink(link.id);
                            }}
                            className="px-2 py-1 text-xs text-[#b3261e] cursor-pointer"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeLink && (
                <div className="mt-4 pt-4 border-t border-[#eee4da] space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#6b6560] mb-2">
                      Sections on &ldquo;{activeLink.label}&rdquo; (tap to toggle)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {SECTION_KEYS.map(([key, label]) => {
                        const on = activeLink.sections[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => toggleSection(key)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                              on
                                ? "bg-[#eaf7ee] text-[#1f7a3d]"
                                : "bg-[#f3eeea] text-[#6b6560] line-through"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {event.subEvents.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-[#6b6560] mb-2">
                        Functions shown on &ldquo;{activeLink.label}&rdquo;
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {event.subEvents.map((se) => {
                          const included =
                            activeLink.subEventIds.length === 0 ||
                            activeLink.subEventIds.includes(se.id);
                          return (
                            <button
                              key={se.id}
                              type="button"
                              onClick={() => toggleLinkSubEvent(se.id)}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                                included
                                  ? "bg-[#1d1b1a] text-white"
                                  : "bg-[#f3eeea] text-[#6b6560]"
                              }`}
                            >
                              {se.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: STICKY LIVE PHONE PREVIEW */}
          <div className="lg:sticky lg:top-[88px] flex flex-col items-center">
            <div className="relative box-content w-[300px] h-[608px] rounded-[36px] border-[10px] border-[#111] bg-[#111] shadow-2xl overflow-hidden">
              <div className="w-[375px] h-[760px] origin-top-left scale-[0.8] overflow-y-auto overflow-x-hidden">
                <InviteView data={liveInviteData} />
              </div>
            </div>
            <p className="text-xs text-[#6b6560] mt-2.5 text-center">
              Live preview — edits update immediately as you type
            </p>
          </div>
        </div>
      </div>

      {/* Publish modal (Razorpay ₹199 checkout) */}
      {payModalOpen && event.status !== "published" && (
        <div className="fixed inset-0 z-50 bg-black/45 grid place-items-center p-4">
          <div className="bg-white rounded-3xl p-7 max-w-[360px] w-full text-center shadow-2xl">
            <div className="text-4xl">🔒</div>
            <h3 className="text-lg font-semibold mt-2">Publish your invite</h3>
            <div className="text-[40px] font-extrabold my-2">₹199</div>
            <p className="text-sm text-[#6b6560]">
              One-time · All themes · Unlimited links
            </p>
            <div className="flex gap-2 justify-center my-4">
              {["GPay", "PhonePe", "Paytm", "Any UPI"].map((app) => (
                <span
                  key={app}
                  className="px-2.5 py-1.5 border border-[#eee4da] rounded-lg text-xs font-semibold"
                >
                  {app}
                </span>
              ))}
            </div>
            <button
              type="button"
              disabled={paying}
              onClick={() => void handlePayWithRazorpay()}
              className="w-full py-3 rounded-full bg-[#b4453a] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {paying ? "Opening checkout…" : "Pay with UPI (Razorpay)"}
            </button>
            <button
              type="button"
              onClick={() => setPayModalOpen(false)}
              className="mt-3 text-xs text-[#6b6560] underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Share modal for already-published events */}
      {shareModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 grid place-items-center p-4">
          <div className="bg-white rounded-3xl p-7 max-w-[440px] w-full shadow-2xl">
            <div className="text-center">
              <div className="text-4xl">🎉</div>
              <h3 className="text-lg font-semibold mt-2">
                Your invite is live!
              </h3>
              <p className="text-xs text-[#6b6560] mt-1">
                Edits update these links automatically — no need to resend.
              </p>
            </div>
            <div className="mt-5 space-y-2.5 max-h-[260px] overflow-y-auto">
              {event.shareLinks
                .filter((l) => l.active)
                .map((link) => (
                  <div
                    key={link.id}
                    className="p-3 rounded-2xl border border-[#eee4da] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <strong className="text-sm block">{link.label}</strong>
                      <div className="text-xs text-[#b4453a] font-mono truncate">
                        /i/{link.slug}
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyShareUrl(link.slug)}
                        className="px-3 py-1.5 rounded-full border border-[#eee4da] text-xs font-semibold cursor-pointer"
                      >
                        Copy
                      </button>
                      <a
                        href={getWhatsAppShareHref(link.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-full bg-[#25d366] text-white text-xs font-semibold"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                ))}
            </div>
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              className="mt-5 w-full py-2.5 rounded-full bg-[#1d1b1a] text-white text-sm font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1d1b1a] text-white px-5 py-3 rounded-2xl text-sm shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
