-- Seed launch plan (₹199) and the 11 themes across 4 occasions

INSERT INTO plans (slug, name, price, original_price, features, active)
VALUES (
  'launch-199',
  'Launch Offer — All Themes & Unlimited Share Links',
  199,
  999,
  '{"themes":"all","shareLinks":"unlimited","rsvp":true,"upiGifts":true,"wishes":true}'::jsonb,
  true
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  price = EXCLUDED.price,
  original_price = EXCLUDED.original_price,
  features = EXCLUDED.features,
  active = EXCLUDED.active;

INSERT INTO themes (slug, occasion, name, config, active, sort_order)
VALUES
  ('royal',      'wedding',      'Royal',            '{"desc":"Maroon & gold · Cinzel + Great Vibes","frame":true,"divider":"❖"}'::jsonb, true, 1),
  ('floral',     'wedding',      'Floral Pastel',    '{"desc":"Blush & sage · Playfair + Poppins"}'::jsonb, true, 2),
  ('minimal',    'wedding',      'Minimal Modern',   '{"desc":"Ivory & black · Playfair + Inter","h2":true,"left":true}'::jsonb, true, 3),
  ('confetti',   'birthday',     'Confetti Pop',     '{"desc":"Bright & playful · Fredoka · kids","heroDivider":"🎈 🎁 🎈"}'::jsonb, true, 4),
  ('balloon',    'birthday',     'Balloon Pastel',   '{"desc":"Soft & dreamy · Pacifico + Quicksand · baby","heroDivider":"☁ ☁ ☁"}'::jsonb, true, 5),
  ('midnight',   'birthday',     'Midnight Gold',    '{"desc":"Black & gold · Bebas Neue · milestone","heroDivider":"— ✦ —"}'::jsonb, true, 6),
  ('griha',      'housewarming', 'Griha Pravesh',    '{"desc":"Toran & marigold · Yatra One · traditional","frame":true,"divider":"✿"}'::jsonb, true, 7),
  ('modernhome', 'housewarming', 'Modern Home',      '{"desc":"Terracotta & beige · DM Serif","h2":true,"left":true,"heroDivider":""}'::jsonb, true, 8),
  ('botanical',  'housewarming', 'Cozy Botanical',   '{"desc":"Sage & cream · Fraunces + Nunito","heroDivider":"❦"}'::jsonb, true, 9),
  ('festive',    'other',        'Festive Glow',     '{"desc":"Purple-to-orange glow · Outfit · parties & festivals","heroDivider":"• • •"}'::jsonb, true, 10),
  ('classic',    'other',        'Classic Elegance', '{"desc":"Navy & gold · Libre Baskerville · formal & office events","divider":"— ❖ —","heroDivider":"— ❖ —"}'::jsonb, true, 11)
ON CONFLICT (slug) DO UPDATE SET
  occasion = EXCLUDED.occasion,
  name = EXCLUDED.name,
  config = EXCLUDED.config,
  active = EXCLUDED.active,
  sort_order = EXCLUDED.sort_order;
