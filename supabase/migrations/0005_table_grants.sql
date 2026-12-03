-- Grant schema and table privileges for Supabase roles
-- (Required on newer Supabase projects where SQL Editor tables do not auto-grant to service_role/anon/authenticated)

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Service role (used by Next.js server routes & SSR; bypasses RLS)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO service_role;

-- Public / anon reads (strictly filtered by RLS policies in 0002_rls_and_storage.sql)
GRANT SELECT ON
  public.plans,
  public.themes,
  public.events,
  public.sub_events,
  public.share_links,
  public.media,
  public.wishes
TO anon;

-- Authenticated host access (strictly scoped to auth.uid() by RLS policies)
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.users,
  public.events,
  public.sub_events,
  public.share_links,
  public.media,
  public.wishes
TO authenticated;

GRANT SELECT ON
  public.plans,
  public.themes,
  public.orders,
  public.rsvps,
  public.visits
TO authenticated;
