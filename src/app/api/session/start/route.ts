import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";

// POST — start a new session.
// Body: { persona_id, topic, user_fear }
export async function POST(req: Request) {
  try {
    const anonId = req.headers.get("x-anon-id");
    if (!anonId) {
      return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
    }

    const body = (await req.json()) as {
      persona_id?: string;
      topic?: string;
      user_fear?: string;
    };
    if (!body.persona_id || !body.topic || !body.user_fear) {
      return NextResponse.json(
        { error: "missing persona_id, topic, or user_fear" },
        { status: 400 },
      );
    }

    // Verify persona ownership.
    const { data: persona, error: personaErr } = await supabaseAdmin
      .from("parent_persona")
      .select("id")
      .eq("id", body.persona_id)
      .eq("anon_id", anonId)
      .maybeSingle();
    if (personaErr) {
      return NextResponse.json({ error: personaErr.message }, { status: 500 });
    }
    if (!persona) {
      return NextResponse.json({ error: "persona not found" }, { status: 404 });
    }

    const { data, error } = await supabaseAdmin
      .from("session")
      .insert({
        anon_id: anonId,
        parent_persona_id: body.persona_id,
        topic: body.topic,
        user_fear: body.user_fear,
        status: "in_progress",
        turn_count: 0,
      })
      .select("id")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ session_id: data.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
