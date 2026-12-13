"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerScrollable,
} from "@/components/ui/some-uiux/message-scroller/message-scroller";
import { JumpToLatest } from "@/components/ui/some-uiux/chat-indicators/chat-indicators";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Message Scroller";
export const flush = true;

interface Msg {
  id: string;
  role: "user" | "assistant";
  text: string;
  streaming?: boolean;
}

const HISTORY: Msg[][] = [
  [
    { id: "h1", role: "user", text: "Which embedding model did we use for the March index?" },
    { id: "h2", role: "assistant", text: "The March index used the 768-dimension model with a 512-token window. It was rebuilt on March 14 after the chunking change." },
  ],
  [
    { id: "h3", role: "user", text: "And the chunk size back then?" },
    { id: "h4", role: "assistant", text: "400 tokens with a 60-token overlap. The overlap went to 80 in April, which is where the recall gain came from." },
  ],
];

const FIRST: Msg[] = [
  { id: "m1", role: "user", text: "Summarise last night's eval run for the support assistant." },
  {
    id: "m2",
    role: "assistant",
    text: "Run 418 scored 0.87 recall on 240 support questions, up from 0.81. Answer accuracy held at 92%. p95 latency stayed at 1.9 s, and cost per 1,000 questions fell from $4.10 to $3.65 because the reranker now sees 20 chunks instead of 40.",
  },
  { id: "m3", role: "user", text: "What failed?" },
  {
    id: "m4",
    role: "assistant",
    text: "Two questions, both about date ranges: the model read “from the 3rd to the 5th” as two dates instead of a range. Same misses as run 412, so it is not the new retriever.",
  },
];

const ANSWERS = [
  "Here is the plan for tomorrow's rollout. First, switch 10% of traffic to the new index at 11:00 and watch three numbers for an hour: answer accuracy on the live sample, the share of answers with no citation, and p95 latency. If accuracy stays within one point and latency under 2.2 s, go to 50% at 13:00 and to everyone at 15:00. Keep the old index warm until Monday so a rollback is one config change. I would also add the two date-range questions to the regression set with the expected answers written out, so the next run catches it if a prompt change makes it worse. Finally, post the run link and these thresholds in the release channel before you start, so whoever is on call knows when to stop the rollout.",
  "Short answer: yes. The retriever change is safe on its own; the date-range misses come from the answer prompt, not from retrieval.",
];

const words = (s: string) => s.match(/\S+\s*/g) ?? [];

function Jump() {
  const { end } = useMessageScrollerScrollable();
  const { scrollToEnd } = useMessageScroller();
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
      <JumpToLatest visible={end} className="pointer-events-auto" onClick={(e) => {
          scrollToEnd({ behavior: "smooth" });
          // Keep the keyboard where the reader is now.
          e.currentTarget.closest("[data-slot=message-scroller]")?.querySelector<HTMLElement>("[data-slot=message-scroller-viewport]")?.focus({ preventScroll: true });
        }} />
    </div>
  );
}

export default function MessageScrollerExample() {
  const [msgs, setMsgs] = useState<Msg[]>(FIRST);
  const [older, setOlder] = useState(HISTORY.length);
  const [draft, setDraft] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const n = useRef(0);
  const answer = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);

  const stream = (text: string) => {
    const id = `a${n.current++}`;
    const parts = words(text);
    setBusy(true);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMsgs((m) => [...m, { id, role: "assistant", text }]);
      setBusy(false);
      return;
    }
    setMsgs((m) => [...m, { id, role: "assistant", text: "", streaming: true }]);
    let i = 0;
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      if (document.hidden) return;
      i = Math.min(parts.length, i + 2);
      const done = i >= parts.length;
      setMsgs((m) => m.map((x) => (x.id === id ? { ...x, text: parts.slice(0, i).join(""), streaming: !done } : x)));
      if (done) {
        clearInterval(timer.current);
        setBusy(false);
      }
    }, 45);
  };

  const send = (text: string) => {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { id: `u${n.current++}`, role: "user", text: text.trim() }]);
    setDraft("");
    setBusy(true);
    setTimeout(() => stream(ANSWERS[answer.current++ % ANSWERS.length]), 400);
  };

  const loadOlder = () => {
    if (!older) return;
    setMsgs((m) => [...HISTORY[older - 1], ...m]);
    setOlder(older - 1);
  };

  return (
    <>
      <div className="flex justify-center px-3 py-8 sm:px-6">
        <div className="flex h-[560px] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl border bg-background">
          <MessageScroller autoScroll={autoScroll} className="flex-1">
            <MessageScrollerViewport aria-label="Conversation">
              <MessageScrollerContent className="gap-4 px-3 py-4 sm:px-5">
                <MessageScrollerItem className="flex justify-center">
                  {older > 0 ? (
                    <Button size="xs" variant="secondary" onClick={loadOlder}>
                      Load earlier messages
                    </Button>
                  ) : (
                    <span className="text-[12px] text-muted-foreground">Start of the conversation</span>
                  )}
                </MessageScrollerItem>
                {msgs.map((m) => (
                  <MessageScrollerItem key={m.id} messageId={m.id} scrollAnchor={m.role === "user"} className={cn("flex", m.role === "user" && "justify-end")}>
                    {m.role === "user" ? (
                      <p className="max-w-[80%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-[14px] leading-[22px] break-words">{m.text}</p>
                    ) : (
                      <p aria-busy={m.streaming || undefined} className="max-w-full text-[14.5px] leading-[24px] break-words text-foreground/90">
                        {m.text}
                        {m.streaming && <span aria-hidden className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-foreground/60 motion-reduce:animate-none" />}
                      </p>
                    )}
                  </MessageScrollerItem>
                ))}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton direction="start" aria-label="Jump to first message" />
            <Jump />
          </MessageScroller>

          <form
            className="flex items-end gap-2 border-t p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            <textarea
              rows={1}
              value={draft}
              aria-label="Message"
              placeholder="Ask about the eval run…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(draft);
                }
              }}
              className="max-h-32 min-h-9 flex-1 resize-none rounded-xl border bg-background px-3 py-[7px] text-[14px] leading-5 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25"
            />
            <Button type="submit" icon={<ArrowUp />} aria-label="Send" disabled={!draft.trim() || busy} className="size-9 rounded-xl" />
          </form>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Ask">
            <div className="flex flex-wrap gap-1.5">
              <Button size="xs" variant="secondary" disabled={busy} onClick={() => send("Plan tomorrow's rollout for me.")}>
                Long answer
              </Button>
              <Button size="xs" variant="secondary" disabled={busy} onClick={() => send("Is the retriever change safe?")}>
                Short answer
              </Button>
            </div>
          </PanelRow>
          <PanelRow label="History">
            <Button size="xs" variant="secondary" disabled={!older} onClick={loadOlder}>
              Load earlier messages
            </Button>
          </PanelRow>
          <PanelRow label="Follow the end">
            <Switch checked={autoScroll} onCheckedChange={setAutoScroll} label="Follow the newest message" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
