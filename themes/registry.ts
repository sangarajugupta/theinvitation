import type { InviteData, OccasionType, ThemeSlug } from "@/lib/types";
import { OCCASIONS } from "@/themes/occasions";

export interface ThemeConfig {
  slug: ThemeSlug;
  occasion: OccasionType;
  name: string;
  desc: string;
  ornKind: "text" | "line" | "houseSvg";
  ornText?: string;
  frame?: boolean;
  h2?: boolean;
  left?: boolean;
  divider?: string;
  heroDivider?: string;
  swatchColors: [string, string, string];
  sampleOverrides?: Partial<InviteData>;
}

export const GOOGLE_FONTS_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Cinzel:wght@400;700&family=Cormorant+Garamond:wght@400;600&family=DM+Sans:wght@400;600&family=DM+Serif+Display&family=Fraunces:ital,wght@1,600&family=Fredoka:wght@500;700&family=Great+Vibes&family=Inter:wght@300;400;600;800&family=Marcellus&family=Montserrat:wght@400;600&family=Nunito:wght@400;600&family=Pacifico&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Poppins:wght@300;400;600&family=Quicksand:wght@400;600&family=Lato:wght@400;700&family=Libre+Baskerville:ital@0;1&family=Outfit:wght@400;700;800&family=Yatra+One&display=swap";

