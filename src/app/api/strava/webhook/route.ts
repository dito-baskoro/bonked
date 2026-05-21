// Strava webhook endpoint. Section 10.1 of the plan.
//
// GET: subscription handshake. Strava sends ?hub.challenge=...&hub.verify_token=...
// and expects { "hub.challenge": "<echoed>" } back.
//
// POST: receive activity events. Be fast, idempotent, and only enqueue `create`.

import { NextResponse } from "next/server";
import { dbAdmin } from "@/lib/db";
import { env } from "@/lib/env";
import { qstash } from "@/lib/qstash";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode !== "subscribe" || token !== env().STRAVA_VERIFY_TOKEN || !challenge) {
    return NextResponse.json({ error: "invalid subscription" }, { status: 403 });
  }
  return NextResponse.json({ "hub.challenge": challenge });
}

type StravaWebhookPayload = {
  object_id: number;
  object_type: "activity" | "athlete";
  aspect_type: "create" | "update" | "delete";
  owner_id: number;
  subscription_id: number;
  event_time: number;
  updates?: Record<string, unknown>;
};

export async function POST(req: Request) {
  let payload: StravaWebhookPayload;
  try {
    payload = (await req.json()) as StravaWebhookPayload;
  } catch {
    return NextResponse.json({ ok: true });
  }

  if (
    typeof payload.object_id !== "number" ||
    typeof payload.owner_id !== "number" ||
    !payload.aspect_type ||
    !payload.object_type
  ) {
    return NextResponse.json({ ok: true });
  }

  const eventTime = new Date((payload.event_time ?? Math.floor(Date.now() / 1000)) * 1000);

  // Idempotent insert via the unique constraint on (strava_object_id, aspect_type, event_time).
  // Postgres returns the inserted row on insert, empty on conflict.
  const { data: inserted, error: insertErr } = await dbAdmin()
    .from("webhook_events")
    .insert({
      strava_object_id: payload.object_id,
      strava_owner_id: payload.owner_id,
      aspect_type: payload.aspect_type,
      object_type: payload.object_type,
      event_time: eventTime.toISOString(),
      updates: payload.updates ?? null,
      raw_payload: payload,
      status: "received",
    })
    .select("id")
    .maybeSingle();

  if (insertErr) {
    // 23505 = unique violation = duplicate event. That's the happy path.
    if (insertErr.code === "23505") {
      return NextResponse.json({ ok: true, deduped: true });
    }
    console.error("webhook insert failed", insertErr);
    // Still return 200 so Strava doesn't retry storm us.
    return NextResponse.json({ ok: true });
  }

  if (payload.object_type !== "activity") return NextResponse.json({ ok: true });
  if (payload.aspect_type !== "create") return NextResponse.json({ ok: true });

  const e = env();
  const jobUrl = `${e.APP_URL}/api/jobs/process-strava-event`;

  if (e.QSTASH_TOKEN) {
    try {
      await qstash().publishJSON({
        url: jobUrl,
        body: { webhook_event_id: inserted?.id, ...payload },
        delay: 30,
      });
    } catch (err) {
      console.error("qstash enqueue failed", err);
    }
  } else {
    // Local dev fallback: invoke the job directly (no queue, no delay).
    console.warn("[webhook] QSTASH_TOKEN missing — calling job inline (dev only)");
    void fetch(jobUrl, {
      method: "POST",
      headers: { "content-type": "application/json", "x-bonked-dev-bypass": "1" },
      body: JSON.stringify({ webhook_event_id: inserted?.id, ...payload }),
    }).catch((err) => console.error("inline job invocation failed", err));
  }

  return NextResponse.json({ ok: true });
}
