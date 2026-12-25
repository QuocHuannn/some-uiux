"use client";
/* Resolve with Summary: resolving a long thread leaves a short, labelled summary behind (what was decided, who owns what, what is open),
   written by your `summarize` call. The thread folds to one line, the summary unfolds under it, the comments stay one click away. */

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";

export interface CommentAuthor {
  id: string;
  name: string;
  /** Photo. Without it, initials. */
  avatar?: string;
  /** A small mark shown with the name where an agent writes (the summary line). */
  mark?: ReactNode;
}

export interface ThreadComment {
  id: string;
  author: CommentAuthor;
  /** Shown as written: "Jan 18, 09:12", "10 min ago". */
  at: string;
  /** The Comment body format: plain text, `@Full Name` mentions, `[label](href)` links. */
  body: string;
  edited?: boolean;
  reactions?: { emoji: string; count: number; mine?: boolean }[];
}

export interface SummaryLine {
  label: string;
  /** The Comment body format. */
  text: string;
}

/* ── Comment body: mentions and links ── */

const TOKEN = /(@[A-Z][\p{L}'-]+(?: [A-Z][\p{L}'-]+)?|\[[^\]]+\]\([^)]+\))/gu;

/** Text with `@Name` mentions (medium weight, primary) and `[label](href)` links (underlined). */
export function CommentBody({ text, className }: { text: string; className?: string }) {
  return (
    <p className={cn("break-words whitespace-pre-wrap text-foreground", className)}>
      {text.split(TOKEN).map((part, i) => {
        if (part.startsWith("@")) return <span key={i} className="font-medium text-primary">{part}</span>;
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (link) return <a key={i} href={link[2]} className="underline underline-offset-2 hover:text-primary">{link[1]}</a>;
        return <span key={i}>{part}</span>;
      })}
    </p>
  );
}

/* ── The summary ── */

const Sparkle = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" className="size-full">
    <path d="M8 2.5v11M2.5 8h11M4.1 4.1l7.8 7.8M11.9 4.1l-7.8 7.8" />
  </svg>
);

export interface ThreadSummaryProps {
  lines: SummaryLine[];
  /** Who wrote it. Default "Atlas" with a neutral mark. */
  author?: CommentAuthor;
  className?: string;
}

