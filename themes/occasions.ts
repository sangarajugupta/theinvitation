import type { InviteData, InviteSectionHeadings, OccasionType } from "@/lib/types";

export interface OccasionConfig {
  type: OccasionType;
  label: string;
  emoji: string;
  fieldLabels: {
    small: string;
    line1: string;
    amp: string;
    line2: string;
    date: string;
    city: string;
  };
  heads: InviteSectionHeadings;
  sample: Omit<
    InviteData,
    "slug" | "occasion" | "themeSlug" | "heads" | "sections" | "isDemo"
  >;
}

const DEFAULT_YOUTUBE = "https://www.youtube.com/watch?v=aqz-KE-bpKQ";

function picsumPhotos(seed: string, captions: string[]) {
  return captions.map((caption, i) => ({
    url: `https://picsum.photos/seed/${seed}-${i + 1}/600/750`,
    caption,
  }));
}

export const OCCASIONS: Record<OccasionType, OccasionConfig> = {
  wedding: {
    type: "wedding",
    label: "Wedding",
    emoji: "💍",
    fieldLabels: {
      small: "Intro line",
      line1: "Bride's name",
      amp: "Connector",
      line2: "Groom's name",
      date: "Wedding date",
      city: "City",
    },
    heads: {
      countdown: { title: "Counting Down", subtitle: "Until we say I do" },
      moments: { title: "Our Moments", subtitle: "A few favourite memories" },
      film: { title: "Our Story on Film", subtitle: "Our pre-wedding film" },
      events: { title: "The Celebrations", subtitle: "Our functions" },
      rsvp: { title: "Will You Join Us?", subtitle: "RSVP" },
      gifts: { title: "Blessings & Gifts", subtitle: "Bless the couple" },
      wishes: { title: "Wishes", subtitle: "From our loved ones" },
    },
    sample: {
      small: "Together with their families",
      n1: "Ananya",
      amp: "&",
      n2: "Rahul",
      date: "14 · FEBRUARY · 2027",
      iso: "2027-02-14T09:30:00",
      city: "Hyderabad",
      events: [
        {
          id: "w-haldi",
          name: "Haldi",
          when: "Fri, 12 Feb · 10:00 AM",
          where: "Bride's Residence, Jubilee Hills",
          note: "👗 Yellow attire",
          mapsQuery: "Jubilee Hills Hyderabad",
        },
        {
          id: "w-sangeet",
          name: "Sangeet",
          when: "Sat, 13 Feb · 7:00 PM",
          where: "Taj Krishna, Banjara Hills",
          note: "👗 Indo-western",
          mapsQuery: "Taj Krishna Hyderabad",
        },
        {
          id: "w-wedding",
          name: "Wedding",
          when: "Sun, 14 Feb · 9:30 AM (Muhurtham)",
          where: "N Convention, Madhapur",
          note: "👗 Traditional",
          mapsQuery: "N Convention Hyderabad",
        },
      ],
      photos: picsumPhotos("wedding", [
        "Where it all began · 2021",
        "Our first trip together",
        "The proposal 💍",
        "Engagement day",
        "Pre-wedding shoot",
      ]),
      giftText:
        "Your presence is our gift. If you wish to bless us, scan to pay via UPI.",
      upiId: "ananya.rahul@upi",
      wishes: [
        {
          who: "Priya (Bride's friend)",
          msg: "So happy for you both! See you at the Sangeet 💃",
        },
        {
          who: "Kiran Uncle",
          msg: "Wishing you a lifetime of love and happiness.",
        },
      ],
      youtubeUrl: DEFAULT_YOUTUBE,
    },
  },
  birthday: {
    type: "birthday",
    label: "Birthday",
    emoji: "🎂",
    fieldLabels: {
      small: "Intro line",
      line1: "Name",
      amp: "Connector",
      line2: "Turning",
      date: "Party date",
      city: "City",
    },
    heads: {
      countdown: { title: "Party Starts In", subtitle: "Get ready to party" },
      moments: { title: "Fun Memories", subtitle: "Smiles so far" },
      film: { title: "Watch the Video", subtitle: "A little throwback" },
      events: { title: "Party Plan", subtitle: "What's happening" },
      rsvp: { title: "Are You Coming?", subtitle: "RSVP" },
      gifts: { title: "Gifts", subtitle: "Send your blessings" },
      wishes: { title: "Birthday Wishes", subtitle: "Notes from friends & family" },
    },
    sample: {
      small: "Come celebrate! 🎉",
      n1: "Aarav",
      amp: "turns",
      n2: "One",
      date: "20 · DECEMBER · 2026",
      iso: "2026-12-20T17:00:00",
      city: "Bengaluru",
      events: [
        {
          id: "b-cake",
          name: "Cake Cutting",
          when: "Sun, 20 Dec · 5:00 PM",
          where: "The Grand Banquet, Koramangala",
          note: "🎂 Don't be late for cake!",
          mapsQuery: "Koramangala Bengaluru",
        },
        {
          id: "b-games",
          name: "Music & Games",
          when: "Sun, 20 Dec · 6:00 PM",
          where: "The Grand Banquet, Koramangala",
          note: "🎶 DJ, games & a magic show",
          mapsQuery: "Koramangala Bengaluru",
        },
        {
          id: "b-dinner",
          name: "Dinner",
          when: "Sun, 20 Dec · 8:00 PM",
          where: "The Grand Banquet, Koramangala",
          note: "🍕 Buffet dinner",
          mapsQuery: "Koramangala Bengaluru",
        },
      ],
      photos: picsumPhotos("birthday", [
        "The very first photo",
        "Best friends forever",
        "Favourite place in the world",
        "Last year's party 🎈",
        "That big smile",
      ]),
      giftText:
        "Your blessings are the best gift! If you'd like to send a gift, scan to pay via UPI.",
      upiId: "sharma.family@upi",
      wishes: [
        { who: "Neha Aunty", msg: "Happy birthday, little star! 🌟" },
        { who: "Rohit (Cousin)", msg: "Can't wait for the cake! 🎂" },
      ],
      youtubeUrl: DEFAULT_YOUTUBE,
    },
  },
  housewarming: {
    type: "housewarming",
    label: "Housewarming",
    emoji: "🏡",
    fieldLabels: {
      small: "Intro line",
      line1: "Occasion",
      amp: "Connector",
      line2: "Family name",
      date: "Date",
      city: "Area / City",
    },
    heads: {
      countdown: { title: "Counting Down", subtitle: "To our new beginning" },
      moments: { title: "Our New Home", subtitle: "A peek inside" },
      film: { title: "Home Tour", subtitle: "Take a walk through" },
      events: { title: "The Ceremony", subtitle: "Schedule" },
      rsvp: { title: "Will You Join Us?", subtitle: "RSVP" },
      gifts: { title: "Blessings", subtitle: "Bless our new home" },
      wishes: { title: "Wishes", subtitle: "From our loved ones" },
    },
    sample: {
      small: "Please join us for the",
      n1: "Housewarming",
      amp: "of",
      n2: "The Sharmas",
      date: "18 · JANUARY · 2027",
      iso: "2027-01-18T07:00:00",
      city: "Whitefield, Bengaluru",
      events: [
        {
          id: "h-ganesh",
          name: "Ganesh Puja",
          when: "Mon, 18 Jan · 7:00 AM",
          where: "Flat 402, Prestige Lakeside, Whitefield",
          note: "🙏 Family & close friends",
          mapsQuery: "Prestige Lakeside Habitat Whitefield",
        },
        {
          id: "h-griha",
          name: "Griha Pravesh",
          when: "Mon, 18 Jan · 9:15 AM (Muhurtham)",
          where: "Flat 402, Prestige Lakeside, Whitefield",
          note: "🪔 Traditional attire",
          mapsQuery: "Prestige Lakeside Habitat Whitefield",
        },
        {
          id: "h-lunch",
          name: "Lunch",
          when: "Mon, 18 Jan · 12:30 PM",
          where: "Clubhouse, Prestige Lakeside",
          note: "🍛 Traditional meal",
          mapsQuery: "Prestige Lakeside Habitat Whitefield",
        },
      ],
      photos: picsumPhotos("housewarming", [
        "The front door 🚪",
        "Our living room",
        "The kitchen we love",
        "Balcony views",
        "Pooja room",
      ]),
      giftText:
        "Your blessings are all we need. If you wish to gift, scan to pay via UPI.",
      upiId: "sharma.family@upi",
      wishes: [
        { who: "Ravi & Meena", msg: "Congratulations on your new home! 🏡" },
        {
          who: "Anjali (Neighbour)",
          msg: "Welcome to the society! See you on the 18th.",
        },
      ],
      youtubeUrl: DEFAULT_YOUTUBE,
    },
  },
  other: {
    type: "other",
    label: "Any Event",
    emoji: "🎊",
    fieldLabels: {
      small: "Intro line",
      line1: "Event name",
      amp: "Connector",
      line2: "Hosted by",
      date: "Date",
      city: "Venue / City",
    },
    heads: {
      countdown: { title: "Counting Down", subtitle: "See you soon" },
      moments: { title: "Moments", subtitle: "Memories from last time" },
      film: { title: "Video", subtitle: "Watch & get excited" },
      events: { title: "Schedule", subtitle: "What's planned" },
      rsvp: { title: "Are You Coming?", subtitle: "RSVP" },
      gifts: { title: "Contributions", subtitle: "Support the celebration" },
      wishes: { title: "Messages", subtitle: "From our guests" },
    },
    sample: {
      small: "You're invited to our",
      n1: "Diwali Bash",
      amp: "hosted by",
      n2: "The Kapoors",
      date: "29 · OCTOBER · 2027",
      iso: "2027-10-29T18:00:00",
      city: "Gurugram",
      events: [
        {
          id: "o-welcome",
          name: "Welcome & Rangoli",
          when: "Fri, 29 Oct · 6:00 PM",
          where: "Kapoor Residence, DLF Phase 2",
          note: "✨ Ethnic wear",
          mapsQuery: "DLF Phase 2 Gurugram",
        },
        {
          id: "o-puja",
          name: "Lakshmi Puja",
          when: "Fri, 29 Oct · 7:00 PM",
          where: "Kapoor Residence, DLF Phase 2",
          note: "🪔 Diyas & prasad",
          mapsQuery: "DLF Phase 2 Gurugram",
        },
        {
          id: "o-dinner",
          name: "Dinner & Celebrations",
          when: "Fri, 29 Oct · 8:30 PM",
          where: "Kapoor Residence, DLF Phase 2",
          note: "🎆 Music & dinner",
          mapsQuery: "DLF Phase 2 Gurugram",
        },
      ],
      photos: picsumPhotos("other", [
        "Last year's celebration",
        "The whole gang",
        "Decorations",
        "Dance floor 💃",
        "Group photo",
      ]),
      giftText:
        "No gifts needed — just come! If you'd like to contribute, scan to pay via UPI.",
      upiId: "kapoor.family@upi",
      wishes: [
        { who: "Simran", msg: "Can't wait! Happy Diwali in advance 🪔" },
        { who: "Aman & Ritu", msg: "Count us in — 4 people!" },
      ],
      youtubeUrl: DEFAULT_YOUTUBE,
    },
  },
};

export const OCCASION_LIST = Object.values(OCCASIONS);
