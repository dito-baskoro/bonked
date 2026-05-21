import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

// Service-role client. Only use on the server.
let _admin: SupabaseClient | null = null;

export function dbAdmin(): SupabaseClient {
  if (_admin) return _admin;
  const e = env();
  _admin = createClient(e.SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _admin;
}

export type UserRow = {
  id: string;
  strava_athlete_id: number;
  username: string | null;
  firstname: string | null;
  lastname: string | null;
  profile_url: string | null;
  access_token_encrypted: string;
  refresh_token_encrypted: string;
  token_expires_at: string;
  auto_generate_enabled: boolean;
  auto_rename_enabled: boolean;
  humor_style: string;
  gif_rating: string;
  needs_reauth: boolean;
  created_at: string;
  updated_at: string;
};

export async function findUserByStravaAthleteId(
  athleteId: number,
): Promise<UserRow | null> {
  const { data, error } = await dbAdmin()
    .from("users")
    .select("*")
    .eq("strava_athlete_id", athleteId)
    .maybeSingle();
  if (error) throw error;
  return (data as UserRow) ?? null;
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const { data, error } = await dbAdmin()
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as UserRow) ?? null;
}
