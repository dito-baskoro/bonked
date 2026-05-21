"use client";

import { useState } from "react";

type Initial = {
  humor_style: "playful" | "dry" | "savage";
  gif_rating: "g" | "pg" | "pg-13";
  auto_rename_enabled: boolean;
  auto_generate_enabled: boolean;
};

export default function SettingsForm({ initial }: { initial: Initial }) {
  const [state, setState] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/me/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(state),
    });
    setSaving(false);
    setSaved(res.ok);
  }

  return (
    <form
      className="mt-8 space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <label className="block">
        <span className="text-sm font-medium">Humor style</span>
        <select
          className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2"
          value={state.humor_style}
          onChange={(e) => setState({ ...state, humor_style: e.target.value as Initial["humor_style"] })}
        >
          <option value="playful">Playful</option>
          <option value="dry">Dry</option>
          <option value="savage">Savage</option>
        </select>
      </label>

      <label className="block">
        <span className="text-sm font-medium">GIF rating</span>
        <select
          className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2"
          value={state.gif_rating}
          onChange={(e) => setState({ ...state, gif_rating: e.target.value as Initial["gif_rating"] })}
        >
          <option value="g">G</option>
          <option value="pg">PG</option>
          <option value="pg-13">PG-13</option>
        </select>
      </label>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={state.auto_generate_enabled}
          onChange={(e) => setState({ ...state, auto_generate_enabled: e.target.checked })}
        />
        <span className="text-sm">Auto-generate reactions for new activities</span>
      </label>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={state.auto_rename_enabled}
          onChange={(e) => setState({ ...state, auto_rename_enabled: e.target.checked })}
        />
        <span className="text-sm">
          Auto-rename my Strava activity (only if the title looks default)
        </span>
      </label>

      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-orange-600 px-5 py-2 font-medium text-white disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save"}
      </button>
      {saved ? <span className="ml-3 text-sm text-green-400">Saved.</span> : null}
    </form>
  );
}
