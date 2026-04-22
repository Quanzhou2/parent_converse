import { llmStreamTokens, MODEL_SONNET } from "@/lib/llm";
import { supabaseAdmin } from "@/lib/supabase/server";
import { detectCrisis } from "@/lib/prompts/safety-keywords";
import { checkRateLimit, jsonRateLimited } from "@/lib/rate-limit";
import { logError } from "@/lib/observability";

export const runtime = "nodejs";

// POST /api/conversation/turn — streams the parent's reply as SSE.
// Body: { session_id, user_message }
// Response events:
//   event: crisis    → { }                       (pre-filter blocked, no LLM call)
//   event: token     → { text }                  (streaming text chunk)
//   event: done      → { user_message_id, assistant_message_id }
//   event: error     → { message }
export async function POST(req: Request) {
  const anonId = req.headers.get("x-anon-id");
  if (!anonId) {
    return jsonError("missing x-anon-id", 400);
  }

  let body: { session_id?: string; user_message?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return jsonError("invalid json", 400);
  }

  const sessionId = body.session_id;
  const userMessage = body.user_message?.trim();
  if (!sessionId || !userMessage) {
    return jsonError("missing session_id or user_message", 400);
  }

  // Rate limit BEFORE touching the DB or the LLM. Protects against both
  // accidental double-clicks and deliberate cost attacks.
  const rl = await checkRateLimit(anonId, "turn");
  if (!rl.ok) return jsonRateLimited(rl);

  // Load session and verify ownership.
  const { data: session, error: sessionErr } = await supabaseAdmin
    .from("session")
    .select("id, anon_id, parent_persona_id, status")
    .eq("id", sessionId)
    .eq("anon_id", anonId)
    .maybeSingle();
  if (sessionErr) return jsonError(sessionErr.message, 500);
  if (!session) return jsonError("session not found", 404);
  if (session.status !== "in_progress") {
    return jsonError("session not active", 409);
  }

  // Load persona (cached system prompt).
  const { data: persona, error: personaErr } = await supabaseAdmin
    .from("parent_persona")
    .select("system_prompt_cache")
    .eq("id", session.parent_persona_id)
    .maybeSingle();
  if (personaErr) return jsonError(personaErr.message, 500);
  if (!persona) return jsonError("persona not found", 404);

  // Load prior message history for this session (chronological).
  const { data: priorMessages, error: msgErr } = await supabaseAdmin
    .from("message")
    .select("role, content")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });
  if (msgErr) return jsonError(msgErr.message, 500);

  // Crisis pre-filter.
  if (detectCrisis(userMessage)) {
    // Persist the user turn with a crisis flag, skip LLM.
    await supabaseAdmin.from("message").insert({
      session_id: sessionId,
      role: "user",
      content: userMessage,
      metadata: { crisis: true },
    });
    return sseResponse(async (send) => {
      await send("crisis", {});
      await send("done", {});
    });
  }

  const systemPrompt = persona.system_prompt_cache;

  // Map DB message history → Anthropic messages format.
  const history = (priorMessages ?? []).map((m) => ({
    role: m.role === "parent" ? ("assistant" as const) : ("user" as const),
    content: m.content,
  }));
  const messages = [
    ...history,
    { role: "user" as const, content: userMessage },
  ];

  return sseResponse(async (send) => {
    let assembled = "";
    try {
      // Prompt caching is applied on the Anthropic direct path (cacheSystem: true).
      // On OpenRouter / openai-compatible paths it's a no-op.
      for await (const chunk of llmStreamTokens({
        model: MODEL_SONNET,
        maxTokens: 1024,
        temperature: 0.9,
        system: systemPrompt,
        cacheSystem: true,
        messages,
      })) {
        assembled += chunk;
        await send("token", { text: chunk });
      }

      // Persist both turns.
      const { data: insertedUser } = await supabaseAdmin
        .from("message")
        .insert({
          session_id: sessionId,
          role: "user",
          content: userMessage,
        })
        .select("id")
        .single();

      const { data: insertedAssistant } = await supabaseAdmin
        .from("message")
        .insert({
          session_id: sessionId,
          role: "parent",
          content: assembled,
        })
        .select("id")
        .single();

      // Bump turn count.
      await supabaseAdmin
        .from("session")
        .update({ turn_count: (priorMessages?.length ?? 0) / 2 + 1 })
        .eq("id", sessionId);

      await send("done", {
        user_message_id: insertedUser?.id,
        assistant_message_id: insertedAssistant?.id,
      });
    } catch (err) {
      await logError(err, {
        endpoint: "conversation/turn",
        anonId,
        sessionId,
      });
      const message = err instanceof Error ? err.message : String(err);
      await send("error", { message });
    }
  });
}

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function sseResponse(
  handler: (
    send: (event: string, data: unknown) => Promise<void>,
  ) => Promise<void>,
) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = async (event: string, data: unknown) => {
        const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        controller.enqueue(encoder.encode(payload));
      };
      try {
        await handler(send);
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
