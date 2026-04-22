import { NextResponse } from "next/server";
import { llmGenerate, MODEL_SONNET } from "@/lib/llm";
import { supabaseAdmin } from "@/lib/supabase/server";
import { buildFeedbackPrompt } from "@/lib/prompts/feedback";
import type { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

// GET /api/session/feedback?session_id=...
// Returns an existing report if present, otherwise generates one.
export async function GET(req: Request) {
  const anonId = req.headers.get("x-anon-id");
  if (!anonId) {
    return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
  }
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("session_id");
  if (!sessionId) {
    return NextResponse.json({ error: "missing session_id" }, { status: 400 });
  }
  return handleFeedback(sessionId, anonId);
}

// POST — same, but explicit body shape.
export async function POST(req: Request) {
  const anonId = req.headers.get("x-anon-id");
  if (!anonId) {
    return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    session_id?: string;
  };
  if (!body.session_id) {
    return NextResponse.json({ error: "missing session_id" }, { status: 400 });
  }
  return handleFeedback(body.session_id, anonId);
}

async function handleFeedback(sessionId: string, anonId: string) {
  try {
    // Return cached report if one exists.
    const { data: existing } = await supabaseAdmin
      .from("feedback_report")
      .select("*")
      .eq("session_id", sessionId)
      .maybeSingle();
    if (existing) {
      return NextResponse.json(existing);
    }

    // Load session + persona + messages.
    const { data: session, error: sessionErr } = await supabaseAdmin
      .from("session")
      .select("id, parent_persona_id, topic, user_fear, anon_id")
      .eq("id", sessionId)
      .eq("anon_id", anonId)
      .maybeSingle();
    if (sessionErr) {
      return NextResponse.json({ error: sessionErr.message }, { status: 500 });
    }
    if (!session) {
      return NextResponse.json({ error: "session not found" }, { status: 404 });
    }

    const { data: persona } = await supabaseAdmin
      .from("parent_persona")
      .select("generated_summary")
      .eq("id", session.parent_persona_id)
      .maybeSingle();
    if (!persona) {
      return NextResponse.json({ error: "persona not found" }, { status: 404 });
    }

    const { data: messages } = await supabaseAdmin
      .from("message")
      .select("id, session_id, role, content, created_at, metadata")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    const conversation = (messages ?? []) as ChatMessage[];

    if (conversation.filter((m) => m.role !== "system").length < 2) {
      return NextResponse.json(
        { error: "conversation too short for feedback" },
        { status: 400 },
      );
    }

    const prompt = buildFeedbackPrompt({
      personaSummary: persona.generated_summary,
      userIntent: session.topic,
      userFear: session.user_fear,
      conversation,
    });

    const fullText = await llmGenerate({
      model: MODEL_SONNET,
      system: "",
      messages: [{ role: "user", content: prompt }],
      maxTokens: 2048,
      temperature: 0.7,
    });

    // Split markdown vs JSON on the delimiter.
    const DELIM = "---JSON---";
    const idx = fullText.indexOf(DELIM);
    let markdown = fullText;
    let parsed: Record<string, unknown> = {};
    if (idx >= 0) {
      markdown = fullText.slice(0, idx).trim();
      const jsonPart = fullText.slice(idx + DELIM.length).trim();
      // Tolerate accidental code fences.
      const cleaned = jsonPart
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();
      try {
        parsed = JSON.parse(cleaned) as Record<string, unknown>;
      } catch {
        // Fall through — we still save the markdown.
      }
    }

    const row = {
      session_id: sessionId,
      overall_assessment:
        (parsed.overall_assessment as string | undefined) ?? "",
      what_worked: (parsed.what_worked as unknown[]) ?? [],
      what_to_try: (parsed.what_to_try as unknown[]) ?? [],
      relationship_insight:
        (parsed.relationship_insight as string | undefined) ?? "",
      next_suggestions: (parsed.next_suggestions as unknown[]) ?? [],
      observation: (parsed.observation as string | null) ?? null,
      full_markdown: markdown,
    };

    const { data: inserted, error: insertErr } = await supabaseAdmin
      .from("feedback_report")
      .insert(row)
      .select("*")
      .single();

    if (insertErr) {
      // Race: a concurrent request (e.g. React Strict Mode double-mount in
      // dev, or a user double-clicking End) already inserted a row for this
      // session. The unique constraint on feedback_report.session_id means
      // our insert fails with 23505. Treat that as success — re-fetch and
      // return the row the other caller wrote. Makes the endpoint idempotent.
      const isUniqueViolation =
        insertErr.code === "23505" ||
        /duplicate key/i.test(insertErr.message ?? "");
      if (isUniqueViolation) {
        const { data: winner, error: refetchErr } = await supabaseAdmin
          .from("feedback_report")
          .select("*")
          .eq("session_id", sessionId)
          .single();
        if (refetchErr || !winner) {
          return NextResponse.json(
            { error: refetchErr?.message ?? "feedback report missing after conflict" },
            { status: 500 },
          );
        }
        return NextResponse.json(winner);
      }
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json(inserted);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
