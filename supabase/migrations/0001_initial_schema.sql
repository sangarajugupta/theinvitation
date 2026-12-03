-- theInvitation initial schema
-- Covers users, WhatsApp OTPs, plans, orders, themes, events, sub_events,
-- share_links, RSVPs, wishes, visits, and media.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users (WhatsApp-only host accounts)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp_number text NOT NULL UNIQUE,
  name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

-- 2. OTP codes (stored hashed, 5-minute TTL, rate-limited)
CREATE TABLE IF NOT EXISTS otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp_number text NOT NULL,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  consumed_at timestamptz,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_otp_codes_number_created
  ON otp_codes (whatsapp_number, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_codes_ip_created
  ON otp_codes (ip, created_at DESC);

-- 3. Plans (₹199 launch offer)
CREATE TABLE IF NOT EXISTS plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  price integer NOT NULL CHECK (price >= 0),
  original_price integer,
  features jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Themes (11 built-in themes across 4 occasions)
CREATE TABLE IF NOT EXISTS themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  occasion text NOT NULL CHECK (occasion IN ('wedding', 'birthday', 'housewarming', 'other')),
  name text NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_themes_occasion_sort
  ON themes (occasion, sort_order);

-- 5. Events (generic model across all occasions)
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('wedding', 'birthday', 'housewarming', 'other')),
  line1 text NOT NULL,
  line2 text NOT NULL,
  small_text text,
  amp_text text,
  date_display text,
  event_date timestamptz,
  city text,
  upi_id text,
  upi_qr_url text,
  gift_text text,
  video_url text,
  default_theme_id uuid REFERENCES themes(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_owner_id ON events (owner_id);

-- 6. Orders (Razorpay ₹199 checkout)
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES plans(id) ON DELETE RESTRICT,
  amount integer NOT NULL CHECK (amount >= 0),
  razorpay_order_id text UNIQUE,
  razorpay_payment_id text,
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed', 'refunded')),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_event_id ON orders (event_id);

-- 7. Sub-events (functions / schedule items)
CREATE TABLE IF NOT EXISTS sub_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name text NOT NULL,
  starts_at text NOT NULL,
  venue_name text NOT NULL,
  address text,
  maps_query text NOT NULL,
  note text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sub_events_event_sort
  ON sub_events (event_id, sort_order);

-- 8. Share links (one event -> many share links with unguessable 10+ char slugs)
CREATE TABLE IF NOT EXISTS share_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE CHECK (char_length(slug) >= 10),
  label text NOT NULL DEFAULT 'Default',
  theme_id uuid REFERENCES themes(id) ON DELETE SET NULL,
  sub_event_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  sections jsonb NOT NULL DEFAULT '{"countdown":true,"photos":true,"video":true,"events":true,"rsvp":true,"gifts":true,"wishes":true}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_share_links_event_id ON share_links (event_id);

-- 9. RSVPs (submitted by guests via share links)
CREATE TABLE IF NOT EXISTS rsvps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id uuid NOT NULL REFERENCES share_links(id) ON DELETE CASCADE,
  guest_name text NOT NULL,
  phone text,
  status text NOT NULL CHECK (status IN ('yes', 'maybe', 'no')),
  headcount integer NOT NULL DEFAULT 1 CHECK (headcount >= 1 AND headcount <= 50),
  sub_event_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rsvps_link_id ON rsvps (link_id, created_at DESC);

-- 10. Wishes (guestbook notes)
CREATE TABLE IF NOT EXISTS wishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id uuid NOT NULL REFERENCES share_links(id) ON DELETE CASCADE,
  name text NOT NULL,
  message text NOT NULL,
  approved boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wishes_link_approved
  ON wishes (link_id, approved, created_at DESC);

-- 11. Visits (privacy-preserving analytics with hashed IPs)
CREATE TABLE IF NOT EXISTS visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id uuid NOT NULL REFERENCES share_links(id) ON DELETE CASCADE,
  ip_hash text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_visits_link_created
  ON visits (link_id, created_at DESC);

-- 12. Media (photos, QR image, cover)
CREATE TABLE IF NOT EXISTS media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('photo', 'qr', 'cover')),
  url text NOT NULL,
  size integer,
  caption text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_event_sort
  ON media (event_id, kind, sort_order);

-- Keep events.updated_at fresh on updates
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_events_updated_at ON events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
