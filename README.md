# Trinco AI Travel Guide

**Explore Trincomalee. Discover Sri Lanka. Travel Smarter with AI.**

An AI-powered, trilingual (English · தமிழ் · සිංහල) tourism and trip-planning platform, built first for the AI Horizon event in Trincomalee and designed to scale island-wide.

## Features

| Area | What works |
|---|---|
| Landing page | Hero with AI search, popular destinations, Explore Sri Lanka, AI experiences, curated itineraries, adventure/culture sections, "why AI", multilingual assistant preview, clearly-labelled **sample** testimonials, CTA, footer with language switcher and feedback |
| Destinations `/destinations` | Search, category / region / interest filters, sort, list ↔ map toggle, "near me" distance sort, AI recommendations panel |
| Destination page `/destinations/[slug]` | Hero, overview facts, gallery, about, things to do, best time, how to get there, culture, accessibility, tips, map, nearby attractions, ask-AI CTA, add-to-itinerary, favorite, directions |
| AI assistant `/assistant` | Streaming Gemini chat, replies in the user's language (or a chosen one), suggested questions, saved conversation history for signed-in users, guest mode, stop button, itinerary-aware "travel companion" mode |
| Trip planner `/plan-my-trip` | 4-step wizard (destination, duration, dates, group, travellers, budget, interests, style, transport, extras, notes, output language) → structured-JSON Gemini itinerary validated against the database → timeline with morning/afternoon/evening, add/remove stops, rename, regenerate, change preferences, save, share link, print / PDF, budget breakdown, stays, tips, alternatives, day route map, AI trip story |
| Accounts | Modern split-screen sign-in with photo carousel; **Continue with Google / Facebook** (OAuth 2.0, PKCE for Google) plus email/password (bcrypt + signed httpOnly JWT cookie), guest mode, saved trips, favorites, preferred language |
| Quiz `/quiz` | Curated multilingual quiz with best-score tracking |
| Event mode `/event` | QR code to the app, demo shortcuts, sample itineraries, event feedback form, anonymous usage counters (DNT/GPC respected) |
| AI model settings `/admin/ai-settings` | Switch the AI provider (Google Gemini, OpenAI, OpenRouter, or any OpenAI-compatible API such as Groq, DeepSeek or Ollama). Picking a provider loads its live model list (with context size, price and JSON support where available). Search the list or type a model ID, test chat and structured-JSON output, then save. All AI features switch within 30 seconds |
| Admin `/admin` | Metrics dashboard, destination CRUD (drag-and-drop hero and gallery photo upload to PinPicX, or paste URLs; gallery, tags, translations, featured, verification status), categories, users & roles, feedback, AI usage / token / latency monitoring, itinerary analytics |

### Data integrity rules
- Seeded destinations are marked **Pending verification** (amber badge). An admin changes them to **Verified** after review. **Draft** entries are hidden from the public (Sampur is a draft until verified information is added).
- No ticket prices, exact opening hours or seasonal availability are stated. The AI is instructed not to invent them, and budgets are labelled as estimates.
- AI output is validated with Zod. Unknown destination slugs are downgraded to "External suggestion — verify". Coordinates and map links always come from the database, never from the model.
- Tamil and Sinhala UI strings and destination translations are machine-assisted drafts. Each translation has a `reviewed` flag; please have native speakers review them before the event.
- Destination images are illustrated placeholders until you upload real photos (that you have rights to, with credit) in **Admin → Destinations → Images**.

## Tech stack
Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · shadcn-style components (Radix) · Lucide · PostgreSQL · Prisma 7 (driver adapter `@prisma/adapter-pg`) · Google Gemini (`@google/genai`) · Google Maps JS API (`@vis.gl/react-google-maps`) · Zod · jose + bcryptjs.

## Project structure
```
app/            pages + /api route handlers (destinations, ai, itineraries, feedback, favorites, conversations, auth, admin, health)
components/     ui, layout, home, destinations, assistant, itinerary, maps, admin, forms, quiz, event
lib/            ai (gemini, prompts, itinerary, rate-limit), auth, db, i18n, maps, validation, destinations, admin-stats
messages/       en.json · ta.json · si.json
prisma/         schema.prisma · migrations/ · seed.ts
types/          destination.ts · itinerary.ts · ai.ts
proxy.ts        route guard (Next 16 "proxy", formerly middleware)
```

## Local development
Requirements: Node 20.19+ (22 recommended) and PostgreSQL 14+.

