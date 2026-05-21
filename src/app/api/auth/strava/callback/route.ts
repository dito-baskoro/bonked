// GET /api/auth/strava/callback — finish OAuth, upsert user, set session cookie.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { encrypt } from "@/lib/crypto";
import { dbAdmin } from "@/lib/db";
import { env } from "@/lib/env";
import { exchangeCode } from "@/lib/strava";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    return NextResponse.redirect(`${env().APP_URL}/connect?error=${error}`);
  }
  if (!code || !state) {
    return NextResponse.redirect(`${env().APP_URL}/connect?error=missing_params`);
  }

  const jar = await cookies();
  const expectedState = jar.get("bonked_oauth_state")?.value;
  jar.delete("bonked_oauth_state");
  if (!expectedState || expectedState !== state) {
    return NextResponse.redirect(`${env().APP_URL}/connect?error=bad_state`);
  }

  const tokens = await exchangeCode(code);
  const athlete = tokens.athlete;
  if (!athlete) {
    return NextResponse.redirect(`${env().APP_URL}/connect?error=no_athlete`);
  }

  const now = new Date().toISOString();
  const userRow = {
    strava_athlete_id: athlete.id,
    username: athlete.username,
    firstname: athlete.firstname,
    lastname: athlete.lastname,
    profile_url: athlete.profile,
    access_token_encrypted: encrypt(tokens.access_token),
    refresh_token_encrypted: encrypt(tokens.refresh_token),
    token_expires_at: new Date(tokens.expires_at * 1000).toISOString(),
    needs_reauth: false,
    updated_at: now,
  };

  const { data, error: upsertErr } = await dbAdmin()
    .from("users")
    .upsert(userRow, { onConflict: "strava_athlete_id" })
    .select("id")
    .single();

  if (upsertErr || !data) {
    console.error("Failed to upsert user", upsertErr);
    return NextResponse.redirect(`${env().APP_URL}/connect?error=db_error`);
  }

  await setSessionCookie(data.id);
  return NextResponse.redirect(`${env().APP_URL}/dashboard`);
}
