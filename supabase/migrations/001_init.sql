-- Bonked schema, MVP. Section 8 of the plan, plus renamed_by_us flag from 15.4.
-- Run via Supabase SQL editor or `supabase db push`.

create extension if not exists "pgcrypto";

create table if not exists users (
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
  needs_reauth boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists activities (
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

create index if not exists activities_user_id_idx on activities(user_id);
create index if not exists activities_created_at_idx on activities(created_at desc);

create table if not exists gifs (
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

create table if not exists share_cards (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references activities(id) on delete cascade,
  format text not null,
  image_url text not null,
  public_slug text unique not null,
  share_count integer default 0,
  created_at timestamptz default now()
);

create table if not exists webhook_events (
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

-- Idempotency key per section 10.1
create unique index if not exists webhook_events_dedup
  on webhook_events (strava_object_id, aspect_type, event_time);