export const THEMES: ThemeConfig[] = [
  {
    slug: "royal",
    occasion: "wedding",
    name: "Royal",
    desc: "Maroon & gold · Cinzel + Great Vibes",
    ornKind: "text",
    ornText: "ॐ",
    frame: true,
    divider: "❖",
    swatchColors: ["#5a0f1c", "#d4af37", "#f6e7c1"],
  },
  {
    slug: "floral",
    occasion: "wedding",
    name: "Floral Pastel",
    desc: "Blush & sage · Playfair + Poppins",
    ornKind: "text",
    ornText: "🌸",
    swatchColors: ["#fff8f5", "#b85c72", "#8fb996"],
  },
  {
    slug: "minimal",
    occasion: "wedding",
    name: "Minimal Modern",
    desc: "Ivory & black · Playfair + Inter",
    ornKind: "line",
    h2: true,
    left: true,
    swatchColors: ["#fafaf8", "#111111", "#b08d57"],
  },
  {
    slug: "confetti",
    occasion: "birthday",
    name: "Confetti Pop",
    desc: "Bright & playful · Fredoka · kids",
    ornKind: "text",
    ornText: "🎉",
    heroDivider: "🎈 🎁 🎈",
    swatchColors: ["#fff7e0", "#ff4f81", "#3ab0ff"],
  },
  {
    slug: "balloon",
    occasion: "birthday",
    name: "Balloon Pastel",
    desc: "Soft & dreamy · Pacifico + Quicksand · baby",
    ornKind: "text",
    ornText: "🎈🎈🎈",
    heroDivider: "☁ ☁ ☁",
    swatchColors: ["#f3f7ff", "#6c7bd9", "#f59ac0"],
  },
  {
    slug: "midnight",
    occasion: "birthday",
    name: "Midnight Gold",
    desc: "Black & gold · Bebas Neue · milestone",
    ornKind: "text",
    ornText: "✦ ✦ ✦",
    heroDivider: "— ✦ —",
    swatchColors: ["#0d0d12", "#e9c86a", "#e8e6e1"],
    sampleOverrides: {
      small: "You're invited to celebrate",
      n1: "Priya",
      amp: "turns",
      n2: "Thirty",
    },
  },
  {
    slug: "griha",
    occasion: "housewarming",
    name: "Griha Pravesh",
    desc: "Toran & marigold · Yatra One · traditional",
    ornKind: "text",
    ornText: "🪔",
    frame: true,
    divider: "✿",
    swatchColors: ["#fff8ec", "#c2410c", "#15803d"],
    sampleOverrides: {
      small: "With the blessings of Lord Ganesha",
      n1: "Griha Pravesh",
      amp: "of",
      n2: "The Sharmas",
    },
  },
  {
    slug: "modernhome",
    occasion: "housewarming",
    name: "Modern Home",
    desc: "Terracotta & beige · DM Serif",
    ornKind: "houseSvg",
    h2: true,
    left: true,
    heroDivider: "",
    swatchColors: ["#f6efe7", "#c0643f", "#2d2520"],
  },
  {
    slug: "botanical",
    occasion: "housewarming",
    name: "Cozy Botanical",
    desc: "Sage & cream · Fraunces + Nunito",
    ornKind: "text",
    ornText: "🌿",
    heroDivider: "❦",
    swatchColors: ["#f4f1e8", "#3f6b4a", "#a9c4a0"],
  },
  {
    slug: "festive",
    occasion: "other",
    name: "Festive Glow",
    desc: "Purple-to-orange glow · Outfit · parties & festivals",
    ornKind: "text",
    ornText: "🎊",
    heroDivider: "• • •",
    swatchColors: ["#1c0f33", "#ff8a4c", "#ec4899"],
  },
  {
    slug: "classic",
    occasion: "other",
    name: "Classic Elegance",
    desc: "Navy & gold · Libre Baskerville · formal & office events",
    ornKind: "text",
    ornText: "❖",
    divider: "— ❖ —",
    heroDivider: "— ❖ —",
    swatchColors: ["#1e2a4a", "#c9a96e", "#fbf8f1"],
    sampleOverrides: {
      small: "You are cordially invited to the",
      n1: "Annual Meet",
      amp: "hosted by",
      n2: "Team Nova",
      date: "12 · MARCH · 2027",
      iso: "2027-03-12T10:00:00",
      city: "Pune",
      events: [
        {
          id: "c-reg",
          name: "Registration",
          when: "Fri, 12 Mar · 10:00 AM",
          where: "Hotel Marriott, Senapati Bapat Road",
          note: "🪪 Carry your ID",
          mapsQuery: "JW Marriott Pune",
        },
        {
          id: "c-keynote",
          name: "Keynote & Awards",
          when: "Fri, 12 Mar · 11:00 AM",
          where: "Grand Ballroom",
          note: "🏆 Business formal",
          mapsQuery: "JW Marriott Pune",
        },
        {
          id: "c-lunch",
          name: "Lunch & Networking",
          when: "Fri, 12 Mar · 1:30 PM",
          where: "Poolside Lawn",
          note: "🍽 Buffet lunch",
          mapsQuery: "JW Marriott Pune",
        },
      ],
      photos: [
        "Last year's meet",
        "Award winners",
        "The whole team",
        "Keynote stage",
        "After party",
      ].map((caption, i) => ({
        url: `https://picsum.photos/seed/other-${i + 1}/600/750`,
        caption,
      })),
      giftText:
        "Contribute to the team charity drive by scanning the UPI QR (optional).",
      upiId: "teamnova@upi",
      wishes: [
        { who: "Ritika (HR)", msg: "Looking forward to seeing everyone!" },
        { who: "Sameer", msg: "Best event of the year 🙌" },
      ],
    },
  },
];

export function getThemeBySlug(slug: string): ThemeConfig {
  return THEMES.find((t) => t.slug === slug) ?? THEMES[0];
}

export function getThemesByOccasion(occasion: OccasionType): ThemeConfig[] {
  return THEMES.filter((t) => t.occasion === occasion);
}

export function buildDemoInvite(themeSlug: string): InviteData {
  const theme = getThemeBySlug(themeSlug);
  const occasion = OCCASIONS[theme.occasion];
  return {
    slug: `demo-${theme.slug}`,
    occasion: theme.occasion,
    themeSlug: theme.slug,
    ...occasion.sample,
    ...(theme.sampleOverrides ?? {}),
    heads: occasion.heads,
    sections: {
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
}
