import Link from "next/link";
import { InviteView } from "@/components/invite/InviteView";
import { ScrollablePhoneFrame } from "@/components/invite/ScrollablePhoneFrame";
import { SiteHeader } from "@/components/SiteHeader";
import { getSessionUser } from "@/lib/auth";
import type { OccasionType } from "@/lib/types";
import { OCCASION_LIST, OCCASIONS } from "@/themes/occasions";
import { buildDemoInvite, getThemesByOccasion } from "@/themes/registry";

export const dynamic = "force-dynamic";

export default async function ThemesGalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [{ category }, user] = await Promise.all([
    searchParams,
    getSessionUser(),
  ]);

  const activeCategory: OccasionType | "all" =
    category && category in OCCASIONS ? (category as OccasionType) : "all";

  const visibleOccasions =
    activeCategory === "all"
      ? OCCASION_LIST
      : OCCASION_LIST.filter((o) => o.type === activeCategory);

  return (
    <div className="min-h-screen bg-[#eceae6] text-[#222]">
      <SiteHeader showMarketingLinks user={user} />

      <main className="px-5 py-10">
        <div className="max-w-6xl mx-auto">
          <header className="text-center mb-8">
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              Invitation Website Themes
            </h1>
            <p className="text-sm text-[#666] mt-2">
              4 celebrations · 11 themes · Scroll inside any phone or open full
              screen at{" "}
              <code className="bg-black/5 px-1.5 py-0.5 rounded">
                /i/demo-&lt;slug&gt;
              </code>
            </p>

            <div className="flex flex-wrap gap-2 justify-center mt-6">
              <Link
                href="/themes"
                className={`px-4 py-2 rounded-full text-sm font-semibold border ${
                  activeCategory === "all"
                    ? "bg-[#1d1b1a] text-white border-[#1d1b1a]"
                    : "bg-white text-[#1d1b1a] border-[#d6cfc7]"
                }`}
              >
                All Occasions
              </Link>
              {OCCASION_LIST.map((occ) => (
                <Link
                  key={occ.type}
                  href={`/themes?category=${occ.type}`}
                  className={`px-4 py-2 rounded-full text-sm font-semibold border ${
                    activeCategory === occ.type
                      ? "bg-[#b4453a] text-white border-[#b4453a]"
                      : "bg-white text-[#1d1b1a] border-[#d6cfc7]"
                  }`}
                >
                  {occ.emoji} {occ.label}
                </Link>
              ))}
            </div>
          </header>

          <div className="space-y-16">
            {visibleOccasions.map((occ) => {
              const themes = getThemesByOccasion(occ.type);
              return (
                <section key={occ.type}>
                  <h2 className="text-xl font-bold text-center mb-6">
                    {occ.emoji} {occ.label}
                  </h2>
                  <div className="flex flex-wrap gap-10 justify-center">
                    {themes.map((theme) => {
                      const demoData = buildDemoInvite(theme.slug);
                      return (
                        <div
                          key={theme.slug}
                          className="flex flex-col items-center"
                        >
                          <ScrollablePhoneFrame
                            showNotch
                            hintLabel="Scroll to explore"
                            frameClassName="relative box-content w-[375px] h-[760px] rounded-[44px] border-[12px] border-[#111] bg-[#111] shadow-2xl overflow-hidden"
                            viewportClassName="h-full overflow-y-auto overflow-x-hidden"
                          >
                            <InviteView data={demoData} />
                          </ScrollablePhoneFrame>
                          <div className="text-center mt-4 space-y-2">
                            <div className="font-semibold text-[#1d1b1a]">
                              {theme.name}
                            </div>
                            <div className="text-xs text-[#666]">
                              {theme.desc}
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                              <Link
                                href={`${user ? "/studio" : "/login"}?occasion=${occ.type}&theme=${theme.slug}`}
                                className="px-4 py-2 rounded-full bg-[#b4453a] text-white text-xs font-semibold hover:opacity-95 transition"
                              >
                                Customize {theme.name} →
                              </Link>
                              <Link
                                href={`/i/demo-${theme.slug}`}
                                className="px-3.5 py-2 rounded-full border border-[#d6cfc7] bg-white text-xs font-semibold text-[#1d1b1a] hover:bg-[#fffaf5] transition"
                              >
                                Full demo ↗
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
