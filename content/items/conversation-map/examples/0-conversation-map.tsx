"use client";

import { useMemo, useRef, useState } from "react";
import { ConversationMap, useConversationMap, type ConversationMapEntry } from "@/components/ui/some-uiux/conversation-map/conversation-map";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Conversation Map";

const TOPICS: [string, string][] = [
  ["Why were webhooks late on Monday?", "Run events reached dashboards up to six minutes late. The retry queue was draining a backlog, and none were lost."],
  ["Were any events lost?", "No. Every delivery was retried until it succeeded; the slowest arrived six minutes after it was sent."],
  ["How do retries work?", "A failed delivery is retried up to 8 times over 24 hours, with a growing wait between attempts."],
  ["Can a retry arrive out of order?", "Yes. A retried webhook can land after a newer one, so key your handler on the event id."],
  ["What should my endpoint return?", "Answer with 200 within ten seconds, then do the slow work in a queue of your own."],
  ["Can I replay one by hand?", "From the dashboard: open the event, choose Replay, and it is sent again with the same id."],
  ["Is there an API for replays?", "POST /events/{id}/replay does the same thing and returns the new delivery attempt."],
  ["How do I verify signatures?", "Compute an HMAC of the raw body with your signing secret and compare it with the signature header."],
  ["What if I rotate the secret?", "Both secrets are accepted for 24 hours, so deploy the new one before the old one expires."],
  ["Can I filter which events I get?", "Pick event types per endpoint; the rest are never sent to it."],
];

function thread(turns: number): ConversationMapEntry[] {
  const out: ConversationMapEntry[] = [];
  for (let i = 0; out.length < turns; i++) {
    const [q, a] = TOPICS[i % TOPICS.length]!;
    const round = Math.floor(i / TOPICS.length);
    const tag = round ? ` (again, ${round + 1})` : "";
    out.push({ id: `u${i}`, role: "user", title: q + tag, preview: undefined });
    if (out.length < turns) out.push({ id: `a${i}`, role: "assistant", title: (a.split(". ").find((x) => x.length > 12) ?? a).replace(/\.$/, ""), preview: a });
  }
  return out;
}

export default function Example() {
  const [size, setSize] = useState("12");
  const entries = useMemo(() => thread(Number(size)), [size]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => entries.map((e) => e.id), [entries]);
  const { activeId, visibleIds, scrollTo } = useConversationMap(scrollRef, ids);
  return (
    <>
      <div className="mx-auto w-full max-w-2xl px-1 py-6 sm:px-0">
        <div className="flex h-[28rem] overflow-hidden rounded-2xl border bg-card shadow-xs">
          <div key={size} ref={scrollRef} tabIndex={0} role="region" aria-label="Conversation" className="su-scroll-auto min-w-0 flex-1 overflow-y-auto rounded-l-2xl px-4 py-4 outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--ring)] sm:px-5">
            <div className="grid gap-4">
              {entries.map((e) =>
                e.role === "user" ? (
                  <div key={e.id} data-turn={e.id} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-[13.5px] leading-snug outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {e.title}
                  </div>
                ) : (
                  <p key={e.id} data-turn={e.id} className="rounded-md text-[14px] leading-relaxed text-foreground/90 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card">
                    {e.preview} The rest of this answer walks through the dashboard steps and links the guide that covers them in full, so you can share it with the team.
                  </p>
                ),
              )}
            </div>
          </div>
          <div className="flex-none border-l">
            <ConversationMap entries={entries} activeId={activeId} visibleIds={visibleIds} onSelect={scrollTo} />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Thread">
            <SegmentedControl
              size="sm"
              aria-label="Thread"
              value={size}
              onValueChange={setSize}
              options={[
                { value: "12", label: "12 turns" },
                { value: "40", label: "40 turns" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
