// Strava API client. OAuth + activity fetch + token refresh.
// Sections 17.2 (token refresh), 10.2 (processing job) of the plan.

import { decrypt, encrypt } from "./crypto";
import { dbAdmin, type UserRow } from "./db";
import { env } from "./env";

const STRAVA_OAUTH = "https://www.strava.com/oauth";
const STRAVA_API = "https://www.strava.com/api/v3";

export type StravaTokenResponse = {
  token_type: string;
  expires_at: number; // unix seconds
  expires_in: number;
  refresh_token: string;
  access_token: string;
  athlete?: StravaAthlete;
};

export type StravaAthlete = {
  id: number;
  username: string | null;
  firstname: string | null;
  lastname: string | null;
  profile: string | null;
};

export type StravaActivity = {
  id: number;
  name: string;
  type: string;
  sport_type?: string;
  distance: number; // meters
  moving_time: number; // seconds
  elapsed_time: number; // seconds
  total_elevation_gain: number;
  average_speed: number;
  max_speed: number;
  start_date: string;
  start_date_local: string;
  timezone: string;
  achievement_count?: number;
  kudos_count?: number;
  private?: boolean;
  manual?: boolean;
  athlete?: { id: number };
};

export class StravaError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function authorizeUrl(opts: { state: string; redirectUri: string }): string {
  const e = env();
  const params = new URLSearchParams({
    client_id: e.STRAVA_CLIENT_ID,
    redirect_uri: opts.redirectUri,
    response_type: "code",
    approval_prompt: "auto",
    scope: "read,activity:read,activity:write",
    state: opts.state,
  });
  return `${STRAVA_OAUTH}/authorize?${params.toString()}`;
}

export async function exchangeCode(code: string): Promise<StravaTokenResponse> {
  const e = env();
  const res = await fetch(`${STRAVA_OAUTH}/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      client_id: e.STRAVA_CLIENT_ID,
      client_secret: e.STRAVA_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    throw new StravaError(res.status, `Strava token exchange failed: ${await res.text()}`);
  }
  return (await res.json()) as StravaTokenResponse;
}

export async function refreshToken(refresh: string): Promise<StravaTokenResponse> {
  const e = env();
  const res = await fetch(`${STRAVA_OAUTH}/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      client_id: e.STRAVA_CLIENT_ID,
      client_secret: e.STRAVA_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: refresh,
    }),
  });
  if (!res.ok) {
    throw new StravaError(res.status, `Strava refresh failed: ${await res.text()}`);
  }
  return (await res.json()) as StravaTokenResponse;
}

// Section 17.2 — refresh if the access token expires within 60s.
export async function getValidAccessToken(user: UserRow): Promise<string> {
  const expiresAt = new Date(user.token_expires_at).getTime();
  if (expiresAt > Date.now() + 60_000) {
    return decrypt(user.access_token_encrypted);
  }

  const refreshed = await refreshToken(decrypt(user.refresh_token_encrypted));
  await dbAdmin()
    .from("users")
    .update({
      access_token_encrypted: encrypt(refreshed.access_token),
      refresh_token_encrypted: encrypt(refreshed.refresh_token),
      token_expires_at: new Date(refreshed.expires_at * 1000).toISOString(),
      needs_reauth: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  return refreshed.access_token;
}

export async function fetchActivity(
  activityId: number,
  accessToken: string,
): Promise<StravaActivity> {
  const res = await fetch(`${STRAVA_API}/activities/${activityId}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new StravaError(res.status, `Strava activity fetch failed: ${res.status}`);
  }
  return (await res.json()) as StravaActivity;
}

export async function updateActivityName(
  activityId: number,
  name: string,
  accessToken: string,
): Promise<void> {
  const res = await fetch(`${STRAVA_API}/activities/${activityId}`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    throw new StravaError(res.status, `Strava activity update failed: ${res.status}`);
  }
}
