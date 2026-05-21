import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <h1 className="text-5xl font-bold tracking-tight">Bonked</h1>
      <p className="mt-4 text-xl text-zinc-400">
        Every activity deserves a reaction GIF.
      </p>
      <p className="mt-8 text-zinc-300">
        Bonked connects to your Strava, watches for new activities, and sends back a funny
        caption, a GIF, and a share card you can drop into your group chat.
      </p>
      <div className="mt-12">
        <Link
          href="/connect"
          className="inline-block rounded-full bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-500"
        >
          Connect Strava
        </Link>
      </div>
      <p className="mt-6 text-xs text-zinc-500">
        Powered by Strava. Independent app, not affiliated with Strava Inc.
      </p>
    </main>
  );
}
