"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { AuthUserSummary, OccasionType } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuthUser, setAuthUser } from "@/store/slices/authSlice";

interface SiteHeaderProps {
  showMarketingLinks?: boolean;
  user?: AuthUserSummary | null;
  isLoggedIn?: boolean;
  activeOccasion?: OccasionType;
  onSelectOccasion?: (occasion: OccasionType) => void;
  rightSlot?: React.ReactNode;
}

const NAV_OCCASIONS: Array<{ type: OccasionType; label: string; emoji: string }> = [
  { type: "wedding", label: "Wedding", emoji: "💍" },
  { type: "birthday", label: "Birthday", emoji: "🎂" },
  { type: "housewarming", label: "Housewarming", emoji: "🏡" },
  { type: "other", label: "Any Event", emoji: "🎊" },
];

function formatProvider(provider: string | null | undefined): string {
  if (!provider) return "Active session";
  if (provider === "google") return "Signed in with Google";
  if (provider === "apple") return "Signed in with Apple";
  if (provider === "dev") return "Dev preview session";
  return `Signed in via ${provider}`;
}

function UserIconSvg() {
  return (
    <svg
      className="h-4 w-4 text-[#1d1b1a]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 21a8 8 0 0 0-16 0" />
      <circle cx="12" cy="8" r="4" />
    </svg>
  );
}

function SignInIconSvg() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  );
}

