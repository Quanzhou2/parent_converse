import { supabaseAdmin } from "@/lib/supabase/server";

// Rate limiting. Single pattern: per-anon-id sliding windows, enforced via a
// tiny `rate_event` table. Each protected endpoint calls `checkRateLimit`
// *before* doing any LLM work. The helper:
//   1. counts prior events in each configured window
//   2. rejects if any window is over its cap
//   3. records the new event on success
//
// Why a DB table and not in-memory / Redis?
// - Serverless (Vercel) has no shared memory between warm instances
// - Redis adds infra for a pre-product-market-fit MVP
// - A Postgres table scales fine to tens of thousands of events/day
// - We can always swap to Upstash later if it becomes a bottleneck

export type RateKind = "turn" | "explain" | "reflect" | "persona_generate";

export type RateRule = {
  windowSec: number;
  max: number;
  /** Human-readable reason shown to the user when this window is the one that tripped. */
  reason: string;
};

// Per-endpoint rules. Tuned for:
//   - honest humans who pause to think  (turn: 10s breathing room)
//   - daily cost cap                    (turn: 100 msgs/day ~= $1-2)
//   - persona re-gen abuse              (persona: 5/day — enough for real iteration, not a bot)
//   - cheap Haiku explain/reflect       (higher daily cap, but still gated)
const RULES: Record<RateKind, RateRule[]> = {
  turn: [
    { windowSec: 10, max: 1, reason: "慢一点,让这句话落下来再回下一句" },
    { windowSec: 86_400, max: 100, reason: "今天已经练习很多了,明天再来" },
  ],
  explain: [
    { windowSec: 10, max: 3, reason: "请稍等几秒再看" },
    { windowSec: 86_400, max: 200, reason: "今天看得够多了,明天再来" },
  ],
  reflect: [
    { windowSec: 10, max: 3, reason: "请稍等几秒再看" },
    { windowSec: 86_400, max: 200, reason: "今天看得够多了,明天再来" },
  ],
  persona_generate: [
    { windowSec: 60, max: 2, reason: "请稍等片刻再重新生成" },
    { windowSec: 86_400, max: 10, reason: "今天重新生成次数已到上限" },
  ],
};

export type RateLimitResult =
  | { ok: true }
  | { ok: false; status: 429; reason: string; retryAfterSec: number };

/**
 * Check all configured windows for this (anon_id, kind) and record the event
 * if allowed. Returns a discriminated result — call `jsonRateLimited()` to
 * build a consistent 429 response.
 */
export async function checkRateLimit(
  anonId: string,
  kind: RateKind,
): Promise<RateLimitResult> {
  const rules = RULES[kind];
  const now = Date.now();

  // Count events for every window in parallel. One round-trip per window,
  // but each window query is tiny and hits the composite index.
  const counts = await Promise.all(
    rules.map(async (rule) => {
      const since = new Date(now - rule.windowSec * 1000).toISOString();
      const { count, error } = await supabaseAdmin
        .from("rate_event")
        .select("id", { count: "exact", head: true })
        .eq("anon_id", anonId)
        .eq("kind", kind)
        .gte("created_at", since);
      if (error) {
        // Fail open on query errors — don't block real users because the
        // rate table is temporarily unavailable. Ops/Sentry will catch this.
        return { rule, count: 0, failed: true as const };
      }
      return { rule, count: count ?? 0, failed: false as const };
    }),
  );

  for (const { rule, count, failed } of counts) {
    if (failed) continue;
    if (count >= rule.max) {
      return {
        ok: false,
        status: 429,
        reason: rule.reason,
        retryAfterSec: rule.windowSec,
      };
    }
  }

  // Allowed — record the event. Swallow any transient error: the request
  // should proceed even if the rate table has a bad moment (we already
  // checked the quota above).
  try {
    await supabaseAdmin.from("rate_event").insert({ anon_id: anonId, kind });
  } catch {
    /* ignore — fail open */
  }

  // Opportunistic prune: once per ~1000 writes, delete rows older than 3 days.
  // Random sample keeps write amplification low while ensuring the table
  // doesn't grow unbounded for long-running deployments.
  if (Math.random() < 0.001) {
    const threeDaysAgo = new Date(now - 3 * 86_400 * 1000).toISOString();
    try {
      await supabaseAdmin
        .from("rate_event")
        .delete()
        .lt("created_at", threeDaysAgo);
    } catch {
      /* ignore — best-effort cleanup */
    }
  }

  return { ok: true };
}

/** Build a 429 Response from a RateLimitResult. Call-site one-liner. */
export function jsonRateLimited(result: Extract<RateLimitResult, { ok: false }>) {
  return new Response(
    JSON.stringify({ error: result.reason, retry_after_sec: result.retryAfterSec }),
    {
      status: 429,
      headers: {
        "content-type": "application/json",
        "retry-after": String(result.retryAfterSec),
      },
    },
  );
}
