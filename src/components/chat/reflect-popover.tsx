"use client";

import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getOrCreateAnonId } from "@/lib/anon-id";

// Symmetric to ExplainPopover, but attached to the USER's own messages.
// Shows a 2–3 sentence observation of the "move" the user just made.
// Never prescribes a replacement line — that's the feedback report's job.
export function ReflectPopover({
  sessionId,
  messageId,
  cachedReflection,
}: {
  sessionId: string;
  messageId: string;
  cachedReflection?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reflection, setReflection] = useState<string | null>(
    cachedReflection ?? null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = async (next: boolean) => {
    setOpen(next);
    if (!next || reflection || loading) return;
    setLoading(true);
    setError(null);
    try {
      const anonId = getOrCreateAnonId();
      const res = await fetch("/api/reflect", {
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
        throw new Error(`reflect failed (${res.status})`);
      }
      const data = (await res.json()) as { reflection: string };
      setReflection(data.reflection);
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
          我刚才那句怎么样?
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        {loading ? (
          <p className="text-sm text-muted-foreground">在看……</p>
        ) : error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : reflection ? (
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
            {reflection}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">暂无观察</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
