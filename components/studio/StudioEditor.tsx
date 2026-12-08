"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StudioEventRecord, StudioShareLink } from "@/lib/dev-store";
import type {
  AuthUserSummary,
  InviteData,
  InviteSectionsConfig,
  InviteSubEvent,
  OccasionType,
  ThemeSlug,
} from "@/lib/types";
import { OCCASION_LIST, OCCASIONS } from "@/themes/occasions";
import { getThemesByOccasion, THEMES } from "@/themes/registry";
import { InviteView } from "@/components/invite/InviteView";
import { ScrollablePhoneFrame } from "@/components/invite/ScrollablePhoneFrame";
import { SiteHeader } from "@/components/SiteHeader";
import {
  extractDateAndTimeFromIso,
  formatScheduleDateTime,
  parseScheduleWhenToInputs,
} from "@/lib/date-time";
import { resolveGoogleMapsHref } from "@/lib/maps";
import {
  compressImageToWebp,
  MAX_EVENT_PHOTOS,
  MAX_RAW_INPUT_BYTES,
  MAX_UPLOAD_BYTES,
  TARGET_PHOTO_BYTES,
  TARGET_QR_BYTES,
} from "@/lib/image-compress";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  hydrateEditor,
  setEditorCreatingEvent,
  setEditorEvent,
  setEditorPaying,
  setEditorSaving,
  setPayModalOpen as setStorePayModalOpen,
  setSelectedLinkId as setStoreSelectedLinkId,
  setShareModalOpen as setStoreShareModalOpen,
  type EditorEventOption,
} from "@/store/slices/editorSlice";
import {
  clearToast,
  decrementRequests,
  incrementRequests,
  showToast as showUiToast,
} from "@/store/slices/uiSlice";

