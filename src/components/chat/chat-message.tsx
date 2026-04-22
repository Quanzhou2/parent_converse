"use client";

import { cn } from "@/lib/utils";
import { ExplainPopover } from "./explain-popover";
import { ReflectPopover } from "./reflect-popover";

export interface ChatBubble {
  id: string; // may be "temp-*" while streaming
  role: "user" | "parent";
  content: string;
  isStreaming?: boolean;
  explanation?: string;
  selfReflection?: string;
}

export function ChatMessage({
  bubble,
  sessionId,
}: {
  bubble: ChatBubble;
  sessionId: string;
}) {
  const isParent = bubble.role === "parent";
  const persisted = !bubble.id.startsWith("temp-") && !bubble.isStreaming;
  const showExplain = isParent && persisted;
  const showReflect = !isParent && persisted;

  return (
    <div
      className={cn(
        "flex",
        isParent ? "justify-start" : "justify-end",
      )}
    >
      <div className={cn("max-w-[85%]")}>
        <div
          className={cn(
            "whitespace-pre-wrap rounded-2xl px-4 py-3 text-[16px] leading-relaxed",
            isParent
              ? "bg-card border border-border text-foreground"
              : "bg-foreground text-background",
          )}
        >
          {bubble.content}
          {bubble.isStreaming ? (
            <span className="ml-1 inline-block h-3 w-1 animate-pulse bg-current align-middle" />
          ) : null}
        </div>
        {showExplain ? (
          <div className="mt-1">
            <ExplainPopover
              sessionId={sessionId}
              messageId={bubble.id}
              cachedExplanation={bubble.explanation}
            />
          </div>
        ) : null}
        {showReflect ? (
          <div className="mt-1 flex justify-end">
            <ReflectPopover
              sessionId={sessionId}
              messageId={bubble.id}
              cachedReflection={bubble.selfReflection}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
