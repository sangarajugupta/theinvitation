import crypto from "crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const SESSION_COOKIE_NAME = "ti_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface SessionUser {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  provider: string | null;
}

interface DevSessionPayload {
  sub: string;
  email: string | null;
  name: string | null;
  provider: string | null;
  iat: number;
  exp: number;
}

function getAuthSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set (at least 16 chars) in production.");
  }
  return "dev-only-insecure-secret-change-me";
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64").toString("utf8");
}

export function signDevSessionToken(user: {
  id: string;
  email: string | null;
  name: string | null;
  provider: string | null;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      provider: user.provider,
      iat: now,
      exp: now + SESSION_TTL_SECONDS,
    } satisfies DevSessionPayload)
  );
  const sig = base64UrlEncode(
    crypto
      .createHmac("sha256", getAuthSecret())
      .update(`${header}.${payload}`)
      .digest()
  );
  return `${header}.${payload}.${sig}`;
}

export function verifyDevSessionToken(token: string): DevSessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const expectedSig = base64UrlEncode(
      crypto
        .createHmac("sha256", getAuthSecret())
        .update(`${header}.${payload}`)
        .digest()
    );
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    const decoded = JSON.parse(base64UrlDecode(payload)) as DevSessionPayload;
    if (!decoded.sub || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const meta = user.user_metadata || {};
    return {
      id: user.id,
      email: user.email ?? null,
      name:
        (meta.full_name as string | undefined) ??
        (meta.name as string | undefined) ??
        user.email?.split("@")[0] ??
        null,
      avatarUrl: (meta.avatar_url as string | undefined) ?? null,
      provider: (user.app_metadata?.provider as string | undefined) ?? null,
    };
  }

  // Local dev preview fallback when Supabase env vars are not set yet
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifyDevSessionToken(token);
  if (!payload) return null;

  return {
    id: payload.sub,
    email: payload.email,
    name: payload.name,
    avatarUrl: null,
    provider: payload.provider,
  };
}
