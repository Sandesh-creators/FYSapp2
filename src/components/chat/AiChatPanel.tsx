"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string; ts?: string };

export function AiChatPanel({
  ticketId,
  ticketNumber,
  compact = false,
}: {
  ticketId: string;
  ticketNumber: string;
  compact?: boolean;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(!compact);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load prior conversation
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/ai/chat?ticketId=${ticketId}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (Array.isArray(d.messages)) setMessages(d.messages);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, open]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setError(null);
    setMessages((m) => [
      ...m,
      { role: "user", content: text, ts: new Date().toISOString() },
    ]);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId, message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Chat failed");
      // Replace optimistic user message + append assistant from server truth.
      setMessages(data.messages ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chat failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border border-brand-200 bg-brand-50/50",
        compact ? "w-full" : "h-[420px] w-full"
      )}
    >
      {/* Header / toggle */}
      <div className="flex items-center justify-between rounded-t-xl border-b border-brand-100 bg-white/70 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Icon.bolt width={15} height={15} />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Chat with AI Troubleshooter
            </p>
            <p className="text-[11px] text-slate-500">
              {ticketNumber} · automated guidance
            </p>
          </div>
        </div>
        {compact && (
          <button
            onClick={() => setOpen((o) => !o)}
            className="text-xs font-medium text-brand-700 hover:underline"
          >
            {open ? "Hide" : "Open"}
          </button>
        )}
      </div>

      {open && (
        <>
          {/* Messages */}
          <div
            ref={scrollRef}
            className={cn(
              "flex-1 space-y-3 overflow-y-auto p-4",
              compact && "max-h-80"
            )}
          >
            {messages.length === 0 && (
              <div className="rounded-lg bg-white p-3 text-sm text-slate-600 ring-1 ring-brand-100">
                👋 Hi! I&apos;m your AI assistant for this issue. Ask me anything,
                or describe what you see (sounds, blinking lights, error codes)
                and I&apos;ll guide you through safe steps.
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "flex",
                  m.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm",
                    m.role === "user"
                      ? "bg-brand-600 text-white rounded-br-sm"
                      : "bg-white text-slate-700 ring-1 ring-slate-200 rounded-bl-sm"
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-white px-3.5 py-2 text-sm text-slate-400 ring-1 ring-slate-200">
                  <span className="inline-flex gap-1">
                    <span className="animate-pulse">●</span>
                    <span className="animate-pulse [animation-delay:150ms]">●</span>
                    <span className="animate-pulse [animation-delay:300ms]">●</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-4 mb-2 rounded-md bg-red-50 px-3 py-1.5 text-xs text-red-700 ring-1 ring-inset ring-red-200">
              {error}
            </div>
          )}

          {/* Composer */}
          <div className="border-t border-brand-100 bg-white/70 p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                placeholder="Describe what you see, or ask for the next step…"
                className="max-h-32 flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
              <Button onClick={send} disabled={loading || !input.trim()} size="md">
                Send
              </Button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Safety first: if you see smoke, sparks, or smell burning, stop and
              escalate to a professional.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
