import { ImageResponse } from "next/og";
import { getInviteBySlug } from "@/lib/invite-loader";
import { getThemeBySlug } from "@/themes/registry";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function InviteOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const invite = await getInviteBySlug(slug);

  if (!invite) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#fffaf5",
            color: "#1d1b1a",
            fontFamily: "serif",
          }}
        >
          <div style={{ fontSize: 56, fontWeight: 700 }}>theInvitation</div>
          <div style={{ fontSize: 26, color: "#6b6560", marginTop: 14 }}>
            Your invitation, now a website.
          </div>
        </div>
      ),
      size
    );
  }

  const theme = getThemeBySlug(invite.themeSlug);
  const [bg, c1, c2] = theme.swatchColors;
  const isDarkBg =
    bg === "#5a0f1c" ||
    bg === "#0d0d12" ||
    bg === "#1c0f33" ||
    bg === "#1e2a4a";
  const accent = isDarkBg ? c1 : c1;
  const text = isDarkBg ? c2 : "#1d1b1a";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: bg,
          color: text,
          padding: "48px 64px",
          fontFamily: "serif",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 28,
            border: `2px solid ${accent}`,
            borderRadius: 28,
            display: "flex",
          }}
        />
        <div
          style={{
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: accent,
            marginBottom: 18,
          }}
        >
          {invite.small}
        </div>
        <div
          style={{
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1.1,
            textAlign: "center",
          }}
        >
          {invite.n1} {invite.amp} {invite.n2}
        </div>
        <div
          style={{
            fontSize: 28,
            letterSpacing: 3,
            marginTop: 28,
            color: accent,
          }}
        >
          {[invite.date, invite.city].filter(Boolean).join("  ·  ")}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 46,
            fontSize: 18,
            opacity: 0.75,
          }}
        >
          Open invite · Made with ♥ theInvitation
        </div>
      </div>
    ),
    size
  );
}
