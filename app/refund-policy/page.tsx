import type { Metadata } from "next";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy — theInvitation",
};

export default function RefundPolicyPage() {
  return (
    <LegalLayout
      title="Refund & Cancellation Policy"
      updatedAt="December 2026"
    >
      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          1. One-Time Digital Publishing Fee
        </h2>
        <p>
          You can design and preview your entire invitation for free in the
          studio before paying ₹199 to publish your live invite links.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          2. Eligibility for Refunds
        </h2>
        <p>
          If you experience a duplicate payment, a technical failure where your
          invite did not publish after payment, or request cancellation within
          48 hours of purchase before sharing your invite links with guests, we
          will issue a full refund.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          3. Processing Timeline
        </h2>
        <p>
          Approved refunds are initiated back to your original payment method
          via Razorpay within 2 business days and typically settle in 5–7
          business days depending on your bank or UPI provider.
        </p>
      </section>

      <section>
        <h2 className="font-semibold text-base text-[#1d1b1a] mb-1.5">
          4. How to Request a Refund
        </h2>
        <p>
          Contact us via the Contact Us page with your registered WhatsApp
          number and Razorpay order or payment ID.
        </p>
      </section>
    </LegalLayout>
  );
}
