"use client";

import { ResolveSummary, type CommentAuthor, type SummaryLine, type ThreadComment } from "@/components/ui/some-uiux/resolve-summary/resolve-summary";

export const title = "Resolve with Summary";

const MARA: CommentAuthor = { id: "mara", name: "Mara Lind", avatar: "/demo/agents/mara-lind.svg" };
const THEO: CommentAuthor = { id: "theo", name: "Theo Park", avatar: "/demo/agents/theo-park.svg" };
const INES: CommentAuthor = { id: "ines", name: "Ines Duarte", avatar: "/demo/agents/ines-duarte.svg" };
const SAM: CommentAuthor = { id: "sam", name: "Sam Okafor" };

const COMMENTS: ThreadComment[] = [
  { id: "1", author: MARA, at: "Jan 18, 09:12", body: "Step 2 still asks for a workspace name before the person has seen anything. Can we move it after the first board? @Theo Park did the data back this up?", reactions: [{ emoji: "👍", count: 3, mine: true }, { emoji: "👀", count: 1 }] },
  { id: "2", author: THEO, at: "Jan 18, 10:03", body: "I can pull the funnel by step. Give me an hour." },
  { id: "3", author: INES, at: "Jan 18, 11:30", body: "If we move it, the invite email loses the workspace name. I would need new wording." },
  { id: "4", author: SAM, at: "Jan 18, 15:48", body: "QA can start on the new order from Feb 17." },
  { id: "5", author: MARA, at: "Jan 19, 09:40", body: "Great, then the only open question is the copy." },
  { id: "6", author: THEO, at: "Jan 19, 14:40", edited: true, body: "Yes. 41% of trials leave at that screen. Numbers in [Trial funnel, week 3](#)." },
  { id: "7", author: INES, at: "10 min ago", body: "Moving it. I will post the new order here before Friday." },
];

const SUMMARY: SummaryLine[] = [
  { label: "Decided", text: "Ship the new order on Feb 25 with the rest of 2.0." },
  { label: "Owner", text: "@Mara Lind owns QA, starting Feb 17." },
  { label: "Open", text: "The invite email wording, with @Ines Duarte." },
];

const summarize = (_c: ThreadComment[], signal: AbortSignal) =>
  new Promise<SummaryLine[]>((resolve, reject) => {
    const t = setTimeout(() => resolve(SUMMARY), 1600);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

export default function ResolveSummaryExample() {
  return (
    <div className="flex w-full flex-col gap-3 px-4 py-10 sm:px-10">
      <p className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">Demo content</p>
      <ResolveSummary title="Launch date and QA owner" comments={COMMENTS} foldedReplies={3} summarize={summarize} summaryAuthor={{ id: "atlas", name: "Atlas" }} />
    </div>
  );
}

