import { NextResponse } from "next/server";
import { llmGenerate, MODEL_SONNET } from "@/lib/llm";
import { buildPersonaSummaryPrompt } from "@/lib/prompts/persona-summary";
import { checkRateLimit, jsonRateLimited } from "@/lib/rate-limit";
import { logError } from "@/lib/observability";
import type { OnboardingAnswers } from "@/lib/types";

export const runtime = "nodejs";

// Generates the 2-paragraph persona summary from onboarding answers.
// Uses Sonnet (not Haiku) — this is the hero screen; quality matters.
export async function POST(req: Request) {
  try {
    const anonId = req.headers.get("x-anon-id");
    if (!anonId) {
      return NextResponse.json({ error: "missing x-anon-id" }, { status: 400 });
    }

    const body = (await req.json()) as { answers?: OnboardingAnswers };
    if (!body.answers) {
      return NextResponse.json({ error: "missing answers" }, { status: 400 });
    }

    // Rate limit — this is the most expensive endpoint per call (Sonnet,
    // ~500 output tokens, no cache). Tight limits prevent bot abuse.
    const rl = await checkRateLimit(anonId, "persona_generate");
    if (!rl.ok) return jsonRateLimited(rl);

    const prompt = buildPersonaSummaryPrompt(body.answers);

    // The prompt itself does all the work; system is empty.
    const summary = await llmGenerate({
      model: MODEL_SONNET,
      system: "",
      messages: [{ role: "user", content: prompt }],
      maxTokens: 500,
      temperature: 0.7,
    });

    return NextResponse.json({ summary });
  } catch (err) {
    await logError(err, { endpoint: "persona/generate" });
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
