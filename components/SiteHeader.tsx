import Link from "next/link";

interface SiteHeaderProps {
  showMarketingLinks?: boolean;
  rightSlot?: React.ReactNode;
}

export function SiteHeader({
  showMarketingLinks = false,
  rightSlot,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#eee4da] bg-[#fffaf5]/90 backdrop-blur-md">
      <div className="max-w-[1120px] mx-auto px-6 h-[68px] flex items-center justify-between">
        <Link
          href="/"
          className="text-[24px] font-semibold tracking-tight text-[#1d1b1a] no-underline"
          style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
        >
          the<span className="text-[#b4453a] italic">Invitation</span>
        </Link>

        {showMarketingLinks ? (
          <nav className="hidden md:flex items-center gap-6 text-sm text-[#6b6560]">
            <a href="#how" className="hover:text-[#1d1b1a]">
              How it works
            </a>
            <a href="#themes" className="hover:text-[#1d1b1a]">
              Themes
            </a>
            <a href="#features" className="hover:text-[#1d1b1a]">
              Features
            </a>
            <a href="#pricing" className="hover:text-[#1d1b1a]">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#1d1b1a]">
              FAQ
            </a>
            <Link
              href="/login"
              className="inline-flex items-center px-4 py-2.5 rounded-full bg-[#b4453a] text-white font-semibold text-sm hover:opacity-95"
            >
              Create invite
            </Link>
          </nav>
        ) : (
          rightSlot ?? null
        )}
      </div>
    </header>
  );
}
