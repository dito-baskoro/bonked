// POST /api/auth/logout — clear session cookie.
import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { env } from "@/lib/env";

export async function POST() {
  await clearSessionCookie();
  return NextResponse.redirect(`${env().APP_URL}/`, { status: 303 });
}
