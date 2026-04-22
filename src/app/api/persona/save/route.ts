import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { buildPersonaSystemPrompt } from "@/lib/prompts/persona-system";
import type { OnboardingAnswers } from "@/lib/types";

export const runtime = "nodejs";

// POST — create a new parent_persona row.
// Body: { answers, summary }
export async function POST(req: Request) {
  try {
    const anonId = req.headers.get("x-anon-id");
    if (!anonId) {
      return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
    }

    const body = (await req.json()) as {
      answers?: OnboardingAnswers;
      summary?: string;
    };
    if (!body.answers || !body.summary) {
      return NextResponse.json(
        { error: "missing answers or summary" },
        { status: 400 },
      );
    }

    const a = body.answers;
    const systemPrompt = buildPersonaSystemPrompt(a);

    // Derive a name label for the persona (not shown yet, but useful).
    const name = a.q1_parent_label ?? a.q1_relation;

    const { data, error } = await supabaseAdmin
      .from("parent_persona")
      .insert({
        anon_id: anonId,
        name,
        relation: a.q1_relation,
        age: a.q2_age,
        region: [a.q3_province, a.q3_city].filter(Boolean).join(" · "),
        profession_category: a.q4_profession_category,
        onboarding_answers: a,
        generated_summary: body.summary,
        system_prompt_cache: systemPrompt,
      })
      .select("id")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ persona_id: data.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH — update an existing persona's summary.
// Body: { persona_id, summary }
// Does not recompile system_prompt_cache (original answers still drive the roleplay).
export async function PATCH(req: Request) {
  try {
    const anonId = req.headers.get("x-anon-id");
    if (!anonId) {
      return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
    }

    const body = (await req.json()) as {
      persona_id?: string;
      summary?: string;
    };
    if (!body.persona_id || typeof body.summary !== "string") {
      return NextResponse.json(
        { error: "missing persona_id or summary" },
        { status: 400 },
      );
    }

    const { error } = await supabaseAdmin
      .from("parent_persona")
      .update({ generated_summary: body.summary })
      .eq("id", body.persona_id)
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
