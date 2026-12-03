"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { OccasionType, ThemeSlug } from "@/lib/types";
import { OCCASION_LIST, OCCASIONS } from "@/themes/occasions";
import { buildDemoInvite, getThemesByOccasion } from "@/themes/registry";
import { InviteView } from "@/components/invite/InviteView";
import { SiteHeader } from "@/components/SiteHeader";

const OCCASION_BLURBS: Record<OccasionType, string> = {
  wedding:
    "Haldi, sangeet, wedding & reception — every function with its own venue.",
  birthday:
    "Kids' parties, first birthdays and milestone 30th / 50th celebrations.",
  housewarming:
    "Griha Pravesh puja, muhurtham and lunch — with directions to your new home.",
  other:
    "Festivals, get-togethers, reunions, naming ceremonies, office events — anything else.",
};

const OCCASION_ORDER: OccasionType[] = [
  "wedding",
  "birthday",
  "housewarming",
  "other",
];

function PhoneScaledPreview({
  themeSlug,
  scale = 0.77,
  interactive = true,
}: {
  themeSlug: ThemeSlug;
  scale?: number;
  interactive?: boolean;
}) {
  const width = Math.round(375 * scale);
  const height = Math.round(760 * scale);
  const data = buildDemoInvite(themeSlug);

  return (
    <div
      className="relative box-content rounded-[34px] overflow-hidden bg-[#111] shadow-[0_24px_30px_rgba(0,0,0,0.18)] border-[8px] border-[#111]"
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <div
        className={`w-[375px] h-[760px] origin-top-left overflow-x-hidden ${
          interactive ? "overflow-y-auto" : "overflow-hidden pointer-events-none"
        }`}
        style={{ transform: `scale(${scale})` }}
      >
        <InviteView data={data} />
      </div>
    </div>
  );
}

