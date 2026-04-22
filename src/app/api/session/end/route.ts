import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";

// POST — mark a session ended.
// Body: { session_id }
export async function POST(req: Request) {
  try {
    const anonId = req.headers.get("x-anon-id");
    if (!anonId) {
      return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
    }

    const body = (await req.json()) as { session_id?: string };
    if (!body.session_id) {
      return NextResponse.json(
        { error: "missing session_id" },
        { status: 400 },
      );
    }

    const { error } = await supabaseAdmin
      .from("session")
      .update({ status: "ended", ended_at: new Date().toISOString() })
      .eq("id", body.session_id)
      .eq("anon_id", anonId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
