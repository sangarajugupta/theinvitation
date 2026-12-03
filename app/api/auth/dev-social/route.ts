import crypto from "crypto";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, signDevSessionToken } from "@/lib/auth";
import { getDevStore } from "@/lib/dev-store";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" || isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Use Supabase Social OAuth in this environment." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const provider = body.provider === "apple" ? "apple" : "google";
  const email =
    provider === "apple"
      ? "host@icloud.example.com"
      : "host@gmail.example.com";
  const name = provider === "apple" ? "Apple Host" : "Google Host";
  const nowIso = new Date().toISOString();

  const store = getDevStore();
  let user = store.users.get(email);
  if (!user) {
    user = {
      id: crypto.randomUUID(),
      whatsappNumber: "",
      email,
      name,
      createdAt: nowIso,
      lastLoginAt: nowIso,
    };
    store.users.set(email, user);
  } else {
    user.lastLoginAt = nowIso;
  }

  const token = signDevSessionToken({
    id: user.id,
    email,
    name,
    provider,
  });

  const res = NextResponse.json({
    ok: true,
    user: { id: user.id, email, name, avatarUrl: null, provider },
  });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return res;
}
