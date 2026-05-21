# Bonked — Strava + GIPHY Viral App Build Plan

> Working idea: **Every activity deserves a reaction GIF.**  
> A playful app that reacts to Strava activities with funny captions, GIFs, share cards, and optional auto-renamed activity titles.

---

## 1. Product Summary

**Bonked** connects to a user’s Strava account, listens for newly created activities, analyzes the activity, picks a funny “mood,” fetches a relevant GIF from GIPHY, and generates a shareable meme card.

The MVP should focus on one viral loop:

1. User finishes activity.
2. Strava webhook notifies Bonked.
3. Bonked generates a funny reaction.
4. User receives a share card.
5. User shares it to Instagram Story, WhatsApp group, X, or running club chat.
6. New users discover Bonked from the watermark/link.

---

## 2. Core MVP

### MVP Name

**Bonked**

Alternative names:

- PaceMeme
- Split Happens
- Cardio Crisis
- Pace Goblin
- Sweat & Regret
- GIF Tempo

### MVP Promise

> “Connect Strava. Get a funny GIF reaction for every run or ride.”

### MVP Scope

For the first version, support:

- Run
- Ride
- Walk
- Virtual Ride
- Workout

Avoid trying to support every Strava sport immediately.

---

## 3. Main User Flow

```txt
User connects Strava
↓
User selects humor style
↓
User completes activity on Strava
↓
Strava sends webhook event
↓
Bonked queues processing job
↓
Job fetches full activity details
↓
Bonked classifies activity mood
↓
Bonked searches GIPHY
↓
Bonked generates caption
↓
Bonked creates share card
↓
User sees card in dashboard / email / notification
↓
User shares card
```

---

## 4. Features

## 4.1 Must-Have MVP Features

### 1. Strava Login

Users connect Strava using OAuth.

Required scopes:

```txt
read
activity:read
activity:write
```

Use `activity:write` only if you want to auto-update Strava activity name or description.

### 2. Webhook Listener

Listen for Strava activity create events.

Webhook payload should be treated as a trigger only. Do not rely on it for complete activity data.

Webhook endpoint:

```txt
GET  /api/strava/webhook
POST /api/strava/webhook
```

The GET endpoint is for webhook subscription verification.  
The POST endpoint receives activity events.

### 3. Activity Processing Job

Webhook should not do heavy work.

Recommended:

```txt
Webhook received
↓
Validate event
↓
Save event
↓
Enqueue delayed job
↓
Return 200 quickly
```

Delay the job by around 15–30 seconds because the full activity data may not be fully ready immediately after upload.

### 4. Mood Classifier

A rule-based classifier is enough for MVP.

Example moods:

| Mood | Trigger |
|---|---|
| `heroic` | PR, high speed, long distance |
| `suffering` | huge elevation, long duration, pace drop |
| `chaotic` | many pauses, inconsistent pace |
| `lazy` | very short activity |
| `unhinged` | very early or late activity |
| `recovery` | easy pace, low intensity |
| `humble_brag` | suspiciously fast activity |
| `bonked` | activity slowed badly near the end |

### 5. GIPHY GIF Picker

Map mood to GIPHY search keywords.

Example:

```ts
const moodToGifQuery = {
  heroic: ["victory", "rocky celebration", "anime power up"],
  suffering: ["exhausted", "crawling", "pain"],
  chaotic: ["panic", "chaos", "spongebob panic"],
  lazy: ["couch potato", "tiny applause", "bare minimum"],
  unhinged: ["batman", "dramatic stare", "insomnia"],
  recovery: ["slow walk", "gentle applause"],
  bonked: ["collapse", "tired", "finished"]
}
```

### 6. Caption Generator

For MVP, use templates first.

Example templates:

```txt
"Started strong. Finished as a cautionary tale."
"Your legs have submitted a resignation letter."
"Zone 2, but emotionally Zone 5."
"Suspiciously athletic behavior detected."
"Humidity was personally attacking you."
"You opened Strava. That counts."
```

Use AI later to make captions more personalized.

### 7. Share Card Generator

Generate a square card and story card.

Formats:

```txt
1080 x 1080
1080 x 1920
```

Card contains:

- activity type
- distance
- time
- pace/speed
- funny caption
- GIF/sticker
- small Bonked watermark
- share URL

### 8. User Dashboard

Dashboard pages:

```txt
/
/connect
/dashboard
/settings
/activity/[id]
```

Dashboard should show:

- latest generated cards
- activity summary
- selected GIF
- generated caption
- share/download buttons
- rename activity button

---

## 5. Viral App Ideas Inside Bonked

## 5.1 Auto-Reaction GIF

Every activity gets one funny GIF.

Example:

```txt
Activity: 18 km run
Caption: “Me pretending this was Zone 2.”
GIF query: "fake smile pain"
```

## 5.2 Strava Roast

A playful roast based on the activity.

Example:

```txt
“Your pacing strategy was hope and panic.”
```

Important: keep it playful, not cruel.

## 5.3 Run Rating

