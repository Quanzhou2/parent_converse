// Unified LLM layer. Routes to Anthropic direct or any OpenAI-compatible
// endpoint (OpenRouter, DeepSeek, together.ai, local Ollama/llama.cpp, etc.).
//
// Provider selection:
//   LLM_PROVIDER=anthropic  (default) — uses ANTHROPIC_API_KEY, keeps prompt caching.
//   LLM_PROVIDER=openrouter          — uses OPENROUTER_API_KEY via OpenAI-compatible REST.
//   LLM_PROVIDER=openai-compatible   — uses OPENAI_COMPATIBLE_{URL,KEY} for any other vendor.
//
// Model IDs are provider-specific. See .env.example.

import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

export type Provider = "anthropic" | "openrouter" | "openai-compatible";

const RAW_PROVIDER = (process.env.LLM_PROVIDER ?? "anthropic").toLowerCase();
export const LLM_PROVIDER: Provider =
  RAW_PROVIDER === "openrouter"
    ? "openrouter"
    : RAW_PROVIDER === "openai-compatible"
      ? "openai-compatible"
      : "anthropic";

// --- Model IDs ---------------------------------------------------------------
// Defaults are Anthropic-native; on OpenRouter they'd be e.g. "anthropic/claude-sonnet-4.5".
// Anything set via env takes precedence regardless of provider.
const DEFAULT_SONNET: Record<Provider, string> = {
  anthropic: "claude-sonnet-4-5",
  openrouter: "anthropic/claude-sonnet-4.5",
  "openai-compatible": "claude-sonnet-4-5",
};
const DEFAULT_HAIKU: Record<Provider, string> = {
  anthropic: "claude-haiku-4-5",
  openrouter: "anthropic/claude-haiku-4.5",
  "openai-compatible": "claude-haiku-4-5",
};

export const MODEL_SONNET =
  process.env.LLM_MODEL_SONNET ??
  process.env.ANTHROPIC_MODEL_SONNET ??
  DEFAULT_SONNET[LLM_PROVIDER];

export const MODEL_HAIKU =
  process.env.LLM_MODEL_HAIKU ??
  process.env.ANTHROPIC_MODEL_HAIKU ??
  DEFAULT_HAIKU[LLM_PROVIDER];

// --- Clients -----------------------------------------------------------------
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? "" });

const openaiCompatible: OpenAI = (() => {
  if (LLM_PROVIDER === "openrouter") {
    return new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY ?? "",
      defaultHeaders: {
        "HTTP-Referer":
          process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
        "X-Title": "Jiange",
      },
    });
  }
  if (LLM_PROVIDER === "openai-compatible") {
    return new OpenAI({
      baseURL: process.env.OPENAI_COMPATIBLE_URL ?? "",
      apiKey: process.env.OPENAI_COMPATIBLE_KEY ?? "",
    });
  }
  // Placeholder — never used when provider === "anthropic".
  return new OpenAI({ apiKey: "" });
})();

// --- Warnings at startup -----------------------------------------------------
if (process.env.NODE_ENV !== "test") {
  if (LLM_PROVIDER === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
    console.warn("[llm] LLM_PROVIDER=anthropic but ANTHROPIC_API_KEY is not set.");
  }
  if (LLM_PROVIDER === "openrouter" && !process.env.OPENROUTER_API_KEY) {
    console.warn(
      "[llm] LLM_PROVIDER=openrouter but OPENROUTER_API_KEY is not set.",
    );
  }
  if (
    LLM_PROVIDER === "openai-compatible" &&
    (!process.env.OPENAI_COMPATIBLE_URL || !process.env.OPENAI_COMPATIBLE_KEY)
  ) {
    console.warn(
      "[llm] LLM_PROVIDER=openai-compatible but OPENAI_COMPATIBLE_URL / OPENAI_COMPATIBLE_KEY are missing.",
    );
  }
}

// --- Public API --------------------------------------------------------------

export interface LlmMessage {
  role: "user" | "assistant";
  content: string;
}

export interface LlmCallOptions {
  model: string;
  system: string;
  messages: LlmMessage[];
  maxTokens?: number;
  temperature?: number;
  /** When true and provider is Anthropic, marks the system prompt for cache_control. */
  cacheSystem?: boolean;
}

/** One-shot generation; returns the assembled text. */
export async function llmGenerate(opts: LlmCallOptions): Promise<string> {
  if (LLM_PROVIDER === "anthropic") {
    const res = await anthropic.messages.create({
      model: opts.model,
      max_tokens: opts.maxTokens ?? 1024,
      temperature: opts.temperature ?? 0.7,
      system: opts.cacheSystem
        ? [
            {
              type: "text",
              text: opts.system,
              cache_control: { type: "ephemeral" },
            },
          ]
        : opts.system,
      messages: opts.messages,
    });
    return res.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("\n")
      .trim();
  }

  // OpenAI-compatible path (OpenRouter + generic).
  // Skip empty system messages — some providers (Moonshot, etc.) 400 on them.
  const res = await openaiCompatible.chat.completions.create({
    model: opts.model,
    max_tokens: opts.maxTokens ?? 1024,
    temperature: opts.temperature ?? 0.7,
    messages: [
      ...(opts.system.trim()
        ? [{ role: "system" as const, content: opts.system }]
        : []),
      ...opts.messages.map((m) => ({ role: m.role, content: m.content })),
    ],
  });
  const msg = res.choices[0]?.message as
    | { content?: string; reasoning?: string; reasoning_content?: string }
    | undefined;
  const finish = res.choices[0]?.finish_reason;
  const content = (msg?.content ?? "").trim();
  // Dev-only visibility when a provider returns empty content.
  if (!content && process.env.NODE_ENV !== "production") {
    console.warn("[llm] empty content from", opts.model, {
      finish_reason: finish,
      has_reasoning: Boolean(msg?.reasoning ?? msg?.reasoning_content),
      usage: res.usage,
    });
  }
  // Fall back to reasoning fields (some thinking models put the answer there).
  return content || (msg?.reasoning ?? msg?.reasoning_content ?? "").trim();
}

/** Streaming generation; yields text chunks as they arrive. */
export async function* llmStreamTokens(
  opts: LlmCallOptions,
): AsyncGenerator<string> {
  if (LLM_PROVIDER === "anthropic") {
    const stream = anthropic.messages.stream({
      model: opts.model,
      max_tokens: opts.maxTokens ?? 1024,
      temperature: opts.temperature ?? 0.7,
      system: opts.cacheSystem
        ? [
            {
              type: "text",
              text: opts.system,
              cache_control: { type: "ephemeral" },
            },
          ]
        : opts.system,
      messages: opts.messages,
    });
    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield event.delta.text;
      }
    }
    return;
  }

  const stream = await openaiCompatible.chat.completions.create({
    model: opts.model,
    max_tokens: opts.maxTokens ?? 1024,
    temperature: opts.temperature ?? 0.7,
    stream: true,
    messages: [
      ...(opts.system.trim()
        ? [{ role: "system" as const, content: opts.system }]
        : []),
      ...opts.messages.map((m) => ({ role: m.role, content: m.content })),
    ],
  });
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
  }
}
