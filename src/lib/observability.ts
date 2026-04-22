// Unified error reporting. Two backends:
//   1. Sentry — if SENTRY_DSN is set (production-grade)
//   2. Structured console.error — always on (Vercel log drains pick this up)
//
// Callers don't care which one is active. Just `logError(err, { endpoint, anonId })`.
// When you're ready to upgrade: install @sentry/nextjs, add the config files,
// set SENTRY_DSN in Vercel, and the Sentry path lights up automatically.

export type ErrorContext = {
  endpoint?: string;
  anonId?: string | null;
  sessionId?: string | null;
  messageId?: string | null;
  extra?: Record<string, unknown>;
};

type SentryLike = {
  captureException: (err: unknown, hint?: { extra?: Record<string, unknown>; tags?: Record<string, string> }) => void;
};

let sentry: SentryLike | null = null;
let sentryTried = false;

async function getSentry(): Promise<SentryLike | null> {
  if (sentryTried) return sentry;
  sentryTried = true;
  if (!process.env.SENTRY_DSN) return null;
  try {
    // Dynamic import so the dep is optional. If @sentry/nextjs isn't installed,
    // we silently fall back to console logging. The string indirection keeps
    // TypeScript from trying to resolve the module at compile time.
    const moduleName = "@sentry/nextjs";
    const mod = (await import(/* webpackIgnore: true */ moduleName).catch(
      () => null,
    )) as SentryLike | null;
    if (mod && typeof mod.captureException === "function") {
      sentry = mod;
    }
  } catch {
    // Ignore — fall through to console.
  }
  return sentry;
}

/**
 * Log an error with structured context. Safe to call from any API route or
 * server component. Never throws.
 */
export async function logError(err: unknown, ctx: ErrorContext = {}): Promise<void> {
  const payload = {
    level: "error" as const,
    message: err instanceof Error ? err.message : String(err),
    stack: err instanceof Error ? err.stack : undefined,
    endpoint: ctx.endpoint,
    anon_id: ctx.anonId ?? null,
    session_id: ctx.sessionId ?? null,
    message_id: ctx.messageId ?? null,
    ...ctx.extra,
  };

  // Always log to console as structured JSON — cheap, visible in Vercel logs,
  // grep-able by endpoint/anon_id/session_id.
  // eslint-disable-next-line no-console
  console.error(JSON.stringify(payload));

  // Additionally dispatch to Sentry if configured.
  const s = await getSentry();
  if (s) {
    s.captureException(err, {
      extra: payload,
      tags: {
        ...(ctx.endpoint ? { endpoint: ctx.endpoint } : {}),
      },
    });
  }
}