function HeaderCategoryProbe({
  onCategory,
}: {
  onCategory: (category: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const category = searchParams.get("category");

  useEffect(() => {
    onCategory(category);
  }, [category, onCategory]);

  return null;
}

function navItemClass(active: boolean): string {
  return active
    ? "rounded-lg border border-[#b4453a] bg-[#fff4ef] px-3 py-1.5 text-sm font-semibold text-[#b4453a] transition"
    : "rounded-lg border border-transparent px-3 py-1.5 text-sm font-medium text-[#6b6560] hover:bg-[#fbe9e2]/50 hover:text-[#1d1b1a] transition";
}

export function SiteHeader({
  showMarketingLinks = true,
  user,
  isLoggedIn,
  activeOccasion,
  onSelectOccasion,
  rightSlot,
}: SiteHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const reduxUser = useAppSelector((state) => state.auth.user);
  const reduxAuthInitialized = useAppSelector((state) => state.auth.initialized);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileEventsOpen, setMobileEventsOpen] = useState(false);
  const [eventsMenuOpen, setEventsMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [activeCategoryParam, setActiveCategoryParam] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (user !== undefined) {
      dispatch(setAuthUser(user));
    }
  }, [dispatch, user]);

  // For static pages (e.g. /privacy, /contact) that don't read cookies server-side
  useEffect(() => {
    if (user !== undefined || reduxAuthInitialized || rightSlot) return;
    let cancelled = false;
    fetch("/api/auth/me", { headers: { "x-ti-silent": "1" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        dispatch(setAuthUser(data?.user ?? null));
      })
      .catch(() => {
        if (!cancelled) dispatch(setAuthUser(null));
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch, user, reduxAuthInitialized, rightSlot]);

  const effectiveUser =
    user !== undefined ? user : reduxAuthInitialized ? reduxUser : null;
  const loggedIn =
    Boolean(effectiveUser) || (Boolean(isLoggedIn) && !reduxAuthInitialized);

  const isHomeActive = pathname === "/";
  const isEventsActive = pathname === "/themes" && Boolean(activeCategoryParam);
  const isAllThemesActive = pathname === "/themes" && !activeCategoryParam;
  const isAccountActive = Boolean(
    pathname?.startsWith("/account") || pathname?.startsWith("/dashboard")
  );
  const isStudioActive = Boolean(pathname?.startsWith("/studio"));
  const isLoginActive = pathname === "/login";

  const handleOccasionClick = (occ: OccasionType) => {
    setEventsMenuOpen(false);
    setMobileMenuOpen(false);
    if (onSelectOccasion) {
      onSelectOccasion(occ);
      const el = document.getElementById("themes");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      dispatch(clearAuthUser());
      setAccountMenuOpen(false);
      setMobileMenuOpen(false);
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const renderAccountMenu = () => (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAccountMenuOpen((v) => !v)}
        aria-label="Account menu"
        aria-expanded={accountMenuOpen}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#e3d7cb] bg-white hover:bg-[#fffaf5] ${
          effectiveUser?.email ? "py-1 pl-1.5 pr-3" : "p-1.5"
        }`}
      >
        <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#eee4da] bg-[#fffaf5]">
          <UserIconSvg />
          <span
            title="Signed in"
            className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#1f7a3d]"
          />
        </span>
        {effectiveUser?.email && (
          <span className="hidden max-w-[165px] truncate text-xs font-medium text-[#1d1b1a] xl:inline">
            {effectiveUser.email}
          </span>
        )}
      </button>

      {accountMenuOpen && (
        <>
          <button
            type="button"
            aria-label="Close account menu"
            onClick={() => setAccountMenuOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-[#eee4da] bg-white p-2 text-left shadow-[0_18px_40px_rgba(0,0,0,0.1)]">
            <div className="border-b border-[#f3eae0] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1f7a3d]">
                <span className="h-2 w-2 rounded-full bg-[#1f7a3d]" />
                {formatProvider(effectiveUser?.provider)}
              </div>
              {effectiveUser?.email && (
                <div className="mt-1 truncate text-xs text-[#6b6560]">
                  {effectiveUser.email}
                </div>
              )}
            </div>

            <div className="space-y-0.5 py-1 text-sm">
              <Link
                href="/account"
                onClick={() => setAccountMenuOpen(false)}
                className="block rounded-xl px-3 py-2 font-medium text-[#1d1b1a] hover:bg-[#fff4ef]"
              >
                Dashboard
              </Link>
              <Link
                href="/account?tab=invites"
                onClick={() => setAccountMenuOpen(false)}
                className="block rounded-xl px-3 py-2 font-medium text-[#1d1b1a] hover:bg-[#fff4ef]"
              >
                My Invitations
              </Link>
              <Link
                href="/account?tab=orders"
                onClick={() => setAccountMenuOpen(false)}
                className="block rounded-xl px-3 py-2 font-medium text-[#1d1b1a] hover:bg-[#fff4ef]"
              >
                Orders &amp; Receipts
              </Link>
              <Link
                href="/account?tab=account"
                onClick={() => setAccountMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-[#6b6560] hover:bg-[#fff4ef] hover:text-[#1d1b1a]"
              >
                Account Details
              </Link>
            </div>

            <div className="border-t border-[#f3eae0] pt-1">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm font-medium text-[#b4453a] hover:bg-[#fff4ef] disabled:opacity-60"
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[#eee4da] bg-[#fffaf5]/95 backdrop-blur-md">
      <Suspense fallback={null}>
        <HeaderCategoryProbe onCategory={setActiveCategoryParam} />
      </Suspense>

      <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between gap-3 px-5 sm:px-6">
        <Link
          href="/"
          className="shrink-0 font-serif text-[24px] font-semibold tracking-tight text-[#1d1b1a] no-underline"
        >
          the<span className="italic text-[#b4453a]">Invitation</span>
        </Link>

        {rightSlot ? (
          rightSlot
        ) : showMarketingLinks ? (
          <>
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 lg:flex"
            >
              <Link href="/" className={navItemClass(isHomeActive)}>
                Home
              </Link>

              <div
                className="relative"
                onMouseEnter={() => setEventsMenuOpen(true)}
                onMouseLeave={() => setEventsMenuOpen(false)}
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={eventsMenuOpen}
                  onClick={() => setEventsMenuOpen((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 ${navItemClass(
                    isEventsActive
                  )} ${
                    eventsMenuOpen && !isEventsActive
                      ? "bg-[#fbe9e2]/50 text-[#b4453a]"
                      : ""
                  }`}
                >
                  <span>Events</span>
                  <svg
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      eventsMenuOpen ? "rotate-180 text-[#b4453a]" : ""
                    }`}
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>

                {eventsMenuOpen && (
                  <div className="absolute left-0 top-full z-50 w-56 pt-2">
                    <div
                      role="menu"
                      className="rounded-t-[2px] rounded-b-2xl border border-[#eee4da] border-t-2 border-t-[#b4453a] bg-white py-2 text-sm shadow-[0_16px_36px_rgba(0,0,0,0.1)]"
                    >
                      {NAV_OCCASIONS.map((item) => {
                        const isSelected =
                          (Boolean(onSelectOccasion) &&
                            activeOccasion === item.type) ||
                          (pathname === "/themes" &&
                            activeCategoryParam === item.type);
                        return onSelectOccasion ? (
                          <button
                            key={item.type}
                            type="button"
                            role="menuitem"
                            onClick={() => handleOccasionClick(item.type)}
                            className={`flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 text-left transition ${
                              isSelected
                                ? "bg-[#fff4ef] font-semibold text-[#b4453a]"
                                : "text-[#1d1b1a] hover:bg-[#fffaf5] hover:text-[#b4453a]"
                            }`}
                          >
                            <span aria-hidden="true">{item.emoji}</span>
                            <span>{item.label}</span>
                          </button>
                        ) : (
                          <Link
                            key={item.type}
                            role="menuitem"
                            href={`/themes?category=${item.type}`}
                            onClick={() => setEventsMenuOpen(false)}
                            className={`flex w-full items-center gap-2.5 px-4 py-2.5 transition ${
                              isSelected
                                ? "bg-[#fff4ef] font-semibold text-[#b4453a]"
                                : "text-[#1d1b1a] hover:bg-[#fffaf5] hover:text-[#b4453a]"
                            }`}
                          >
                            <span aria-hidden="true">{item.emoji}</span>
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                      <div className="my-1 border-t border-[#f3eae0]" />
                      <Link
                        role="menuitem"
                        href="/themes"
                        onClick={() => setEventsMenuOpen(false)}
                        className="block px-4 py-2.5 font-medium text-[#1d1b1a] transition hover:bg-[#fffaf5] hover:text-[#b4453a]"
                      >
                        All Events
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link href="/themes" className={navItemClass(isAllThemesActive)}>
                All Themes
              </Link>

              <a
                href={pathname === "/" ? "#pricing" : "/#pricing"}
                className={navItemClass(false)}
              >
                Pricing
              </a>

              {loggedIn && (
                <Link href="/account" className={navItemClass(isAccountActive)}>
                  My Account
                </Link>
              )}

              <Link href="/studio" className={navItemClass(isStudioActive)}>
                Create Invite →
              </Link>
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              {loggedIn ? (
                renderAccountMenu()
              ) : (
                <Link
                  href="/login"
                  className={`inline-flex items-center gap-1.5 ${navItemClass(
                    isLoginActive
                  )}`}
                >
                  <SignInIconSvg />
                  <span>Sign in</span>
                </Link>
              )}

              <button
                type="button"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="cursor-pointer rounded-xl border border-[#eee4da] bg-white p-2 text-[#1d1b1a] lg:hidden"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                >
                  {mobileMenuOpen ? (
                    <path d="M6 6l12 12M18 6L6 18" />
                  ) : (
                    <path d="M4 7h16M4 12h16M4 17h16" />
                  )}
                </svg>
              </button>
            </div>
          </>
        ) : null}
      </div>

      {!rightSlot && showMarketingLinks && mobileMenuOpen && (
        <div className="space-y-3 border-t border-[#eee4da] bg-[#fffaf5] px-5 py-4 text-sm lg:hidden">
          <div className="flex items-center justify-between rounded-xl border border-[#eee4da] bg-white px-3.5 py-2.5">
            {loggedIn ? (
              <>
                <div className="flex min-w-0 items-center gap-2">
                  <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e3d7cb] bg-[#fffaf5]">
                    <UserIconSvg />
                    <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-[#1f7a3d]" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1f7a3d]">
                      Signed in
                    </div>
                    {effectiveUser?.email && (
                      <div className="truncate text-xs text-[#6b6560]">
                        {effectiveUser.email}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => void handleSignOut()}
                  className="shrink-0 cursor-pointer rounded-full border border-[#eee4da] px-3 py-1.5 text-xs font-medium text-[#6b6560]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <span className="text-xs text-[#6b6560]">
                  Not signed in yet
                </span>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`inline-flex items-center gap-1.5 text-xs ${navItemClass(
                    isLoginActive
                  )}`}
                >
                  <SignInIconSvg />
                  <span>Sign in</span>
                </Link>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className={navItemClass(isHomeActive)}
            >
              Home
            </Link>
            <Link
              href="/themes"
              onClick={() => setMobileMenuOpen(false)}
              className={navItemClass(isAllThemesActive)}
            >
              All Themes
            </Link>
            <a
              href={pathname === "/" ? "#pricing" : "/#pricing"}
              onClick={() => setMobileMenuOpen(false)}
              className={navItemClass(false)}
            >
              Pricing
            </a>
            {loggedIn && (
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className={navItemClass(isAccountActive)}
              >
                My Account
              </Link>
            )}
            <Link
              href="/studio"
              onClick={() => setMobileMenuOpen(false)}
              className={navItemClass(isStudioActive)}
            >
              Create Invite →
            </Link>
          </div>

          <div
            className={`overflow-hidden rounded-xl border bg-white ${
              isEventsActive ? "border-[#b4453a]" : "border-[#eee4da]"
            }`}
          >
            <button
              type="button"
              onClick={() => setMobileEventsOpen((v) => !v)}
              aria-expanded={mobileEventsOpen}
              className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 font-semibold ${
                isEventsActive ? "bg-[#fff4ef] text-[#b4453a]" : "text-[#1d1b1a]"
              }`}
            >
              <span>Events</span>
              <svg
                className={`h-4 w-4 text-[#6b6560] transition-transform ${
                  mobileEventsOpen ? "rotate-180 text-[#b4453a]" : ""
                }`}
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            {mobileEventsOpen && (
              <div className="divide-y divide-[#f3eae0] border-t border-[#eee4da]">
                {NAV_OCCASIONS.map((item) =>
                  onSelectOccasion ? (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handleOccasionClick(item.type)}
                      className="flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left font-medium text-[#1d1b1a] hover:bg-[#fffaf5]"
                    >
                      <span aria-hidden="true">{item.emoji}</span>
                      <span>{item.label}</span>
                    </button>
                  ) : (
                    <Link
                      key={item.type}
                      href={`/themes?category=${item.type}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 font-medium text-[#1d1b1a] hover:bg-[#fffaf5]"
                    >
                      <span aria-hidden="true">{item.emoji}</span>
                      <span>{item.label}</span>
                    </Link>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
