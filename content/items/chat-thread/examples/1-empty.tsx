"use client";

import { useEffect, useRef, useState } from "react";
import { ChatMessage, ChatThread } from "@/components/ui/some-uiux/chat-thread/chat-thread";
import { MarkdownStream } from "@/components/ui/some-uiux/markdown-stream/markdown-stream";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Empty thread";
export const flush = true;

const STARTERS = ["Summarise this week's incidents", "Draft the release notes for 4.2", "Which customers are close to their seat limit?"];

interface Msg {
  id: number;
  role: "user" | "assistant";
  text: string;
  streaming?: boolean;
}

const REPLY = "Here is a first pass. Tell me what to change:\n\n- **What happened**: one line per item.\n- **Who it affects**: the teams or customers.\n- **What is next**: the owner and the date.";

export default function EmptyThreadExample() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const nextId = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);

  const send = (text: string) => {
    const base = (nextId.current += 2);
    setMsgs((m) => [...m, { id: base, role: "user", text }, { id: base + 1, role: "assistant", text: "", streaming: true }]);
    setBusy(true);
    const tokens = REPLY.match(/\s+|[^\s]{1,5}/g) ?? [];
    let n = matchMedia("(prefers-reduced-motion: reduce)").matches ? tokens.length - 1 : 0;
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      n = Math.min(tokens.length, n + 2);
      const done = n >= tokens.length;
      setMsgs((m) => m.map((x) => (x.id === base + 1 ? { ...x, text: tokens.slice(0, n).join(""), streaming: !done } : x)));
      if (done) {
        clearInterval(timer.current);
        setBusy(false);
      }
    }, 40);
  };

  return (
    <div className="flex justify-center px-3 py-8 sm:px-6">
      <div className="flex h-[480px] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border bg-background">
        <ChatThread
          className="h-full"
          contentClassName="min-h-full"
          empty={
            <div className="m-auto flex max-w-sm flex-col items-center gap-4 py-6 text-center">
              <div>
                <h3 className="text-[17px] font-semibold tracking-tight text-foreground">What are we working on?</h3>
                <p className="mt-1 text-[13.5px] text-muted-foreground">Ask anything, or start from one of these.</p>
              </div>
              <div className="flex flex-col items-stretch gap-2 self-stretch">
                {STARTERS.map((s) => (
                  <Button key={s} variant="secondary" size="md" className="h-auto min-h-9 justify-start py-2 text-left whitespace-normal" onClick={() => send(s)}>
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          }
          footer={
            <div className="px-3 pb-3 sm:px-4 sm:pb-4">
              <ChatComposer className="mx-auto max-w-[720px]" placeholder="Ask anything…" footer={false} attachMenu={false} modeMenu={false} busy={busy} onStop={() => { clearInterval(timer.current); setBusy(false); setMsgs((m) => m.map((x) => ({ ...x, streaming: false }))); }} onSubmit={(m) => send(m.text)} />
            </div>
          }
        >
          {msgs.map((m) => (
            <ChatMessage key={m.id} role={m.role} streaming={m.streaming}>
              {m.role === "assistant" ? <MarkdownStream text={m.text} streaming={m.streaming} /> : m.text}
            </ChatMessage>
          ))}
        </ChatThread>
      </div>
    </div>
  );
}
