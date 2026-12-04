import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InviteView } from "@/components/invite/InviteView";
import { getSessionUser } from "@/lib/auth";
import { recordInviteVisit } from "@/lib/guest-service";
import { getInviteBySlug } from "@/lib/invite-loader";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const invite = await getInviteBySlug(slug);

  if (!invite) {
    return {
      title: "Invite Not Found — theInvitation",
      robots: { index: false, follow: false },
    };
  }

  const title = `${invite.n1} ${invite.amp} ${invite.n2}`;
  const description = [invite.date, invite.city].filter(Boolean).join(" · ");
  const ogImage = invite.photos[0]?.url;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "website",
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}

export default async function PublicInvitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const invite = await getInviteBySlug(slug);

  if (!invite) {
    notFound();
  }

  if (!invite.isDemo && invite.linkId) {
    const hdrs = await headers();
    const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0].trim() ||
      hdrs.get("x-real-ip")?.trim() ||
      "127.0.0.1";
    const ua = hdrs.get("user-agent");
    await recordInviteVisit(invite.linkId, ip, ua).catch(() => {});
  }

  const demoUser = invite.isDemo ? await getSessionUser() : null;
  const customizeHref = `${demoUser ? "/studio" : "/login"}?occasion=${invite.occasion}&theme=${invite.themeSlug}`;

  return (
    <main className={`min-h-screen ${invite.isDemo ? "pb-24" : ""}`}>
      <InviteView data={invite} />

      {invite.isDemo && (
        <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-[#eee4da] bg-[#1d1b1a]/95 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
            <span className="hidden sm:inline text-xs text-white/80 pl-1">
              Demo preview · ₹199 one-time
            </span>
            <Link
              href={customizeHref}
              className="rounded-full bg-[#b4453a] px-4 py-1.5 text-xs sm:text-sm font-semibold text-white hover:opacity-95"
            >
              Use this theme →
            </Link>
            <Link
              href="/themes"
              className="rounded-full border border-white/25 px-3.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10"
            >
              All Themes
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
