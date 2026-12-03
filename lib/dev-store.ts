import crypto from "crypto";
import type {
  InvitePhoto,
  InviteSectionsConfig,
  InviteSubEvent,
  OccasionType,
  ThemeSlug,
} from "@/lib/types";
import { OCCASIONS } from "@/themes/occasions";
import { getThemesByOccasion } from "@/themes/registry";

export interface DevOtpRecord {
  id: string;
  whatsappNumber: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  consumedAt: number | null;
  ip: string;
  createdAt: number;
}

export interface DevUserRecord {
  id: string;
  whatsappNumber: string;
  email?: string | null;
  name: string | null;
  createdAt: string;
  lastLoginAt: string;
}

export interface StudioShareLink {
  id: string;
  eventId: string;
  slug: string;
  label: string;
  themeSlug: ThemeSlug;
  subEventIds: string[];
  sections: InviteSectionsConfig;
  active: boolean;
}

export interface StudioEventRecord {
  id: string;
  ownerId: string;
  type: OccasionType;
  line1: string;
  line2: string;
  smallText: string;
  ampText: string;
  dateDisplay: string;
  eventDate: string; // YYYY-MM-DD or ISO
  city: string;
  upiId: string;
  upiQrUrl: string;
  giftText: string;
  videoUrl: string;
  defaultThemeSlug: ThemeSlug;
  status: "draft" | "published" | "archived";
  subEvents: InviteSubEvent[];
  photos: InvitePhoto[];
  shareLinks: StudioShareLink[];
  publishedAt?: string;
  updatedAt: string;
}

export interface DevRsvpRecord {
  id: string;
  linkId: string;
  guestName: string;
  phone: string | null;
  status: "yes" | "maybe" | "no";
  headcount: number;
  subEventIds: string[];
  createdAt: string;
}

export interface DevWishRecord {
  id: string;
  linkId: string;
  name: string;
  message: string;
  approved: boolean;
  createdAt: string;
}

export interface DevVisitRecord {
  id: string;
  linkId: string;
  ipHash: string;
  userAgent: string | null;
  createdAt: string;
}

export interface DevOrderRecord {
  id: string;
  userId: string;
  eventId: string;
  amount: number;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  status: "created" | "paid" | "failed" | "refunded";
  paidAt: string | null;
  createdAt: string;
}

interface DevStoreState {
  otps: DevOtpRecord[];
  users: Map<string, DevUserRecord>;
  events: Map<string, StudioEventRecord>;
  rsvps: DevRsvpRecord[];
  wishes: DevWishRecord[];
  visits: DevVisitRecord[];
  orders: DevOrderRecord[];
}

const globalForDevStore = globalThis as unknown as {
  __tiDevStore?: DevStoreState;
};

export function getDevStore(): DevStoreState {
  if (!globalForDevStore.__tiDevStore) {
    globalForDevStore.__tiDevStore = {
      otps: [],
      users: new Map(),
      events: new Map(),
      rsvps: [],
      wishes: [],
      visits: [],
      orders: [],
    };
  }
  return globalForDevStore.__tiDevStore;
}

export function generateUnguessableSlug(length = 12): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function buildDefaultEventPayload(
  ownerId: string,
  occasion: OccasionType = "wedding",
  preferredTheme?: ThemeSlug
): StudioEventRecord {
  const occ = OCCASIONS[occasion] ?? OCCASIONS.wedding;
  const occasionThemes = getThemesByOccasion(occ.type);
  const themeSlug =
    preferredTheme && occasionThemes.some((t) => t.slug === preferredTheme)
      ? preferredTheme
      : (preferredTheme ?? occasionThemes[0].slug);

  const eventId = crypto.randomUUID();
  const subEvents: InviteSubEvent[] = occ.sample.events.map((ev) => ({
    id: crypto.randomUUID(),
    name: ev.name,
    when: ev.when,
    where: ev.where,
    note: ev.note,
    mapsQuery: ev.mapsQuery,
  }));

  const defaultSections: InviteSectionsConfig = {
    countdown: true,
    photos: true,
    video: true,
    events: true,
    rsvp: true,
    gifts: true,
    wishes: true,
  };

  const shareLinks: StudioShareLink[] = [
    {
      id: crypto.randomUUID(),
      eventId,
      slug: generateUnguessableSlug(12),
      label: "All Guests",
      themeSlug,
      subEventIds: subEvents.map((se) => se.id),
      sections: defaultSections,
      active: true,
    },
  ];

  return {
    id: eventId,
    ownerId,
    type: occ.type,
    line1: occ.sample.n1,
    line2: occ.sample.n2,
    smallText: occ.sample.small,
    ampText: occ.sample.amp,
    dateDisplay: occ.sample.date,
    eventDate: occ.sample.iso,
    city: occ.sample.city,
    upiId: occ.sample.upiId ?? "",
    upiQrUrl: "",
    giftText: occ.sample.giftText,
    videoUrl: occ.sample.youtubeUrl ?? "",
    defaultThemeSlug: themeSlug,
    status: "draft",
    subEvents,
    photos: occ.sample.photos.map((p) => ({
      id: crypto.randomUUID(),
      url: p.url,
      caption: p.caption,
    })),
    shareLinks,
    updatedAt: new Date().toISOString(),
  };
}
