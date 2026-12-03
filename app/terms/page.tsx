import type { Metadata } from "next";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Terms & Conditions — theInvitation",
};

export default function TermsPage() {
  return (
    <LegalLayout title="Terms & Conditions" updatedAt="December 2026">
      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          1. Service Overview
        </h2>
        <p>
          theInvitation provides mobile-first digital invitation websites for
          personal and organizational events (weddings, birthdays,
          housewarmings, and other celebrations).
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          2. Pricing &amp; Publishing
        </h2>
        <p>
          Publishing an event costs a one-time fee of ₹199 (launch offer),
          which includes access to all 11 themes and unlimited share links for
          that event. Drafts can be previewed in the studio before payment.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          3. User Content &amp; Acceptable Use
        </h2>
        <p>
          Hosts are responsible for the accuracy and rights to all photos,
          videos, venue details, and UPI IDs/QRs uploaded to their invites. Do
          not upload unlawful, infringing, or misleading content.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          4. Direct UPI Gifts Disclaimer
        </h2>
        <p>
          Guest gifts sent via the UPI QR section are peer-to-peer transfers
          directly between the guest and the host. theInvitation is not a party
          to gift transactions and never holds or routes gift money.
        </p>
      </section>
    </LegalLayout>
  );
}
