"use client";
/** @registry name="suggestion-comment" type="ui" title="Suggestion comment" description="An agent proposes a change as a comment: why, a word diff of the text it would change, and Apply or Dismiss, folding to one line with Undo." */

import type { ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import { AgentBadge, AuthorMark, AuthorName } from "../comment-kit/comment-author";
import { isAgent, type CommentAuthor } from "../comment-kit/comment-types";

export type SuggestionStatus = "open" | "applying" | "applied" | "dismissed";

export interface SuggestionCommentProps {
  /** Who suggests it, usually an agent with its mark. */
  author: CommentAuthor;
  /** Why, in a sentence. */
  note?: ReactNode;
  /** The text now and after the change, shown as a word diff. */
  before: string;
  after: string;
  /** What it changes: "Onboarding copy". */
  target: string;
  /** Applied and dismissed fold to one line. Default "open". */
  status?: SuggestionStatus;
  /** When it was suggested, as shown. */
  time?: string;
  onApply?: () => void;
  onDismiss?: () => void;
  /** Shows on the folded line. */
  onUndo?: () => void;
  className?: string;
}

export type DiffPart = { kind: "same" | "del" | "ins"; text: string };

/** Word diff: the longest common run of words stays, the rest is one removed and one added run between the common words. */
export function wordDiff(before: string, after: string): DiffPart[] {
  const a = before.split(/\s+/).filter(Boolean);
  const b = after.split(/\s+/).filter(Boolean);
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const parts: DiffPart[] = [];
  const push = (kind: DiffPart["kind"], word: string) => {
    const last = parts[parts.length - 1];
    if (last?.kind === kind) last.text += ` ${word}`;
    else parts.push({ kind, text: word });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      push("same", a[i]);
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && lcs[i + 1][j] >= lcs[i][j + 1])) push("del", a[i++]);
    else push("ins", b[j++]);
  }
  // Within one changed stretch, removed words come before added ones.
  const out: DiffPart[] = [];
  for (let k = 0; k < parts.length; k++) {
    const p = parts[k];
    const next = parts[k + 1];
    if (p.kind === "ins" && next?.kind === "del") {
      out.push(next, p);
      k++;
    } else out.push(p);
  }
  return out;
}

const CheckIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
    <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function SuggestionComment({ author, note, before, after, target, status = "open", time, onApply, onDismiss, onUndo, className }: SuggestionCommentProps) {
  const folded = status === "applied" || status === "dismissed";
  const groups: { same?: string; del?: string; ins?: string }[] = [];
  for (const p of wordDiff(before, after)) {
    const last = groups[groups.length - 1];
    if (p.kind === "same") groups.push({ same: p.text });
    else if (last && !last.same) last[p.kind] = p.text;
    else groups.push({ [p.kind]: p.text });
  }
  const done = status === "applied";
  return (
    <section data-slot="suggestion-comment" data-status={status} aria-label={`${author.name} suggests a change to ${target}`} className={cn("w-full rounded-2xl bg-card ring-1 ring-foreground/10", className)}>
      <MotionStyle />
      <div className="flex min-w-0 items-center gap-2 px-3.5 pt-3">
        <AuthorMark author={author} size="xs" />
        <AuthorName author={author} />
        {isAgent(author) && <AgentBadge />}
        <span className="truncate text-[12.5px] text-muted-foreground">suggests a change to {target}</span>
        {time && <span className="ml-auto flex-none text-[12px] text-muted-foreground tabular-nums">{time}</span>}
      </div>
      <Fold open={!folded}>
        <div className="flex flex-col gap-3 px-3.5 pt-2 pb-3.5">
          {note && <p className="text-[13.5px] leading-5 text-foreground">{note}</p>}
          <div className="rounded-xl bg-foreground/[0.025] px-3 py-2.5 text-[13.5px] leading-6 ring-1 ring-foreground/8">
            <div className="w-full">
              <div className="text-[15px] leading-[1.9] whitespace-pre-wrap text-foreground/90">
                {groups.map((g, i) =>
                  g.same ? (
                    <span key={i}>{g.same} </span>
                  ) : (
                    <span key={i} className="[box-decoration-break:clone]">
                      {g.del && <del className="rounded-[3px] bg-red-500/[0.06] text-red-700/85 decoration-red-500/45 decoration-1 dark:bg-red-400/10 dark:text-red-300">{g.del}</del>}
                      {g.ins && <ins className="rounded-[3px] bg-emerald-500/[0.07] text-emerald-800 no-underline shadow-[inset_0_-1.5px_0_rgb(16_185_129/0.4)] dark:bg-emerald-400/10 dark:text-emerald-300">{g.ins}</ins>}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-auto text-[12px] text-muted-foreground">Nothing changes until you apply.</span>
            <Button variant="secondary" size="sm" disabled={status === "applying"} onClick={onDismiss}>
              Dismiss
            </Button>
            <Button size="sm" loading={status === "applying"} onClick={onApply}>
              Apply
            </Button>
          </div>
        </div>
      </Fold>
      <Fold open={folded}>
        <div className="px-3.5 pt-2 pb-3">
          <div role="status" className={cn("flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-[13px]", done ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-foreground/[0.04] text-muted-foreground")}>
            {done && <CheckIcon />}
            <span className="min-w-0 flex-1 truncate font-medium">
              {done ? "Applied by you" : "Dismissed by you"}
              <span className="font-normal opacity-80"> · {target}</span>
            </span>
            <Button size="xs" variant="ghost" className="text-foreground" onClick={onUndo}>
              Undo
            </Button>
          </div>
        </div>
      </Fold>
    </section>
  );
}

export default SuggestionComment;
