import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { findUserById } from "@/lib/db";
import SettingsForm from "./settings-form";

export default async function SettingsPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/connect");

  const user = await findUserById(userId);
  if (!user) redirect("/connect");

  return (
    <main className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="mt-2 text-zinc-400">Tune how Bonked reacts to your activities.</p>

      <SettingsForm
        initial={{
          humor_style: user.humor_style as "playful" | "dry" | "savage",
          gif_rating: user.gif_rating as "g" | "pg" | "pg-13",
          auto_rename_enabled: user.auto_rename_enabled,
          auto_generate_enabled: user.auto_generate_enabled,
        }}
      />

      <p className="mt-12 text-xs text-zinc-600">
        <a href="/dashboard" className="underline">Back to dashboard</a>
      </p>
    </main>
  );
}