```bash
cp .env.example .env          # fill in DATABASE_URL, AUTH_SECRET, ADMIN_EMAIL/ADMIN_PASSWORD, GEMINI_API_KEY
npm install                   # runs prisma generate
npx prisma migrate deploy     # create tables
npx prisma db seed            # categories, 21 destinations, ta/si translations, admin user
npm run dev                   # http://localhost:3000
```

Useful scripts: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run db:studio`.

## Database migrations
- Change `prisma/schema.prisma`, then run `npx prisma migrate dev --name <change>` locally. This creates a new folder in `prisma/migrations/`. Commit it.
- Production runs `prisma migrate deploy` automatically before each Railway deploy (`npm run predeploy`).
- The seed is idempotent. It creates missing rows only and never overwrites admin edits to destinations.

## Google & Facebook sign-in
The buttons appear on /login and /register only when their keys are set. In development, unconfigured buttons show greyed out.

**Google**
1. Go to Google Cloud Console → **APIs & Services → OAuth consent screen**. Choose External, add your app name, logo, support email and authorised domain, then publish.
2. Go to **Credentials → Create credentials → OAuth client ID → Web application**.
   - Authorised JavaScript origin: `https://your-domain`
   - Authorised redirect URI: `https://your-domain/api/auth/oauth/google/callback`
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

**Facebook**
1. Go to developers.facebook.com → **Create app** (type: Consumer / "Authenticate and request data from users") → add **Facebook Login**.
2. Under **Facebook Login → Settings**, set Valid OAuth Redirect URI to `https://your-domain/api/auth/oauth/facebook/callback`.
3. Under **App settings → Basic**, add a Privacy Policy URL and a User data deletion URL, then switch the app to **Live**.
4. Set `FACEBOOK_CLIENT_ID` (App ID) and `FACEBOOK_CLIENT_SECRET` (App Secret).

How accounts are matched:
- A returning Google or Facebook identity signs into the same account.
- A first-time social login whose **verified** email matches an existing account is linked to that account.
- Anyone else gets a new account (no password needed).
- Facebook accounts that don't share an email are asked to allow email access or sign up with email.
- `AUTH_URL` must be your public URL, because the redirect URIs are built from it.

## Photo uploads (PinPicX)
Set `PINPICX_API_KEY` (and optionally `PINPICX_ALBUM_ID`) on the server. Then **Admin → Destinations → Edit → Images** has drag-and-drop upload for the hero image and the gallery (several at once).

- Photos larger than ~600 KB are resized in the browser to a maximum of 2000 px (JPEG) before upload. GIFs are uploaded unchanged.
- The server checks the admin's session, verifies the file is really an image (by its bytes, not its name), and uploads it to PinPicX `POST /v1/upload` with the key in the `X-API-Key` header. Slow uploads (HTTP 202) are polled automatically. The PinPicX direct link (`data.url`) is saved on the destination.
- The key is never sent to the browser. Without a key, the uploader shows a notice and pasting URLs still works.
- PinPicX limits uploads per account per hour (Free plan: 10/hour). If you hit the limit, the admin sees "PinPicX hourly upload limit reached".

## Switching AI provider / model
1. Sign in as admin → **Admin → AI model settings**.
2. Pick a provider. Its models load automatically if a key is available. Otherwise paste an API key and click **Load models**. OpenRouter lists models without a key.
3. Select a model (or type its ID), click **Test connection**, then **Save & activate**.

Notes:
- API keys entered here are stored AES-256-GCM-encrypted in the `AiProviderCredential` table. They are never returned to the browser; only the last 4 characters are shown. If you change `AUTH_SECRET`, saved keys can't be decrypted, so re-enter them (or set `AI_SETTINGS_SECRET` separately).
- If no key is saved, the provider's environment variable (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_COMPATIBLE_API_KEY`) is used.
- A provider can't be activated without a key, so AI can't be switched off by accident.
- The trip planner needs structured JSON. The test shows whether a model supports it. Unsupported models fall back to prompt-only JSON, which is less reliable.
- Usage logs record `provider:model` for every request (Admin → AI usage).

