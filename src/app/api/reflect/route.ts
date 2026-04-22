import { NextResponse } from "next/server";
import { llmGenerate, MODEL_HAIKU } from "@/lib/llm";
import { supabaseAdmin } from "@/lib/supabase/server";
import { buildReflectPrompt } from "@/lib/prompts/reflect";
import { checkRateLimit, jsonRateLimited } from "@/lib/rate-limit";
import { logError } from "@/lib/observability";
import type { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

// POST /api/reflect — analyze the user's own message (mid-conversation).
// Body: { session_id, message_id }
// Response: { reflection, cached }
export async function POST(req: Request) {
  try {
    const anonId = req.headers.get("x-anon-id");
    if (!anonId) {
      return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
    }

    const body = (await req.json()) as {
      session_id?: string;
      message_id?: string;
    };
    if (!body.session_id || !body.message_id) {
      return NextResponse.json(
        { error: "missing session_id or message_id" },
        { status: 400 },
      );
    }

    // Ownership via session row.
    const { data: session, error: sessionErr } = await supabaseAdmin
      .from("session")
      .select("id, parent_persona_id, anon_id")
      .eq("id", body.session_id)
      .eq("anon_id", anonId)
      .maybeSingle();
    if (sessionErr) {
      return NextResponse.json({ error: sessionErr.message }, { status: 500 });
    }
    if (!session) {
      return NextResponse.json({ error: "session not found" }, { status: 404 });
    }

    // Load target message.
    const { data: target, error: targetErr } = await supabaseAdmin
      .from("message")
      .select("id, role, content, metadata")
      .eq("id", body.message_id)
      .eq("session_id", body.session_id)
      .maybeSingle();
    if (targetErr) {
      return NextResponse.json({ error: targetErr.message }, { status: 500 });
    }
    if (!target) {
      return NextResponse.json({ error: "message not found" }, { status: 404 });
    }
    if (target.role !== "user") {
      return NextResponse.json(
        { error: "only user messages can be reflected on" },
        { status: 400 },
      );
    }

    const cached =
      target.metadata &&
      typeof target.metadata === "object" &&
      (target.metadata as Record<string, unknown>).self_reflection;
    if (typeof cached === "string" && cached.length > 0) {
      return NextResponse.json({ reflection: cached, cached: true });
    }

    // About to hit Haiku — enforce rate limit now (after cache check).
    const rl = await checkRateLimit(anonId, "reflect");
    if (!rl.ok) return jsonRateLimited(rl);

    // Persona summary for context.
    const { data: persona } = await supabaseAdmin
      .from("parent_persona")
      .select("generated_summary")
      .eq("id", session.parent_persona_id)
      .maybeSingle();
    if (!persona) {
      return NextResponse.json({ error: "persona not found" }, { status: 404 });
    }

    // Window: up to 6 messages before target + target itself.
    const { data: context } = await supabaseAdmin
      .from("message")
      .select("id, session_id, role, content, created_at, metadata")
      .eq("session_id", body.session_id)
      .order("created_at", { ascending: true });

    const all = (context ?? []) as ChatMessage[];
    const targetIdx = all.findIndex((m) => m.id === body.message_id);
    const sliceStart = Math.max(0, targetIdx - 6);
    const window = all.slice(sliceStart, targetIdx + 1);

    const prompt = buildReflectPrompt({
      personaSummary: persona.generated_summary,
      conversation: window,
      targetMessage: target.content,
    });

    const reflection = await llmGenerate({
      model: MODEL_HAIKU,
      system: "",
      messages: [{ role: "user", content: prompt }],
      maxTokens: 300,
      temperature: 0.6,
    });

    // Persist into metadata.self_reflection.
    const nextMetadata = {
      ...(target.metadata as Record<string, unknown>),
      self_reflection: reflection,
    };
    await supabaseAdmin
      .from("message")
      .update({ metadata: nextMetadata })
      .eq("id", body.message_id);

    return NextResponse.json({ reflection, cached: false });
  } catch (err) {
    await logError(err, { endpoint: "reflect" });
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
