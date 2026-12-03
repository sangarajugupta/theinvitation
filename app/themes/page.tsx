import Link from "next/link";
import { InviteView } from "@/components/invite/InviteView";
import { OCCASION_LIST } from "@/themes/occasions";
import { buildDemoInvite, getThemesByOccasion } from "@/themes/registry";

export default function ThemesGalleryPage() {
  return (
    <main className="min-h-screen bg-[#eceae6] text-[#222] px-5 py-10">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-3xl font-extrabold tracking-tight">
            theInvitation — 11 React Themes
          </h1>
          <p className="text-sm text-[#666] mt-2">
            4 occasions · 11 themes · Scroll inside each phone · Click any
            theme link to open full-page at{" "}
            <code className="bg-black/5 px-1.5 py-0.5 rounded">
              /i/demo-&lt;slug&gt;
            </code>
          </p>
        </header>

        <div className="space-y-16">
          {OCCASION_LIST.map((occ) => {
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
                      <div key={theme.slug} className="flex flex-col items-center">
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
  );
}