## Environment variables
See `.env.example`. Key ones:

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `AUTH_SECRET` | ✅ | 32+ random characters (`openssl rand -base64 48`) |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` / `OPENROUTER_API_KEY` | for AI | Server-only fallbacks. Keys can instead be saved (encrypted) in Admin → AI model settings. Without any key, AI features show a friendly "not configured" message and everything else works |
| `AI_PROVIDER` / `AI_MODEL` | optional | Default provider/model before an admin saves settings (defaults: `GEMINI` / `gemini-3.8-flash`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | optional | Browser key restricted by HTTP referrer. Enable **Maps JavaScript API** and **Directions API**. Without it, maps fall back to coordinate cards and Google Maps links |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | optional | Map ID for Advanced Markers (defaults to `DEMO_MAP_ID`) |
| `GOOGLE_MAPS_API_KEY` | optional | Reserved for server-side Places/Directions calls |
| `NEXT_PUBLIC_APP_URL` / `AUTH_URL` | ✅ in prod | Public URL. Used for the event QR code, metadata and share links |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | first deploy | Creates the first admin during seeding |
| `AI_GUEST_DAILY_LIMIT`, `AI_USER_DAILY_LIMIT`, `AI_RATE_LIMIT_PER_MINUTE`, `AI_TIMEOUT_MS` | optional | Cost controls |
| `PINPICX_API_KEY` / `PINPICX_ALBUM_ID` | optional | Enables photo upload in the admin (PinPicX). Without it, image URLs can still be pasted |
| `NEXT_PUBLIC_HERO_IMAGE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` | optional | Branding. The landing hero defaults to the bundled `public/images/hero-trincomalee.(webp\|jpg)`; set the URL to override it |
| `GEMINI_BASE_URL` | optional | Points the SDK at a gateway or mock server (testing) |

## Deploying to Railway
1. Push this folder to a GitHub repo.
2. In Railway, create a project → **Deploy from GitHub repo**. Then add a **PostgreSQL** service.
3. In the web service **Variables**, set:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `AUTH_SECRET`, `GEMINI_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
   - `NEXT_PUBLIC_APP_URL` and `AUTH_URL` = your Railway domain (for example `https://trinco-ai.up.railway.app`)
   - optionally `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
4. `railway.json` already configures the following:
   - build: `npm run build` (prisma generate + next build)
   - pre-deploy: `npm run predeploy` (migrate deploy + seed)
   - start: `npm run start` (binds to `$PORT`)
   - health check: `/api/health`
5. Generate a domain under **Settings → Networking**, then redeploy so the `NEXT_PUBLIC_*` values are built in.
6. Sign in with the admin account, then open `/admin`.

> `NEXT_PUBLIC_*` variables are embedded at build time. Redeploy after changing them.

## Security notes
- Gemini and the database are only reached from the server. No keys are sent to the browser except the referrer-restricted Maps browser key.
- Admin pages and APIs are protected twice. The proxy checks the JWT role, and each handler re-loads the user from the database (`requireAdmin`). Role changes take effect immediately.
- AI endpoints have Zod validation, a 2,000-character prompt cap, a per-client burst limit and daily quotas stored in the database (`AiUsageLog`), a request timeout, and token/latency logging. Raw IPs are never stored; guests are identified by a salted hash.
- The system prompt forbids revealing instructions or keys, and treats user and itinerary content as data.
- Login is timing-safe against user enumeration and rate-limited. Cookies are `httpOnly`, `sameSite=lax`, and `secure` in production.

## Troubleshooting
| Problem | Fix |
|---|---|
| `AUTH_SECRET must be set…` | Set a 32+ character `AUTH_SECRET` |
| `/api/health` shows `database: error` | Check `DATABASE_URL`. On Railway, use the variable reference to the Postgres service |
| AI says "not configured" | Open Admin → AI model settings, add a key for the chosen provider and save (or set the env var and redeploy) |
| "The selected AI model is unavailable" | The model was retired or renamed. Pick another model in Admin → AI model settings |
| AI returns 502 "invalid itinerary" | The model returned malformed JSON twice. Retry, or set `GEMINI_MODEL` to another current Flash model |
| Map shows "API key not configured" | Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (and Map ID), enable the APIs, add your domain to the key's referrers, then redeploy |
| Google/Facebook: "redirect_uri_mismatch" / "URL blocked" | The redirect URI in the provider console must exactly match `{AUTH_URL}/api/auth/oauth/<provider>/callback` (https, no trailing slash) |
| Social buttons don't appear | Set the provider's client ID and secret and redeploy |
| Photo upload says "isn't configured" | Set `PINPICX_API_KEY` on the web service and redeploy |
| "PinPicX hourly upload limit reached" | Wait for the hourly window to pass or upgrade the PinPicX plan |
| Route lines don't draw | Enable **Directions API** for the key. The "Show route" Google Maps link always works |
| 429 errors | Daily or per-minute AI limits were reached. Adjust the `AI_*` limits |
| Tamil/Sinhala characters look clipped | Fonts are bundled (Noto Sans Tamil/Sinhala). Hard-refresh to clear cached CSS |
| `prisma migrate` can't download engines | The machine needs internet access to `binaries.prisma.sh` (Railway has it) |
