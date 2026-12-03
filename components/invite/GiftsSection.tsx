import type { SectionHeading as SectionHeadingType } from "@/lib/types";
import type { ThemeConfig } from "@/themes/registry";
import { SectionHeading } from "@/components/invite/SectionHeading";

interface GiftsSectionProps {
  giftText: string;
  upiId?: string;
  upiQrUrl?: string;
  heading: SectionHeadingType;
  theme: ThemeConfig;
}

export function GiftsSection({
  giftText,
  upiId,
  upiQrUrl,
  heading,
  theme,
}: GiftsSectionProps) {
  if (!upiId && !upiQrUrl && !giftText) return null;

  return (
    <section>
      <SectionHeading heading={heading} theme={theme} />
      {giftText && <p className="gift-text">{giftText}</p>}
      {upiQrUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={upiQrUrl}
          alt={upiId ? `UPI QR code for ${upiId}` : "UPI QR code"}
          className="qr-img"
          loading="lazy"
        />
      ) : (
        <div className="qr" aria-label="UPI QR code" />
      )}
      {upiId && <p style={{ fontSize: "13px" }}>{upiId}</p>}
    </section>
  );
}
