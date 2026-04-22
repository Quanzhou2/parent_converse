"use client";

import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getOrCreateAnonId } from "@/lib/anon-id";

export function ExplainPopover({
  sessionId,
  messageId,
  cachedExplanation,
}: {
  sessionId: string;
  messageId: string;
  cachedExplanation?: string;
}) {
  const [open, setOpen] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(
    cachedExplanation ?? null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = async (next: boolean) => {
    setOpen(next);
    if (!next || explanation || loading) return;
    setLoading(true);
    setError(null);
    try {
      const anonId = getOrCreateAnonId();
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-anon-id": anonId,
        },
        body: JSON.stringify({
          session_id: sessionId,
          message_id: messageId,
        }),
      });
      if (!res.ok) {
        if (res.status === 429) {
          const { error: reason } = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(reason ?? "请求太频繁,稍后再试");
        }
        throw new Error(`explain failed (${res.status})`);
      }
      const data = (await res.json()) as { explanation: string };
      setExplanation(data.explanation);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="mt-2 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          为什么这么说?
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        {loading ? (
          <p className="text-sm text-muted-foreground">在想……</p>
        ) : error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : explanation ? (
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
            {explanation}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">暂无分析</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
