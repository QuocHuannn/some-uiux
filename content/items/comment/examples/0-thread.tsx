"use client";

import { useState } from "react";
import { CommentSkeleton, CommentThread, toggleReaction, type CommentAuthor, type CommentData } from "@/components/ui/some-uiux/comment/comment";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Comment";

const ANA: CommentAuthor = { id: "ana", name: "Ana Reyes", role: "Design" };
const LEO: CommentAuthor = { id: "leo", name: "Leo Park", role: "Growth" };
const MIRA: CommentAuthor = { id: "mira", name: "Mira Holt" };
const BOT: CommentAuthor = {
  id: "agent",
  name: "Release agent",
  kind: "agent",
  role: "Checks",
  icon: (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
      <path d="M8 1.5 9.6 6.4 14.5 8 9.6 9.6 8 14.5 6.4 9.6 1.5 8 6.4 6.4Z" />
    </svg>
  ),
};
const PEOPLE = [ANA, LEO, MIRA, BOT];

// Fixed clock so the server and the browser print the same times.
const T = Date.parse("2026-12-10T09:00:00Z");
const MIN = 60_000;
const LAST_READ = T + 40 * MIN;

const THREAD: CommentData[] = [
  { id: "c1", author: ANA, time: "09:00", at: T, body: "Can we ship the pricing change before Friday? @[Leo Park](leo) the copy is the last open item.", reactions: [{ emoji: "👍", count: 2 }] },
  { id: "c2", author: LEO, time: "09:12", at: T + 12 * MIN, body: "Yes, the copy is ready. See the [pricing draft](https://example.com/pricing).", edited: true },
  { id: "c3", author: MIRA, time: "09:20", at: T + 20 * MIN, body: "Legal signed off on the new terms this morning." },
  { id: "c4", author: ANA, time: "09:31", at: T + 31 * MIN, body: "Great. I'll move the banner to the top of the page." },
  { id: "c5", author: BOT, time: "09:44", at: T + 44 * MIN, body: "Checked the rollout plan against the release calendar [1]. No blockers; the cache flush runs at 18:00." },
  { id: "c6", author: LEO, time: "09:52", at: T + 52 * MIN, body: "Thanks! @[Ana Reyes](ana) shipping Thursday then.", reactions: [{ emoji: "🎉", count: 1, mine: true }] },
];

type Show = "thread" | "resolved" | "empty" | "loading";

export default function CommentExample() {
  const [show, setShow] = useState<Show>("thread");
  const [comments, setComments] = useState(THREAD);
  const [resolved, setResolved] = useState(false);
  const list = show === "empty" ? [] : comments;
  return (
    <>
      <div className="w-full max-w-[560px]">
        {show === "loading" ? (
          <div className="rounded-2xl border bg-card p-4">
            <CommentSkeleton rows={3} />
          </div>
        ) : (
          <CommentThread
            title="Pricing page: launch banner"
            comments={list}
            me="ana"
            lastReadAt={LAST_READ}
            people={PEOPLE}
            resolved={show === "resolved" || resolved}
            resolvedBy="by Ana, Dec 10"
            onResolve={(r) => {
              setResolved(r);
              if (!r) setShow("thread");
            }}
            onReact={(id, emoji) => setComments((cs) => cs.map((c) => (c.id === id ? { ...c, reactions: toggleReaction(c.reactions, emoji) } : c)))}
            onEdit={(id, body) => setComments((cs) => cs.map((c) => (c.id === id ? { ...c, body, edited: true } : c)))}
            onDelete={(id) => setComments((cs) => cs.filter((c) => c.id !== id))}
            confirmDelete
            onReply={(body) => setComments((cs) => [...cs, { id: `r${cs.length + 1}`, author: ANA, time: "Just now", body }])}
          />
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Show">
            <div className="flex gap-1">
              {(["thread", "resolved", "empty", "loading"] as const).map((v) => (
                <button key={v} type="button" aria-pressed={show === v} className={show === v ? PRESSED : UNPRESSED} onClick={() => setShow(v)}>
                  {v[0].toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
