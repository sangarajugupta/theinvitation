import type { Metadata } from "next";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Contact Us — theInvitation",
};

export default function ContactPage() {
  const supportEmail =
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@theinvitation.in";
  const supportWhatsapp =
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "+91 90000 00000";
  const businessName =
    process.env.NEXT_PUBLIC_BUSINESS_NAME || "theInvitation";
  const businessAddress =
    process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Hyderabad, Telangana, India";

  return (
    <LegalLayout title="Contact Us" updatedAt="December 2026">
      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          Customer Support
        </h2>
        <p>
          Need help customizing your invite, verifying a payment, or requesting
          a refund? Reach out to us and we typically reply within a few hours
          (10:00 AM – 8:00 PM IST).
        </p>
      </section>

      <section className="rounded-2xl bg-[#fffaf5] border border-[#eee4da] p-5 space-y-2">
        <p>
          <strong>Business Name:</strong> {businessName}
        </p>
        <p>
          <strong>Support Email:</strong>{" "}
          <a href={`mailto:${supportEmail}`} className="underline text-[#b4453a]">
            {supportEmail}
          </a>
        </p>
        <p>
          <strong>WhatsApp Support:</strong> {supportWhatsapp}
        </p>
        <p>
          <strong>Operating Address:</strong> {businessAddress}
        </p>
      </section>
    </LegalLayout>
  );
}
