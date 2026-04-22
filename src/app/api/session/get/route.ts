import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";

// GET /api/session/get?id=...
// Returns session + its messages, ownership-scoped by x-anon-id.
export async function GET(req: Request) {
  try {
    const anonId = req.headers.get("x-anon-id");
    if (!anonId) {
      return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "missing id" }, { status: 400 });
    }

    const { data: session, error } = await supabaseAdmin
      .from("session")
      .select(
        "id, anon_id, parent_persona_id, topic, user_fear, started_at, ended_at, status, turn_count",
      )
      .eq("id", id)
      .eq("anon_id", anonId)
      .maybeSingle();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!session) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }

    const { data: messages } = await supabaseAdmin
      .from("message")
      .select("id, session_id, role, content, created_at, metadata")
      .eq("session_id", id)
      .order("created_at", { ascending: true });

    const { data: persona } = await supabaseAdmin
      .from("parent_persona")
      .select("id, name, relation, generated_summary")
      .eq("id", session.parent_persona_id)
      .maybeSingle();

    return NextResponse.json({
      session,
      messages: messages ?? [],
      persona,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