Every activity gets a ridiculous rating.

Examples:

```txt
Drama: 8/10
Suffering: 9/10
Main Character Energy: 6/10
Questionable Decisions: 10/10
```

## 5.4 Excuse Generator

Generate fake excuses for bad activities.

Examples:

```txt
“Humidity was spiritually aggressive.”
“My legs were updating firmware.”
“GPS betrayed me emotionally.”
```

## 5.5 Club Chaos Awards

For Strava clubs or friend groups later.

Weekly awards:

- Most Dramatic Pace Collapse
- Hill Survivor
- Gremlin Hour Runner
- Bare Minimum Legend
- Suspiciously Fast Human
- Bonk of the Week

---

## 6. Technical Stack

## Recommended MVP Stack

```txt
Frontend: Next.js
Backend: Next.js API Routes
Database: Supabase Postgres
Auth: Strava OAuth
Queue: Upstash QStash
Image Generation: Satori + Resvg or Cloudinary
GIF API: GIPHY API
Hosting: Vercel
Analytics: PostHog
Error Tracking: Sentry
```

This is enough for fewer than 100 users.

---

## 7. Infrastructure

## 7.1 Minimum Setup

### Vercel

Use for:

- Next.js app
- API routes
- webhook endpoint
- dashboard
- image generation endpoint

Recommended plan:

```txt
Vercel Hobby is enough for MVP.
Vercel Pro if you want better logs and production reliability.
```

### Supabase

Use for:

- users
- activities
- Strava tokens
- generated cards
- app settings

Recommended plan:

```txt
Supabase Free is enough for MVP.
Upgrade only after real usage.
```

### Upstash QStash

Use for:

- delayed webhook processing
- retries
- preventing webhook timeout

### Cloudinary

Use for:

- storing generated cards
- transforming images
- serving share assets

Alternative:

```txt
Supabase Storage
```

### PostHog

Use for:

- activation tracking
- share button clicks
- viral funnel analytics

### Sentry

Use for:

- webhook errors
- failed token refresh
- failed GIPHY requests
- failed card rendering

---

## 8. Database Schema

## 8.1 `users`

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  strava_athlete_id bigint unique not null,
  username text,
  firstname text,
  lastname text,
  profile_url text,
  access_token_encrypted text not null,
  refresh_token_encrypted text not null,
  token_expires_at timestamptz not null,
  auto_generate_enabled boolean default true,
  auto_rename_enabled boolean default false,
  humor_style text default 'playful',
  gif_rating text default 'pg',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

## 8.2 `activities`