export function HomeClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [heroOccasion, setHeroOccasion] = useState<OccasionType>("wedding");
  const [heroTheme, setHeroTheme] = useState<ThemeSlug>("royal");
  const [autoRotate, setAutoRotate] = useState(true);

  const [showcaseOccasion, setShowcaseOccasion] =
    useState<OccasionType>("wedding");
  const [showcaseTheme, setShowcaseTheme] = useState<ThemeSlug>("royal");

  useEffect(() => {
    if (!autoRotate) return;
    const timer = setInterval(() => {
      setHeroOccasion((prev) => {
        const nextOcc =
          OCCASION_ORDER[
            (OCCASION_ORDER.indexOf(prev) + 1) % OCCASION_ORDER.length
          ];
        const nextThemes = getThemesByOccasion(nextOcc);
        setHeroTheme(nextThemes[0].slug);
        return nextOcc;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [autoRotate]);

  const heroThemes = getThemesByOccasion(heroOccasion);
  const heroIdx = Math.max(
    0,
    heroThemes.findIndex((t) => t.slug === heroTheme)
  );
  const activeHeroTheme = heroThemes[heroIdx] ?? heroThemes[0];
  const prevHeroTheme =
    heroThemes.length > 2
      ? heroThemes[(heroIdx - 1 + heroThemes.length) % heroThemes.length]
      : null;
  const nextHeroTheme =
    heroThemes.length > 1
      ? heroThemes[(heroIdx + 1) % heroThemes.length]
      : null;

  const showcaseThemes = getThemesByOccasion(showcaseOccasion);

  const createHref = `${isLoggedIn ? "/studio" : "/login"}?occasion=${heroOccasion}&theme=${activeHeroTheme.slug}`;

  const selectHeroOccasion = (occ: OccasionType) => {
    setAutoRotate(false);
    setHeroOccasion(occ);
    setHeroTheme(getThemesByOccasion(occ)[0].slug);
  };

  const selectShowcaseOccasion = (occ: OccasionType) => {
    setShowcaseOccasion(occ);
    setShowcaseTheme(getThemesByOccasion(occ)[0].slug);
  };

  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader showMarketingLinks />

      {/* HERO */}
      <section className="max-w-[1120px] mx-auto px-6 pt-9 pb-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        <div>
          <span className="inline-block px-3 py-1.5 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            💌 4 occasions · 11 themes · one price
          </span>
          <h1
            className="text-[clamp(36px,4.6vw,54px)] leading-[1.05] font-semibold mt-3.5 mb-3"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Your invitation,
            <br />
            now a <em className="text-[#b4453a] italic">website.</em>
          </h1>
          <p className="text-[#6b6560] text-base leading-relaxed">
            One link your guests actually open — events, maps, photos, video,
            RSVP and UPI gifts. Shared on WhatsApp in a minute.
          </p>

          <p className="text-[13px] font-bold tracking-[1px] uppercase text-[#6b6560] mt-6 mb-2.5">
            1 · Choose your occasion
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {OCCASION_LIST.map((occ) => {
              const occThemes = getThemesByOccasion(occ.type);
              const isOn = heroOccasion === occ.type;
              return (
                <button
                  key={occ.type}
                  type="button"
                  onClick={() => selectHeroOccasion(occ.type)}
                  className={`relative overflow-hidden rounded-2xl p-3 pb-3.5 text-left border transition cursor-pointer ${
                    isOn
                      ? "border-[#b4453a] bg-[#fff4ef] shadow-[inset_0_0_0_1px_#b4453a]"
                      : "border-[#eee4da] bg-white hover:-translate-y-0.5 hover:shadow-md"
                  }`}
                >
                  <span className="text-[26px] block">{occ.emoji}</span>
                  <strong className="block text-sm mt-1 text-[#1d1b1a]">
                    {occ.label}
                  </strong>
                  <small className="text-xs text-[#6b6560]">
                    {occThemes.length} themes
                  </small>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-baseline gap-2.5 my-4">
            <strong className="text-[34px] font-extrabold">₹199</strong>
            <s className="text-[#6b6560]">₹999</s>
            <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
              All themes included
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={createHref}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#b4453a] text-white font-semibold text-[15px] hover:opacity-95"
            >
              Create my invite →
            </Link>
            <Link
              href="/themes"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white border border-[#eee4da] font-semibold text-[15px] hover:bg-[#fffaf5]"
            >
              See all 11 themes
            </Link>
          </div>

          <ul className="flex flex-wrap gap-5 mt-5 text-[13px] text-[#6b6560]">
            <li>
              <span className="text-[#25d366] font-extrabold">✓ </span>Ready in
              5 minutes
            </li>
            <li>
              <span className="text-[#25d366] font-extrabold">✓ </span>Google /
              Apple login
            </li>
            <li>
              <span className="text-[#25d366] font-extrabold">✓ </span>No app
              for guests
            </li>
          </ul>
        </div>

        {/* 3-phone fan */}
        <div className="text-center">
          <p className="text-[13px] font-bold tracking-[1px] uppercase text-[#6b6560] mb-2.5">
            2 · Pick a theme{" "}
            <span className="text-[#b4453a]">
              · {OCCASIONS[heroOccasion].emoji} {OCCASIONS[heroOccasion].label}
            </span>
          </p>

          <div className="relative h-[600px] max-w-[540px] mx-auto flex items-start justify-center">
            {prevHeroTheme && (
              <div
                role="button"
                tabIndex={0}
                aria-label={`Preview ${prevHeroTheme.name}`}
                onClick={() => {
                  setAutoRotate(false);
                  setHeroTheme(prevHeroTheme.slug);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setAutoRotate(false);
                    setHeroTheme(prevHeroTheme.slug);
                  }
                }}
                className="hidden sm:block absolute left-0 top-16 -rotate-[7deg] opacity-90 hover:opacity-100 transition z-10 cursor-pointer"
              >
                <PhoneScaledPreview
                  themeSlug={prevHeroTheme.slug}
                  scale={0.57}
                  interactive={false}
                />
              </div>
            )}

            <div className="relative z-20">
              <PhoneScaledPreview
                themeSlug={activeHeroTheme.slug}
                scale={0.77}
                interactive
              />
            </div>

            {nextHeroTheme && (
              <div
                role="button"
                tabIndex={0}
                aria-label={`Preview ${nextHeroTheme.name}`}
                onClick={() => {
                  setAutoRotate(false);
                  setHeroTheme(nextHeroTheme.slug);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setAutoRotate(false);
                    setHeroTheme(nextHeroTheme.slug);
                  }
                }}
                className="hidden sm:block absolute right-0 top-16 rotate-[7deg] opacity-90 hover:opacity-100 transition z-10 cursor-pointer"
              >
                <PhoneScaledPreview
                  themeSlug={nextHeroTheme.slug}
                  scale={0.57}
                  interactive={false}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 justify-center mt-2">
            {heroThemes.map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => {
                  setAutoRotate(false);
                  setHeroTheme(t.slug);
                }}
                style={{
                  backgroundColor: t.swatchColors[0],
                  color: t.swatchColors[2],
                }}
                className={`px-3.5 py-2 rounded-full text-[13px] font-semibold border border-[#e5ddd3] cursor-pointer ${
                  activeHeroTheme.slug === t.slug
                    ? "outline-2 outline-[#1d1b1a] outline-offset-2"
                    : ""
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#6b6560] mt-2.5">
            Scroll inside the middle phone — it&apos;s the real page your guests
            will see.
          </p>
        </div>
      </section>

      {/* OCCASIONS */}
      <section id="occasions" className="py-16 text-center">
        <div className="max-w-[1120px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            Occasions
          </span>
          <h2
            className="text-[clamp(28px,4vw,42px)] font-semibold mt-2.5 mb-3"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            One invite maker. Every celebration.
          </h2>
          <p className="text-[#6b6560] text-[17px]">
            4 occasions, 11 themes — and every theme is included for ₹199.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-9">
            {OCCASION_LIST.map((occ) => {
              const occThemes = getThemesByOccasion(occ.type);
              return (
                <a
                  key={occ.type}
                  href="#themes"
                  onClick={() => selectShowcaseOccasion(occ.type)}
                  style={{
                    background: `linear-gradient(160deg, ${occThemes[0].swatchColors[0]}22, #ffffff)`,
                  }}
                  className="rounded-3xl p-7 text-left border border-[#eee4da] hover:-translate-y-1 transition block"
                >
                  <div className="text-[44px]">{occ.emoji}</div>
                  <h3
                    className="text-[26px] font-semibold mt-2.5 mb-1.5"
                    style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                  >
                    {occ.label}
                  </h3>
                  <p className="text-sm text-[#6b6560] leading-relaxed">
                    {OCCASION_BLURBS[occ.type]}
                  </p>
                  <div className="flex flex-wrap gap-1.5 my-4">
                    {occThemes.map((t) => (
                      <span
                        key={t.slug}
                        style={{
                          backgroundColor: t.swatchColors[0],
                          color: t.swatchColors[2],
                        }}
                        className="px-2.5 py-1 rounded-full text-xs font-semibold border border-[#e5ddd3]"
                      >
                        {t.name}
                      </span>
                    ))}
                  </div>
                  <strong className="text-sm text-[#b4453a]">
                    See {occThemes.length} themes →
                  </strong>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-20 text-center">
        <div className="max-w-[1120px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            How it works
          </span>
          <h2
            className="text-[clamp(28px,4vw,42px)] font-semibold mt-2.5 mb-3"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Login. Fill. Pay. Share.
          </h2>
          <p className="text-[#6b6560] text-[17px]">
            No password, no app. Sign in free with Google or Apple.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            {[
              [
                "1",
                "Sign in with Google or Apple",
                "One-tap social login. No password or OTP delays.",
              ],
              [
                "2",
                "Add your details",
                "Names, events, venues, photos, YouTube video and UPI QR.",
              ],
              [
                "3",
                "Pay ₹199 by UPI",
                "One-time payment. All themes included.",
              ],
              [
                "4",
                "Share your links",
                "Different links for friends, office and family — each with its own events.",
              ],
            ].map(([num, title, desc]) => (
              <div
                key={num}
                className="bg-white border border-[#eee4da] rounded-[20px] p-6 text-left"
              >
                <div className="w-9 h-9 rounded-full bg-[#fbe9e2] text-[#b4453a] grid place-items-center font-extrabold mb-3.5">
                  {num}
                </div>
                <h4 className="font-semibold mb-1.5">{title}</h4>
                <p className="text-sm text-[#6b6560] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* THEMES SHOWCASE */}
      <section id="themes" className="py-20 text-center bg-white">
        <div className="max-w-[1120px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            Themes
          </span>
          <h2
            className="text-[clamp(28px,4vw,42px)] font-semibold mt-2.5 mb-3"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Pick a look. Make it yours.
          </h2>
          <p className="text-[#6b6560] text-[17px]">
            Choose your occasion, then a theme. Scroll inside the phone —
            it&apos;s the real page your guests will see.
          </p>

          <div className="flex flex-wrap gap-2.5 justify-center mt-7">
            {OCCASION_LIST.map((occ) => (
              <button
                key={occ.type}
                type="button"
                onClick={() => selectShowcaseOccasion(occ.type)}
                className={`px-5 py-3 rounded-full border font-semibold cursor-pointer ${
                  showcaseOccasion === occ.type
                    ? "bg-[#b4453a] border-[#b4453a] text-white"
                    : "bg-white border-[#eee4da] text-[#1d1b1a]"
                }`}
              >
                {occ.emoji} {occ.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2.5 justify-center mt-4 mb-8">
            {showcaseThemes.map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => setShowcaseTheme(t.slug)}
                className={`px-4 py-2.5 rounded-full border font-semibold text-sm cursor-pointer ${
                  showcaseTheme === t.slug
                    ? "bg-[#1d1b1a] border-[#1d1b1a] text-white"
                    : "bg-white border-[#eee4da] text-[#1d1b1a]"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div className="flex justify-center">
            <PhoneScaledPreview themeSlug={showcaseTheme} scale={0.8} />
          </div>

          <p className="mt-5">
            <Link
              href="/themes"
              className="text-sm font-medium underline text-[#1d1b1a]"
            >
              See all 11 themes side by side ↗
            </Link>
          </p>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-20 text-center">
        <div className="max-w-[1120px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            Features
          </span>
          <h2
            className="text-[clamp(28px,4vw,42px)] font-semibold mt-2.5 mb-3"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Not just an invite. Your event mate.
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-10">
            {[
              [
                "✅",
                "RSVP in one tap",
                "Guests say yes, no or maybe and how many are coming. Live headcount for you.",
              ],
              [
                "📍",
                "Map directions",
                "Every function gets its own venue and a Google Maps button.",
              ],
              [
                "📸",
                "Photo carousel",
                "Share your favourite moments with captions — swipe-friendly on phones.",
              ],
              [
                "🎬",
                "YouTube video",
                "Paste your pre-wedding film link. It plays right inside the invite.",
              ],
              [
                "💸",
                "Gifts by UPI",
                "Upload your QR. Blessings go straight to your bank — we never touch your money.",
              ],
              [
                "🔗",
                "Links per group",
                "Friends see all events, office sees only the reception. Unlimited links.",
              ],
              [
                "👀",
                "Who opened it",
                "See opens, RSVPs and wishes per link in your dashboard.",
              ],
              [
                "💬",
                "Wishes wall",
                "Guests leave blessings you can keep forever.",
              ],
              [
                "✏️",
                "Edit anytime",
                "Change anything — the same link updates instantly. No resending.",
              ],
            ].map(([ic, title, desc]) => (
              <div
                key={title}
                className="bg-white border border-[#eee4da] rounded-[20px] p-6 text-left"
              >
                <div className="text-[28px]">{ic}</div>
                <h4 className="font-semibold text-[17px] mt-3 mb-1.5">
                  {title}
                </h4>
                <p className="text-sm text-[#6b6560] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-20 text-center bg-white">
        <div className="max-w-[1120px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            Pricing
          </span>
          <h2
            className="text-[clamp(28px,4vw,42px)] font-semibold mt-2.5 mb-3"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Why pay ₹3,000 for a video nobody watches?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10 max-w-[860px] mx-auto">
            <div className="rounded-3xl p-8 text-left border border-[#eee4da] bg-white">
              <h3 className="font-semibold text-lg">Video / PDF invite</h3>
              <div className="text-[44px] font-extrabold my-2.5">₹3,000+</div>
              <ul className="my-5 space-y-2 text-[15px]">
                {[
                  "Watched once, if at all",
                  "Days of editing",
                  "No idea who is coming",
                  "Guests still ask for location",
                  "Can't change after sharing",
                ].map((item) => (
                  <li
                    key={item}
                    className="py-2 border-b border-dashed border-black/15"
                  >
                    <span className="text-[#c0392b] mr-2">✗</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl p-8 text-left bg-[#1d1b1a] text-white relative">
              <span className="absolute -top-3 right-6 bg-[#d98b3a] text-white text-xs font-bold px-3 py-1.5 rounded-full">
                Best value
              </span>
              <h3 className="font-semibold text-lg">theInvitation</h3>
              <div className="text-[44px] font-extrabold my-2.5">
                ₹199{" "}
                <s className="text-lg opacity-50 font-normal ml-1">₹999</s>
              </div>
              <ul className="my-5 space-y-2 text-[15px]">
                {[
                  "All themes included",
                  "Live in 5 minutes",
                  "RSVP + live headcount",
                  "Maps, photos, video, UPI gifts",
                  "Unlimited links, edit anytime",
                ].map((item) => (
                  <li
                    key={item}
                    className="py-2 border-b border-dashed border-white/20"
                  >
                    <span className="text-[#25d366] mr-2">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href={createHref}
                className="w-full inline-flex justify-center items-center py-3.5 px-5 rounded-full bg-[#b4453a] text-white font-semibold"
              >
                Create my invite →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 text-center">
        <div className="max-w-[760px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            FAQ
          </span>
          <h2
            className="text-[clamp(28px,4vw,42px)] font-semibold mt-2.5 mb-6"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Good questions.
          </h2>

          <div className="space-y-3 text-left">
            {[
              [
                "Which occasions can I create invites for?",
                "Weddings, birthdays (kids, first birthdays and milestone birthdays), housewarmings / Griha Pravesh, and any other event — festivals, get-togethers, reunions, naming ceremonies or office events. 11 themes in total, all included.",
                true,
              ],
              [
                "Do my guests need to download an app or log in?",
                "No. Guests just open the link from WhatsApp. Only you sign in, with Google or Apple.",
                false,
              ],
              [
                "How many links can I create?",
                "Unlimited. One for friends, one for office, one for family — each with its own events, theme and sections.",
                false,
              ],
              [
                "How do gifts work?",
                "Upload your UPI QR. Guests scan it and money goes straight to your account. We never hold your money.",
                false,
              ],
              [
                "Can I change details after sharing?",
                "Yes. Edit anything in your studio and the same link updates instantly.",
                false,
              ],
              [
                "Is it private?",
                "Only people with your link can see the invite. It is hidden from Google. RSVPs and wishes are visible only to you.",
                false,
              ],
            ].map(([q, a, defaultOpen]) => (
              <details
                key={String(q)}
                open={Boolean(defaultOpen)}
                className="bg-white border border-[#eee4da] rounded-2xl px-5 py-4"
              >
                <summary className="font-semibold cursor-pointer">
                  {String(q)}
                </summary>
                <p className="text-[#6b6560] text-sm mt-2.5 leading-relaxed">
                  {String(a)}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <div className="max-w-[1120px] mx-auto px-6">
        <div className="rounded-[32px] py-14 px-7 text-center text-white bg-gradient-to-br from-[#b4453a] to-[#d98b3a]">
          <h2
            className="text-[clamp(28px,4vw,44px)] font-semibold"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Stop making videos. Start sharing a link.
          </h2>
          <p className="opacity-90 mt-2.5">
            Your invite can be live before your chai gets cold. ☕
          </p>
          <Link
            href={createHref}
            className="inline-flex items-center mt-6 px-6 py-3.5 rounded-full bg-white text-[#b4453a] font-semibold"
          >
            Create my invite for ₹199 →
          </Link>
        </div>
      </div>

      <footer className="py-10 text-center text-[13px] text-[#6b6560] flex flex-wrap gap-3 justify-center">
        <span>© {new Date().getFullYear()} theInvitation</span>
        <span>·</span>
        <Link href="/privacy" className="hover:underline">
          Privacy Policy
        </Link>
        <span>·</span>
        <Link href="/terms" className="hover:underline">
          Terms &amp; Conditions
        </Link>
        <span>·</span>
        <Link href="/refund-policy" className="hover:underline">
          Refund Policy
        </Link>
        <span>·</span>
        <Link href="/contact" className="hover:underline">
          Contact Us
        </Link>
      </footer>
    </div>
  );
}
