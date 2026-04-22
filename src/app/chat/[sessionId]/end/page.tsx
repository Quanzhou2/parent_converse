"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FeedbackReportView } from "@/components/feedback/report";
import { getOrCreateAnonId } from "@/lib/anon-id";
import { useOnboardingStore } from "@/lib/onboarding-store";
import type { FeedbackReport } from "@/lib/types";

const LOADING_COPY = [
  "在回看你们说过的话……",
  "在找你今天做得好的地方……",
  "在想:哪些地方可以再松一点……",
];

export default function EndPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const sessionId = params.sessionId;
  const reset = useOnboardingStore((s) => s.reset);

  const [report, setReport] = useState<FeedbackReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copyIndex, setCopyIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCopyIndex((i) => (i + 1) % LOADING_COPY.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    const anonId = getOrCreateAnonId();
    fetch(`/api/session/feedback?session_id=${sessionId}`, {
      method: "GET",
      headers: { "x-anon-id": anonId },
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? `failed (${r.status})`);
        return data as FeedbackReport;
      })
      .then((r) => setReport(r))
      .catch((err) => {
        setError(err instanceof Error ? err.message : String(err));
      });
  }, [sessionId]);

  const handleNewSession = () => {
    reset();
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <header className="mb-10">
        <p className="text-sm text-muted-foreground">反馈报告</p>
        <h1 className="mt-2 font-serif text-2xl text-foreground">
          这次对话,我看到了这些
        </h1>
      </header>

      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : !report ? (
        <p className="py-16 text-center text-muted-foreground">
          {LOADING_COPY[copyIndex]}
        </p>
      ) : (
        <>
          <FeedbackReportView report={report} />

          <div className="mt-12 flex flex-wrap gap-3 border-t border-border pt-8">
            <Button onClick={() => router.push(`/chat/${sessionId}`)} variant="outline">
              再看一眼对话
            </Button>
            <Button onClick={handleNewSession}>重新开始</Button>
          </div>
        </>
      )}
    </div>
  );
}
