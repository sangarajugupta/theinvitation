import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase";
import { createServerSupabaseClient } from "@/lib/supabase-server";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/studio";
  }
  return raw;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextPath = sanitizeNextPath(url.searchParams.get("next"));
  const errorDesc = url.searchParams.get("error_description");

  if (errorDesc) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(errorDesc)}`, url.origin)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=Missing+OAuth+code", url.origin)
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      new URL("/login?error=Supabase+is+not+configured", url.origin)
    );
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(error?.message || "Social login failed")}`,
        url.origin
      )
    );
  }

  // Ensure matching public.users row exists (in addition to DB trigger)
  const admin = createServiceSupabaseClient();
  if (admin) {
    const meta = data.user.user_metadata || {};
    await admin.from("users").upsert(
      {
        id: data.user.id,
        email: data.user.email ?? null,
        name:
          (meta.full_name as string | undefined) ??
          (meta.name as string | undefined) ??
          data.user.email?.split("@")[0] ??
          null,
        avatar_url: (meta.avatar_url as string | undefined) ?? null,
        auth_provider:
          (data.user.app_metadata?.provider as string | undefined) ?? null,
        last_login_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
  }

  return NextResponse.redirect(new URL(nextPath, url.origin));
}
