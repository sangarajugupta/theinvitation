"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";

export function AdminLoginForm({ showDevHint }: { showDevHint: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, totpCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fffaf5] text-[#1d1b1a]">
      <SiteHeader
        rightSlot={
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#1d1b1a] text-white">
            Admin
          </span>
        }
      />

      <main className="px-6">
        <form
          onSubmit={handleSubmit}
          className="max-w-[420px] mx-auto my-14 bg-white border border-[#eee4da] rounded-[28px] p-9 shadow-[0_20px_50px_rgba(0,0,0,0.06)]"
        >
          <div className="text-center">
            <div className="text-4xl">🛡️</div>
            <h1
              className="text-[28px] font-semibold mt-2 mb-1"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Admin Sign In
            </h1>
            <p className="text-xs text-[#6b6560]">
              Email, password, and 6-digit 2FA authenticator code required.
            </p>
          </div>

          {showDevHint && (
            <div className="mt-4 rounded-xl bg-[#fff4ef] border border-[#f5c7b8] px-3 py-2 text-xs text-[#8b2c22]">
              Dev mode (ADMIN_* env vars not set):{" "}
              <code>admin@theinvitation.in</code> / <code>admin123</code> /{" "}
              <code>000000</code>
            </div>
          )}

          <div className="space-y-3.5 mt-6">
            <div>
              <label className="block text-xs font-semibold text-[#6b6560] mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@theinvitation.in"
                className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6b6560] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm bg-[#fffdfb]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6b6560] mb-1">
                2FA Code (Authenticator)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) =>
                  setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="6-digit code"
                className="w-full px-3.5 py-2.5 border border-[#eee4da] rounded-xl text-sm font-mono tracking-widest bg-[#fffdfb]"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#b3261e] mt-3 font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 py-3.5 rounded-full bg-[#1d1b1a] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in to Admin"}
          </button>
        </form>
      </main>
    </div>
  );
}
