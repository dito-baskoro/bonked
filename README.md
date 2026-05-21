# Bonked

Strava + GIPHY meme app. Every activity deserves a reaction GIF.

See [`bonked-strava-giphy-build-plan.md`](./bonked-strava-giphy-build-plan.md) for the full product and build plan.

## Run locally

### 1. Prerequisites

- Node 20+ and npm
- A Supabase project (free tier is fine) — https://app.supabase.com
- A Strava API application — https://www.strava.com/settings/api
- (Optional for the full webhook → job loop) Upstash QStash account — https://console.upstash.com/qstash
- (Optional) GIPHY developer key — https://developers.giphy.com/dashboard/

### 2. Install

```bash
npm install
```

### 3. Configure env

Copy the template and fill in real values:

```bash
cp .env.example .env.local
```

Generate the two secrets:

```bash
node -e "console.log('TOKEN_ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('base64'))"
node -e "console.log('SESSION_SECRET=' + require('crypto').randomBytes(32).toString('base64'))"
```

For `STRAVA_VERIFY_TOKEN`, pick any random string (e.g. `openssl rand -hex 16`). You'll reuse it when subscribing to webhooks (step 5).

In your Strava API application settings, set the **Authorization Callback Domain** to `localhost`.

### 4. Apply the database migration

In the Supabase SQL editor, paste and run [`supabase/migrations/001_init.sql`](./supabase/migrations/001_init.sql).

### 5. Start the dev server

```bash
npm run dev
```

Open http://localhost:3000 and click **Connect Strava**. After OAuth you should land on `/dashboard`.

### 6. (Optional) Receive webhooks locally

Strava only delivers webhooks to public HTTPS URLs. In another terminal:

```bash
ngrok http 3000
```

Then register the subscription against your ngrok URL. Replace the placeholders:

```bash
curl -X POST https://api.strava.com/api/v3/push_subscriptions \
  -F client_id=$STRAVA_CLIENT_ID \
  -F client_secret=$STRAVA_CLIENT_SECRET \
  -F callback_url=https://<your-subdomain>.ngrok-free.app/api/strava/webhook \
  -F verify_token=$STRAVA_VERIFY_TOKEN
```

Strava will hit your `GET` endpoint to verify the token, then deliver `POST` events for every new activity.

Without QStash configured, the webhook handler invokes the processing job inline (dev fallback) so the loop still runs end-to-end. For production, set the three `QSTASH_*` env vars.

### 7. Useful checks

```bash
npm run build   # type-check + production build
npm run lint    # eslint
```

## What's implemented

- Strava OAuth + encrypted token storage + 60-second-buffer token refresh
- Webhook endpoint with idempotent dedup (unique constraint on `object_id` + `aspect_type` + `event_time`)
- QStash-backed job pipeline with signature verification (plus a dev inline fallback)
- Mood classifier and caption templates (sections 11.2 and 12.1 of the plan)
- Activity eligibility filter (section 10.3): skips private, manual, too-short, too-old, multi-day, unsupported types
- Dashboard with recent reactions, settings page for humor style / GIF rating / auto-rename

## Not yet built (weeks 3–5 of the plan)

- GIPHY integration
- Share card rendering (Satori + Resvg)
- Public `/activity/[slug]` share page
- Auto-rename execution
- Webhook subscription bootstrap script
- Sentry / PostHog wiring
- Test suite
