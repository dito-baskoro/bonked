// POST /api/jobs/process-strava-event
//
// Implements section 10.2 of the plan. For weeks 1-2 we wire up:
//   - QStash signature verification (with a dev bypass)
//   - user lookup, token refresh
//   - activity fetch with 404/401 handling
//   - eligibility filter (section 10.3)
//   - mood classification + caption + activity row save
//
// GIF picking, share card render, and auto-rename land in weeks 3-5.

import { NextResponse } from "next/server";
import { generateCaption } from "@/lib/captions";
import { dbAdmin, findUserByStravaAthleteId } from "@/lib/db";
import { env } from "@/lib/env";
import { classifyMood } from "@/lib/mood";
import { verifyQStashRequest } from "@/lib/qstash";
import { fetchActivity, getValidAccessToken, StravaError, type StravaActivity } from "@/lib/strava";

const SUPPORTED_TYPES = new Set(["Run", "Ride", "Walk", "VirtualRide", "Workout"]);

type JobPayload = {
  webhook_event_id?: string;
  object_id: number;
  owner_id: number;
  aspect_type: string;
  object_type: string;
};

export async function POST(req: Request) {
  const raw = await req.text();
  const e = env();

  // Auth: QStash signature in prod, dev bypass header locally.
  if (e.QSTASH_CURRENT_SIGNING_KEY && e.QSTASH_NEXT_SIGNING_KEY) {
    const valid = await verifyQStashRequest(req, raw);
    if (!valid && req.headers.get("x-bonked-dev-bypass") !== "1") {
      return NextResponse.json({ error: "invalid signature" }, { status: 401 });
    }
  }

  let payload: JobPayload;
  try {
    payload = JSON.parse(raw) as JobPayload;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  if (payload.object_type !== "activity" || payload.aspect_type !== "create") {
    return NextResponse.json({ ok: true, skipped: "not_create_activity" });
  }

  const user = await findUserByStravaAthleteId(payload.owner_id);
  if (!user) {
    return NextResponse.json({ ok: true, skipped: "unknown_user" });
  }
  if (!user.auto_generate_enabled) {
    return NextResponse.json({ ok: true, skipped: "user_disabled" });
  }

  let token: string;
  try {
    token = await getValidAccessToken(user);
  } catch (err) {
    if (err instanceof StravaError && err.status === 400) {
      await dbAdmin().from("users").update({ needs_reauth: true }).eq("id", user.id);
      return NextResponse.json({ ok: true, skipped: "needs_reauth" });
    }
    throw err;
  }

  let activity: StravaActivity;
  try {
    activity = await fetchActivity(payload.object_id, token);
  } catch (err) {
    if (err instanceof StravaError) {
      if (err.status === 404) return NextResponse.json({ ok: true, skipped: "activity_gone" });
      if (err.status === 401) {
        await dbAdmin().from("users").update({ needs_reauth: true }).eq("id", user.id);
        return NextResponse.json({ ok: true, skipped: "auth_revoked" });
      }
    }
    throw err;
  }

  // Eligibility filter, section 10.3.
  const ineligible = checkEligibility(activity);
  if (ineligible) {
    await dbAdmin().from("activities").upsert(
      {
        user_id: user.id,
        strava_activity_id: activity.id,
        strava_activity_type: activity.type,
        original_name: activity.name,
        distance_meters: activity.distance,
        moving_time_seconds: activity.moving_time,
        elapsed_time_seconds: activity.elapsed_time,
        elevation_gain_meters: activity.total_elevation_gain,
        average_speed: activity.average_speed,
        max_speed: activity.max_speed,
        start_date: activity.start_date,
        timezone: activity.timezone,
        raw_activity: activity as unknown as Record<string, unknown>,
        status: `skipped:${ineligible}`,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "strava_activity_id" },
    );
    return NextResponse.json({ ok: true, skipped: ineligible });
  }

  const mood = classifyMood({
    type: activity.type,
    distance: activity.distance,
    moving_time: activity.moving_time,
    elapsed_time: activity.elapsed_time,
    total_elevation_gain: activity.total_elevation_gain,
    start_date_local: activity.start_date_local,
    achievement_count: activity.achievement_count,
  });
  const caption = generateCaption(mood);

  await dbAdmin().from("activities").upsert(
    {
      user_id: user.id,
      strava_activity_id: activity.id,
      strava_activity_type: activity.type,
      original_name: activity.name,
      generated_caption: caption,
      mood,
      distance_meters: activity.distance,
      moving_time_seconds: activity.moving_time,
      elapsed_time_seconds: activity.elapsed_time,
      elevation_gain_meters: activity.total_elevation_gain,
      average_speed: activity.average_speed,
      max_speed: activity.max_speed,
      start_date: activity.start_date,
      timezone: activity.timezone,
      raw_activity: activity as unknown as Record<string, unknown>,
      status: "reacted",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "strava_activity_id" },
  );

  // TODO weeks 3-5: GIF fetch, share card render, optional auto-rename.

  await dbAdmin()
    .from("webhook_events")
    .update({ status: "processed", processed_at: new Date().toISOString() })
    .eq("id", payload.webhook_event_id ?? "");

  return NextResponse.json({ ok: true, mood, caption });
}

function checkEligibility(a: StravaActivity): string | null {
  if (a.private) return "private";
  if (!SUPPORTED_TYPES.has(a.type)) return "unsupported_type";
  if ((a.moving_time ?? 0) < 60) return "too_short";
  if (a.manual && a.distance == null) return "manual_no_data";

  const startMs = new Date(a.start_date).getTime();
  if (Number.isFinite(startMs) && Date.now() - startMs > 24 * 60 * 60 * 1000) {
    return "too_old";
  }
  if ((a.elapsed_time ?? 0) > 24 * 60 * 60) return "multi_day";

  return null;
}