```sql
create table activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  strava_activity_id bigint unique not null,
  strava_activity_type text,
  original_name text,
  generated_name text,
  generated_caption text,
  mood text,
  distance_meters numeric,
  moving_time_seconds integer,
  elapsed_time_seconds integer,
  elevation_gain_meters numeric,
  average_speed numeric,
  max_speed numeric,
  start_date timestamptz,
  timezone text,
  raw_activity jsonb,
  status text default 'pending',
  renamed_by_us boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

## 8.3 `gifs`

```sql
create table gifs (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references activities(id) on delete cascade,
  giphy_id text not null,
  giphy_url text not null,
  preview_url text,
  embed_url text,
  title text,
  rating text,
  search_query text,
  created_at timestamptz default now()
);
```

## 8.4 `share_cards`

```sql
create table share_cards (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references activities(id) on delete cascade,
  format text not null,
  image_url text not null,
  public_slug text unique not null,
  share_count integer default 0,
  created_at timestamptz default now()
);
```

## 8.5 `webhook_events`

```sql
create table webhook_events (
  id uuid primary key default gen_random_uuid(),
  strava_object_id bigint,
  strava_owner_id bigint,
  aspect_type text,
  object_type text,
  event_time timestamptz,
  updates jsonb,
  raw_payload jsonb not null,
  processed_at timestamptz,
  status text default 'received',
  created_at timestamptz default now()
);
```

---

## 9. API Routes

## 9.1 Public Routes

```txt
GET /
GET /connect
GET /activity/[slug]
```

## 9.2 Auth Routes

```txt
GET /api/auth/strava
GET /api/auth/strava/callback
POST /api/auth/logout
```

## 9.3 Strava Webhook Routes

```txt
GET /api/strava/webhook
POST /api/strava/webhook
```

## 9.4 Job Routes

```txt
POST /api/jobs/process-strava-event
POST /api/jobs/generate-activity-reaction
```

Protect job routes using a shared secret from QStash.

## 9.5 Internal API Routes

```txt
POST /api/activity/[id]/regenerate
POST /api/activity/[id]/rename
POST /api/activity/[id]/share-count
GET  /api/me
GET  /api/me/activities
PATCH /api/me/settings
```

---

## 10. Activity Processing Logic

## 10.1 Webhook Handler

Three rules:

1. **Return 200 fast** (Strava times out aggressively and disables noisy subscriptions).
2. **Be idempotent** — Strava can deliver the same event more than once.
3. **Filter loops** — if you auto-rename, your own `PUT /activities/{id}` will trigger an `update` webhook for the same activity. Process `create` events only; ignore `update` events whose `updates` field contains a name change we just made (or skip all `update` events for MVP).

Pseudo-code:

```ts
export async function POST(req: Request) {
  const payload = await req.json()

  // Idempotency key: object_id + aspect_type + event_time.
  // Enforce with a unique constraint on webhook_events(strava_object_id, aspect_type, event_time).
  // On conflict, return 200 without re-enqueueing.
  const inserted = await db.webhook_events.insertIgnoreConflict({
    strava_object_id: payload.object_id,
    strava_owner_id: payload.owner_id,
    aspect_type: payload.aspect_type,
    object_type: payload.object_type,
    event_time: new Date(payload.event_time * 1000),
    updates: payload.updates,
    raw_payload: payload,
    status: "received"
  })

  if (!inserted) return Response.json({ ok: true, deduped: true })
  if (payload.object_type !== "activity") return Response.json({ ok: true })
  if (payload.aspect_type !== "create") return Response.json({ ok: true })

  await qstash.publishJSON({
    url: `${APP_URL}/api/jobs/process-strava-event`,
    body: { webhook_event_id: inserted.id, ...payload },
    delay: "30s"
  })

  return Response.json({ ok: true })
}
```

Notes:

- Strava webhook events do **not** carry an HMAC signature. The only protection is the `verify_token` on the subscription handshake. Treat the webhook endpoint as anonymous and validate payload shape.
- Add a unique index: `create unique index webhook_events_dedup on webhook_events (strava_object_id, aspect_type, event_time);`
- Reserve `update` and `delete` aspect handling for later — MVP only acts on `create`.

## 10.2 Processing Job

Pseudo-code:

```ts
async function processStravaEvent(payload) {
  const user = await findUserByStravaAthleteId(payload.owner_id)

  if (!user) return                          // user revoked or never connected
  if (!user.auto_generate_enabled) return

  const token = await getValidStravaAccessToken(user)

  let activity
  try {
    activity = await fetchStravaActivity({
      activityId: payload.object_id,
      accessToken: token
    })
  } catch (err) {
    // 404 → user deleted the activity before we processed it. Don't retry.
    if (err.status === 404) return markEvent(payload, "activity_gone")
    // 401 → token revoked. Mark user as needing re-auth, don't retry.
    if (err.status === 401) return handleRevokedAuth(user)
    throw err                                 // QStash will retry transient errors
  }

  if (!shouldGenerateReaction(activity, user)) return

  const mood = classifyMood(activity)
  const caption = generateCaption(activity, mood, user.humor_style)
  const gif = await fetchGifForMood(mood, user.gif_rating)
  const card = await generateShareCard(activity, caption, gif)

  await saveActivityReaction({
    user, activity, mood, caption, gif, card
  })

  if (user.auto_rename_enabled && shouldRenameActivity(activity)) {
    const generatedName = generateActivityName(activity, mood)
    await updateStravaActivityName(activity.id, generatedName, token)
    await markActivityRenamedByUs(activity.id)   // see 15.4 loop guard
  }
}
```

## 10.3 Activity Eligibility

`shouldGenerateReaction()` filters out activities that don't fit the product. Skip when:

| Condition | Why |
|---|---|
| `private === true` | Respect user's privacy setting |
| Not in supported types (Run / Ride / Walk / VirtualRide / Workout) | Out of MVP scope |
| `moving_time < 60` seconds | Likely accidental start/stop |
| `manual === true` and `distance == null` | No data to react to |
| `start_date` more than 24 hours ago | Old activity; user may not expect a card |
| Already has a reaction in our DB | Re-processing should go through regenerate endpoint |
| Activity is multi-day (elapsed > 24h) | Mood model doesn't handle this; queue for v2 |

Always store the activity row even if skipped, with `status = "skipped:<reason>"` — useful for debugging and for the dashboard to show "we saw this but didn't react."

---

## 11. Mood Classifier Design

## 11.1 Input Fields

Use only necessary fields:

```txt
type
distance
moving_time
elapsed_time
total_elevation_gain
average_speed
max_speed
start_date_local
achievement_count
kudos_count
average_heartrate
max_heartrate
```

Optional later:

```txt
splits_metric
streams
weather
location
```

## 11.2 Basic Rules

Order matters. Achievement-based heroic checks should fire before time-of-day, so a 21k PR at 5am still reads as `heroic` instead of `unhinged`. Always default sensibly when fields are missing — Strava can return null for elevation, heartrate, and achievement_count on manual/treadmill activities.

```ts
function classifyMood(activity) {
  const distanceKm = (activity.distance ?? 0) / 1000
  const movingMin = (activity.moving_time ?? 0) / 60
  const elapsedMin = (activity.elapsed_time ?? 0) / 60
  const startHour = new Date(activity.start_date_local).getHours()
  const elevation = activity.total_elevation_gain ?? 0
  const achievements = activity.achievement_count ?? 0
  const type = activity.type ?? "Workout"

  // bonked: moving time much shorter than elapsed → big stop or pace collapse near end.
  // Requires splits for the strong signal; this is the weak proxy version.
  const stopRatio = elapsedMin > 0 ? (elapsedMin - movingMin) / elapsedMin : 0
  if (movingMin >= 30 && stopRatio > 0.25) return "bonked"

  // heroic checks first so PRs at weird hours still feel like wins
  if (achievements >= 3) return "heroic"
  if (distanceKm >= 21 && type === "Run") return "heroic"
  if (distanceKm >= 80 && type === "Ride") return "heroic"

  // suffering
  if (elevation >= 500) return "suffering"
  if (movingMin >= 180) return "suffering"

  // unhinged (only after heroic, so 5am PRs don't get demoted)
  if (startHour <= 4 || startHour >= 23) return "unhinged"

  // lazy
  if (distanceKm < 2 && type === "Run") return "lazy"
  if (movingMin < 10) return "lazy"

  return "recovery"
}
```

Note: `chaotic` and `humble_brag` need splits/streams data (see 11.3), so they don't appear in the basic rules.

## 11.3 Advanced Rules Later

Use splits or streams to detect:

- positive split disaster
- late-run pace collapse
- too-fast first kilometer
- suspicious final sprint
- long stop in the middle
- climb suffering
- downhill heroics

---

## 12. Caption Engine

## 12.1 Template-Based MVP

```ts
const captions = {
  heroic: [
    "Suspiciously athletic behavior detected.",
    "This activity has main character energy.",
    "The legs understood the assignment."
  ],
  suffering: [
    "Your legs have submitted a resignation letter.",
    "Started as exercise. Ended as survival.",
    "This was not a workout. This was a negotiation."
  ],
  chaotic: [
    "Your pacing strategy was hope and panic.",
    "A beautiful disaster in motion.",
    "The splits said: plot twist."
  ],
  lazy: [
    "You opened Strava. That counts.",
    "Minimum effort. Maximum documentation.",
    "A bold contribution to the training log."
  ],
  unhinged: [
    "Mentally unstable, but disciplined.",
    "This activity was scheduled by a raccoon.",
    "Nobody normal starts at this hour."
  ],
  recovery: [
    "Easy run, allegedly.",
    "Zone 2, emotionally Zone 5.",
    "A gentle reminder that rest days exist."
  ]
}
```

## 12.2 AI-Based Caption Later

Use AI only after you have enough rule-based traction.

Important: Do not train a model on Strava data. Use AI only to generate a one-off caption for the authenticated user’s own activity.

Prompt example:

```txt
Generate 5 short funny captions for this user’s own fitness activity.
Keep it playful, not insulting.
Avoid body shaming, injury jokes, medical claims, or harassment.
Activity:
- Sport: Run
- Distance: 8.2 km
- Pace: 6:01/km
- Elevation: 80 m
- Start time: 05:12
Mood: unhinged
```

---

## 13. GIPHY Integration

## 13.1 Endpoints

Use:

```txt
GET /v1/gifs/search
GET /v1/gifs/random
GET /v1/gifs/{gif_id}
```

Search is the most useful endpoint for this product.

## 13.2 Search Parameters

Recommended parameters:

```txt
api_key
q
limit=10
rating=pg
lang=en
bundle=messaging_non_clips
```

## 13.3 GIF Selection Logic

```ts
async function fetchGifForMood(mood, rating = "pg") {
  const queries = moodToGifQuery[mood]
  const query = randomItem(queries)

  const results = await giphy.search({
    q: query,
    limit: 10,
    rating,
    lang: "en"
  })

  return randomItem(results.data.slice(0, 5))
}
```

## 13.4 Safety

Default to:

```txt
rating=pg
```

Allow user setting:

```txt
g
pg
pg-13
```

Avoid `r` for MVP.

---

## 14. Share Card Design

## 14.1 Card Layout

Square format:

```txt
------------------------------------------------
| BONKED                                       |
|                                              |
|       [GIF / sticker frame]                  |
|                                              |
| "Your pacing strategy was hope and panic."   |
|                                              |
| Run • 8.2 km • 49:21 • 6:01/km              |
|                                              |
| bonked.app/@username/activity-slug           |
------------------------------------------------
```

Story format:

```txt
------------------------------------------------
| BONKED                                       |
|                                              |
|                                              |
|       [GIF / sticker frame]                  |
|                                              |
| "Zone 2, emotionally Zone 5."                |
|                                              |
|                                              |
| Run • 8.2 km                                 |
| 49:21 • 6:01/km                              |
|                                              |
| Try it: bonked.app                           |
------------------------------------------------
```

## 14.2 Rendering Options

**Important constraint:** share cards are static images. GIPHY GIFs are animated, but a downloaded share card on Instagram Story or WhatsApp only animates if it's exported as MP4 or animated WebP/GIF. The MVP choice is between:

| Approach | Card output | Tradeoff |
|---|---|---|
| Satori + Resvg (static PNG) | Single frame of the GIF | Simple, fast, free — but card is still |
| Satori PNG + GIPHY embed on web only | Static for download, animated only on `bonked.app/activity/[slug]` | Hybrid; share-to-Story is still |
| Cloudinary video + overlay | Animated MP4 share card | More complex pipeline; costs scale with renders |
| Animated PNG / GIF via ffmpeg | Truly animated downloadable card | Heaviest; needs a render worker, not Vercel serverless |

**Recommended MVP:** Satori + Resvg producing a static PNG, with the GIF playing on the public share page only. Ship, measure share-clicks, revisit animation only if drop-off justifies it.

### Best MVP Option

```txt
Satori + Resvg → static PNG
```

Pros:

- works well with Next.js (`@vercel/og`)
- generates PNG from JSX-like layout
- fast, serverless-friendly

Cons:

- output is static; the GIF appears as a single frame on the share card

### Alternative

```txt
Cloudinary image / video transformations
```

Pros:

- easier hosting
- CDN included
- can produce animated MP4 cards if motion matters

Cons:

- more vendor-specific
- video rendering costs scale with usage

---

## 15. Auto-Rename Feature

The app can optionally rename a Strava activity if the title is generic.

## 15.1 Rename Rules

Only rename when original name is likely default:

```txt
Morning Run
Lunch Run
Afternoon Run
Evening Run
Night Run
Morning Ride
Lunch Ride
Afternoon Ride
Evening Ride
Workout
Run
Ride
Virtual Ride
```

Never rename when:

- user disabled auto-rename
- activity title looks custom
- activity is older than 24 hours
- activity was already processed
- webhook event was caused by an activity update
- activity name contains race name or custom emoji

## 15.2 Generated Name Examples

```txt
“Suspiciously Athletic 8K”
“Zone 2, Allegedly”
“Morning Bonk Patrol”
“Legs Filed a Complaint”
“Tiny Victory Lap”
“Humidity Boss Fight”
```

## 15.3 Strava Update

Use Strava's update activity endpoint.

Only send the changed field:

```json
{
  "name": "Zone 2, Allegedly"
}
```

## 15.4 Avoiding the Rename Loop

When you call `PUT /activities/{id}`, Strava fires an `update` webhook event back at your endpoint. Without a guard, this can re-process the same activity forever.

Guards (defence in depth):

1. **Only act on `aspect_type === "create"`.** The handler in 10.1 already filters this. Update events get logged and dropped.
2. **Single-rename flag.** Add `renamed_by_us boolean default false` to `activities`. Set it true after a successful rename. `shouldRenameActivity()` returns false if it's already true.
3. **Single-reaction flag.** Don't generate a second reaction for the same `strava_activity_id` — the unique constraint on `activities.strava_activity_id` enforces this at the DB layer.

Together these mean even if a user manually edits their activity later, we won't react again or rename again.

---

## 16. Privacy and Policy Notes

Important implementation notes:

1. Only show a user their own Strava activity data unless you have a clear compliant reason and permission.
2. Do not train AI/ML models on Strava API data.
3. Store only data needed for the product.
4. Allow users to delete their account and stored activity data.
5. Use Strava data only for the user-facing feature they authorized.
6. Make auto-renaming opt-in, not default.
7. Keep the app visually distinct from Strava.

## 16.1 Strava Brand Compliance

Strava's API Agreement and Brand Guidelines have specific requirements that are easy to miss but matter for app review:

- **App name:** cannot include "Strava" or be confusable with Strava (so "Strava Memes" or "StravaGIF" are out — "Bonked" is fine).
- **Logo & marks:** use the official "Compatible with Strava" or "Powered by Strava" lockup. Don't recreate the Strava logo. Don't use Strava orange (#FC4C02) as your primary brand colour.
- **Connect button:** use the official "Connect with Strava" button assets from the brand guidelines page, not a custom button.
- **Attribution on share cards:** if a card displays Strava-sourced data (distance, pace, elevation), include a small "Powered by Strava" or "Data from Strava" mark.
- **Don't imply endorsement.** Phrases like "official", "partner", or "approved by Strava" are not allowed.

## 16.2 Strava App Review

Any application that connects more than **one authenticated athlete** must be approved by Strava. Bonked is multi-tenant by design, so this is required before public launch.

Timeline & process:

- Submission via the developer portal once the app is functionally complete.
- Strava typically takes **1–3 weeks** to review, sometimes longer.
- Expect requests for screenshots of OAuth screen, dashboard, and share output; a working test athlete account; a written description of how Strava data is used; a public privacy policy and terms URL.
- **Budget this into the timeline** — section 19's Week 5 should end with submission, not launch.

Required deliverables before submitting:

- [ ] Public privacy policy URL
- [ ] Public terms of service URL
- [ ] Working "delete my account" flow
- [ ] Screenshots of OAuth, dashboard, sample share card
- [ ] Test Strava account with sample activities
- [ ] Written description of every Strava endpoint you call and why

---

## 17. Security

## 17.1 Token Storage

Encrypt:

```txt
access_token
refresh_token
```

Recommended:

- use AES-GCM encryption
- store encryption key in Vercel environment variable
- never log tokens

## 17.2 Token Refresh

Strava access tokens expire. Refresh before fetching activity if needed.

Pseudo-code:

```ts
async function getValidStravaAccessToken(user) {
  if (new Date(user.token_expires_at) > new Date(Date.now() + 60_000)) {
    return decrypt(user.access_token_encrypted)
  }

  const refreshed = await refreshStravaToken(decrypt(user.refresh_token_encrypted))

  await updateUserTokens(user.id, refreshed)

  return refreshed.access_token
}
```

## 17.3 Webhook Protection

- validate expected payload fields
- deduplicate by activity ID + aspect type
- return quickly
- never expose raw tokens
- protect internal job routes with QStash signature or shared secret

## 17.4 Rate Limiting

Add rate limits for:

- regenerate card endpoint
- manual rename endpoint
- public share page
- auth callback abuse

## 17.5 Strava API Quotas

Strava enforces two tiers of quotas. Exceeding either returns `429 Too Many Requests` and Strava may **temporarily disable your application** if abuse is sustained.

| Limit | Quota |
|---|---|
| App-wide, short window | 200 requests / 15 minutes |
| App-wide, daily | 2,000 requests / day |
| Per athlete, short window | 100 requests / 15 minutes |
| Per athlete, daily | 1,000 requests / day |

Architectural consequences:

- **Each card costs at most ~2 Strava calls** (token refresh + activity fetch). 2,000 daily requests = ~1,000 cards/day cap before begging Strava for an increase. Plan capacity accordingly.
- **Cache the activity payload.** Re-runs (regenerate button, retries) should read from `activities.raw_activity` jsonb, not re-call Strava.
- **Refresh tokens lazily,** not eagerly. The 60-second buffer in 17.2's pseudo-code is right; don't refresh on every job.
- **Read response headers.** Strava returns `X-RateLimit-Usage` and `X-RateLimit-Limit` on every response. Log these to PostHog so you can see the trajectory before you hit the wall.
- **Webhook subscriptions: one per application, total.** Not one per environment. Use a single shared subscription pointing at production, and use a separate Strava application (separate `client_id`) for staging.

## 17.6 GIPHY Quotas

- Beta keys: ~42 requests/hour, ~1,000/day — fine for development, not for launch.
- Production keys require a separate review by GIPHY (faster than Strava, usually days). Apply as soon as the UX is stable.
- Cache GIF selections per `(mood, gif_rating)` for a short TTL (e.g. 1 hour) to reduce calls if traffic spikes. Acceptable because moods are coarse-grained.

---

## 18. Testing Strategy

The trickiest parts of this app (webhook delivery, token refresh, idempotency) are exactly the parts you can't easily test by clicking around. Plan for these explicitly.

## 18.1 Test Layers

| Layer | What it covers | Tools |
|---|---|---|
| Unit | Pure functions: `classifyMood`, `generateCaption`, `shouldRenameActivity`, `generateActivityName`, rename-default detection | Vitest or Jest |
| Integration | Job logic with mocked Strava + GIPHY + DB writes | Vitest + msw |
| End-to-end | Webhook → job → card visible on dashboard | Playwright against a deployed preview |
| Manual | Strava OAuth flow, real card render, Instagram Story upload | Test athlete account |

The mood classifier deserves a **fixture-based test suite** — collect 20+ real anonymised activity JSON payloads and assert the classifier returns the mood you'd expect for each. This is your guard against regressions when you add `chaotic`/`humble_brag` later.

## 18.2 Testing Webhooks Locally

Strava only delivers webhooks to public HTTPS URLs. Two options:

1. **ngrok** — `ngrok http 3000`, register the subscription against the ngrok URL. Cheap, fast, but the URL changes each restart on the free tier. Use a paid reserved domain if you do this often.
2. **Replay endpoint** — store raw webhook payloads in `webhook_events.raw_payload`. Build an admin route `POST /api/admin/replay-webhook?id=<uuid>` that re-emits the saved payload to your local handler. Most of your iteration won't need ngrok at all.

Use option 2 once you have a handful of real payloads saved.

## 18.3 Test Strava Athlete

Create a dedicated Strava account for testing (separate from your personal one). Use it to:

- Upload manual activities of varying types and shapes
- Trigger webhook events on demand
- Generate Strava review screenshots without exposing your real activity history
- Validate the delete-account flow without nuking real data

## 18.4 Token Refresh Tests

The hardest bug to catch in production: a refresh token rotation that quietly fails and locks a user out. Test these branches explicitly:

- expired access token, valid refresh token → refresh succeeds, user table updated
- expired access token, revoked refresh token → mark user as needs-reauth, no retry loop
- Strava returns 401 mid-job → graceful exit, don't burn the retry budget

## 18.5 What Not to Test (Yet)

- AI caption quality (subjective; eyeball it in staging)
- Share card pixel-perfect output (snapshot tests break on every font tweak; not worth the maintenance for MVP)
- GIPHY result relevance (you can't assert on third-party data; sample manually)

---

## 19. Analytics

Track:

```txt
user_connected_strava
activity_reaction_generated
gif_selected
share_card_generated
share_clicked
instagram_story_clicked
whatsapp_clicked
activity_renamed
regenerate_clicked
settings_updated
```

Main success metrics:

```txt
Activation: % connected users who generate first card
Virality: shares per generated card
Retention: weekly active connected users
Feature usage: auto-rename opt-in rate
```

---

## 20. MVP Build Timeline

## Week 1 — Foundation

- Create Next.js app
- Set up Supabase
- Set up Strava app
- Implement Strava OAuth
- Store encrypted tokens
- Create user settings page

## Week 2 — Webhook + Processing

- Create Strava webhook endpoint
- Set up QStash
- Save webhook events
- Fetch full activity details
- Implement token refresh
- Save activity records

## Week 3 — Meme Engine

- Build rule-based mood classifier
- Create caption templates
- Integrate GIPHY search
- Save selected GIF
- Build activity reaction page

## Week 4 — Share Cards

- Implement card rendering
- Generate square and story formats
- Store card image
- Build public share page
- Add share buttons

## Week 5 — Auto-Rename + Polish

- Implement rename opt-in
- Add default-name detector
- Add regenerate button
- Add settings for humor style and GIF rating
- Add Sentry and PostHog
- Write privacy policy and terms pages
- Set up test Strava athlete and capture review screenshots
- Deploy production MVP behind a closed-beta gate

## Week 6 — Strava App Review

- Submit Strava app review (see 16.2 for required deliverables)
- Apply for GIPHY production API key
- Iterate on review feedback (1–3 weeks; in parallel, refine captions / fix bugs found in closed beta)
- Open to public once approved

Note: the timeline is unlocked by Strava's review queue. Do not announce a public launch date until approval is in hand.

---

## 21. Minimum Specs for Fewer Than 100 Users

## 21.1 Hosting

```txt
Vercel Hobby or Pro
1 Next.js app
Serverless API routes
```

## 21.2 Database

```txt
Supabase Free
Postgres
Storage optional
```

## 21.3 Queue

```txt
Upstash QStash Free or low-tier
```

## 21.4 Storage

```txt
Cloudinary Free tier or Supabase Storage
```

## 21.5 Estimated Monthly Cost

```txt
Vercel: $0–20
Supabase: $0–25
Upstash: $0–10
Cloudinary: $0–10
GIPHY: usually free for approved API usage
OpenAI: $0–5 if used lightly
Domain: about $10–15/year
```

Expected MVP cost:

```txt
$0–40/month
```

---

## 22. Suggested Repo Structure

```txt
bonked/
  app/
    page.tsx
    connect/page.tsx
    dashboard/page.tsx
    dashboard/settings/page.tsx
    activity/[slug]/page.tsx
    api/
      auth/
        strava/route.ts
        strava/callback/route.ts
      strava/
        webhook/route.ts
      jobs/
        process-strava-event/route.ts
        generate-activity-reaction/route.ts
      activity/
        [id]/
          regenerate/route.ts
          rename/route.ts
  components/
    ActivityCard.tsx
    ShareCard.tsx
    ConnectStravaButton.tsx
  lib/
    db.ts
    env.ts
    crypto.ts
    strava.ts
    giphy.ts
    qstash.ts
    mood.ts
    captions.ts
    cards.ts
    rename.ts
  supabase/
    migrations/
  README.md
