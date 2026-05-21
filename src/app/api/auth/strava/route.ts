// GET /api/auth/strava — start the OAuth flow.
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { authorizeUrl } from "@/lib/strava";

export async function GET() {
  const state = randomBytes(16).toString("hex");
  const jar = await cookies();
  jar.set("bonked_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  const url = authorizeUrl({
    state,
    redirectUri: `${env().APP_URL}/api/auth/strava/callback`,
  });
  return NextResponse.redirect(url);
}
