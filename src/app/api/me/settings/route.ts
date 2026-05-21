// PATCH /api/me/settings — update humor_style, gif_rating, auto_rename_enabled, auto_generate_enabled.
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserId } from "@/lib/auth";
import { dbAdmin } from "@/lib/db";

const schema = z.object({
  humor_style: z.enum(["playful", "dry", "savage"]).optional(),
  gif_rating: z.enum(["g", "pg", "pg-13"]).optional(),
  auto_rename_enabled: z.boolean().optional(),
  auto_generate_enabled: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  const { error } = await dbAdmin()
    .from("users")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", userId);

  if (error) return NextResponse.json({ error: "db_error" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
