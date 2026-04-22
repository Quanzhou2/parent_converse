"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { charCount } from "@/lib/utils";

// Rotating orientation hints. These don't tell the user WHAT to say —
// they nudge HOW to think. Stop rotating the moment they start typing.
const ORIENTATION_HINTS = [
  "想说什么都行。慢一点也没关系。",
  "不知道怎么接?试试先接住她刚才那句话里的情绪。",
  "你可以沉默一下,想好再回。",
  "可以问她一个问题,而不是反驳。",
  "这里没人在打分。写你真的会说的话。",
];
const ROTATE_MS = 6000;

export function ChatInput({
  value,
  onChange,
  onSend,
  disabled,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [hintIdx, setHintIdx] = useState(0);

  // Auto-grow.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  // Rotate hints only while input is empty. If the user has typed anything,
  // freeze on the current hint (it's invisible anyway since value takes over).
  const isEmpty = value.length === 0;
  useEffect(() => {
    if (!isEmpty) return;
    const id = setInterval(() => {
      setHintIdx((i) => (i + 1) % ORIENTATION_HINTS.length);
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [isEmpty]);

  const resolvedPlaceholder = useMemo(() => {
    if (placeholder) return placeholder;
    return ORIENTATION_HINTS[hintIdx];
  }, [placeholder, hintIdx]);

  const count = charCount(value);
  const canSend = !disabled && value.trim().length > 0 && count <= 500;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <Textarea
        ref={ref}
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={resolvedPlaceholder}
        className="min-h-0 resize-none border-0 bg-transparent p-0 text-[16px] placeholder:text-muted-foreground/70 placeholder:transition-opacity focus-visible:ring-0 focus-visible:ring-offset-0"
        maxLength={1000}
      />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          Enter 发送 · Shift+Enter 换行 · {count}/500
        </span>
        <Button onClick={onSend} disabled={!canSend} size="sm">
          发送
        </Button>
      </div>
    </div>
  );
}