interface StudioEditorProps {
  initialEvent: StudioEventRecord;
  allEvents: EditorEventOption[];
  user: AuthUserSummary;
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
  allEvents: initialAllEvents,
  user,
}: StudioEditorProps) {
  const userEmail = user.email || "";
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeEvent = useAppSelector((s) => s.editor.event);
  const storeAllEvents = useAppSelector((s) => s.editor.allEvents);
  const storeSelectedLinkId = useAppSelector((s) => s.editor.selectedLinkId);
  const saving = useAppSelector((s) => s.editor.saving);
  const paying = useAppSelector((s) => s.editor.paying);
  const creatingEvent = useAppSelector((s) => s.editor.creatingEvent);
  const payModalOpen = useAppSelector((s) => s.editor.payModalOpen);
  const shareModalOpen = useAppSelector((s) => s.editor.shareModalOpen);
  const toast = useAppSelector((s) => s.ui.toastMessage);

  useEffect(() => {
    dispatch(
      hydrateEditor({ event: initialEvent, allEvents: initialAllEvents })
    );
  }, [dispatch, initialEvent, initialAllEvents]);

  const event = storeEvent ?? initialEvent;
  const allEvents =
    storeAllEvents.length > 0 ? storeAllEvents : initialAllEvents;
  const selectedLinkId =
    storeSelectedLinkId || initialEvent.shareLinks[0]?.id || "";

  const latestEventRef = useRef<StudioEventRecord>(event);
  latestEventRef.current = event;

  const setEvent = useCallback(
    (
      updater:
        | StudioEventRecord
        | ((prev: StudioEventRecord) => StudioEventRecord)
    ) => {
      const next =
        typeof updater === "function"
          ? updater(latestEventRef.current)
          : updater;
      latestEventRef.current = next;
      dispatch(setEditorEvent(next));
    },
    [dispatch]
  );

  const setSelectedLinkId = (id: string) => dispatch(setStoreSelectedLinkId(id));
  const setSaving = (val: boolean) => dispatch(setEditorSaving(val));
  const setPaying = (val: boolean) => dispatch(setEditorPaying(val));
  const setCreatingEvent = (val: boolean) => dispatch(setEditorCreatingEvent(val));
  const setPayModalOpen = (val: boolean) => dispatch(setStorePayModalOpen(val));
  const setShareModalOpen = (val: boolean) =>
    dispatch(setStoreShareModalOpen(val));

  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [newPhotoCaption, setNewPhotoCaption] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [mobilePinnedPreview, setMobilePinnedPreview] = useState(true);
  const photoFileRef = useRef<HTMLInputElement>(null);
  const qrFileRef = useRef<HTMLInputElement>(null);

  const prePublishWarnings = useMemo(() => {
    const warnings: string[] = [];
    const occSample = OCCASIONS[event.type]?.sample ?? OCCASIONS.wedding.sample;
    if (
      event.line1.trim() === occSample.n1 &&
      event.line2.trim() === occSample.n2
    ) {
      warnings.push(
        `Title still uses sample names (${occSample.n1} & ${occSample.n2})`
      );
    }
    if (
      event.photos.some(
        (p) => p.url.includes("picsum.photos") || p.url.startsWith("/samples/")
      )
    ) {
      warnings.push("Gallery still includes sample stock photos");
    }
    const upi = event.upiId.trim();
    if (
      (!upi ||
        /^(ananya\.rahul|sharma\.family|kapoor\.family|teamnova)@upi$/i.test(
          upi
        )) &&
      !event.upiQrUrl.trim()
    ) {
      warnings.push("UPI ID / QR is blank or still set to a sample ID");
    }
    return warnings;
  }, [event]);

  const showToast = (msg: string) => {
    dispatch(showUiToast(msg));
    setTimeout(() => dispatch(clearToast()), 2800);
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
    const makeId = () =>
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `se-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    setEvent((prev) => {
      const nextSubEvents =
        prev.status === "draft"
          ? nextOcc.sample.events.map((ev) => ({
              ...ev,
              id: makeId(),
            }))
          : prev.subEvents;
      const nextSubIds = nextSubEvents.map((se) => se.id);

      return {
        ...prev,
        type: nextType,
        defaultThemeSlug: nextTheme,
        smallText: nextOcc.sample.small,
        ampText: nextOcc.sample.amp,
        giftText: nextOcc.sample.giftText,
        subEvents: nextSubEvents,
        shareLinks: prev.shareLinks.map((l) => ({
          ...l,
          ...(l.id === activeLink?.id ? { themeSlug: nextTheme } : {}),
          ...(prev.status === "draft" ? { subEventIds: nextSubIds } : {}),
        })),
      };
    });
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
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `se-${Date.now()}`;
    const defaultDate =
      extractDateAndTimeFromIso(event.eventDate).date ||
      new Date().toISOString().slice(0, 10);
    setEvent((prev) => ({
      ...prev,
      subEvents: [
        ...prev.subEvents,
        {
          id,
          name: "New Function",
          when: formatScheduleDateTime(defaultDate, "18:00"),
          where: "Venue",
          note: "",
          mapsQuery: "",
        },
      ],
      shareLinks: prev.shareLinks.map((link) => ({
        ...link,
        subEventIds: Array.from(new Set([...link.subEventIds, id])),
      })),
    }));
  };

  const removeSubEvent = (idx: number) => {
    setEvent((prev) => {
      const removedId = prev.subEvents[idx]?.id;
      return {
        ...prev,
        subEvents: prev.subEvents.filter((_, i) => i !== idx),
        shareLinks: removedId
          ? prev.shareLinks.map((link) => ({
              ...link,
              subEventIds: link.subEventIds.filter((id) => id !== removedId),
            }))
          : prev.shareLinks,
      };
    });
  };

  const renderSectionSaveButton = (label = "Save") => (
    <button
      type="button"
      onClick={() => void handleSave()}
      disabled={saving}
      className="cursor-pointer rounded-full border border-[#b4453a]/30 bg-[#fff4ef] px-3.5 py-1.5 text-xs font-semibold text-[#b4453a] transition hover:bg-[#b4453a] hover:text-white disabled:opacity-60"
    >
      {saving ? "Saving…" : `💾 ${label}`}
    </button>
  );

  const handleUploadImage = async (
    rawFile: File,
    kind: "photo" | "qr"
  ): Promise<{ url: string; sizeBytes: number } | null> => {
    if (rawFile.size > MAX_RAW_INPUT_BYTES) {
      showToast("Please pick an image smaller than 30 MB.");
      return null;
    }

    dispatch(incrementRequests());
    let file: File;
    try {
      file = await compressImageToWebp(rawFile, {
        maxWidth: kind === "qr" ? 600 : 1080,
        quality: kind === "qr" ? 0.85 : 0.8,
        targetBytes: kind === "qr" ? TARGET_QR_BYTES : TARGET_PHOTO_BYTES,
      });
    } finally {
      dispatch(decrementRequests());
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      showToast("Image is still over 2 MB after compression. Try a smaller file.");
      return null;
    }

    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(event.id)}/uploads/ticket`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind,
            contentType: file.type || "image/webp",
            sizeBytes: file.size,
          }),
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
          return { url: ticket.publicUrl as string, sizeBytes: file.size };
        }
      } else if (res.status === 400) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Upload rejected.");
        return null;
      }
    } catch {
      // Fallback below for local preview without Supabase Storage
    }

    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
    return dataUrl ? { url: dataUrl, sizeBytes: file.size } : null;
  };

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (event.photos.length >= MAX_EVENT_PHOTOS) {
      showToast(`Maximum ${MAX_EVENT_PHOTOS} photos allowed.`);
      e.target.value = "";
      return;
    }
    const uploaded = await handleUploadImage(file, "photo");
    if (uploaded) {
      const kb = Math.max(1, Math.round(uploaded.sizeBytes / 1024));
      setEvent((prev) => ({
        ...prev,
        photos: [
          ...prev.photos.slice(0, MAX_EVENT_PHOTOS - 1),
          { url: uploaded.url, caption: file.name.replace(/\.[^.]+$/, "") },
        ],
      }));
      showToast(`Photo added (${kb} KB WebP — remember to Save)`);
    }
    e.target.value = "";
  };

  const handleQrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await handleUploadImage(file, "qr");
    if (uploaded) {
      const kb = Math.max(1, Math.round(uploaded.sizeBytes / 1024));
      setEvent((prev) => ({ ...prev, upiQrUrl: uploaded.url }));
      showToast(`UPI QR updated (${kb} KB WebP — remember to Save)`);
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
        setShareModalOpen(true);
        showToast("🎉 Payment verified! Your invite is live.");
        setPaying(false);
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
            setShareModalOpen(true);
            showToast("🎉 Payment successful! Your invite is live.");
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

  const { date: dateInputVal, time: timeInputVal } = extractDateAndTimeFromIso(
    event.eventDate
  );

  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader user={user} />

      {/* Mobile Sticky Top Bar: Home-style side phone mini preview + quick actions */}
      <div className="sticky top-[68px] z-30 border-b border-[#eee4da] bg-[#fffaf5]/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        {mobilePinnedPreview ? (
          <div className="grid grid-cols-[1fr_132px] items-center gap-3">
            <div className="min-w-0 space-y-2">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#25d366]" />
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#b4453a]">
                  Live Preview · {event.status}
                </span>
              </div>
              <p className="truncate font-serif text-base font-semibold text-[#1d1b1a]">
                {event.line1} {event.ampText || "&"} {event.line2}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setMobilePreviewOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#1d1b1a] px-3 py-1.5 text-[11px] font-semibold text-white"
                >
                  <span>👁️ Live Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePinnedPreview(false)}
                  className="inline-flex cursor-pointer items-center rounded-full border border-[#b4453a] bg-[#fff4ef] px-3 py-1.5 text-[11px] font-semibold text-[#b4453a]"
                >
                  Hide mini preview
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="cursor-pointer rounded-full border border-[#eee4da] bg-white px-3 py-1.5 text-[11px] font-semibold disabled:opacity-60"
                >
                  {saving ? "Saving…" : "💾 Save"}
                </button>
                {event.status === "published" ? (
                  <button
                    type="button"
                    onClick={() => setShareModalOpen(true)}
                    className="cursor-pointer rounded-full bg-[#1f7a3d] px-3 py-1.5 text-[11px] font-semibold text-white"
                  >
                    Published · Share
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPayModalOpen(true)}
                    className="cursor-pointer rounded-full bg-[#b4453a] px-3 py-1.5 text-[11px] font-semibold text-white"
                  >
                    Publish · ₹199
                  </button>
                )}
              </div>
              <p className="text-[10px] leading-snug text-[#6b6560]">
                Scroll inside phone → edits below update live.
              </p>
            </div>

            <div className="flex justify-end shrink-0">
              <ScrollablePhoneFrame
                compact
                hintLabel="Scroll"
                frameClassName="relative box-content h-[251px] w-[124px] overflow-hidden rounded-[20px] border-[4px] border-[#111] bg-[#111] shadow-[0_14px_24px_rgba(0,0,0,0.16)]"
                viewportClassName="h-[760px] w-[375px] origin-top-left scale-[0.331] overflow-y-auto overflow-x-hidden"
              >
                <InviteView data={liveInviteData} />
              </ScrollablePhoneFrame>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1d1b1a] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                <span>👁️ Live Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePinnedPreview(true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#eee4da] bg-white px-3 py-1.5 text-xs font-semibold text-[#1d1b1a] transition"
              >
                See mini preview
              </button>
            </div>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="cursor-pointer rounded-full border border-[#eee4da] bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
            >
              {saving ? "Saving…" : "💾 Save"}
            </button>
          </div>
        )}
      </div>

      <div className="max-w-[1120px] mx-auto px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-7">
          <div className="min-w-0 max-w-full">
            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              <span className="inline-block rounded-full bg-[#fbe9e2] px-3 py-1 text-xs font-semibold text-[#b4453a]">
                Invite Editor · {event.status}
              </span>
              {allEvents.length > 0 && (
                <div className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-[#eee4da] bg-white px-3 py-1">
                  <label
                    htmlFor="studio-invite-select"
                    className="shrink-0 whitespace-nowrap text-[11px] font-semibold uppercase tracking-wide text-[#6b6560]"
                  >
                    Select Invite:
                  </label>
                  <select
                    id="studio-invite-select"
                    aria-label="Select from your saved invites"
                    value={event.id}
                    onChange={(e) => {
                      router.push(`/studio/${e.target.value}`);
                    }}
                    className="min-w-0 flex-1 truncate cursor-pointer bg-transparent text-xs font-semibold text-[#1d1b1a] focus:outline-none"
                  >
                    {allEvents.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.title} (
                        {opt.status === "published" ? "Live" : opt.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button
                type="button"
                disabled={creatingEvent}
                onClick={() => void handleCreateNewEvent()}
                className="cursor-pointer rounded-full border border-[#eee4da] bg-white px-3 py-1 text-xs font-semibold hover:bg-[#fff4ef] disabled:opacity-60"
              >
                {creatingEvent ? "Creating…" : "+ New invite"}
              </button>
            </div>
            <h1 className="mt-1.5 break-words font-serif text-[28px] font-semibold sm:text-[32px]">
              {event.line1} {event.ampText || "&"} {event.line2}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/account"
              className="rounded-full border border-[#eee4da] bg-white px-4 py-2.5 text-sm font-semibold hover:bg-[#fff4ef]"
            >
              Dashboard
            </Link>
            <Link
              href={`/account/${event.id}`}
              title="View guest replies, headcounts, and wishes"
              className="inline-flex flex-col items-start rounded-2xl border border-[#eee4da] bg-white px-4 py-1.5 text-left transition hover:bg-[#fff4ef]"
            >
              <span className="text-sm font-semibold leading-tight text-[#1d1b1a]">
                📊 Guest RSVPs
              </span>
              <span className="text-[10px] font-medium leading-tight text-[#6b6560]">
                Guest replies · who&apos;s coming &amp; wishes
              </span>
            </Link>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="cursor-pointer rounded-full border border-[#eee4da] bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {saving ? "Saving…" : "💾 Save changes"}
            </button>
            {event.status === "published" ? (
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="cursor-pointer rounded-full bg-[#1f7a3d] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Published ✓ · Share
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPayModalOpen(true)}
                className="cursor-pointer rounded-full bg-[#b4453a] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Publish · ₹199
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_275px] lg:grid-cols-[1fr_340px] gap-6 lg:gap-8 pt-6 pb-16 items-start">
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
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                <h2 className="text-base font-semibold">
                  {occasionCfg.emoji} {occasionCfg.label} details
                </h2>
                {renderSectionSaveButton("Save details")}
              </div>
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
                    {occasionCfg.fieldLabels.date} &amp; time
                  </label>
                  <div className="grid grid-cols-[1.2fr_1fr] gap-2">
                    <input
                      type="date"
                      aria-label={occasionCfg.fieldLabels.date}
                      value={dateInputVal}
                      onChange={(e) => {
                        const v = e.target.value;
                        const t = timeInputVal || "09:30";
                        setEvent((p) => ({
                          ...p,
                          eventDate: v ? `${v}T${t}:00` : "",
                          dateDisplay: v ? formatDateDisplay(v) : p.dateDisplay,
                        }));
                      }}
                      className="w-full px-3 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                    />
                    <input
                      type="time"
                      aria-label="Event start time"
                      value={timeInputVal}
                      onChange={(e) => {
                        const t = e.target.value || "09:30";
                        if (!dateInputVal) return;
                        setEvent((p) => ({
                          ...p,
                          eventDate: `${dateInputVal}T${t}:00`,
                        }));
                      }}
                      className="w-full px-3 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
                    />
                  </div>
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
              <div className="flex flex-wrap justify-between items-center gap-2 mb-3.5">
                <div>
                  <h2 className="text-base font-semibold">
                    📅 Events / Schedule
                  </h2>
                  <p className="text-[11px] text-[#6b6560] mt-0.5">
                    Edit any function, paste a Google Maps share link (e.g.{" "}
                    <span className="font-mono">https://maps.app.goo.gl/...</span>
                    ), and click Save schedule.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={addSubEvent}
                    className="px-3 py-1.5 rounded-full border border-[#eee4da] text-xs font-semibold cursor-pointer hover:bg-[#fffaf5]"
                  >
                    + Add event
                  </button>
                  {renderSectionSaveButton("Save schedule")}
                </div>
              </div>
              <div className="space-y-3">
                {event.subEvents.map((se, idx) => {
                  const whenInputs = parseScheduleWhenToInputs(
                    se.when,
                    event.eventDate
                  );
                  return (
                    <div
                      key={se.id}
                      className="p-3.5 rounded-xl border border-[#eee4da] bg-[#fffdfb] space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#6b6560] mb-1">
                            Function name
                          </label>
                          <input
                            placeholder="e.g. Haldi"
                            value={se.name}
                            onChange={(e) =>
                              updateSubEvent(idx, "name", e.target.value)
                            }
                            className="w-full px-3 py-2 border border-[#eee4da] rounded-lg text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#6b6560] mb-1">
                            Venue name
                          </label>
                          <input
                            placeholder="e.g. N Convention, Madhapur"
                            value={se.where}
                            onChange={(e) =>
                              updateSubEvent(idx, "where", e.target.value)
                            }
                            className="w-full px-3 py-2 border border-[#eee4da] rounded-lg text-sm bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#6b6560] mb-1">
                            Date &amp; time{" "}
                            <span className="font-normal text-[#8b827a]">
                              ({se.when})
                            </span>
                          </label>
                          <div className="grid grid-cols-[1.2fr_1fr] gap-2">
                            <input
                              type="date"
                              aria-label={`${se.name || "Event"} date`}
                              value={whenInputs.date}
                              onChange={(e) => {
                                const nextDate = e.target.value;
                                if (!nextDate) return;
                                updateSubEvent(
                                  idx,
                                  "when",
                                  formatScheduleDateTime(
                                    nextDate,
                                    whenInputs.time
                                  )
                                );
                              }}
                              className="w-full px-2.5 py-2 border border-[#eee4da] rounded-lg text-xs bg-white"
                            />
                            <input
                              type="time"
                              aria-label={`${se.name || "Event"} time`}
                              value={whenInputs.time}
                              onChange={(e) => {
                                const nextTime = e.target.value;
                                if (!nextTime) return;
                                const fallbackDate =
                                  whenInputs.date ||
                                  dateInputVal ||
                                  new Date().toISOString().slice(0, 10);
                                updateSubEvent(
                                  idx,
                                  "when",
                                  formatScheduleDateTime(fallbackDate, nextTime)
                                );
                              }}
                              className="w-full px-2.5 py-2 border border-[#eee4da] rounded-lg text-xs bg-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#6b6560] mb-1">
                            Dress code / note
                          </label>
                          <input
                            placeholder="e.g. Traditional"
                            value={se.note ?? ""}
                            onChange={(e) =>
                              updateSubEvent(idx, "note", e.target.value)
                            }
                            className="w-full px-3 py-2 border border-[#eee4da] rounded-lg text-xs bg-white"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-end gap-2">
                        <div className="flex-1 min-w-[200px]">
                          <label className="block text-[11px] font-semibold text-[#6b6560] mb-1">
                            📍 Google Maps link / location
                          </label>
                          <input
                            type="text"
                            aria-label="Google Maps link or location"
                            placeholder="https://maps.app.goo.gl/... or Jubilee Hills Hyderabad"
                            value={se.mapsQuery}
                            onChange={(e) =>
                              updateSubEvent(idx, "mapsQuery", e.target.value)
                            }
                            className="w-full px-3 py-2 border border-[#eee4da] rounded-lg text-xs bg-white"
                          />
                        </div>
                        <div className="flex items-center gap-2 pb-0.5">
                          {(se.mapsQuery || se.where) && (
                            <a
                              href={resolveGoogleMapsHref(se.mapsQuery, se.where)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-2 rounded-lg border border-[#eee4da] bg-white text-[11px] font-semibold text-[#1d1b1a] hover:bg-[#fff4ef]"
                            >
                              Test map ↗
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => removeSubEvent(idx)}
                            className="text-xs font-medium text-[#b3261e] px-2 py-2 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Photos & Video */}
            <div className="bg-white border border-[#eee4da] rounded-[20px] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                <div>
                  <h2 className="text-base font-semibold">
                    📸 Photos &amp; video ({event.photos.length}/{MAX_EVENT_PHOTOS})
                  </h2>
                  <span className="text-[11px] text-[#6b6560]">
                    Max {MAX_EVENT_PHOTOS} photos · auto-compressed to ~220 KB WebP (2 MB limit)
                  </span>
                </div>
                {renderSectionSaveButton("Save photos & video")}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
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
                {event.photos.length < MAX_EVENT_PHOTOS && (
                  <button
                    type="button"
                    onClick={() => photoFileRef.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-[#eee4da] grid place-items-center text-2xl text-[#6b6560] cursor-pointer hover:border-[#b4453a]"
                  >
                    +
                  </button>
                )}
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
                  placeholder={
                    event.photos.length >= MAX_EVENT_PHOTOS
                      ? `Maximum ${MAX_EVENT_PHOTOS} photos reached`
                      : "Or paste photo URL"
                  }
                  disabled={event.photos.length >= MAX_EVENT_PHOTOS}
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  className="flex-1 min-w-[180px] px-3 py-2 border border-[#eee4da] rounded-xl text-xs bg-[#fffdfb] disabled:opacity-50"
                />
                <input
                  placeholder="Caption"
                  disabled={event.photos.length >= MAX_EVENT_PHOTOS}
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                  className="w-40 px-3 py-2 border border-[#eee4da] rounded-xl text-xs bg-[#fffdfb] disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={event.photos.length >= MAX_EVENT_PHOTOS}
                  onClick={() => {
                    if (event.photos.length >= MAX_EVENT_PHOTOS) {
                      showToast(`Maximum ${MAX_EVENT_PHOTOS} photos allowed.`);
                      return;
                    }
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
                  className="px-3 py-2 rounded-xl border border-[#eee4da] text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                <h2 className="text-base font-semibold">💸 Gifts (UPI)</h2>
                {renderSectionSaveButton("Save gifts")}
              </div>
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

          {/* RIGHT: STICKY LIVE PHONE PREVIEW (side-by-side on md+ screens) */}
          <div className="hidden md:sticky md:top-[84px] md:flex flex-col items-center">
            <ScrollablePhoneFrame
              hintLabel="Scroll preview"
              frameClassName="relative box-content w-[255px] h-[517px] lg:w-[300px] lg:h-[608px] rounded-[30px] lg:rounded-[36px] border-[8px] lg:border-[10px] border-[#111] bg-[#111] shadow-2xl overflow-hidden"
              viewportClassName="w-[375px] h-[760px] origin-top-left scale-[0.68] lg:scale-[0.8] overflow-y-auto overflow-x-hidden"
            >
              <InviteView data={liveInviteData} />
            </ScrollablePhoneFrame>
            <p className="text-xs text-[#6b6560] mt-2.5 text-center">
              Scroll inside phone · updates live as you edit
            </p>
          </div>
        </div>
      </div>

      {/* Mobile Live Preview Overlay */}
      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#1d1b1a] md:hidden">
          <div className="flex items-center justify-between border-b border-white/15 px-4 py-3 text-white">
            <span className="text-sm font-semibold">Live Invite Preview</span>
            <div className="flex items-center gap-2">
              {event.status === "published" ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobilePreviewOpen(false);
                    setShareModalOpen(true);
                  }}
                  className="rounded-full bg-[#1f7a3d] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Share Link
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobilePreviewOpen(false);
                    setPayModalOpen(true);
                  }}
                  className="rounded-full bg-[#b4453a] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Publish · ₹199
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(false)}
                className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Close ✕
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-5 flex flex-col items-center">
            <ScrollablePhoneFrame
              hintLabel="Scroll preview"
              frameClassName="relative box-content w-[320px] h-[648px] rounded-[36px] border-[8px] border-[#000] bg-[#111] shadow-2xl overflow-hidden shrink-0"
              viewportClassName="w-[375px] h-[760px] origin-top-left scale-[0.853] overflow-y-auto overflow-x-hidden"
            >
              <InviteView data={liveInviteData} />
            </ScrollablePhoneFrame>
            <span className="mt-2 text-xs text-white/70">
              Scroll inside phone to inspect all sections
            </span>
          </div>
        </div>
      )}

      {/* Publish modal (Razorpay ₹199 checkout) */}
      {payModalOpen && event.status !== "published" && (
        <div className="fixed inset-0 z-50 bg-black/45 grid place-items-center p-4">
          <div className="bg-white rounded-3xl p-7 max-w-[400px] w-full text-center shadow-2xl">
            <div className="text-4xl">🔒</div>
            <h3 className="text-lg font-semibold mt-2">Publish your invite</h3>
            <div className="text-[40px] font-extrabold my-1.5">₹199</div>
            <p className="text-xs text-[#6b6560]">
              Instant activation · No watermark · Unlimited edits even after
              payment
            </p>

            {prePublishWarnings.length > 0 && (
              <div className="mt-4 rounded-2xl border border-[#f5d598] bg-[#fff9ec] p-3.5 text-left">
                <div className="text-xs font-semibold text-[#8a5700]">
                  ⚠️ Quick check before publishing
                </div>
                <ul className="mt-1.5 space-y-1 text-[11px] text-[#785116] list-disc pl-4">
                  {prePublishWarnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setPayModalOpen(false)}
                  className="mt-2 text-[11px] font-semibold text-[#b4453a] underline cursor-pointer"
                >
                  Go back &amp; update first
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-2 justify-center my-4">
              {["GPay", "PhonePe", "Paytm", "Cards & Netbanking"].map((app) => (
                <span
                  key={app}
                  className="px-2.5 py-1 border border-[#eee4da] rounded-lg text-[11px] font-semibold text-[#1d1b1a]"
                >
                  {app}
                </span>
              ))}
            </div>
            <button
              type="button"
              disabled={paying}
              onClick={() => void handlePayWithRazorpay()}
              className="w-full py-3 rounded-full bg-[#b4453a] text-white font-semibold text-sm cursor-pointer disabled:opacity-60 hover:opacity-95"
            >
              {paying
                ? "Opening checkout…"
                : "Pay ₹199 · UPI / Card / Netbanking"}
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
                Copy your link or send directly on WhatsApp. Edits you save
                here update existing links automatically.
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
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href={`/account/${event.id}`}
                onClick={() => setShareModalOpen(false)}
                className="flex-1 min-w-[150px] py-2.5 rounded-full border border-[#eee4da] bg-[#fffaf5] text-[#1d1b1a] text-sm font-semibold text-center hover:bg-[#fff4ef]"
              >
                📊 View Guest RSVPs →
              </Link>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="flex-1 min-w-[140px] py-2.5 rounded-full bg-[#1d1b1a] text-white text-sm font-semibold cursor-pointer"
              >
                Done editing
              </button>
            </div>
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
