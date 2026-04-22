"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { getOrCreateAnonId } from "@/lib/anon-id";

export default function ReviewPage() {
  const router = useRouter();
  const draft = useOnboardingStore((s) => s.draft);
  const personaId = useOnboardingStore((s) => s.personaId);
  const setSessionId = useOnboardingStore((s) => s.setSessionId);

  const [summary, setSummary] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load the saved summary from the DB via a lightweight fetch.
  useEffect(() => {
    if (!personaId) {
      router.replace("/onboarding");
      return;
    }
    const anonId = getOrCreateAnonId();
    fetch(`/api/persona/get?id=${personaId}`, {
      headers: { "x-anon-id": anonId },
    })
      .then((r) => r.json())
      .then((data) => {
        setSummary(data.generated_summary ?? "");
        setLoading(false);
      })
      .catch(() => {
        setError("读取画像失败,请返回重试");
        setLoading(false);
      });
  }, [personaId, router]);

  const handleSaveEdit = async () => {
    if (!personaId) return;
    const anonId = getOrCreateAnonId();
    await fetch("/api/persona/save", {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        "x-anon-id": anonId,
      },
      body: JSON.stringify({ persona_id: personaId, summary }),
    });
    setIsEditing(false);
  };

  const handleStart = async () => {
    if (!personaId || !draft.q11_want_to_say || !draft.q12_fear) return;
    setStarting(true);
    try {
      const anonId = getOrCreateAnonId();
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-anon-id": anonId,
        },
        body: JSON.stringify({
          persona_id: personaId,
          topic: draft.q11_want_to_say,
          user_fear: draft.q12_fear,
        }),
      });
      if (!res.ok) throw new Error(`start failed (${res.status})`);
      const { session_id } = (await res.json()) as { session_id: string };
      setSessionId(session_id);
      router.push(`/chat/${session_id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      setStarting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl py-8">
      <h1 className="font-serif text-2xl leading-relaxed text-foreground">
        这是我理解的那个人:
      </h1>

      {loading ? (
        <p className="mt-8 text-muted-foreground">正在读取……</p>
      ) : (
        <>
          <div className="mt-8">
            {isEditing ? (
              <div className="space-y-3">
                <Textarea
                  rows={12}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="text-[16px] leading-relaxed"
                />
                <div className="flex gap-3">
                  <Button onClick={handleSaveEdit} size="sm">
                    保存
                  </Button>
                  <Button
                    onClick={() => setIsEditing(false)}
                    size="sm"
                    variant="ghost"
                  >
                    取消
                  </Button>
                </div>
              </div>
            ) : (
              <div className="whitespace-pre-line rounded-lg border border-border bg-card p-6 text-[17px] leading-relaxed text-foreground">
                {summary}
              </div>
            )}
          </div>

          <hr className="my-10 border-border" />

          <p className="text-[17px] text-foreground">这像吗?</p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={handleStart}
              disabled={starting || isEditing}
            >
              {starting ? "准备中……" : "很像,开始对话"}
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => setIsEditing(true)}
              disabled={isEditing}
            >
              需要修改
            </Button>
          </div>

          <details className="mt-8 text-sm text-muted-foreground">
            <summary className="cursor-pointer">或者,回去改原始答案</summary>
            <div className="mt-3 flex flex-wrap gap-3">
              <a
                className="underline underline-offset-4"
                href="/onboarding/personality"
              >
                重写性格
              </a>
              <a className="underline underline-offset-4" href="/onboarding/pride">
                重写骄傲
              </a>
              <a
                className="underline underline-offset-4"
                href="/onboarding/care-style"
              >
                重写关心方式
              </a>
            </div>
          </details>

          {error ? (
            <p className="mt-6 text-sm text-destructive">{error}</p>
          ) : null}
        </>
      )}
    </div>
  );
}
