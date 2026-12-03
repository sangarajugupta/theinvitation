import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

interface LegalLayoutProps {
  title: string;
  updatedAt: string;
  children: React.ReactNode;
}

export function LegalLayout({ title, updatedAt, children }: LegalLayoutProps) {
  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader
        rightSlot={
          <Link
            href="/"
            className="text-sm text-[#6b6560] hover:text-[#1d1b1a]"
          >
            ← Back to home
          </Link>
        }
      />

      <main className="max-w-[760px] mx-auto px-6 py-12">
        <div className="bg-white border border-[#eee4da] rounded-3xl p-8 sm:p-10">
          <h1
            className="text-3xl sm:text-4xl font-semibold mb-2"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            {title}
          </h1>
          <p className="text-xs text-[#6b6560] mb-8">
            Last updated: {updatedAt}
          </p>
          <div className="space-y-6 text-sm leading-relaxed text-[#3b3734]">
            {children}
          </div>
        </div>
      </main>

      <footer className="py-8 text-center text-xs text-[#6b6560] flex flex-wrap gap-4 justify-center">
        <Link href="/privacy" className="hover:underline">
          Privacy Policy
        </Link>
        <Link href="/terms" className="hover:underline">
          Terms &amp; Conditions
        </Link>
        <Link href="/refund-policy" className="hover:underline">
          Refund Policy
        </Link>
        <Link href="/contact" className="hover:underline">
          Contact Us
        </Link>
      </footer>
    </div>
  );
}
