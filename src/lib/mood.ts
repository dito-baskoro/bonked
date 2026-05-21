// Mood classifier per section 11.2 of the plan.
//
// Order matters: achievement-based heroic checks fire before time-of-day, so a
// 21k PR at 5am still reads as `heroic` instead of `unhinged`.

export type Mood =
  | "heroic"
  | "suffering"
  | "chaotic"
  | "lazy"
  | "unhinged"
  | "recovery"
  | "humble_brag"
  | "bonked";

export type ActivityInput = {
  type?: string | null;
  distance?: number | null; // meters
  moving_time?: number | null; // seconds
  elapsed_time?: number | null; // seconds
  total_elevation_gain?: number | null;
  start_date_local?: string | null;
  achievement_count?: number | null;
};

export function classifyMood(a: ActivityInput): Mood {
  const distanceKm = (a.distance ?? 0) / 1000;
  const movingMin = (a.moving_time ?? 0) / 60;
  const elapsedMin = (a.elapsed_time ?? 0) / 60;
  const startHour = a.start_date_local
    ? new Date(a.start_date_local).getHours()
    : 12;
  const elevation = a.total_elevation_gain ?? 0;
  const achievements = a.achievement_count ?? 0;
  const type = a.type ?? "Workout";

  // bonked: weak proxy for late-activity collapse.
  const stopRatio = elapsedMin > 0 ? (elapsedMin - movingMin) / elapsedMin : 0;
  if (movingMin >= 30 && stopRatio > 0.25) return "bonked";

  // heroic first so PRs at weird hours still feel like wins.
  if (achievements >= 3) return "heroic";
  if (distanceKm >= 21 && type === "Run") return "heroic";
  if (distanceKm >= 80 && type === "Ride") return "heroic";

  if (elevation >= 500) return "suffering";
  if (movingMin >= 180) return "suffering";

  if (startHour <= 4 || startHour >= 23) return "unhinged";

  if (distanceKm < 2 && type === "Run") return "lazy";
  if (movingMin < 10) return "lazy";

  return "recovery";
}
