export type OccasionType = "wedding" | "birthday" | "housewarming" | "other";

export interface AuthUserSummary {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  provider: string | null;
}

export type ThemeSlug =
  | "royal"
  | "floral"
  | "minimal"
  | "confetti"
  | "balloon"
  | "midnight"
  | "griha"
  | "modernhome"
  | "botanical"
  | "festive"
  | "classic";

export interface InviteSectionsConfig {
  countdown: boolean;
  photos: boolean;
  video: boolean;
  events: boolean;
  rsvp: boolean;
  gifts: boolean;
  wishes: boolean;
}

export interface InviteSubEvent {
  id: string;
  name: string;
  when: string;
  where: string;
  note?: string;
  mapsQuery: string;
}

export interface InvitePhoto {
  id?: string;
  url: string;
  caption: string;
}

export interface InviteWish {
  id?: string;
  who: string;
  msg: string;
  createdAt?: string;
}

export interface SectionHeading {
  title: string;
  subtitle: string;
}

export interface InviteSectionHeadings {
  countdown: SectionHeading;
  moments: SectionHeading;
  film: SectionHeading;
  events: SectionHeading;
  rsvp: SectionHeading;
  gifts: SectionHeading;
  wishes: SectionHeading;
}

export interface InviteData {
  slug: string;
  linkId?: string;
  occasion: OccasionType;
  themeSlug: ThemeSlug;
  small: string;
  n1: string;
  amp: string;
  n2: string;
  date: string;
  iso: string;
  city: string;
  heads: InviteSectionHeadings;
  events: InviteSubEvent[];
  photos: InvitePhoto[];
  youtubeUrl?: string;
  giftText: string;
  upiId?: string;
  upiQrUrl?: string;
  wishes: InviteWish[];
  sections: InviteSectionsConfig;
  isDemo?: boolean;
}
