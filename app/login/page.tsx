"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  createBrowserSupabaseClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase-browser";
import { SiteHeader } from "@/components/SiteHeader";

function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const occasion = searchParams.get("occasion") || "";
  const theme = searchParams.get("theme") || "";
  const callbackError = searchParams.get("error");

  const [loadingProvider, setLoadingProvider] = useState<
    "google" | "apple" | null
  >(null);
  const [error, setError] = useState<string | null>(callbackError);

  const supabaseConfigured = isBrowserSupabaseConfigured();

  const studioDestination = () => {
    const qs = new URLSearchParams();
    if (occasion) qs.set("occasion", occasion);
    if (theme) qs.set("theme", theme);
    const query = qs.toString();
    return query ? `/studio?${query}` : "/studio";
  };

  const handleSocialLogin = async (provider: "google" | "apple") => {
    setLoadingProvider(provider);
    setError(null);

    try {
      if (supabaseConfigured) {
        const supabase = createBrowserSupabaseClient();
        if (!supabase) {
          setError("Supabase client could not be initialized.");
          setLoadingProvider(null);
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
        return;
      }

      router.push(studioDestination());
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoadingProvider(null);
    }
  };

  return (
    <div className="max-w-[420px] mx-auto my-16 bg-white border border-[#eee4da] rounded-[28px] p-9 text-center shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
      <div className="text-[40px]">💌</div>
      <h1
        className="text-[30px] font-semibold mt-3 mb-2 text-[#1d1b1a]"
        style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
      >
        Sign in to continue
      </h1>
      <p className="text-sm text-[#6b6560] leading-relaxed">
        One-tap social login powered by Supabase. New here? This creates your
        studio account automatically.
      </p>

      {!supabaseConfigured && (
        <div className="mt-4 rounded-xl bg-[#fff4ef] border border-[#f5c7b8] px-3 py-2 text-xs text-[#8b2c22]">
          Dev preview mode: Supabase env vars aren&apos;t set yet, so clicking
          either button signs in locally for testing.
        </div>
      )}

      <div className="space-y-3 mt-6">
        <button
          type="button"
          disabled={loadingProvider !== null}
          onClick={() => void handleSocialLogin("google")}
          className="w-full py-3.5 px-5 rounded-full bg-white border border-[#ddd3c8] text-[#1d1b1a] font-semibold text-[15px] flex items-center justify-center gap-3 hover:bg-[#fffaf5] cursor-pointer disabled:opacity-60"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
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
          className="w-full py-3.5 px-5 rounded-full bg-[#1d1b1a] text-white font-semibold text-[15px] flex items-center justify-center gap-3 hover:opacity-95 cursor-pointer disabled:opacity-60"
        >
          <svg
            className="w-5 h-5 fill-current"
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
        <p className="text-xs text-[#b3261e] mt-4 font-medium">{error}</p>
      )}

      <p className="text-xs text-[#6b6560] mt-5">
        Guests never sign in — they just open the link you share on WhatsApp.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader
        rightSlot={
          <Link
            href="/themes"
            className="text-sm text-[#6b6560] hover:text-[#1d1b1a]"
          >
            Browse all 11 themes
          </Link>
        }
      />
      <main className="px-6">
        <Suspense
          fallback={
            <div className="max-w-[420px] mx-auto my-16 bg-white border border-[#eee4da] rounded-[28px] p-9 text-center">
              Loading sign-in…
            </div>
          }
        >
          <LoginCard />
        </Suspense>
      </main>
    </div>
  );
}
