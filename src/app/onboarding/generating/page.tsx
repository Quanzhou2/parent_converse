"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { getOrCreateAnonId } from "@/lib/anon-id";
import type { OnboardingAnswers } from "@/lib/types";

const COPY = [
  "正在把你写的 12 个答案,缝成一个人……",
  "在思考:这代人为什么是这样的……",
  "在想:他们最怕听到什么……",
];

function isComplete(d: Partial<OnboardingAnswers>): d is OnboardingAnswers {
  return !!(
    d.q1_relation &&
    d.q1_parent_label &&
    d.q2_age &&
    d.q3_province &&
    d.q4_profession_text &&
    d.q4_profession_category &&
    d.q5_personality &&
    d.q5_personality.every((l) => l && l.trim().length > 0) &&
    d.q6_pride &&
    d.q7_worry &&
    d.q8_triggers &&
    d.q9_care_style &&
    d.q10_signature_phrase &&
    d.q11_want_to_say &&
    d.q12_fear
  );
}

export default function GeneratingPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const setPersonaId = useOnboardingStore((s) => s.setPersonaId);

  const [copyIndex, setCopyIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setCopyIndex((i) => (i + 1) % COPY.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    if (!isComplete(draft)) {
      router.replace("/onboarding");
      return;
    }

    const run = async () => {
      const answers = draft;
      const startedAt = Date.now();
      const anonId = getOrCreateAnonId();

      try {
        // 1. Generate summary
        const genRes = await fetch("/api/persona/generate", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-anon-id": anonId,
          },
          body: JSON.stringify({ answers }),
        });
        if (!genRes.ok) {
          // Surface rate-limit reason verbatim for this one endpoint —
          // users hitting it usually did something visible (retry loop).
          if (genRes.status === 429) {
            const { error: reason } = (await genRes.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(reason ?? "请求太频繁,稍后再试");
          }
          throw new Error(`generate failed (${genRes.status})`);
        }
        const { summary } = (await genRes.json()) as { summary: string };

        // 2. Save persona (writes DB row, compiles system prompt)
        const saveRes = await fetch("/api/persona/save", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-anon-id": anonId,
          },
          body: JSON.stringify({ answers, summary }),
        });
        if (!saveRes.ok) throw new Error(`save failed (${saveRes.status})`);
        const { persona_id } = (await saveRes.json()) as { persona_id: string };
        setPersonaId(persona_id);

        // Minimum perceptual pause — 4s — so this feels like it took thought.
        const elapsed = Date.now() - startedAt;
        if (elapsed < 4000) await new Promise((r) => setTimeout(r, 4000 - elapsed));

        router.replace("/onboarding/review");
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
      }
    };

    void run();
  }, [draft, router, setPersonaId]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center py-16">
      <div className="text-center">
        {error ? (
          <div className="space-y-4">
            <p className="text-foreground">
              生成遇到点问题:<span className="text-destructive">{error}</span>
            </p>
            <button
              onClick={() => {
                startedRef.current = false;
                setError(null);
                location.reload();
              }}
              className="text-sm text-foreground underline underline-offset-4"
            >
              重试
            </button>
          </div>
        ) : (
          <p className="text-lg leading-relaxed text-muted-foreground">
            {COPY[copyIndex]}
          </p>
        )}
      </div>
    </div>
  );
}
