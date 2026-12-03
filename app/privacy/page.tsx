import type { Metadata } from "next";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Privacy Policy — theInvitation",
};

export default function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy" updatedAt="December 2026">
      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          1. Information We Collect
        </h2>
        <p>
          For event hosts, we collect your email, display name, and optional
          avatar via Google or Apple sign-in (powered by Supabase Auth), along
          with event details, schedule items, photos, YouTube links, and UPI
          details you choose to add in the studio.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          2. Guest Privacy &amp; Search Indexing
        </h2>
        <p>
          Public invite pages are marked with <code>noindex</code> so search
          engines do not index them. Guests do not create accounts. Guest RSVPs
          and wishes are visible only to the event host (approved wishes may
          appear on the invite wall). Visitor IP addresses are stored only as
          cryptographic hashes for aggregate analytics and abuse prevention.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          3. Payments &amp; UPI Gifts
        </h2>
        <p>
          Platform publishing payments (₹199) are processed securely by
          Razorpay. We do not store your card or UPI PIN details. Guest cash
          gifts sent via UPI QR go directly to the host&apos;s UPI account —
          theInvitation never holds guest gift funds.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          4. Data Retention &amp; Deletion
        </h2>
        <p>
          You can edit or remove your event content anytime from the studio. To
          request full account or event deletion, reach out via our Contact Us
          page from your registered email address.
        </p>
      </section>
    </LegalLayout>
  );
}
