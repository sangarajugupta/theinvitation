-- Enable Row-Level Security across all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE otp_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE sub_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;

-- Note: service_role bypasses RLS. Public guest invite fetches and guest
-- submissions (RSVP, wishes, visits) also route through server APIs / SSR,
-- while direct client access is strictly scoped below.

-- Plans & Themes: publicly readable when active
DROP POLICY IF EXISTS "plans_public_read" ON plans;
CREATE POLICY "plans_public_read" ON plans
  FOR SELECT USING (active = true);

DROP POLICY IF EXISTS "themes_public_read" ON themes;
CREATE POLICY "themes_public_read" ON themes
  FOR SELECT USING (active = true);

-- Users: host can read/update own profile
DROP POLICY IF EXISTS "users_self_select" ON users;
CREATE POLICY "users_self_select" ON users
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "users_self_update" ON users;
CREATE POLICY "users_self_update" ON users
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Orders: host can read own orders (writes happen server-side via Razorpay)
DROP POLICY IF EXISTS "orders_owner_select" ON orders;
CREATE POLICY "orders_owner_select" ON orders
  FOR SELECT USING (auth.uid() = user_id);

-- Events: owner full access; public read only for published events with active links
DROP POLICY IF EXISTS "events_owner_all" ON events;
CREATE POLICY "events_owner_all" ON events
  FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "events_public_published_select" ON events;
CREATE POLICY "events_public_published_select" ON events
  FOR SELECT USING (
    status = 'published'
    AND EXISTS (
      SELECT 1 FROM share_links sl
      WHERE sl.event_id = events.id AND sl.active = true
    )
  );

-- Sub-events: owner full access; public read for published events
DROP POLICY IF EXISTS "sub_events_owner_all" ON sub_events;
CREATE POLICY "sub_events_owner_all" ON sub_events
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM events e WHERE e.id = sub_events.event_id AND e.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM events e WHERE e.id = sub_events.event_id AND e.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "sub_events_public_select" ON sub_events;
CREATE POLICY "sub_events_public_select" ON sub_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM events e
      JOIN share_links sl ON sl.event_id = e.id
      WHERE e.id = sub_events.event_id
        AND e.status = 'published'
        AND sl.active = true
    )
  );

-- Share links: owner full access; active links on published events readable
DROP POLICY IF EXISTS "share_links_owner_all" ON share_links;
CREATE POLICY "share_links_owner_all" ON share_links
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM events e WHERE e.id = share_links.event_id AND e.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM events e WHERE e.id = share_links.event_id AND e.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "share_links_public_select" ON share_links;
CREATE POLICY "share_links_public_select" ON share_links
  FOR SELECT USING (
    active = true
    AND EXISTS (
      SELECT 1 FROM events e WHERE e.id = share_links.event_id AND e.status = 'published'
    )
  );

-- Media: owner full access; public read for published events
DROP POLICY IF EXISTS "media_owner_all" ON media;
CREATE POLICY "media_owner_all" ON media
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM events e WHERE e.id = media.event_id AND e.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM events e WHERE e.id = media.event_id AND e.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "media_public_select" ON media;
CREATE POLICY "media_public_select" ON media
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM events e
      JOIN share_links sl ON sl.event_id = e.id
      WHERE e.id = media.event_id
        AND e.status = 'published'
        AND sl.active = true
    )
  );

-- RSVPs: owner only (guest inserts go through rate-limited API using service_role)
DROP POLICY IF EXISTS "rsvps_owner_select" ON rsvps;
CREATE POLICY "rsvps_owner_select" ON rsvps
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM share_links sl
      JOIN events e ON e.id = sl.event_id
      WHERE sl.id = rsvps.link_id AND e.owner_id = auth.uid()
    )
  );

-- Wishes: owner can manage; public can read approved wishes on active published links
DROP POLICY IF EXISTS "wishes_owner_all" ON wishes;
CREATE POLICY "wishes_owner_all" ON wishes
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM share_links sl
      JOIN events e ON e.id = sl.event_id
      WHERE sl.id = wishes.link_id AND e.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM share_links sl
      JOIN events e ON e.id = sl.event_id
      WHERE sl.id = wishes.link_id AND e.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "wishes_public_approved_select" ON wishes;
CREATE POLICY "wishes_public_approved_select" ON wishes
  FOR SELECT USING (
    approved = true
    AND EXISTS (
      SELECT 1 FROM share_links sl
      JOIN events e ON e.id = sl.event_id
      WHERE sl.id = wishes.link_id AND sl.active = true AND e.status = 'published'
    )
  );

-- Visits: owner read only
DROP POLICY IF EXISTS "visits_owner_select" ON visits;
CREATE POLICY "visits_owner_select" ON visits
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM share_links sl
      JOIN events e ON e.id = sl.event_id
      WHERE sl.id = visits.link_id AND e.owner_id = auth.uid()
    )
  );

-- Storage bucket for uploaded photos, covers, and UPI QR images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'invite-media',
  'invite-media',
  true,
  5242880,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "invite_media_public_read" ON storage.objects;
CREATE POLICY "invite_media_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'invite-media');
