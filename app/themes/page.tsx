import Link from "next/link";
import { InviteView } from "@/components/invite/InviteView";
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
                          <div className="relative box-content w-[375px] h-[760px] rounded-[44px] border-[12px] border-[#111] bg-[#111] shadow-2xl overflow-hidden">
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120px] h-[26px] bg-[#111] rounded-b-2xl z-10 pointer-events-none" />
                            <div className="h-full overflow-y-auto overflow-x-hidden">
                              <InviteView data={demoData} />
                            </div>
                          </div>
                          <div className="text-center mt-3.5">
                            <div className="font-semibold">
                              {theme.name}{" "}
                              <Link
                                href={`/i/demo-${theme.slug}`}
                                className="text-xs font-medium underline text-[#555] ml-1.5"
                              >
                                Open /i/demo-{theme.slug} ↗
                              </Link>
                            </div>
                            <div className="text-xs text-[#777] mt-0.5">
                              {theme.desc}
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
