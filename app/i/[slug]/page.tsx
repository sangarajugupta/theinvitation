import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { InviteView } from "@/components/invite/InviteView";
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

  return (
    <main className="min-h-screen">
      <InviteView data={invite} />
    </main>
  );
}
