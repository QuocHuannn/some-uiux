"use client";

import { useEffect, useRef, useState } from "react";
import { ChatDay, ChatMessage, ChatThread } from "@/components/ui/some-uiux/chat-thread/chat-thread";
import { MarkdownStream } from "@/components/ui/some-uiux/markdown-stream/markdown-stream";
import { MessageActions } from "@/components/ui/some-uiux/message-actions/message-actions";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SparkGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Chat Thread";
export const flush = true;

type Row =
  | { id: string; kind: "day"; label: string }
  | { id: string; kind: "msg"; role: "user" | "assistant" | "system"; text: string; time?: string; streaming?: boolean; name?: string };

const FIRST: Row[] = [
  { id: "d1", kind: "day", label: "Yesterday" },
  { id: "m1", kind: "msg", role: "user", time: "16:02", text: "How do I rotate the API signing key without downtime?" },
  {
    id: "m2",
    kind: "msg",
    role: "assistant",
    time: "16:02",
    text: "Rotate it in three deploys, so every request is signed with a key the server still accepts:\n\n1. Create the new key and add it to `VERIFY_KEYS`, next to the old one.\n2. Switch `SIGNING_KEY` to the new key.\n3. Remove the old key once the longest token lifetime has passed, usually **24 hours**.",
  },
  { id: "d2", kind: "day", label: "Today" },
  { id: "m3", kind: "msg", role: "system", text: "Workspace switched to the production project" },
  { id: "m4", kind: "msg", role: "user", time: "09:41", text: "Can I roll back after step 2?" },
  {
    id: "m5",
    kind: "msg",
    role: "assistant",
    time: "09:41",
    text: "Yes. Until you remove the old key it still verifies, so switching `SIGNING_KEY` back is safe. After step 3 a rollback would sign with a key nobody accepts.",
  },
];

const REPLIES = [
  "Here is the order I would use, with the checks in between:\n\n- **Before step 2**: confirm both keys are live with `keys list --active`.\n- **After step 2**: watch the `401` rate for an hour. It should stay flat.\n- **Before step 3**: wait out the longest token lifetime.\n\n| Check | Expected |\n|:--|--:|\n| Active keys | 2 |\n| 401 rate | under 0.1% |\n\nIf anything looks off, switch back before step 3 and nothing breaks.",
  "Short answer: **no downtime**, as long as you keep both keys active while tokens signed with the old one are still in flight.",
];

const TOKENS = (s: string) => s.match(/\s+|[^\s]{1,5}/g) ?? [];
const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

export default function ChatThreadExample() {
  const [rows, setRows] = useState<Row[]>(FIRST);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  const replyIndex = useRef(0);
  const nextId = useRef(0);
  useEffect(
    () => () => {
      clearInterval(timer.current);
      clearTimeout(pending.current);
    },
    [],
  );

  const id = () => `n${nextId.current++}`;
  const patch = (rowId: string, text: string, streaming: boolean) =>
    setRows((rs) => rs.map((r) => (r.id === rowId && r.kind === "msg" ? { ...r, text, streaming } : r)));

  const stream = (reply: string) => {
    const rowId = id();
    const tokens = TOKENS(reply);
    setBusy(true);
    setRows((rs) => [...rs, { id: rowId, kind: "msg", role: "assistant", time: now(), text: "", streaming: true }]);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      patch(rowId, reply, false);
      setBusy(false);
      return;
    }
    let n = 0;
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      if (document.hidden) return;
      n = Math.min(tokens.length, n + 2);
      const done = n >= tokens.length;
      patch(rowId, tokens.slice(0, n).join(""), !done);
      if (done) {
        clearInterval(timer.current);
        setBusy(false);
      }
    }, 40);
  };

  const send = (text: string) => {
    setRows((rs) => [...rs, { id: id(), kind: "msg", role: "user", time: now(), text }]);
    const reply = REPLIES[replyIndex.current++ % REPLIES.length] ?? "";
    // Busy from the moment of sending, so Stop works before the first token too.
    setBusy(true);
    clearTimeout(pending.current);
    pending.current = setTimeout(() => stream(reply), 350);
  };

  const stop = () => {
    clearTimeout(pending.current);
    clearInterval(timer.current);
    setBusy(false);
    setRows((rs) => rs.map((r) => (r.kind === "msg" && r.streaming ? { ...r, streaming: false } : r)));
  };

  const receive = () =>
    setRows((rs) => [
      ...rs,
      { id: id(), kind: "msg", role: "system", text: "Deploy 2 of 3 finished" },
      { id: id(), kind: "msg", role: "assistant", time: now(), text: "The new key is signing requests. The `401` rate is flat so far." },
      { id: id(), kind: "msg", role: "assistant", time: now(), text: "I will remind you to retire the old key **tomorrow at 09:41**." },
    ]);

  return (
    <div className="flex justify-center px-3 py-8 sm:px-6">
      <div className="flex h-[640px] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl border bg-background">
        <ChatThread
          className="h-full"
          footer={
            <div className="px-3 pb-3 sm:px-4 sm:pb-4">
              <ChatComposer className="mx-auto max-w-[720px]" placeholder="Reply…" footer={false} attachMenu={false} modeMenu={false} busy={busy} onStop={stop} onSubmit={(m) => send(m.text)} />
            </div>
          }
        >
          {rows.map((r) =>
            r.kind === "day" ? (
              <ChatDay key={r.id} label={r.label} />
            ) : (
              <ChatMessage
                key={r.id}
                role={r.role}
                time={r.time}
                streaming={r.streaming}
                name={r.role === "assistant" ? "Assistant" : undefined}
                avatar={r.role === "assistant" ? <Avatar label="Assistant" icon={<SparkGlyph />} size="md" shape="circle" decorative /> : undefined}
                actions={r.role === "assistant" && !r.streaming && r.text ? <MessageActions text={r.text} className="-ml-1" /> : undefined}
              >
                {r.role === "assistant" ? <MarkdownStream text={r.text} streaming={r.streaming} /> : r.text}
              </ChatMessage>
            ),
          )}
        </ChatThread>
      </div>
      <ExamplePanel>
        <p className="text-[12.5px] text-muted-foreground">Scroll up, then receive messages: the thread stays put and the button counts them. Send a message to jump back down.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={receive}>
            Receive 3 messages
          </Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => stream(REPLIES[0] ?? "")}>
            Stream a reply
          </Button>
          <Button size="sm" variant="secondary" onClick={() => { stop(); setRows(FIRST); }}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