```

---

## 23. Environment Variables

```txt
APP_URL=

STRAVA_CLIENT_ID=
STRAVA_CLIENT_SECRET=
STRAVA_VERIFY_TOKEN=

GIPHY_API_KEY=

SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_ANON_KEY=

TOKEN_ENCRYPTION_KEY=

QSTASH_TOKEN=
QSTASH_CURRENT_SIGNING_KEY=
QSTASH_NEXT_SIGNING_KEY=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

POSTHOG_KEY=
SENTRY_DSN=
```

---

## 24. First Production Checklist

Before launch:

**Functionality**
- [ ] Strava OAuth works
- [ ] Token refresh works (covers all branches in 18.4)
- [ ] Webhook verification works (GET handshake)
- [ ] Webhook create event is processed end-to-end
- [ ] Duplicate webhook events are ignored (unique constraint on event dedup key)
- [ ] Update and delete webhook events are explicitly handled (or explicitly dropped)
- [ ] Private activities, manual activities, and multi-day activities are filtered safely
- [ ] GIPHY search has content rating filter (`pg` default)
- [ ] Card generation works for both 1080² and 1080×1920 formats
- [ ] Public share page works (and is indexable)
- [ ] Delete account purges tokens, activities, gifs, share_cards, webhook_events for that user
- [ ] Auto-rename is opt-in, never on by default
- [ ] Rename does not loop endlessly (`renamed_by_us` flag + create-only filter verified)

**Security**
- [ ] Logs do not expose tokens, refresh tokens, or full webhook payloads
- [ ] Tokens are encrypted at rest with AES-GCM
- [ ] Job routes require QStash signature or shared secret
- [ ] Rate limits applied on public share page, regenerate, manual rename, auth callback

**Compliance**
- [ ] Privacy policy URL is live
- [ ] Terms page URL is live
- [ ] Strava brand guidelines followed (Connect button asset, attribution on cards, no use of Strava name in app name)
- [ ] No Strava data is sent to any AI training pipeline
- [ ] Strava app review submitted (and approved before public launch)
- [ ] GIPHY production API key approved
- [ ] Test Strava athlete account documented for future reviews

---

## 25. Launch Strategy

## 25.1 Initial Audience

Start with:

- Indonesian running communities
- small run clubs
- tech friends who use Strava
- office running groups
- cycling groups

## 25.2 Share Hooks

Use funny copy:

```txt
“Your Strava activity has been emotionally reviewed.”
“Every run deserves a reaction GIF.”
“Turn your suffering into content.”
“Your pace collapse, now with GIFs.”
```

## 25.3 Viral Mechanics

Every share card should include:

```txt
bonked.app
small watermark
public share URL
```

Add optional CTA:

```txt
“Generate yours”
```

## 25.4 TikTok / Reels Content

Post sample cards:

- “POV: your easy run became a boss fight”
- “When the first km pace was a lie”
- “Types of runners as GIFs”
- “Your Strava activity got roasted”

---

## 26. Best First Version

Build this first:

```txt
Connect Strava
→ receive new activity
→ classify mood
→ pick GIF
→ generate caption
→ generate share card
→ user shares card
```

Do **not** start with clubs, leaderboards, complex AI, or mobile apps.

The most important MVP question:

> Will runners share a funny activity reaction card?

If yes, build the rest.

---

## 27. Useful References

- Strava API Reference: https://developers.strava.com/docs/reference/
- Strava Getting Started / OAuth: https://developers.strava.com/docs/getting-started/
- Strava Webhooks: https://developers.strava.com/docs/webhooks/
- Strava Brand Guidelines: https://developers.strava.com/guidelines/
- GIPHY API Quickstart: https://developers.giphy.com/docs/api/
- GIPHY API Endpoints: https://developers.giphy.com/docs/api/endpoint/

---

## 28. Risks & Open Questions

A short, honest list of what could derail the MVP and what's still unresolved. Keep this updated as decisions land — anything still on this list is a blocker for launch.

## 28.1 Known Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Strava app review denied or delayed | Medium | High — can't onboard >1 athlete | Submit early (end of week 5), have privacy/terms ready, follow brand guidelines |
| Rename loop triggers webhook storm | Medium | High — quota burn, possibly app suspension | Idempotency key + `renamed_by_us` flag + filter `update` events |
| GIPHY content surfaces an offensive GIF | Medium | High — brand damage | Enforce `rating=pg` default, allow user override only after onboarding warning, "report this GIF" button |
| Captions read as cruel rather than playful | Medium | Medium | Hand-curated templates first, AI later, never mention injury/body/weight |
| Card share rate too low to be viral | Medium | High — kills the loop | Measure week 1; if <10% of generated cards get shared, pivot the hook before adding features |
| Strava rate-limited mid-launch | Low | High | Cache `raw_activity`, monitor `X-RateLimit-Usage`, request quota increase pre-launch |
| Webhook subscription disabled by Strava | Low | High | Return 200 fast, dedupe, monitor for Strava's disable email |
| AI caption costs balloon | Low | Low | Templates first; AI is a v2 toggle, not MVP |

## 28.2 Open Questions

Decisions that still need an answer before or during build. Move resolved ones to project notes; let unresolved ones force a conversation.

- **GIF on card: animated or static?** Section 14.2 recommends static for MVP — confirm before building the render pipeline.
- **Email or in-app delivery of new cards?** Plan implies dashboard-only. Email opens a deliverability and unsubscribe surface. MVP: dashboard + optional browser push?
- **Storage budget for cards.** Are we keeping every card forever, or purging after 90 days for inactive users? Affects Cloudinary cost trajectory.
- **What's the "delete my account" SLA?** GDPR says 30 days; we should be faster.
- **Soft launch geography.** Indonesia first per section 25.1 — does that affect humour-style defaults (English vs. Bahasa Indonesia captions)?
- **Do we ever process historical activities?** Currently MVP is webhook-only (new activities). One-time backfill for newly connected users could be a hook ("here are the last 5 runs we'd have reacted to"), but it's a quota hog.
- **Who owns moderation if a captioned card is reported?** Need a contact path before a viral roast lands wrong.

## 28.3 Decisions Made

Record decisions here as they're settled, with date. This is your memory of why something is the way it is when you revisit in three months.

- `_YYYY-MM-DD` — _example entry: "Decided to ship static PNG cards. Reason: faster path to first share, avoids serverless render-worker complexity. Revisit if share rate is below target."_
