"use client";

import { useState } from "react";
import { AnchoredComments, CommentMark, type AnchoredNote } from "@/components/ui/some-uiux/anchored-comments/anchored-comments";
import { CommentThread } from "@/components/ui/some-uiux/comment-kit/comment-thread";
import type { CommentAuthor, CommentData } from "@/components/ui/some-uiux/comment-kit/comment-types";

export const title = "Anchored Comments";

const mara: CommentAuthor = { id: "mara", name: "Mara Lind", avatar: "/demo/agents/mara-lind.svg" };
const theo: CommentAuthor = { id: "theo", name: "Theo Park", avatar: "/demo/agents/theo-park.svg" };
const ines: CommentAuthor = { id: "ines", name: "Ines Duarte", avatar: "/demo/agents/ines-duarte.svg" };
const atlas: CommentAuthor = { id: "atlas", name: "Atlas", kind: "agent", role: "Planner", icon: <span aria-hidden="true" className="grid place-items-center rounded-full bg-[#c2410c] text-[8px] leading-none font-semibold text-white before:content-['A']" /> };

const NOTES: AnchoredNote[] = [
  { id: "n1", author: mara, body: "Can we move this after the first board?", meta: "4 replies" },
  { id: "n2", author: atlas, body: "Suggests three sample cards: Plan, Draft, Ship.", meta: "Suggestion" },
  { id: "n3", author: ines, body: "Confirmed with release, Feb 25 holds.", meta: "1 reply" },
];

const THREADS: Record<string, CommentData[]> = {
  n1: [
    {
      id: "n1a",
      author: mara,
      time: "Jan 18, 09:12",
      body: "Step 2 still asks for a workspace name before the person has seen anything. Can we move it after the first board? @[Theo Park](theo) did the data back this up?",
      reactions: [
        { emoji: "👍", count: 3, mine: true },
        { emoji: "👀", count: 1 },
      ],
    },
    { id: "n1b", author: theo, time: "Jan 18, 10:02", body: "Pulling it now." },
    { id: "n1c", author: ines, time: "Jan 18, 11:30", body: "If we move it, the invite email needs a name to show. We could default to the first board's name." },
  ],
  n2: [{ id: "n2a", author: atlas, time: "Jan 18, 09:40", body: "Suggests three sample cards: Plan, Draft, Ship." }],
  n3: [{ id: "n3a", author: ines, time: "Jan 18, 11:30", body: "Confirmed with release, Feb 25 holds." }],
};

export default function Example() {
  const [active, setActive] = useState<string | null>("n1");
  const [threads, setThreads] = useState(THREADS);
  const people = [mara, theo, ines, atlas];

  return (
    <div className="flex w-full flex-col gap-3 px-4 py-10 sm:px-8">
      <p className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">Demo content</p>
      <AnchoredComments
        notes={NOTES}
        active={active}
        onActiveChange={setActive}
        renderActive={(note) => (
          <CommentThread
            comments={threads[note.id]}
            people={people}
            onReply={(body) => setThreads((t) => ({ ...t, [note.id]: [...t[note.id], { id: `${note.id}-${t[note.id].length}`, author: theo, time: "now", body }] }))}
          />
        )}
      >
        <article className="rounded-2xl bg-card px-6 py-7 ring-1 ring-foreground/10 sm:px-9">
          <h2 className="text-[22px] font-semibold tracking-tight">Onboarding copy</h2>
          <div className="mt-4 flex flex-col gap-4 text-[15px] leading-7 text-foreground/90">
            <p>
              New people land on an empty board. <CommentMark id="n1">Step 2 asks them to name a workspace</CommentMark> before they have seen what a workspace holds, and 41% leave here.
            </p>
            <p>
              We keep the name, but ask for it later. <CommentMark id="n2">The first board comes first</CommentMark>, with three sample cards the person can drag, rename or delete.
            </p>
            <p>
              Once they have one board, we ask for a workspace name and say why: it is what teammates see in the invite. <CommentMark id="n3">Ship on Feb 25</CommentMark> with the rest of 2.0.
            </p>
          </div>
        </article>
      </AnchoredComments>
      <p className="text-[12px] text-muted-foreground">Click a highlight or a card, then J and K to move.</p>
    </div>
  );
}
