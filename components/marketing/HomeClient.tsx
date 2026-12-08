"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AuthUserSummary, OccasionType, ThemeSlug } from "@/lib/types";
import { OCCASION_LIST, OCCASIONS } from "@/themes/occasions";
import { buildDemoInvite, getThemesByOccasion } from "@/themes/registry";
import { InviteView } from "@/components/invite/InviteView";
import { ScrollablePhoneFrame } from "@/components/invite/ScrollablePhoneFrame";
import { SiteHeader } from "@/components/SiteHeader";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setAuthUser } from "@/store/slices/authSlice";

const OCCASION_BLURBS: Record<OccasionType, string> = {
  wedding:
    "Haldi, sangeet, muhurtham, and reception — every ceremony with its own schedule and map pin.",
  birthday:
    "First birthdays, kids' themes, and milestone 30th or 50th celebrations.",
  housewarming:
    "Ganesh Puja, Griha Pravesh muhurtham, and lunch — with direct directions to your new home.",
  other:
    "Festivals, engagements, anniversaries, reunions, or office meets — tailored to any gathering.",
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
  compact = false,
}: {
  themeSlug: ThemeSlug;
  scale?: number;
  interactive?: boolean;
  compact?: boolean;
}) {
  const width = Math.round(375 * scale);
  const height = Math.round(760 * scale);
  const data = buildDemoInvite(themeSlug);

  return (
    <ScrollablePhoneFrame
      interactive={interactive}
      compact={compact}
      resetKey={themeSlug}
      hintLabel={compact ? "Scroll" : "Scroll inside"}
      frameClassName={`relative box-content overflow-hidden bg-[#111] border-[#111] ${
        compact
          ? "rounded-[20px] border-[4px] shadow-[0_14px_24px_rgba(0,0,0,0.16)]"
          : "rounded-[34px] border-[8px] shadow-[0_24px_30px_rgba(0,0,0,0.18)]"
      }`}
      frameStyle={{ width: `${width}px`, height: `${height}px` }}
      viewportClassName={`w-[375px] h-[760px] origin-top-left overflow-x-hidden ${
        interactive ? "overflow-y-auto" : "overflow-hidden"
      }`}
      viewportStyle={{ transform: `scale(${scale})` }}
    >
      <InviteView data={data} />
    </ScrollablePhoneFrame>
  );
}

