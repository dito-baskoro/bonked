// /connect — landing page for users who haven't authed yet.
// In production replace the button below with Strava's official "Connect with Strava"
// asset (see https://developers.strava.com/guidelines/ — required by the brand guidelines).

type SearchParams = Promise<{ error?: string }>;

export default async function ConnectPage({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams;

  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-3xl font-bold">Connect your Strava</h1>
      <p className="mt-4 text-zinc-400">
        We&apos;ll watch for new activities and send back a reaction.
      </p>

      {error ? (
        <p className="mt-6 rounded-md bg-red-900/40 px-4 py-3 text-sm text-red-300">
          Couldn&apos;t connect: <code>{error}</code>
        </p>
      ) : null}

      <a
        href="/api/auth/strava"
        className="mt-10 inline-block rounded-full bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-500"
      >
        Connect with Strava
      </a>

      <p className="mt-8 text-xs text-zinc-500">
        We request the <code>activity:read</code> scope, plus <code>activity:write</code> only if
        you turn on the optional auto-rename feature. You can disconnect at any time.
      </p>
    </main>
  );
}
