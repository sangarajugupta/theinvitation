# theInvitation

**Your invitation, now a website.** A mobile-first platform where hosts create a **digital invitation as a website** (one link) and share it on WhatsApp. Guests open the link (no app, no sign-up) to see the events, get map directions, browse photos, watch a video, RSVP, leave wishes and send gifts by UPI.

| | |
|---|---|
| **Price** | ₹199 one-time per event (launch offer; shown against ₹999) |
| **Occasions** | 💍 Wedding · 🎂 Birthday · 🏡 Housewarming · 🎊 Any Event |
| **Themes** | 11 (all included in the price) |
| **Host login** | WhatsApp OTP only (no email, password or SMS) |
| **Payments** | UPI through Razorpay |
| **Status** | ✅ Plan · ✅ Theme templates · ✅ Clickable website prototype · ⏳ Real app (next) |

---

## Table of Contents

1. [Quick Start: View the Prototypes](#1-quick-start-view-the-prototypes)
2. [Project Structure](#2-project-structure)
3. [Key Decisions](#3-key-decisions)
4. [Moving to Your Personal Laptop](#4-moving-to-your-personal-laptop)
5. [Weekend Launch Plan (Manual Version)](#5-weekend-launch-plan-manual-version)
6. [Product Features](#6-product-features)
7. [Occasions & Themes](#7-occasions--themes)
8. [System Architecture](#8-system-architecture)
9. [Tech Stack](#9-tech-stack)
10. [Data Model](#10-data-model)
11. [API Design](#11-api-design)
12. [Turning the Prototypes into the Real App](#12-turning-the-prototypes-into-the-real-app)
13. [Development Roadmap](#13-development-roadmap)
14. [Cost Estimates (₹199 pricing)](#14-cost-estimates-199-pricing)
15. [Non-Functional Requirements](#15-non-functional-requirements)
16. [Pre-Launch Checklist](#16-pre-launch-checklist)
17. [Launch & Growth](#17-launch--growth)
18. [Building with AI (Google AI Pro / Gemini)](#18-building-with-ai-google-ai-pro--gemini)
19. [Designing New Themes](#19-designing-new-themes)
20. [Appendix: Reference Product (WedMate)](#20-appendix-reference-product-wedmate)

---

## 1. Quick Start: View the Prototypes

No install or build needed. These are plain HTML files.

| File | What it shows | How to open |
|---|---|---|
| [`site/index.html`](site/index.html) | **Full website prototype**: Home page → WhatsApp login → Studio (editor with live preview) → Dashboard | Double-click, or open in Chrome / Edge |
| [`designs/index.html`](designs/index.html) | **All 11 invite themes**, grouped by occasion, inside phone frames | Double-click, or open in Chrome / Edge |

Some features need the page to come from a local web server instead of a double-clicked file. To start one:

```bash
cd theInvitation
python3 -m http.server 8000
# then open http://localhost:8000/site/   and   http://localhost:8000/designs/
```

**Prototype tips**
- In `site/`, use the **dark bar at the top** to switch screens.
- The **first screen of the home page** shows everything at once: the headline, **4 occasion buttons** ("1 · Choose your occasion"), a **fan of 3 phones** with that occasion's real themes ("2 · Pick a theme"), the **₹199 price** and the main button. Occasions rotate every 5 seconds until the visitor clicks. Clicking a side phone brings it to the centre. "Create my invite" opens the studio with the chosen occasion already selected.
- In the WhatsApp login screen, any 10-digit number and any 6 digits work.
- In the Studio, pick an occasion and a theme, then type names, a date or a city. The phone preview updates as you type.
- In `designs/`, use the tabs (All / Wedding / Birthday / Housewarming / Any Event). Scroll inside each phone.
- `designs/index.html?category=birthday` shows one occasion. `designs/index.html?theme=royal&embed=1` shows a single phone (the website uses this).

**What's placeholder in the prototypes**
- Photos are random images from picsum.photos.
- The YouTube video is a free-to-use sample (Big Buck Bunny).
- The UPI QR is a drawn pattern, not a real QR code.
- The dashboard numbers are sample data.
- Nothing is saved: there's no backend.

---

## 2. Project Structure

**Current (prototype stage)**

```
theInvitation/
├── README.md            ← this file: plan, decisions, roadmap, costs
├── .gitignore
├── designs/
│   └── index.html       ← 11 invite themes (guest-facing page), sample data per occasion
└── site/
    └── index.html       ← website prototype: home, login, studio, dashboard, payment popup
```

**Target (real app, suggested Next.js + Supabase layout)**

```
theInvitation/
├── app/
│   ├── (marketing)/page.tsx           ← home page (from site/ "Home")
│   ├── login/page.tsx                 ← WhatsApp OTP login
│   ├── studio/[eventId]/page.tsx      ← editor + live preview
│   ├── dashboard/[eventId]/page.tsx   ← RSVPs, opens, wishes
│   ├── i/[slug]/page.tsx              ← PUBLIC guest invite (server-rendered)
│   └── api/                           ← otp, checkout, webhooks, uploads
├── components/
│   ├── invite/                        ← shared invite sections (Hero, Countdown, Carousel, Video, Events, RSVP, Gifts, Wishes)
│   └── studio/                        ← editor forms
├── themes/
│   ├── registry.ts                    ← list of themes (from THEMES in designs/)
│   ├── occasions.ts                   ← occasion config (from CATEGORIES / OCCASIONS)
│   └── css/                           ← one stylesheet per theme (royal.css, confetti.css …)
├── lib/                               ← supabase client, razorpay, whatsapp, auth
├── supabase/migrations/               ← SQL schema
└── prototypes/                        ← move today's designs/ and site/ here for reference
```

---

## 3. Key Decisions

| Topic | Decision |
|---|---|
| Brand name | **theInvitation** (working name; check that the domain and Instagram handle are free) |
| Price | **₹199 one-time per event**, all themes, unlimited share links |
| Occasions | Wedding, Birthday, Housewarming, Any Event (miscellaneous) |
| Host login | **WhatsApp OTP only**. People without WhatsApp can't register, which is acceptable for India. |
| Guests | Never log in. They just open the link. |
| Gifts | Guests pay the host directly by UPI QR. **The platform never holds money.** |
| Payments | Razorpay (UPI, cards). Cashfree as a backup. |
| Development machine | **Personal laptop only**, with personal accounts (see Section 4). |
| AI tools | **Google AI Pro** (already active through the Jio recharge). Buy Claude Pro or Copilot Pro only if needed. |
| Launch approach | **Manual version this weekend** (Section 5), then the self-serve app in 3–5 weeks (Section 13) |

---

## 4. Moving to Your Personal Laptop

> ⚠️ This project was planned on a work machine. Do **all** development, accounts and customer data on your **personal** laptop with **personal** accounts. Check your employment contract and company policy on side businesses and who owns what you build.

### 4.1 Copy the project
1. Copy the `theInvitation/` folder (3 files: `README.md`, `designs/index.html`, `site/index.html`) to your personal laptop, if your company policy allows it. The files are plain text you created, and can also be recreated.
2. On the personal laptop:
   ```bash
   cd theInvitation
   git init
   git add .
   git commit -m "Initial plan, theme templates and website prototype"
   ```
3. Create a **private** repository on your **personal** GitHub and push to it.

### 4.2 Accounts to create (all on your personal Gmail)

| Account | Why | When |
|---|---|---|
| GitHub (personal) | Code, private repo, connect Jules | Day 1 |
| Google AI Pro (Jio) | Gemini Code Assist, Gemini CLI, Jules, Stitch, image generation | Already active. **Check the offer's end date.** |
| Domain registrar | e.g. `theinvitation.in` | Day 1 |
| Vercel or Netlify | Hosting | Day 1 |
| Supabase | Database, storage | Week 1 |
| **Razorpay** | Payments (KYC: PAN + bank account) | **Apply on day 1** (approval takes 2–7 days) |
| **Meta Business Manager + WhatsApp Cloud API** | OTP and studio-link messages | **Apply on day 1** (approval takes 1–3 weeks) |
| Instagram business page | Marketing | Weekend |
| WhatsApp Business app (on a separate number) | Talking to customers during the manual launch | Weekend |

### 4.3 Developer setup
```bash
# Node.js 20+ (https://nodejs.org) and Git
node -v && git --version

# Gemini CLI (sign in with the Gmail that has Google AI Pro)
npm install -g @google/gemini-cli
gemini
```
- Install **VS Code** and the **Gemini Code Assist** extension, then sign in with the same Gmail.
- Connect **Jules** (jules.google) to your private GitHub repo for background coding tasks.

---

## 5. Weekend Launch Plan (Manual Version)

Razorpay and WhatsApp API approvals take days to weeks, so start with a **partly manual version**. You make the invites yourself from the templates and customers pay by UPI. This proves people will pay ₹199 while the full app is being built.

| Step | Manual version |
|---|---|
| Order | Customer sends a WhatsApp message or fills a Google Form: occasion, theme, names, events, venues, photos, YouTube link, UPI ID / QR |
| Pay ₹199 | Your UPI QR / UPI ID |
| Create | Copy a theme from `designs/index.html` and fill in their details (about 15–20 min) |
| Publish | Netlify / Vercel / GitHub Pages, e.g. `theinvitation.in/ananya-rahul` |
| Deliver | Send the link on WhatsApp |

**Saturday**
1. Set up the personal laptop and accounts (Section 4).
2. Buy the domain. **Apply for Razorpay and the WhatsApp Business API.**
3. Create the Instagram page and WhatsApp Business app.

**Sunday**
1. Make the template **fill from a JSON file** (one file per customer) so each order takes minutes, not hours.
   *Prompt for Gemini:* "In designs/index.html, load the invite content from `data/<slug>.json` instead of the CATEGORIES sample, and render only the theme named in the JSON."
2. Publish a demo invite for each occasion and the home page with an **"Order on WhatsApp"** button.
3. Share it with 10–20 friends and family who have upcoming events, and post on Instagram.

---

## 6. Product Features

### MVP (in the prototypes; build these first)
- **WhatsApp-only** registration and login for hosts
- Occasion picker → theme picker (4 occasions, 11 themes)
- Event editor: main names/title, date, city, functions (name, time, venue, dress code), photos, YouTube link, UPI ID / QR
- **Live phone preview** in the editor
- Public invite page containing:
  - hero
  - **live countdown**
  - **photo carousel** (swipe, arrows, dots, autoplay, captions)
  - **YouTube video**, which loads only when tapped and uses privacy-enhanced mode
  - list of events, each with a **Google Maps** button
  - **RSVP** (Yes / Maybe / No + number of guests)
  - **UPI gift QR**
  - **wishes**
- **Multiple share links** per event (e.g. Friends / Office / Family), each with its own events, theme and sections switched on or off
- ₹199 payment through Razorpay to publish
- Owner dashboard: opens, RSVP counts, headcount per event and per link, wishes, CSV export
- Basic admin panel: orders, themes, pricing

### Phase 2
- Gift-proof upload, playlist / song requests, vendor referrals
- Video upload (in addition to YouTube links)
- WhatsApp RSVP reminders to guests
- Detailed visitor analytics
- Custom domain, premium themes, photo gallery after the event
- More occasions: baby shower, naming ceremony, engagement, anniversary, corporate

### Registration & Login: WhatsApp only
1. The host enters their mobile number (default `+91`).
2. The backend creates a 6-digit OTP and stores only its **hash**, valid for 5 minutes. It sends the code using an approved **WhatsApp Authentication template** (with a "Copy code" button).
3. The host enters the OTP and the backend checks it. On the first login this creates the account; after that it logs the host in.
4. The backend issues a session (JWT / Supabase session) and the host lands in the studio.
5. After payment, confirmation and the studio link are sent to the same WhatsApp number.

Rules:
- At most 5 tries per code and 3 sends per number per 15 minutes, plus a limit per IP address.
- "Resend" becomes available after 30 seconds. **No SMS fallback.**
- Guests never log in.
- The admin panel uses a separate email + password + two-factor login.

---

## 7. Occasions & Themes

| Occasion | Themes | Studio fields (line 1 · line 2 · date · place) | Sample in prototype |
|---|---|---|---|
| 💍 **Wedding** | 👑 Royal · 🌸 Floral Pastel · ◻️ Minimal Modern | Bride's name · Groom's name · Wedding date · City | Ananya & Rahul, Hyderabad: Haldi, Sangeet, Wedding |
| 🎂 **Birthday** | 🎉 Confetti Pop (kids) · 🎈 Balloon Pastel (baby) · ✦ Midnight Gold (milestone) | Name · Turning · Party date · City | Aarav turns One / Priya turns Thirty: Cake, Music & Games, Dinner |
| 🏡 **Housewarming** | 🪔 Griha Pravesh (traditional) · 🏠 Modern Home · 🌿 Cozy Botanical | Occasion · Family name · Date · Area / City | Housewarming of The Sharmas: Ganesh Puja, Griha Pravesh, Lunch |
| 🎊 **Any Event** (miscellaneous) | 🎊 Festive Glow (parties, festivals) · ❖ Classic Elegance (formal, office, naming ceremony) | Event name · Hosted by · Date · Venue / City | Diwali Bash by The Kapoors / Annual Meet by Team Nova |

### Theme details

| # | Theme | Occasion | Look | Fonts (Google Fonts, free licence) |
|---|---|---|---|---|
| 1 | Royal | Wedding | Maroon + gold, arch frame, ॐ | Cinzel, Great Vibes, Cormorant Garamond |
| 2 | Floral Pastel | Wedding | Blush pink + sage, soft flower shapes | Great Vibes, Playfair Display, Poppins |
| 3 | Minimal Modern | Wedding | Ivory + black, left-aligned, gold line | Playfair Display, Inter |
| 4 | Confetti Pop | Birthday | Bright confetti dots, bold outlines | Fredoka |
| 5 | Balloon Pastel | Birthday | Sky-blue/lilac gradient, clouds, 🎈 | Pacifico, Quicksand |
| 6 | Midnight Gold | Birthday | Black + gold sparkle, large bold letters | Bebas Neue, Montserrat, Playfair Display |
| 7 | Griha Pravesh | Housewarming | Marigold + mango-leaf border, 🪔, arch frame | Yatra One, Marcellus |
| 8 | Modern Home | Housewarming | Terracotta + beige, house line icon, left-aligned | DM Serif Display, DM Sans |
| 9 | Cozy Botanical | Housewarming | Sage + cream, leaf shapes, 🌿 | Fraunces, Nunito |
| 10 | Festive Glow | Any Event | Purple → orange/pink glow, gradient text | Outfit |
| 11 | Classic Elegance | Any Event | Navy + gold double border, formal | Libre Baskerville, Lato |

Every theme has the **same sections**. Only the colours, fonts, ornaments and layout change, so one data model serves all themes. The section headings change by occasion, for example "The Celebrations" for a wedding, "Party Plan" for a birthday and "Schedule" for any other event.

Use a generic `Event` model with `events.type` = `wedding` / `birthday` / `housewarming` / `other`, so new occasions don't need database changes.

---

## 8. System Architecture

```
          Hosts & Guests (mobile browser, opened from WhatsApp)
                              │
                       CDN (Vercel edge)
                              │
         Next.js app (server-rendered guest pages for link previews)
                              │
                API routes / Supabase (Postgres + Storage)
     ┌──────────┬─────────────┼─────────────┬───────────────┐
 PostgreSQL   Object Storage  Razorpay     WhatsApp        Google Maps
 (Supabase)   (Supabase /     (orders,     Cloud API       (directions
              R2, presigned   webhooks)    (OTP, studio    links; Places
              uploads)                      link)          later)
```

**Key design decision:** *one event → many share links*. Each link controls which functions, theme and sections its guests see.

---

## 9. Tech Stack

| Concern | Choice | Alternative |
|---|---|---|
| Frontend + backend | **Next.js (App Router) + TypeScript + Tailwind** | Vite + React with a FastAPI backend |
| Database + storage | **Supabase** (Postgres, Storage, row-level security) | Neon + Cloudflare R2 |
| Auth | Custom **WhatsApp OTP** → Supabase session / JWT | — |
| WhatsApp | **Meta WhatsApp Cloud API** (direct) | Gupshup / Interakt / MSG91 / AiSensy |
| Payments | **Razorpay** (UPI) + webhook signature check | Cashfree |
| Maps | Google Maps directions links (free) → Places autocomplete later | — |
| Hosting | **Vercel** (Pro once you charge) | Netlify / Cloudflare Pages |
| Analytics | Plausible / Umami / Google Analytics | — |

---

## 10. Data Model

```sql
users        (id, whatsapp_number UNIQUE, name, created_at, last_login_at)
otp_codes    (id, whatsapp_number, code_hash, expires_at, attempts, consumed_at, ip)
plans        (id, name, price, features JSONB)                     -- ₹199 launch plan
orders       (id, user_id, event_id, plan_id, amount, razorpay_order_id, status, paid_at)
themes       (id, slug UNIQUE, occasion, name, config JSONB, active, sort_order)
             -- slug: royal, floral, minimal, confetti, balloon, midnight,
             --       griha, modernhome, botanical, festive, classic
events       (id, owner_id, type, line1, line2, small_text, event_date, city,
              upi_id, upi_qr_url, video_url, default_theme_id, status, published_at)
             -- type: wedding | birthday | housewarming | other
             -- line1/line2: bride/groom · name/turning · occasion/family · event/host
sub_events   (id, event_id, name, starts_at, venue_name, address, maps_query, note, sort_order)
share_links  (id, event_id, slug UNIQUE, label, theme_id, sub_event_ids[],
              sections JSONB,   -- {countdown, photos, video, rsvp, gifts, wishes}
              active)
rsvps        (id, link_id, guest_name, phone, status, headcount, sub_event_ids[], created_at)
wishes       (id, link_id, name, message, approved, created_at)
visits       (id, link_id, ip_hash, user_agent, created_at)
media        (id, event_id, kind, url, size, caption, sort_order)  -- kind: photo | qr | cover
```

---

## 11. API Design

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/catalog` | Occasions, themes, price |
| POST | `/api/auth/whatsapp/otp/send` | Send OTP to a WhatsApp number |
| POST | `/api/auth/whatsapp/otp/verify` | Verify OTP → register / log in → session |
| GET | `/api/auth/me` | Current user |
| GET/POST/PATCH | `/api/events`, `/api/events/{id}` | Create and edit an event |
| CRUD | `/api/events/{id}/sub-events` | Functions / schedule |
| CRUD | `/api/events/{id}/links` | Share links |
| POST | `/api/events/{id}/uploads/ticket` | Presigned upload URL (photos, QR) |
| GET | `/api/events/{id}/rsvps` · `/visits` · `/wishes` | Dashboard data (+ CSV export) |
| POST | `/api/checkout/orders` | Create Razorpay order (₹199) |
| POST | `/api/checkout/orders/{id}/verify` | Verify payment signature → publish |
| POST | `/api/webhooks/razorpay` | Payment webhook (source of truth) |
| POST | `/api/webhooks/whatsapp` | Message delivery status |
| GET | `/api/invites/{slug}` | Public invite data |
| POST | `/api/invites/{slug}/rsvp` · `/wishes` | Guest actions (rate-limited) |
| * | `/api/admin/*` | Orders, themes, pricing, stats |

---

## 12. Turning the Prototypes into the Real App

The prototypes are written so they map directly onto the real app:

| Prototype | Real app |
|---|---|
| `CATEGORIES` object in `designs/index.html` (sample content and headings per occasion) | `themes/occasions.ts` + the `events` / `sub_events` tables |
| `THEMES` array in `designs/index.html` (theme id, occasion, layout options) | `themes/registry.ts` + `themes` table |
| Theme CSS (`.royal …`, `.confetti …`) | `themes/css/<slug>.css` (or Tailwind theme tokens) |
| `renderInvite()` sections | React components in `components/invite/` |
| `setupCarousel()`, `setupVideo()`, `tickCountdowns()` | `<PhotoCarousel>`, `<YouTubeEmbed>`, `<Countdown>` |
| `?theme=…&embed=1` + `postMessage` live preview | Studio renders the same `<Invite>` component from form state |
| `OCCASIONS` in `site/index.html` (labels, defaults, theme swatches) | Studio form config |
| `site/` home, login, studio, dashboard | `app/(marketing)`, `app/login`, `app/studio`, `app/dashboard` |

**Suggested first prompts for Gemini CLI / Jules**
1. "Create a Next.js 15 + TypeScript + Tailwind app in this repo. Move `designs/` and `site/` into `prototypes/`."
2. "Create Supabase SQL migrations for the data model in README Section 10, with row-level security so users only see their own events."
3. "Port the invite from `prototypes/designs/index.html` into React components in `components/invite/` and a theme registry in `themes/`. Keep all 11 themes pixel-identical."
4. "Build `app/i/[slug]/page.tsx` that loads an event + share link from Supabase and renders the invite server-side with Open Graph tags."
5. "Build the WhatsApp OTP login (README Section 6) using the WhatsApp Cloud API, with hashed OTPs and rate limits."
6. "Build the studio from `prototypes/site/index.html` (occasion → theme → details → live preview)."
7. "Add Razorpay checkout for ₹199 with server-side signature verification and a webhook."

---

## 13. Development Roadmap

### Week 0: this weekend
Manual launch (Section 5). Apply for Razorpay and the WhatsApp API.

### Weeks 1–4: self-serve app (solo, with AI help)

| Week | Goal |
|---|---|
| 1 | Next.js + Supabase setup, schema, **invite components + 11 themes ported**, public `/i/[slug]` page |
| 2 | WhatsApp OTP login, studio editor with live preview, photo/QR upload, share links |
| 3 | RSVP, wishes, visits tracking, dashboard + CSV, Razorpay ₹199 checkout + webhook |
| 4 | Admin panel, rate limits, image compression, privacy/terms/refund pages, testing on real phones, launch |

### Timeline estimates

| Your profile | Without AI | With AI (Gemini / Copilot / Claude) |
|---|---|---|
| Experienced full-stack developer | 8–10 weeks | **3–5 weeks** |
| Knows some React / JS | 3–4 months | **6–8 weeks** |
| Beginner | 6+ months | **2–3 months** |

Razorpay and WhatsApp approvals take **1–3 weeks** however fast you code, so start them first.

---

## 14. Cost Estimates (₹199 pricing)

> Approximate INR (about ₹85 per USD). Check current prices before buying.

### One-time
| Item | Cost |
|---|---|
| Domain (.in / .com) | ₹500 – ₹1,200 / year |
| Razorpay account | ₹0 (KYC: PAN + bank) |
| WhatsApp Cloud API onboarding (Meta direct) | ₹0 (some providers charge ₹0 – ₹3,000) |
| Separate SIM for the WhatsApp API number | about ₹200 – ₹500 |
| SMS DLT registration | **Not needed** (WhatsApp only) |
| Business registration (Udyam is free) | ₹0 – ₹2,000 |
| Logo / branding | ₹0 – ₹5,000 |

### Monthly
| Item | Launch (free tiers) | Growth (paid) |
|---|---|---|
| Vercel | ₹0* | about ₹1,700 (Pro) |
| Supabase | ₹0 | about ₹2,100 (Pro) |
| Storage / CDN | ₹0 | ₹0 – ₹1,500 |
| Google Maps | ₹0 (links are free) | ₹0 – ₹2,000 (Places API) |
| AI tools | **₹0** (Google AI Pro through Jio) | ₹850 – ₹2,000 if you add Copilot / Claude |
| Business email | ₹0 – ₹150 | ₹150 – ₹300 |
| **Total** | **about ₹0 – ₹500** | **about ₹4,000 – ₹8,000** |

\* Vercel's free Hobby plan is for non-commercial use. Move to Pro (or Netlify / Cloudflare Pages) once you start charging.

### Per sale (₹199)
| Item | Cost |
|---|---|
| Razorpay fee (about 2% + GST) | about ₹4.70 |
| WhatsApp messages (OTP + confirmation) | about ₹0.30 – ₹1.00 |
| **You keep** | **about ₹193 (about 97%)** |

### Break-even
- About **25–40 sales a month** covers growth-tier running costs.
- During the manual launch, your own time is the real limit (about 3 invites an hour). Automate before scaling marketing.
- **Marketing** is usually the biggest cost. Budget ₹10,000 – ₹50,000 to test Instagram / Meta ads and reels.

---

## 15. Non-Functional Requirements

- **Speed:** the invite page loads in under 1.5 s on 4G. Use server rendering + CDN, WebP images, lazy-loaded photos, and a YouTube player that loads only when tapped.
- **Security:**
  - OTPs stored hashed, with a 5-minute expiry and limits on tries and sends.
  - Unguessable link slugs (at least 10 random characters).
  - Razorpay signature checked on the server, plus the webhook.
  - Row-level security in Supabase.
- **Privacy:** add `noindex` to invite pages so search engines skip them. Only the host sees RSVPs and wishes. Store visitor IPs hashed.
- **Money:** guest gifts go straight to the host's UPI. The platform never holds funds.
- **Live edits:** the same link updates instantly; no need to resend.
- **Mobile-first:** designed for opening from WhatsApp; works on desktop too.
- **Accessibility:** good colour contrast, `alt` text on photos, buttons usable with a keyboard.

---

## 16. Pre-Launch Checklist

- [ ] **Privacy Policy**, **Terms & Conditions**, **Refund / Cancellation Policy**, **Contact Us** pages (Razorpay requires these on the website before activating your account)
- [ ] Business name, address and support WhatsApp/email shown on the site
- [ ] WhatsApp Authentication and Utility templates approved
- [ ] Razorpay in live mode, webhook tested, test refund done
- [ ] Every theme tested on Android + iPhone, opened from WhatsApp
- [ ] Open Graph image and title for each invite (WhatsApp link preview)
- [ ] Replace placeholder photos, YouTube video and QR with the customer's real ones
- [ ] Backups enabled (Supabase)
- [ ] Analytics + error monitoring (e.g. Sentry)

---

## 17. Launch & Growth

- A "Made with ♥ theInvitation" footer on every invite. Every guest sees the brand, which brings in new customers.
- WhatsApp-first marketing, Instagram reels showing real invites (with permission), and a demo link for each occasion.
- Partner with wedding planners, photographers, caterers, decorators, banquet halls and housing societies.
- Seasonal pushes: wedding season (Nov–Feb), Diwali / festivals (the Any Event themes), housewarming muhurtham dates.
- Later upsells: custom domain, premium themes, photo gallery after the event, WhatsApp RSVP reminders.

---

## 18. Building with AI (Google AI Pro / Gemini)

| Tool | Use it for |
|---|---|
| **Gemini Code Assist** (VS Code) | Inline coding help and chat |
| **Gemini CLI** | Building whole features that span many files |
| **Jules** | Background tasks on your GitHub repo; review its pull request |
| **Google Stitch** | Drafting new theme / screen designs |
| **Gemini app (image generation)** | Original ornaments, borders, backgrounds for themes |

**Tips**
1. Give **one focused task per prompt**, and point to this README and the prototype files for context.
2. Ask for the prototypes to be **ported**, not redesigned, so the 11 themes stay consistent.
3. **Always test payments and OTP yourself.** Never trust generated code blindly there.
4. Commit after every working step so bad AI changes are easy to undo.
5. Ask the AI to write tests for critical flows: payment verification, OTP limits, RSVP, access to share links.
6. Consider Claude Pro or GitHub Copilot Pro **only** if you hit limits or Gemini struggles with complex changes across many files.

---

## 19. Designing New Themes

> ⚠️ **Licence rule:** you're *selling* themes. Many template licences (Canva, Freepik, Envato, Creative Market) **don't allow reusing their designs as templates in a product you sell**. Use other people's designs as inspiration only, and only include assets whose licence allows commercial use in a product.

1. **Collect ideas** from Pinterest, Dribbble, Behance and Figma Community, e.g. "Indian wedding invitation", "kids birthday invite", "griha pravesh invitation".
2. **Generate** with Google Stitch / v0.dev. Use your own palette and fonts, and AI-generated ornaments from Gemini or Firefly.
3. **Use safe assets:**
   - Fonts: Google Fonts (SIL Open Font Licence)
   - Icons: Lucide / Heroicons (MIT licence)
   - Photos: Unsplash / Pexels
   - Colour palettes: Coolors
4. **Add the theme** to `designs/index.html`:
   - a CSS block `.mytheme { … }`
   - an entry in `THEMES` (`cls`, `cat`, `name`, `desc`, `orn`, plus optional `frame`, `left`, `h2`, `divider`, `heroDivider`, `sample`)
5. **Add it to the website:** add the theme to `OCCASIONS[…].themes` in `site/index.html` so it shows in the home page and the studio.
6. **Test** on a real phone, opened from WhatsApp.
7. **Optional help:** a Fiverr / Upwork designer or design student costs about ₹2,000 – ₹15,000 per theme. Get full commercial rights in writing.

---

## 20. Appendix: Reference Product (WedMate)

The product model was inspired by [thewedmate.com](https://www.thewedmate.com/). **Use your own brand, themes and wording. Don't copy their designs or text.**

**Their flow:**
1. The customer pays once (₹499+) via UPI / Razorpay.
2. The studio link arrives on WhatsApp.
3. They log in with WhatsApp OTP.
4. They add their details and pick from 15 themes.
5. They create unlimited share links.
6. Guests RSVP, get directions, send UPI gifts and leave wishes.
7. The host's dashboard shows opens and RSVPs.

**Their technology** (based on the public parts of their site):

| Layer | What we found |
|---|---|
| Frontend | React single-page app (Vite, TanStack Router) on AWS S3 + CloudFront |
| Backend | `api.thewedmate.com/api/v1`, nginx on Ubuntu, most likely Python FastAPI |
| Auth | Phone + WhatsApp OTP → Bearer token |
| Payments | Razorpay Checkout (create order → verify) |
| Media | Images uploaded through the API; video via S3 presigned POST |
| Maps | Google Places autocomplete + reverse geocoding (through their backend) |

**How theInvitation is different:**
- Lower price (₹199)
- 4 occasions, not only weddings
- Photo carousel + YouTube video
- Occasion-specific wording and themes, including a traditional Griha Pravesh theme
