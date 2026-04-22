"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChatMessage, type ChatBubble } from "@/components/chat/chat-message";
import { ChatInput } from "@/components/chat/chat-input";
import { CrisisPanel } from "@/components/chat/crisis-panel";
import { EndSessionDialog } from "@/components/chat/end-session-dialog";
import { getOrCreateAnonId } from "@/lib/anon-id";
import { detectCrisis } from "@/lib/prompts/safety-keywords";

type SessionInfo = {
  id: string;
  topic: string;
  user_fear: string;
  status: string;
};

type PersonaInfo = {
  name?: string;
  relation?: string;
};

export default function ChatPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const sessionId = params.sessionId;

  const [session, setSession] = useState<SessionInfo | null>(null);
  const [persona, setPersona] = useState<PersonaInfo | null>(null);
  const [bubbles, setBubbles] = useState<ChatBubble[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [crisis, setCrisis] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load session state.
  useEffect(() => {
    if (!sessionId) return;
    const anonId = getOrCreateAnonId();
    fetch(`/api/session/get?id=${sessionId}`, {
      headers: { "x-anon-id": anonId },
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`load failed (${r.status})`);
        return r.json();
      })
      .then(
        (data: {
          session: SessionInfo;
          messages: Array<{
            id: string;
            role: "user" | "parent" | "system";
            content: string;
            metadata: Record<string, unknown> | null;
          }>;
          persona: PersonaInfo | null;
        }) => {
          setSession(data.session);
          setPersona(data.persona);
          setBubbles(
            data.messages
              .filter((m) => m.role !== "system")
              .map((m) => ({
                id: m.id,
                role: m.role as "user" | "parent",
                content: m.content,
                explanation:
                  (m.metadata?.explanation as string | undefined) ?? undefined,
                selfReflection:
                  (m.metadata?.self_reflection as string | undefined) ??
                  undefined,
              })),
          );
          if (data.messages.length === 0) {
            setDraft(data.session.topic ?? "");
          }
        },
      )
      .catch((err) => {
        setError(err instanceof Error ? err.message : String(err));
      });
  }, [sessionId]);

  // Auto-scroll to bottom on new bubble/token.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [bubbles]);

  const sendMessage = useCallback(async () => {
    if (sending) return;
    const text = draft.trim();
    if (!text) return;

    // Local crisis check first (cheap; server also runs it).
    if (detectCrisis(text)) {
      setCrisis(true);
      setBubbles((b) => [
        ...b,
        { id: `temp-${Date.now()}`, role: "user", content: text },
      ]);
      setDraft("");
      return;
    }

    setSending(true);
    setError(null);
    setDraft("");

    // Optimistically push user bubble and a streaming parent bubble.
    const tempUserId = `temp-user-${Date.now()}`;
    const tempParentId = `temp-parent-${Date.now()}`;
    setBubbles((b) => [
      ...b,
      { id: tempUserId, role: "user", content: text },
      { id: tempParentId, role: "parent", content: "", isStreaming: true },
    ]);

    try {
      const anonId = getOrCreateAnonId();
      const res = await fetch("/api/conversation/turn", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-anon-id": anonId,
        },
        body: JSON.stringify({ session_id: sessionId, user_message: text }),
      });
      if (!res.ok || !res.body) {
        // Rate-limited? Surface the server's reason (e.g. "慢一点,让这句话落下来再回下一句").
        if (res.status === 429) {
          const { error: reason } = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(reason ?? "请求太频繁,稍后再试");
        }
        throw new Error(`turn failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      // Minimal SSE parser.
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const frames = buf.split("\n\n");
        buf = frames.pop() ?? "";
        for (const frame of frames) {
          if (!frame.trim()) continue;
          const eventLine = frame
            .split("\n")
            .find((l) => l.startsWith("event:"));
          const dataLine = frame.split("\n").find((l) => l.startsWith("data:"));
          if (!eventLine || !dataLine) continue;
          const event = eventLine.slice(6).trim();
          const data = JSON.parse(dataLine.slice(5).trim());

          if (event === "crisis") {
            setCrisis(true);
            // Replace streaming parent bubble with nothing (remove it).
            setBubbles((b) => b.filter((x) => x.id !== tempParentId));
          } else if (event === "token") {
            const chunk = (data as { text: string }).text;
            setBubbles((b) =>
              b.map((x) =>
                x.id === tempParentId
                  ? { ...x, content: x.content + chunk }
                  : x,
              ),
            );
          } else if (event === "done") {
            const d = data as {
              user_message_id?: string;
              assistant_message_id?: string;
            };
            setBubbles((b) =>
              b.map((x) => {
                if (x.id === tempUserId && d.user_message_id) {
                  return { ...x, id: d.user_message_id };
                }
                if (x.id === tempParentId && d.assistant_message_id) {
                  return {
                    ...x,
                    id: d.assistant_message_id,
                    isStreaming: false,
                  };
                }
                return x;
              }),
            );
          } else if (event === "error") {
            throw new Error((data as { message: string }).message);
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      // Roll back BOTH optimistic bubbles — the user turn never persisted
      // server-side, so showing a floating user bubble with no reply would
      // be misleading. Put their text back in the draft so they can retry.
      setBubbles((b) =>
        b.filter((x) => x.id !== tempParentId && x.id !== tempUserId),
      );
      setDraft(text);
    } finally {
      setSending(false);
    }
  }, [draft, sending, sessionId]);

  const handleEnd = useCallback(async () => {
    if (ending) return;
    setEnding(true);
    try {
      const anonId = getOrCreateAnonId();
      await fetch("/api/session/end", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-anon-id": anonId,
        },
        body: JSON.stringify({ session_id: sessionId }),
      });
      router.push(`/chat/${sessionId}/end`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setEnding(false);
    }
  }, [ending, router, sessionId]);

  const header = useMemo(() => {
    if (!session) return null;
    return (
      <div className="border-b border-border bg-background/80 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div>
            <p className="font-serif text-base text-foreground">
              和{persona?.name ?? "Ta"}练习
            </p>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
              你想说的:{session.topic}
            </p>
          </div>
          <EndSessionDialog onConfirm={handleEnd} disabled={bubbles.length < 2} />
        </div>
      </div>
    );
  }, [session, persona, handleEnd, bubbles.length]);

  return (
    <div className="flex min-h-screen flex-col">
      {header}

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-6"
      >
        <div className="mx-auto flex max-w-2xl flex-col gap-4">
          {bubbles.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              {session
                ? "准备好了就按发送。这里没有别人,只有你和 Ta。"
                : "正在读取……"}
            </div>
          ) : (
            bubbles.map((b) => (
              <ChatMessage key={b.id} bubble={b} sessionId={sessionId} />
            ))
          )}

          {crisis ? (
            <CrisisPanel
              onDismiss={() => {
                setCrisis(false);
              }}
            />
          ) : null}

          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}
        </div>
      </div>

      <div className="border-t border-border bg-background px-4 py-3">
        <div className="mx-auto max-w-2xl">
          <ChatInput
            value={draft}
            onChange={setDraft}
            onSend={sendMessage}
            disabled={sending || crisis}
            placeholder={crisis ? "先处理一下上面那个提示" : undefined}
          />
        </div>
      </div>
    </div>
  );
}
