"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { AgentCommentThread } from "@/components/ui/some-uiux/agent-comment-thread/agent-comment-thread";
import type { CommentAuthor, CommentData } from "@/components/ui/some-uiux/comment-kit/comment-types";

export const title = "Agent Comment Thread";

/** A coloured letter tile standing in for a product logo (the demo agents are invented). */
const Mark = ({ letter, bg }: { letter: string; bg: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill={bg} />
    <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff" fontFamily="inherit">{letter}</text>
  </svg>
);

const mara: CommentAuthor = { id: "mara", name: "Mara Lind", avatar: "/demo/agents/mara-lind.svg" };
const theo: CommentAuthor = { id: "theo", name: "Theo Park", avatar: "/demo/agents/theo-park.svg" };
const atlas: CommentAuthor = { id: "atlas", name: "Atlas", kind: "agent", role: "Planner", icon: <Mark letter="A" bg="#4f46e5" /> };
const nova: CommentAuthor = { id: "nova", name: "Nova", kind: "agent", role: "Ops", icon: <Mark letter="N" bg="#18181b" /> };

const ANSWER = "Mobile trials from Jan 4 to Jan 18: 2,140 sessions, and 38% leave at step 2 [1]. That is close to desktop, so the screen is the problem, not the device.";

const initial: CommentData[] = [
  { id: "c1", author: mara, time: "09:12", body: "@[Atlas](atlas) why did trials drop at step 2 last week?" },
  {
    id: "c2",
    author: atlas,
    time: "09:12",
    body: "41% of trials leave at the workspace name screen [1]. Four of six people in the interviews said they did not know what a workspace was yet [2].",
    sources: [
      { n: 1, title: "Trial funnel, week 3", meta: "Sheet, updated Jan 17", href: "https://example.com/funnel" },
      { n: 2, title: "Interview notes, Jan 11", meta: "Doc, 6 sessions", href: "https://example.com/notes" },
    ],
  },
];

const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function Example() {
  const [comments, setComments] = useState<CommentData[]>(initial);
  const n = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const patch = (id: string, change: Partial<CommentData>) => setComments((list) => list.map((c) => (c.id === id ? { ...c, ...change } : c)));

  /** Stream Nova's answer into the thread: it reads, then writes word by word, then lists its source. */
  const stream = (signal?: AbortSignal) => {
    const id = `nova-${++n.current}`;
    const sources = [{ n: 1, title: "Mobile funnel, Jan 4 to 18", meta: "Query, 2,140 sessions" }];
    setComments((list) => [...list, { id, author: nova, time: "now", body: "", streaming: true, status: "Reading 2 sources", sources }]);
    const words = ANSWER.split(" ");
    let i = 0;
    const later = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        timers.current.delete(t);
        if (!signal?.aborted) fn();
      }, ms);
      timers.current.add(t);
    };
    const tick = () => {
      i++;
      if (i >= words.length) return patch(id, { body: ANSWER, streaming: false, status: undefined });
      patch(id, { body: words.slice(0, i).join(" "), status: "Writing" });
      later(tick, 60 + (i % 3) * 25);
    };
    later(tick, 900);
    signal?.addEventListener("abort", () => patch(id, { streaming: false, status: undefined }));
  };

  const ask = (body: string) => setComments((list) => [...list, { id: `q${list.length}`, author: theo, time: clock(), body }]);

  const react = (id: string, emoji: string) =>
    setComments((list) =>
      list.map((c) => {
        if (c.id !== id) return c;
        const rs = c.reactions ?? [];
        const hit = rs.find((r) => r.emoji === emoji);
        const next = hit ? rs.map((r) => (r.emoji === emoji ? { ...r, count: r.count + (r.mine ? -1 : 1), mine: !r.mine } : r)).filter((r) => r.count > 0) : [...rs, { emoji, count: 1, mine: true }];
        return { ...c, reactions: next };
      }),
    );

  return (
    <div className="flex w-full flex-col gap-3 px-4 py-10 sm:px-10">
      <p className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">Demo content</p>
      <div className="w-full max-w-xl">
        <AgentCommentThread
          title="Why trials drop at step 2"
          comments={comments}
          agents={[atlas, nova]}
          people={[mara, theo]}
          onReply={(body) => ask(body)}
          onReact={react}
          onAsk={(_agent, _body, signal) => stream(signal)}
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => ask("@[Nova](nova) can you pull the same numbers for mobile?")}>
            Theo asks Nova
          </Button>
          <Button variant="ghost" size="sm" onClick={() => stream()}>
            Nova answers
          </Button>
        </div>
      </div>
    </div>
  );
}