export function HomeClient({
  user = null,
  isLoggedIn,
}: {
  user?: AuthUserSummary | null;
  isLoggedIn?: boolean;
}) {
  const dispatch = useAppDispatch();
  const reduxUser = useAppSelector((s) => s.auth.user);
  const authInitialized = useAppSelector((s) => s.auth.initialized);

  useEffect(() => {
    dispatch(setAuthUser(user));
  }, [dispatch, user]);

  const effectiveUser = authInitialized ? reduxUser : user;
  const loggedIn =
    Boolean(effectiveUser) || (Boolean(isLoggedIn) && !authInitialized);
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

  const createHref = `${loggedIn ? "/studio" : "/login"}?occasion=${heroOccasion}&theme=${activeHeroTheme.slug}`;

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
      <SiteHeader
        showMarketingLinks
        user={user}
        isLoggedIn={loggedIn}
        activeOccasion={showcaseOccasion}
        onSelectOccasion={selectShowcaseOccasion}
      />

      {/* HERO */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-8">
        {(() => {
          const celebrationPicker = (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
              {OCCASION_LIST.map((occ) => {
                const occThemes = getThemesByOccasion(occ.type);
                const isOn = heroOccasion === occ.type;
                return (
                  <button
                    key={occ.type}
                    type="button"
                    onClick={() => selectHeroOccasion(occ.type)}
                    className={`relative overflow-hidden rounded-2xl p-2.5 sm:p-3 pb-3 text-left border transition cursor-pointer ${
                      isOn
                        ? "border-[#b4453a] bg-[#fff4ef] shadow-[inset_0_0_0_1px_#b4453a]"
                        : "border-[#eee4da] bg-white hover:-translate-y-0.5 hover:shadow-md"
                    }`}
                  >
                    <span className="text-[22px] sm:text-[26px] block">
                      {occ.emoji}
                    </span>
                    <strong className="block text-xs sm:text-sm mt-1 text-[#1d1b1a]">
                      {occ.label}
                    </strong>
                    <small className="text-[11px] sm:text-xs text-[#6b6560]">
                      {occThemes.length} designs
                    </small>
                  </button>
                );
              })}
            </div>
          );

          const themePills = (
            <div className="flex flex-wrap gap-2 justify-center">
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
                  className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-xs sm:text-[13px] font-semibold border border-[#e5ddd3] cursor-pointer ${
                    activeHeroTheme.slug === t.slug
                      ? "outline-2 outline-[#1d1b1a] outline-offset-2"
                      : ""
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          );

          const ctaButtons = (
            <div className="flex flex-wrap gap-2.5 sm:gap-3">
              <Link
                href={createHref}
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-full bg-[#b4453a] text-white font-semibold text-sm sm:text-[15px] hover:opacity-95"
              >
                {loggedIn ? "Create Invite →" : "Customize Free Preview →"}
              </Link>
              {loggedIn ? (
                <Link
                  href="/account"
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-full bg-white border border-[#eee4da] font-semibold text-sm sm:text-[15px] hover:bg-[#fffaf5]"
                >
                  My Account
                </Link>
              ) : (
                <Link
                  href="/themes"
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-full bg-white border border-[#eee4da] font-semibold text-sm sm:text-[15px] hover:bg-[#fffaf5]"
                >
                  Explore All 11 Themes
                </Link>
              )}
            </div>
          );

          const benefitBullets = (
            <ul className="flex flex-wrap gap-x-5 gap-y-2 mt-4 sm:mt-5 text-[12px] sm:text-[13px] text-[#6b6560]">
              <li>
                <span className="text-[#25d366] font-extrabold">✓ </span>Free to
                customize &amp; preview
              </li>
              <li>
                <span className="text-[#25d366] font-extrabold">✓ </span>One-tap
                Google / Apple sign-in
              </li>
              <li>
                <span className="text-[#25d366] font-extrabold">✓ </span>No app
                needed for guests
              </li>
            </ul>
          );

          return (
            <>
              {/* MOBILE & TABLET HERO (< lg): Text & Live Phone Preview Side-by-Side */}
              <div className="lg:hidden space-y-5">
                <div className="grid grid-cols-[1fr_136px] sm:grid-cols-[1fr_196px] gap-3 sm:gap-6 items-center">
                  <div className="min-w-0">
                    <span className="inline-block px-2.5 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[11px] sm:text-xs font-semibold">
                      ✨ Digital Invitation Websites
                    </span>
                    <h1 className="mt-2.5 mb-2 font-serif text-[25px] sm:text-[36px] leading-[1.08] font-semibold">
                      Where Every Celebration Begins With{" "}
                      <em className="text-[#b4453a] italic">One Link.</em>
                    </h1>
                    <p className="text-[#6b6560] text-xs sm:text-sm leading-relaxed">
                      Timings, Google Maps, photos, video, RSVPs &amp; UPI
                      blessings on one link.
                    </p>
                    <div className="inline-flex flex-wrap items-baseline gap-2 mt-3">
                      <strong className="text-[26px] sm:text-[32px] font-extrabold">
                        ₹199
                      </strong>
                      <s className="text-xs sm:text-sm text-[#6b6560]">₹999</s>
                      <span className="px-2 py-0.5 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[11px] font-semibold">
                        Free Preview
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-center shrink-0">
                    <div className="sm:hidden">
                      <PhoneScaledPreview
                        themeSlug={activeHeroTheme.slug}
                        scale={0.34}
                        interactive
                        compact
                      />
                    </div>
                    <div className="hidden sm:block">
                      <PhoneScaledPreview
                        themeSlug={activeHeroTheme.slug}
                        scale={0.48}
                        interactive
                        compact
                      />
                    </div>
                    <Link
                      href={`/i/demo-${activeHeroTheme.slug}`}
                      className="mt-2 text-[11px] font-semibold text-[#b4453a] underline"
                    >
                      {activeHeroTheme.name} demo ↗
                    </Link>
                    <Link
                      href={createHref}
                      className="mt-2 inline-flex items-center justify-center rounded-full bg-[#b4453a] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap"
                    >
                      Create Invite →
                    </Link>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-[11px] font-bold tracking-[1px] uppercase text-[#6b6560] mb-2">
                      1 · Pick celebration ·{" "}
                      <span className="text-[#b4453a]">
                        {OCCASIONS[heroOccasion].emoji}{" "}
                        {OCCASIONS[heroOccasion].label}
                      </span>
                    </p>
                    {celebrationPicker}
                  </div>

                  <div>
                    <p className="text-[11px] font-bold tracking-[1px] uppercase text-[#6b6560] mb-2 text-center">
                      2 · Tap a theme to switch live preview above
                    </p>
                    {themePills}
                  </div>

                  <div className="pt-1">{ctaButtons}</div>
                  {benefitBullets}
                </div>
              </div>

              {/* DESKTOP HERO (lg+): Classic 2-Column 3-Phone Fan */}
              <div className="hidden lg:grid lg:grid-cols-2 lg:gap-10 lg:items-center">
                <div>
                  <span className="inline-block px-3.5 py-1.5 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
                    ✨ Digital Invitation Websites · Free Live Preview
                  </span>
                  <h1 className="mt-3.5 mb-3 font-serif text-[clamp(36px,4.4vw,52px)] leading-[1.06] font-semibold">
                    Where Every Celebration
                    <br />
                    Begins With{" "}
                    <em className="text-[#b4453a] italic">One Link.</em>
                  </h1>
                  <p className="text-[#6b6560] text-base leading-relaxed">
                    Craft a personalized invitation website that tells your story
                    — ceremony timings, Google Maps directions, photo albums,
                    video, one-tap RSVPs, and direct UPI blessings.
                  </p>

                  <p className="text-[13px] font-bold tracking-[1px] uppercase text-[#6b6560] mt-6 mb-2.5">
                    1 · Pick your celebration
                  </p>
                  {celebrationPicker}

                  <div className="inline-flex items-baseline gap-2.5 my-4">
                    <strong className="text-[34px] font-extrabold">₹199</strong>
                    <s className="text-[#6b6560]">₹999</s>
                    <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
                      Launch Offer · All 11 Themes Included
                    </span>
                  </div>

                  {ctaButtons}
                  {benefitBullets}
                </div>

                {/* 3-phone fan */}
                <div className="text-center">
                  <p className="text-[13px] font-bold tracking-[1px] uppercase text-[#6b6560] mb-2.5">
                    2 · Preview a design{" "}
                    <span className="text-[#b4453a]">
                      · {OCCASIONS[heroOccasion].emoji}{" "}
                      {OCCASIONS[heroOccasion].label}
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
                        className="absolute left-0 top-16 -rotate-[7deg] opacity-90 hover:opacity-100 transition z-10 cursor-pointer"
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
                        className="absolute right-0 top-16 rotate-[7deg] opacity-90 hover:opacity-100 transition z-10 cursor-pointer"
                      >
                        <PhoneScaledPreview
                          themeSlug={nextHeroTheme.slug}
                          scale={0.57}
                          interactive={false}
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-2">{themePills}</div>

                  <p className="text-xs text-[#6b6560] mt-2.5">
                    Scroll inside the center phone — preview the live mobile
                    layout your guests will open.
                  </p>
                </div>
              </div>
            </>
          );
        })()}
      </section>

      {/* OCCASIONS */}
      <section id="occasions" className="py-16 text-center">
        <div className="max-w-[1160px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            Celebrations
          </span>
          <h2
            className="mt-2.5 mb-3 font-serif text-[clamp(28px,4vw,42px)] font-semibold"
          >
            Crafted for Every Milestone.
          </h2>
          <p className="text-[#6b6560] text-[17px]">
            Four occasions, eleven handcrafted themes — personalize every detail
            before you pay a rupee.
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
                    className="mt-2.5 mb-1.5 font-serif text-[26px] font-semibold"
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
                    Preview {occThemes.length} designs →
                  </strong>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-20 text-center">
        <div className="max-w-[1160px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            How it works
          </span>
          <h2
            className="mt-2.5 mb-3 font-serif text-[clamp(28px,4vw,42px)] font-semibold"
          >
            From Draft to Live Link in Minutes.
          </h2>
          <p className="text-[#6b6560] text-[17px]">
            Design and preview your full invitation website free — unlock
            sharing whenever you&apos;re ready.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            {[
              [
                "1",
                "Sign In & Choose a Style",
                "Continue with Google or Apple and pick from 11 themes across 4 occasions.",
              ],
              [
                "2",
                "Personalize Your Story",
                "Add names, ceremony venues, photo memories, YouTube film, and your UPI QR.",
              ],
              [
                "3",
                "Publish for ₹199",
                "One-time payment via UPI or card — all themes and updates included.",
              ],
              [
                "4",
                "Share With Every Group",
                "Send tailored links to family, friends, or colleagues and track RSVPs live.",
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
        <div className="max-w-[1160px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            Live Designs
          </span>
          <h2
            className="mt-2.5 mb-3 font-serif text-[clamp(28px,4vw,42px)] font-semibold"
          >
            Preview the Exact Guest Experience.
          </h2>
          <p className="text-[#6b6560] text-[17px]">
            Select an occasion and theme, then scroll inside the phone to test
            countdowns, maps, photos, and RSVPs.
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
              href={`/themes?category=${showcaseOccasion}`}
              className="text-sm font-medium underline text-[#1d1b1a]"
            >
              Compare all 11 themes side by side ↗
            </Link>
          </p>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-20 text-center">
        <div className="max-w-[1160px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            Built for Hosts &amp; Guests
          </span>
          <h2
            className="mt-2.5 mb-3 font-serif text-[clamp(28px,4vw,42px)] font-semibold"
          >
            Everything Your Guests Need, In One Link.
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-10">
            {[
              [
                "✅",
                "One-Tap Guest RSVPs",
                "Guests confirm Yes, Maybe, or No with guest count — giving you real-time headcounts per ceremony.",
              ],
              [
                "📍",
                "Turn-by-Turn Maps",
                "Each function carries its own venue card and direct Google Maps directions button.",
              ],
              [
                "📸",
                "Swipeable Photo Story",
                "Showcase pre-wedding shoots, family portraits, or throwbacks with captions in a mobile carousel.",
              ],
              [
                "🎬",
                "Tap-to-Play Video",
                "Embed your YouTube save-the-date or invitation film cleanly without slowing page load.",
              ],
              [
                "💸",
                "Direct UPI Blessings",
                "Display your personal UPI QR and ID — gifts go straight to your bank with zero platform cut.",
              ],
              [
                "🔗",
                "Custom Group Links",
                "Create separate links for family, friends, or office colleagues — showing only relevant functions.",
              ],
              [
                "📊",
                "Live Visit & RSVP Insights",
                "Track invite opens per link, RSVP totals, and export your guest list to CSV anytime.",
              ],
              [
                "💬",
                "Digital Wishes Wall",
                "Collect warm blessings from loved ones and moderate them right from your dashboard.",
              ],
              [
                "✏️",
                "Instant Updates Anytime",
                "Update timings, venues, or photos after sharing — every link stays up to date automatically.",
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
        <div className="max-w-[1160px] mx-auto px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-[#fbe9e2] text-[#b4453a] text-[13px] font-semibold">
            Launch Offer
          </span>
          <h2
            className="mt-2.5 mb-3 font-serif text-[clamp(28px,4vw,42px)] font-semibold"
          >
            Simple, Honest Pricing.
          </h2>
          <p className="text-[#6b6560] text-[17px]">
            Customize and preview for free — pay once when you&apos;re ready to
            publish.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10 max-w-[860px] mx-auto">
            <div className="rounded-3xl p-8 text-left border border-[#eee4da] bg-white">
              <h3 className="font-semibold text-lg">
                Traditional Video / PDF Card
              </h3>
              <div className="text-[44px] font-extrabold my-2.5">₹2,500+</div>
              <ul className="my-5 space-y-2 text-[15px]">
                {[
                  "Static file with no live updates",
                  "No RSVP or headcount tracking",
                  "Guests still ask for venue pins",
                  "Same file goes to every group",
                  "Days of back-and-forth edits",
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
                Launch Offer
              </span>
              <h3 className="font-semibold text-lg">theInvitation Website</h3>
              <div className="text-[44px] font-extrabold my-2.5">
                ₹199{" "}
                <s className="text-lg opacity-50 font-normal ml-1">₹999</s>
              </div>
              <ul className="my-5 space-y-2 text-[15px]">
                {[
                  "Free to customize & preview first",
                  "All 11 themes unlocked",
                  "Live RSVPs & per-event headcounts",
                  "Maps, photos, video & UPI blessings",
                  "Unlimited group links & instant edits",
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
                {loggedIn ? "Create Invite →" : "Customize Free Preview →"}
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
            className="mt-2.5 mb-6 font-serif text-[clamp(28px,4vw,42px)] font-semibold"
          >
            Frequently Asked Questions
          </h2>

          <div className="space-y-3 text-left">
            {[
              [
                "Which occasions can I design an invitation for?",
                "Weddings, birthdays (first birthdays, kids' parties, and milestone celebrations), housewarmings / Griha Pravesh, and any other celebration — engagements, anniversaries, festivals, reunions, or office meets.",
                true,
              ],
              [
                "Can I customize and preview before paying?",
                "Yes. Sign in free with Google or Apple, enter your details, switch across all 11 themes, and preview the mobile invite in real time. You only pay ₹199 when you're ready to publish live links.",
                false,
              ],
              [
                "Do guests need to install an app or sign up?",
                "Never. Guests simply tap your link from WhatsApp and view the entire invitation right in their phone browser.",
                false,
              ],
              [
                "How do multiple share links work?",
                "You can create separate links for Family, Friends, or Office — choosing which functions, theme, and sections each group sees, while all responses flow into one dashboard.",
                false,
              ],
              [
                "Does theInvitation take any fee on UPI gifts?",
                "No. Your UPI QR code and UPI ID send blessings directly to your own bank account. We never hold or route guest gift funds.",
                false,
              ],
              [
                "Can I update timings or venues after sharing?",
                "Yes. Any edits you save in your studio update your existing links immediately, so you never have to resend a new link.",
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
      <div className="max-w-[1160px] mx-auto px-6">
        <div className="rounded-[32px] py-14 px-7 text-center text-white bg-gradient-to-br from-[#b4453a] to-[#d98b3a]">
          <h2
            className="font-serif text-[clamp(28px,4vw,44px)] font-semibold"
          >
            Ready to Design Your Invitation?
          </h2>
          <p className="opacity-90 mt-2.5">
            Build your full website preview free in minutes — publish only when
            you love it.
          </p>
          <Link
            href={createHref}
            className="inline-flex items-center mt-6 px-6 py-3.5 rounded-full bg-white text-[#b4453a] font-semibold"
          >
            {loggedIn ? "Create Invite →" : "Start Customizing Free →"}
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
