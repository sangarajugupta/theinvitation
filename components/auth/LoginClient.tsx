"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import {
  createBrowserSupabaseClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase-browser";
import type { AuthUserSummary } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuthUser, setAuthUser } from "@/store/slices/authSlice";
import { startNavigation, stopNavigation } from "@/store/slices/uiSlice";

function formatProviderName(provider: string | null): string {
  if (provider === "google") return "Google";
  if (provider === "apple") return "Apple";
  if (provider === "dev") return "Local Preview";
  return "Social Login";
}

function LoginCard({
  user,
  onSignedOut,
}: {
  user: AuthUserSummary | null;
  onSignedOut: () => void;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const occasion = searchParams.get("occasion") || "";
  const theme = searchParams.get("theme") || "";
  const callbackError = searchParams.get("error");

  const [loadingProvider, setLoadingProvider] = useState<
    "google" | "apple" | null
  >(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(callbackError);

  const supabaseConfigured = isBrowserSupabaseConfigured();

  const studioDestination = () => {
    const qs = new URLSearchParams();
    if (occasion) qs.set("occasion", occasion);
    if (theme) qs.set("theme", theme);
    const query = qs.toString();
    return query ? `/studio?${query}` : "/studio";
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setError(null);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      dispatch(clearAuthUser());
      onSignedOut();
      router.refresh();
    } catch {
      setError("Could not sign out right now.");
    } finally {
      setSigningOut(false);
    }
  };

  const handleSocialLogin = async (provider: "google" | "apple") => {
    setLoadingProvider(provider);
    setError(null);
    dispatch(startNavigation());

    try {
      if (supabaseConfigured) {
        const supabase = createBrowserSupabaseClient();
        if (!supabase) {
          setError("Supabase client could not be initialized.");
          setLoadingProvider(null);
          dispatch(stopNavigation());
          return;
        }
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          studioDestination()
        )}`;
        const { error: oauthErr } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo },
        });
        if (oauthErr) {
          setError(oauthErr.message);
          setLoadingProvider(null);
          dispatch(stopNavigation());
        }
        return;
      }

      // Dev preview fallback when Supabase env vars are not configured yet
      const res = await fetch("/api/auth/dev-social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        setLoadingProvider(null);
        dispatch(stopNavigation());
        return;
      }

      router.push(studioDestination());
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoadingProvider(null);
      dispatch(stopNavigation());
    }
  };

  if (user) {
    const displayName =
      user.name?.trim() || user.email?.split("@")[0] || "Signed-in Host";
    const initial = displayName.charAt(0).toUpperCase() || "H";

    return (
      <div className="mx-auto my-14 max-w-[440px] rounded-[28px] border border-[#eee4da] bg-white p-9 text-center shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#eaf7ee] px-3 py-1 text-xs font-semibold text-[#1f7a3d]">
          <span className="h-2 w-2 rounded-full bg-[#1f7a3d]" />
          Already signed in · {formatProviderName(user.provider)}
        </div>

        <div className="mt-5 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#fbe9e2] bg-[#b4453a] text-2xl font-semibold text-white">
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              initial
            )}
          </div>
        </div>

        <h1 className="mt-4 mb-1 font-serif text-[28px] font-semibold text-[#1d1b1a]">
          Welcome back
        </h1>
        {user.email && (
          <p className="break-all text-sm text-[#6b6560]">{user.email}</p>
        )}

        <div className="mt-6 space-y-2.5">
          <Link
            href="/account"
            className="flex w-full items-center justify-center rounded-full bg-[#b4453a] px-5 py-3.5 text-[15px] font-semibold text-white hover:opacity-95"
          >
            Go to My Account →
          </Link>
          <Link
            href={studioDestination()}
            className="flex w-full items-center justify-center rounded-full border border-[#ddd3c8] bg-[#fffaf5] px-5 py-3.5 text-[15px] font-semibold text-[#1d1b1a] hover:bg-[#fff4ef]"
          >
            {occasion || theme
              ? "Continue to Invite Editor with Selected Theme"
              : "Create or Edit Invite"}
          </Link>
        </div>

        <div className="mt-5 border-t border-[#eee4da] pt-5">
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="cursor-pointer text-sm font-medium text-[#b4453a] hover:underline disabled:opacity-60"
          >
            {signingOut
              ? "Signing out…"
              : "Not you? Sign out & switch account"}
          </button>
        </div>

        {error && (
          <p className="mt-4 text-xs font-medium text-[#b3261e]">{error}</p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto my-14 max-w-[420px] rounded-[28px] border border-[#eee4da] bg-white p-9 text-center shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#f5efe8] px-3 py-1 text-xs font-semibold text-[#6b6560]">
        <span className="h-2 w-2 rounded-full bg-[#b5aba0]" />
        Not signed in
      </div>

      <div className="text-[40px]">💌</div>
      <h1 className="mt-2 mb-2 font-serif text-[30px] font-semibold text-[#1d1b1a]">
        Sign in to continue
      </h1>
      <p className="text-sm leading-relaxed text-[#6b6560]">
        One-tap social login powered by Supabase. Access your saved drafts,
        purchased invites, and live RSVP updates anytime.
      </p>

      {!supabaseConfigured && (
        <div className="mt-4 rounded-xl border border-[#f5c7b8] bg-[#fff4ef] px-3 py-2 text-xs text-[#8b2c22]">
          Dev preview mode: Supabase env vars aren&apos;t set yet, so clicking
          either button signs in locally for testing.
        </div>
      )}

      <div className="mt-6 space-y-3">
        <button
          type="button"
          disabled={loadingProvider !== null}
          onClick={() => void handleSocialLogin("google")}
          className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-[#ddd3c8] bg-white px-5 py-3.5 text-[15px] font-semibold text-[#1d1b1a] hover:bg-[#fffaf5] disabled:opacity-60"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          {loadingProvider === "google"
            ? "Connecting to Google…"
            : "Continue with Google"}
        </button>

        <button
          type="button"
          disabled={loadingProvider !== null}
          onClick={() => void handleSocialLogin("apple")}
          className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#1d1b1a] px-5 py-3.5 text-[15px] font-semibold text-white hover:opacity-95 disabled:opacity-60"
        >
          <svg
            className="h-5 w-5 fill-current"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
          </svg>
          {loadingProvider === "apple"
            ? "Connecting to Apple…"
            : "Continue with Apple"}
        </button>
      </div>

      {error && (
        <p className="mt-4 text-xs font-medium text-[#b3261e]">{error}</p>
      )}

      <p className="mt-5 text-xs text-[#6b6560]">
        Guests never sign in — they just open the link you share on WhatsApp.
      </p>
    </div>
  );
}

export function LoginClient({
  initialUser,
}: {
  initialUser: AuthUserSummary | null;
}) {
  const dispatch = useAppDispatch();
  const reduxUser = useAppSelector((state) => state.auth.user);
  const initialized = useAppSelector((state) => state.auth.initialized);

  useEffect(() => {
    dispatch(setAuthUser(initialUser));
  }, [dispatch, initialUser]);

  const currentUser = initialized ? reduxUser : initialUser;

  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader showMarketingLinks user={currentUser} />
      <main className="px-6">
        <Suspense
          fallback={
            <div className="mx-auto my-14 max-w-[420px] rounded-[28px] border border-[#eee4da] bg-white p-9 text-center">
              Loading account status…
            </div>
          }
        >
          <LoginCard
            user={currentUser}
            onSignedOut={() => dispatch(clearAuthUser())}
          />
        </Suspense>
      </main>
    </div>
  );
}
