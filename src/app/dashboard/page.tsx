import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { dbAdmin, findUserById } from "@/lib/db";

type ActivityRow = {
  id: string;
  strava_activity_id: number;
  strava_activity_type: string | null;
  original_name: string | null;
  generated_caption: string | null;
  mood: string | null;
  distance_meters: number | null;
  moving_time_seconds: number | null;
  status: string;
  created_at: string;
};

function formatDistance(m: number | null): string {
  if (m == null) return "—";
  return `${(m / 1000).toFixed(2)} km`;
}

function formatDuration(s: number | null): string {
  if (s == null) return "—";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}:${String(sec).padStart(2, "0")}`;
}

export default async function DashboardPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/connect");

  const user = await findUserById(userId);
  if (!user) redirect("/connect");

  const { data } = await dbAdmin()
    .from("activities")
    .select(
      "id, strava_activity_id, strava_activity_type, original_name, generated_caption, mood, distance_meters, moving_time_seconds, status, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  const activities = (data as ActivityRow[] | null) ?? [];

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-zinc-400">Hi {user.firstname ?? user.username ?? "athlete"}.</p>
        </div>
        <nav className="space-x-4 text-sm">
          <a href="/dashboard/settings" className="text-zinc-300 hover:text-white">
            Settings
          </a>
          <form action="/api/auth/logout" method="post" className="inline">
            <button className="text-zinc-300 hover:text-white" type="submit">
              Logout
            </button>
          </form>
        </nav>
      </header>

      {user.needs_reauth ? (
        <p className="mt-6 rounded-md bg-yellow-900/40 px-4 py-3 text-sm text-yellow-200">
          Strava connection expired. <a href="/api/auth/strava" className="underline">Reconnect</a>.
        </p>
      ) : null}

      <section className="mt-10 space-y-4">
        {activities.length === 0 ? (
          <p className="text-zinc-500">
            No activities yet. Finish a Strava activity and we&apos;ll react within ~30 seconds of
            it uploading.
          </p>
        ) : (
          activities.map((a) => (
            <article
              key={a.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-semibold">
                  {a.original_name ?? "Untitled"}{" "}
                  <span className="ml-2 text-xs text-zinc-500">{a.strava_activity_type}</span>
                </h2>
                <span className="text-xs uppercase tracking-wide text-zinc-500">
                  {a.mood ?? a.status}
                </span>
              </div>
              {a.generated_caption ? (
                <p className="mt-2 text-zinc-200">&ldquo;{a.generated_caption}&rdquo;</p>
              ) : null}
              <p className="mt-3 text-xs text-zinc-500">
                {formatDistance(a.distance_meters)} · {formatDuration(a.moving_time_seconds)}
              </p>
            </article>
          ))
        )}
      </section>

      <p className="mt-12 text-xs text-zinc-600">Data from Strava.</p>
    </main>
  );
}
