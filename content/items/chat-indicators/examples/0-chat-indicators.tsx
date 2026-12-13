"use client";

import { useRef, useState } from "react";
import { DatePill, DeliveryStatus, JumpToLatest, TypingIndicator, UnreadDivider, type DeliveryState } from "@/components/ui/some-uiux/chat-indicators/chat-indicators";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Chat Indicators";
export const flush = true;

const NOW = "2026-12-12T10:05:00";
const TYPERS: Record<string, string[]> = { none: [], one: ["Ana"], two: ["Ana", "Kofi"], many: ["Ana", "Kofi", "Lena", "Omar"] };

interface Row {
  id: string;
  who: string;
  mine?: boolean;
  text: string;
  time: string;
  status?: DeliveryState;
}

const OLDER: Row[] = [
  { id: "o1", who: "Kofi", text: "Staging is on the new embeddings model. Index rebuild took 41 minutes.", time: "17:42" },
  { id: "o2", who: "You", mine: true, text: "Nice. Keep the old index until tomorrow's eval passes.", time: "17:45", status: "read" },
  { id: "o3", who: "Ana", text: "I'll queue the regression set for 08:00.", time: "17:51" },
];
const TODAY: Row[] = [
  { id: "t1", who: "Ana", text: "Regression set finished: 238 of 240 pass. The two misses are both date parsing.", time: "08:47" },
  { id: "t2", who: "Kofi", text: "Same misses as last week, so not the new model. Safe to switch production?", time: "08:52" },
];
const REPLIES = ["Switching at 11:00 then.", "I'll watch the error rate for the first hour.", "Rollback plan is in the runbook, step 4.", "Done. Old index scheduled for deletion on Monday."];

export default function ChatIndicatorsExample() {
  const [typing, setTyping] = useState("one");
  const [status, setStatus] = useState<DeliveryState>("delivered");
  const [extra, setExtra] = useState<Row[]>([]);
  const [away, setAway] = useState(false);
  const [unseen, setUnseen] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const n = useRef(0);

  const atEnd = () => {
    const el = box.current;
    return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 24;
  };
  const toEnd = () => box.current?.scrollTo({ top: box.current.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

  const receive = () => {
    const stick = atEnd();
    const i = n.current++;
    setExtra((r) => [...r, { id: `x${i}`, who: i % 2 ? "Kofi" : "Ana", text: REPLIES[i % REPLIES.length], time: `10:0${Math.min(9, 5 + i)}` }]);
    if (stick) requestAnimationFrame(toEnd);
    else setUnseen((u) => u + 1);
  };

  const mine: Row = { id: "me", who: "You", mine: true, text: "Yes, switch it at 11:00. I'll post in the incident channel first.", time: "09:58", status };

  return (
    <>
      <div className="flex justify-center px-3 py-8 sm:px-6">
        <div className="relative flex h-[520px] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border bg-background">
          <div
            ref={box}
            role="log"
            aria-label="Messages"
            tabIndex={0}
            onScroll={() => {
              const end = atEnd();
              setAway(!end);
              if (end) setUnseen(0);
            }}
            className="su-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4 outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--ring)] sm:px-4"
          >
            <section aria-label="Yesterday">
              <DatePill date="2026-12-11" now={NOW} />
              {OLDER.map((r) => (
                <Bubble key={r.id} row={r} />
              ))}
            </section>
            <section aria-label="Today">
              <DatePill date="2026-12-12" now={NOW} />
              <UnreadDivider count={TODAY.length + extra.length} />
              {TODAY.map((r) => (
                <Bubble key={r.id} row={r} />
              ))}
              <Bubble row={mine} onRetry={() => setStatus("sending")} />
              {extra.map((r) => (
                <Bubble key={r.id} row={r} />
              ))}
              <TypingIndicator
                className="mt-3"
                names={TYPERS[typing]}
                visible={TYPERS[typing].length > 0}
                avatar={<Avatar label={TYPERS[typing][0] ?? "Ana"} size="xs" decorative />}
              />
            </section>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
            <JumpToLatest
              visible={away}
              count={unseen}
              className="pointer-events-auto"
              onClick={() => {
                toEnd();
                setUnseen(0);
                box.current?.focus({ preventScroll: true });
              }}
            />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Typing">
            <SegmentedControl
              aria-label="Who is typing"
              size="sm"
              value={typing}
              onValueChange={setTyping}
              options={[
                { value: "none", label: "Nobody" },
                { value: "one", label: "One" },
                { value: "two", label: "Two" },
                { value: "many", label: "Four" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Your message">
            <SegmentedControl
              aria-label="Delivery of your message"
              size="sm"
              value={status}
              onValueChange={(v) => setStatus(v as DeliveryState)}
              options={(["sending", "sent", "delivered", "read", "failed"] as const).map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
            />
          </PanelRow>
          <PanelRow label="Thread">
            <Button size="xs" variant="secondary" onClick={receive}>
              Receive a message
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}

function Bubble({ row, onRetry }: { row: Row; onRetry?: () => void }) {
  return (
    <div className={cn("mt-2 flex flex-col gap-0.5", row.mine ? "items-end" : "items-start")}>
      {!row.mine && <span className="px-1 text-[11.5px] text-muted-foreground">{row.who}</span>}
      <p className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-[14px] leading-[21px] break-words", row.mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}>{row.text}</p>
      {row.mine && row.status ? (
        <DeliveryStatus status={row.status} time={row.time} showLabel={row.status === "read"} onRetry={onRetry} className="px-1" />
      ) : (
        <time className="px-1 text-[11.5px] text-muted-foreground tabular-nums">{row.time}</time>
      )}
    </div>
  );
}