/** The summary on its own: "Summary by …", then a description list, each label a term and each line its description. */
export function ThreadSummary({ lines, author, className }: ThreadSummaryProps) {
  return (
    <div data-slot="thread-summary" className={cn("rounded-xl bg-foreground/[0.035] px-3 py-2.5", className)}>
      <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
        <span aria-hidden="true" className="flex size-[18px] flex-none items-center justify-center rounded-full bg-background ring-1 ring-foreground/10">
          <span className="size-[60%] text-[#6d5bd0]">{author?.mark ?? <Sparkle />}</span>
        </span>
        Summary by {author?.name ?? "Atlas"}
      </div>
      <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
        {lines.map((l) => (
          <div key={l.label} className="contents">
            <dt className="text-[13px] leading-5 font-semibold text-foreground">{l.label}</dt>
            <dd>
              <CommentBody text={l.text} className="text-[13px]" />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div data-slot="thread-summary" role="status" aria-label="Writing the summary" className="rounded-xl bg-foreground/[0.035] px-3 py-2.5">
      <div className="text-[12px] text-muted-foreground">Writing the summary</div>
      <div className="mt-2 grid gap-2">
        <Skeleton className="h-3 w-4/5 rounded" />
        <Skeleton className="h-3 w-3/5 rounded" />
        <Skeleton className="h-3 w-2/3 rounded" />
      </div>
    </div>
  );
}

/* ── Comments ── */

const people = (cs: ThreadComment[]) => new Set(cs.map((c) => c.author.id)).size;
const first = (name: string) => name.split(" ")[0]!;

function Reaction({ r }: { r: NonNullable<ThreadComment["reactions"]>[number] }) {
  return (
    <button
      type="button"
      disabled
      aria-pressed={!!r.mine}
      aria-label={`${r.mine ? "You and " + (r.count - 1) + " others" : r.count + " person"} reacted with ${r.emoji}`}
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full px-2 text-[12px] font-medium tabular-nums ring-1 ring-inset",
        r.mine ? "bg-primary/10 text-primary ring-primary/40" : "bg-card text-foreground ring-foreground/12",
      )}
    >
      <span aria-hidden="true">{r.emoji}</span>
      <span>{r.count}</span>
    </button>
  );
}

function CommentRow({ c }: { c: ThreadComment }) {
  return (
    <article data-slot="comment" aria-label={`${c.author.name}, ${c.at}: ${c.body.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")}`} className="relative flex gap-2.5 rounded-xl px-2.5 py-2">
      <Avatar label={c.author.name} src={c.author.avatar} size="sm" decorative className="mt-0.5" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 items-baseline gap-1.5">
          <span className="min-w-0 truncate text-[13px] leading-5 font-semibold text-foreground">{c.author.name}</span>
          <span className="flex-none text-[12px] text-muted-foreground tabular-nums">{c.at}</span>
          {c.edited && <span className="flex-none text-[12px] text-muted-foreground">· edited</span>}
        </div>
        <CommentBody text={c.body} className="text-[13.5px] leading-5" />
        {c.reactions?.length ? (
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            {c.reactions.map((r) => (
              <Reaction key={r.emoji} r={r} />
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

/* ── ResolveSummary ── */

export interface ResolveSummaryProps {
  title: string;
  comments: ThreadComment[];
  /** How many replies after the first comment start folded behind "Show N more replies". Default 0. */
  foldedReplies?: number;
  /** Writes the summary on Resolve. Aborted on Reopen. */
  summarize?: (comments: ThreadComment[], signal: AbortSignal) => Promise<SummaryLine[]>;
  /** Called on Resolve, again with the summary once it is written, and on Reopen. */
  onResolve?: (resolved: boolean, summary?: SummaryLine[]) => void;
  /** Who writes the summary, shown with its mark. */
  summaryAuthor?: CommentAuthor;
  /** A summary you already have, for a thread resolved earlier. A thread given one starts resolved. */
  summary?: SummaryLine[];
  /** Threads with fewer comments resolve without a summary. Default 6. */
  minComments?: number;
  defaultResolved?: boolean;
  /** Replaces the reply box under the comments. */
  footer?: ReactNode;
  className?: string;
}

type Phase = "idle" | "writing" | "failed";

/** A comment thread with Resolve. A long one asks `summarize` for a few labelled lines and keeps them on the resolved line. */
export function ResolveSummary({ title, comments, foldedReplies = 0, summarize, onResolve, summaryAuthor, summary: given, minComments = 6, defaultResolved, footer, className }: ResolveSummaryProps) {
  // Until somebody resolves or reopens, a summary given with the thread, or after mount, shows it resolved.
  const [own, setResolved] = useState(defaultResolved);
  const resolved = own ?? !!given;
  const [showComments, setShowComments] = useState(false);
  const [showFolded, setShowFolded] = useState(false);
  const [written, setLines] = useState<SummaryLine[]>();
  const lines = written ?? given;
  const [phase, setPhase] = useState<Phase>("idle");
  const abort = useRef<AbortController | null>(null);
  const bodyId = useId();
  const long = comments.length >= minComments;

  useEffect(() => () => abort.current?.abort(), []);

  const write = useCallback(
    async (notify: boolean) => {
      if (!summarize) return;
      abort.current?.abort();
      const ac = new AbortController();
      abort.current = ac;
      setPhase("writing");
      try {
        const out = await summarize(comments, ac.signal);
        if (ac.signal.aborted) return;
        setLines(out);
        setPhase("idle");
        if (notify) onResolve?.(true, out);
      } catch {
        if (!ac.signal.aborted) setPhase("failed");
      }
    },
    [summarize, comments, onResolve],
  );

  const resolve = () => {
    setResolved(true);
    setShowComments(false);
    onResolve?.(true);
    if (long && !lines) void write(true);
  };
  const reopen = () => {
    abort.current?.abort();
    setPhase("idle");
    setResolved(false);
    onResolve?.(false);
  };

  const [head, ...rest] = comments;
  const folded = Math.min(foldedReplies, rest.length);
  const hiddenPeople = [...new Set(rest.slice(0, folded).map((c) => c.author.name))];
  const hiddenLabel = hiddenPeople.length > 2 ? `${first(hiddenPeople[0]!)}, ${first(hiddenPeople[1]!)} and ${hiddenPeople.length - 2} other${hiddenPeople.length - 2 > 1 ? "s" : ""}` : hiddenPeople.map(first).join(" and ");
  const open = !resolved || showComments;

  return (
    <section data-slot="comment-thread" aria-label={title} className={cn("w-full max-w-xl rounded-2xl bg-card ring-1 ring-foreground/10", className)}>
      <MotionStyle />
      <header className="flex items-start gap-2 px-3.5 pt-3 pb-1">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13.5px] leading-5 font-semibold">{title}</h3>
          <p className="text-[12px] leading-4 text-muted-foreground">
            {resolved ? "Resolved · " : ""}
            {comments.length} comments · {people(comments)} people
          </p>
        </div>
        {resolved ? (
          <Button variant="secondary" size="sm" onClick={reopen}>
            Reopen
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={resolve}
            icon={
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
                <path d="M3.5 8.5l3 3 6-7" />
              </svg>
            }
          >
            Resolve
          </Button>
        )}
      </header>

      {resolved && (
        <div className="px-3.5 pt-1.5 pb-3">
          <div aria-live="polite">
            {phase === "writing" && <SummarySkeleton />}
            {phase === "failed" && (
              <div role="alert" className="flex items-center justify-between gap-2 rounded-xl bg-foreground/[0.035] px-3 py-2.5 text-[13px] text-muted-foreground">
                <span>The summary could not be written.</span>
                <Button size="xs" variant="secondary" onClick={() => void write(true)}>
                  Retry
                </Button>
              </div>
            )}
            {phase === "idle" && lines && <ThreadSummary lines={lines} author={summaryAuthor} />}
          </div>
          <button type="button" aria-expanded={showComments} aria-controls={bodyId} onClick={() => setShowComments((v) => !v)} className="mt-2 rounded-md px-1 py-0.5 text-[12.5px] font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            {showComments ? "Hide comments" : `Show ${comments.length} comments`}
          </button>
        </div>
      )}

      <Fold open={open}>
        <div id={bodyId}>
          <div className="flex flex-col gap-0.5 px-1.5 pt-2 pb-1.5">
            {head && <CommentRow c={head} />}
            {folded > 0 && !showFolded && (
              <button type="button" onClick={() => setShowFolded(true)} className="ml-11 flex items-center gap-1.5 self-start rounded-md px-1 py-1 text-[12.5px] focus-visible:outline-2 focus-visible:outline-ring">
                <span className="font-medium text-primary hover:underline">Show {folded} more {folded === 1 ? "reply" : "replies"}</span>
                <span className="text-muted-foreground">{hiddenLabel}</span>
              </button>
            )}
            <ul className="flex flex-col gap-0.5">
              {rest.map((c, i) => (i < folded && !showFolded ? null : <li key={c.id}><CommentRow c={c} /></li>))}
            </ul>
          </div>
          {!resolved && footer !== null && <div className="px-3.5 pb-3.5">{footer ?? <ReplyBox />}</div>}
        </div>
      </Fold>
    </section>
  );
}

/** The reply box under the thread: a still field with a mention button and Send, as in Comment. */
export function ReplyBox({ onSend }: { onSend?: (text: string) => void }) {
  const [text, setText] = useState("");
  const send = () => {
    if (!text.trim()) return;
    onSend?.(text.trim());
    setText("");
  };
  return (
    <div data-slot="comment-composer" className="flex flex-col gap-1.5 rounded-xl bg-card px-3 pt-2.5 pb-2 ring-1 ring-foreground/12 transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) focus-within:ring-foreground/40 motion-reduce:transition-none">
      <textarea
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
        }}
        placeholder="Reply, @ to mention"
        aria-label="Reply, @ to mention"
        className="w-full resize-none bg-transparent text-[13.5px] leading-5 text-foreground outline-none placeholder:text-muted-foreground"
      />
      <div className="flex items-center gap-1">
        <Button size="xs" variant="ghost" aria-label="Mention someone" onClick={() => setText((t) => `${t}@`)} icon={<span aria-hidden="true" className="text-[15px] leading-none text-foreground/80">@</span>} />
        <span className="ml-auto hidden text-[11.5px] text-muted-foreground sm:inline">⌘ Enter</span>
        <Button size="sm" variant="secondary" disabled={!text.trim()} onClick={send}>
          Send
        </Button>
      </div>
    </div>
  );
}

export default ResolveSummary;
