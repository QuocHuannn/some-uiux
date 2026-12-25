"use client";
/**
 * Code Review: the reviewer's side of a pull request. Above the diff, a list of changed files with counts, open talks
 * and a viewed mark sits over one progress segment per file. The chosen file's unified diff is coloured by language;
 * pressing the number beside any row starts a comment under it, and the comment can carry replacement code.
 * Conversations offer Accept proposal, Reply and Close thread, and collapse to a summary row once settled. Request changes
 * or Approve sends everything written so far.
 *
 * Files and threads are edited locally (applying replacement code edits the file's rows). When the props change, the
 * files and threads that changed outside replace the ones here and the others keep their edits. Threads point at row ids, so edits around them never move them. The submit request is aborted on
 * unmount and a late answer from an earlier attempt is ignored.
 */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn, focusRing, mergeRows, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Fold, MotionStyle, Odometer } from "@/lib/some-uiux/motion";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { TOKEN_CLASS, tokenize } from "../code-block/code-block-utils";
import { applySuggestion, diffStat, numberLines, SAMPLE_FILES, SAMPLE_PULL, SAMPLE_REVIEWER, SAMPLE_THREADS, type DiffLine, type Numbered, type Person, type PullRequest, type ReviewComment, type ReviewFile, type ReviewThread } from "./code-review-data";

export type { DiffLine, Person, PullRequest, ReviewComment, ReviewFile, ReviewThread, Suggestion } from "./code-review-data";
export { applySuggestion, numberLines } from "./code-review-data";

export type ReviewVerdict = "approve" | "request_changes";

export interface CodeReviewProps {
  pullRequest?: PullRequest;
  files?: ReviewFile[];
  threads?: ReviewThread[];
  /** The person signing every comment and reply typed in this card. Left out beside your own data: "You". */
  reviewer?: Person;
  /** Which file opens first. Without it, the earliest file that still has an unresolved thread. */
  initialFileId?: string;
  onCommentAdd?: (thread: ReviewThread) => void;
  onReplyAdd?: (id: string, reply: ReviewComment) => void;
  onResolvedChange?: (id: string, isResolved: boolean) => void;
  /** Fires once replacement code has been written into the file: you get the thread and every row of the edited file. Persist it server-side. */
  onSuggestionApply?: (thread: ReviewThread, nextLines: DiffLine[]) => void;
  onViewedChange?: (file: string, seen: boolean) => void;
  /** Sends the review. Reject with an Error whose message is a sentence to show it with Try again. */
  onSubmit?: (review: { verdict: ReviewVerdict; comments: ReviewThread[] }, signal: AbortSignal) => Promise<void> | void;
  className?: string;
}

type Box = { lineId: string; text: string; suggest: boolean; code: string };
type Phase = { state: "idle" } | { state: "sending"; verdict: ReviewVerdict } | { state: "done"; verdict: ReviewVerdict; sent: number } | { state: "error"; verdict: ReviewVerdict; message: string };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const FileGlyph = () => (
  <svg {...S} className="size-4 shrink-0 text-muted-foreground">
    <path d="M4.25 1.75h5l3 3v9.5h-8Z" />
    <path d="M9.25 1.75v3h3" />
  </svg>
);
const Check = ({ className = "size-3.5" }: { className?: string }) => (
  <svg {...S} className={className}>
    <path d="m3.5 8.25 2.75 2.75 6.25-6.5" />
  </svg>
);
const Bubble = () => (
  <svg {...S} className="size-3.5">
    <path d="M2.75 4.25c0-.83.67-1.5 1.5-1.5h7.5c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5H7L4.25 13v-2.25c-.83 0-1.5-.67-1.5-1.5Z" />
  </svg>
);
const Plus = () => (
  <svg {...S} className="size-3">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Branch = () => (
  <svg {...S} className="size-3.5">
    <circle cx="4.5" cy="3.75" r="1.5" />
    <circle cx="4.5" cy="12.25" r="1.5" />
    <circle cx="11.5" cy="5.75" r="1.5" />
    <path d="M4.5 5.25v5.5M11.5 7.25c0 2.5-2.5 2.5-7 3.5" />
  </svg>
);

const ROW_TINT: Record<DiffLine["kind"], string> = {
  hunk: "bg-muted/70 text-muted-foreground",
  ctx: "",
  add: "bg-emerald-500/[0.07] dark:bg-emerald-400/[0.1]",
  del: "bg-red-500/[0.06] dark:bg-red-400/[0.09]",
};
const SIGN: Record<DiffLine["kind"], string> = { hunk: "", ctx: " ", add: "+", del: "−" };
const SR_SIGN: Record<DiffLine["kind"], string> = { hunk: "", ctx: "", add: "Added: ", del: "Removed: " };

/** One line of code with token colours. Markdown headings get the keyword tint; other text stays plain. */
function Code({ text, language }: { text: string; language?: string }): ReactNode {
  if (!text) return "\u00a0";
  if (language === "md") return /^#{1,6}\s/.test(text) ? <span className={TOKEN_CLASS.keyword}>{text}</span> : text;
  return (tokenize(text, language)[0] ?? []).map((t, i) => (t.kind === "plain" || t.kind === "inserted" || t.kind === "deleted" ? <span key={i}>{t.text}</span> : <span key={i} className={TOKEN_CLASS[t.kind]}>{t.text}</span>));
}

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

const lineName = (l: Numbered) => (l.kind === "add" ? `line ${l.newNo} (added)` : l.kind === "del" ? `old line ${l.oldNo} (removed)` : `line ${l.newNo}`);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const NO_FILE: ReviewFile = { id: "", path: "", status: "modified", lines: [] };
const YOU: Person = { name: "You" };

export function CodeReview(props: CodeReviewProps) {
  // The sample review shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { pullRequest: SAMPLE_PULL, files: SAMPLE_FILES, threads: SAMPLE_THREADS, reviewer: SAMPLE_REVIEWER });
  return <CodeReviewView key={data === props ? "data" : "sample"} data={data} />;
}

function CodeReviewView({ data }: { data: CodeReviewProps }) {
  const {
    pullRequest,
    files: initialFiles = NONE,
    threads: initialThreads = NONE,
    reviewer = YOU,
    initialFileId,
    onCommentAdd,
    onReplyAdd,
    onResolvedChange,
    onSuggestionApply,
    onViewedChange,
    onSubmit,
    className,
  } = data;
  const uid = useId();
  const [files, setFiles] = useState(initialFiles);
  const [threads, setThreads] = useState(initialThreads);
  // Files and threads that come after mount, or change outside, replace the ones here; the others keep what was done to
  // them, and comments not sent yet stay.
  const [given, setGiven] = useState({ files: initialFiles, threads: initialThreads });
  if (given.files !== initialFiles || given.threads !== initialThreads) {
    setGiven({ files: initialFiles, threads: initialThreads });
    setFiles(mergeRows(files, given.files, initialFiles));
    const known = new Set(given.threads.map((t) => t.id));
    // A thread that moved with the code accepted here stays under the new line.
    setThreads(mergeRows(threads.filter((t) => t.pending || known.has(t.id)), given.threads, initialThreads, (mine, next, was) => (mine.lineId === was.lineId ? next : { ...next, lineId: mine.lineId })));
  }
  const [openId, setFileId] = useState("");
  const startFile = files.find((f) => f.id === initialFileId) ?? initialFiles.find((f) => initialThreads.some((t) => t.fileId === f.id && !t.resolved)) ?? files[0];
  // It stays open when threads are resolved or files come before it.
  if (!openId && startFile) setFileId(startFile.id);
  const fileId = (files.find((f) => f.id === openId) ?? startFile)?.id ?? "";
  const [dir, setDir] = useState<1 | -1 | 0>(0);
  const [viewed, setViewed] = useState<Set<string>>(() => new Set());
  const [box, setBox] = useState<Box | null>(null);
  const [reply, setReply] = useState<{ threadId: string; text: string } | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [applied, setApplied] = useState<Set<string>>(() => new Set());
  const [flash, setFlash] = useState<Set<string>>(() => new Set());
  const [focusLine, setFocusLine] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>({ state: "idle" });
  const [hint, setHint] = useState("");
  const [say, setSay] = useState("");

  const tabs = useRef(new Map<string, HTMLButtonElement>());
  const lineBtns = useRef(new Map<string, HTMLButtonElement>());
  const threadBtns = useRef(new Map<string, HTMLButtonElement>());
  const band = useRef<HTMLDivElement>(null);
  const boxField = useRef<HTMLTextAreaElement>(null);
  const replyField = useRef<HTMLTextAreaElement>(null);
  const pendingFocus = useRef<(() => void) | null>(null);
  const attempt = useRef(0);
  const ctl = useRef<AbortController | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const nextId = useRef(0);

  useEffect(() => {
    const t = timers.current;
    return () => {
      ctl.current?.abort();
      t.forEach(clearTimeout);
    };
  }, []);
  // Focus moves once the element it targets has rendered.
  useEffect(() => {
    const f = pendingFocus.current;
    pendingFocus.current = null;
    f?.();
  });
  const later = (ms: number, fn: () => void) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  };

  const fileIndex = Math.max(0, files.findIndex((f) => f.id === fileId));
  const file = files[fileIndex] ?? NO_FILE;
  const openCount = (fid: string) => threads.filter((t) => t.fileId === fid && !t.resolved).length;
  const pendingThreads = threads.filter((t) => t.pending);
  const locked = phase.state === "sending" || phase.state === "done";

  /* ── Files ── */
  const selectFile = (id: string, focus = false) => {
    const to = files.findIndex((f) => f.id === id);
    if (to < 0 || id === fileId) return;
    setDir(to > fileIndex ? 1 : -1);
    setFileId(id);
    setBox(null);
    setReply(null);
    if (focus) tabs.current.get(id)?.focus();
  };
  const onTabKey = (e: KeyboardEvent, i: number) => {
    const n = files.length;
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    const f = files[to];
    if (f) selectFile(f.id, true);
  };
  const toggleViewed = (id: string) => {
    const next = new Set(viewed);
    const on = !next.has(id);
    if (on) next.add(id);
    else next.delete(id);
    setViewed(next);
    onViewedChange?.(id, on);
    const f = files.find((x) => x.id === id);
    setSay(`${f?.path ?? "File"} marked ${on ? "reviewed" : "not reviewed"}. ${next.size} of ${files.length} reviewed.`);
  };

  /* ── Comment box ── */
  const openBox = (l: Numbered) => {
    if (locked) return;
    if (box?.lineId === l.id) {
      setBox(null);
      return;
    }
    setReply(null);
    setBox({ lineId: l.id, text: "", suggest: false, code: l.text });
    pendingFocus.current = () => boxField.current?.focus();
  };
  const closeBox = () => {
    const id = box?.lineId;
    setBox(null);
    if (id) lineBtns.current.get(id)?.focus();
  };
  const postBox = (lines: Numbered[]) => {
    if (!box || !file || !box.text.trim()) return;
    const l = lines.find((x) => x.id === box.lineId);
    if (!l) return;
    const no = l.kind === "del" ? l.oldNo : l.newNo;
    const suggestion = box.suggest && l.kind !== "del" ? { replaces: [l.id], lines: box.code.split("\n") } : undefined;
    const t: ReviewThread = {
      id: `new-${nextId.current++}`,
      fileId: file.id,
      lineId: l.id,
      label: `Line ${no}`,
      comments: [{ id: `cm-${nextId.current++}`, author: reviewer, at: "Pending", body: box.text.trim() }],
      suggestion,
      pending: true,
    };
    setThreads((ts) => [...ts, t]);
    setBox(null);
    onCommentAdd?.(t);
    setHint("");
    setSay(`Comment saved for ${lineName(l)}. It goes out when you send the review.`);
    pendingFocus.current = () => lineBtns.current.get(l.id)?.focus();
  };

  /* ── Threads ── */
  const resolve = (t: ReviewThread, on: boolean) => {
    setThreads((ts) => ts.map((x) => (x.id === t.id ? { ...x, resolved: on } : x)));
    setExpanded((s) => {
      const n = new Set(s);
      n.delete(t.id);
      return n;
    });
    if (reply?.threadId === t.id) setReply(null);
    onResolvedChange?.(t.id, on);
    setSay(on ? `Conversation on ${t.label.toLowerCase()} resolved.` : `Conversation on ${t.label.toLowerCase()} reopened.`);
    // The pressed button goes away with the fold: the summary (resolved) or the thread's Resolve button (reopened) takes focus.
    pendingFocus.current = () => threadBtns.current.get(on ? `${t.id}:summary` : `${t.id}:resolve`)?.focus();
  };
  const apply = (t: ReviewThread) => {
    if (!t.suggestion || applied.has(t.id) || !file) return;
    const target = files.find((f) => f.id === t.fileId);
    if (!target) return;
    const base = nextId.current;
    nextId.current += t.suggestion.lines.length;
    const { lines, added } = applySuggestion(target.lines, t.suggestion, (i) => `${t.id}-s${base + i}`);
    setFiles((fs) => fs.map((f) => (f.id === target.id ? { ...f, lines } : f)));
    // A thread under a line that went away moves to the last new line.
    const gone = new Set(t.suggestion.replaces.filter((id) => !lines.some((l) => l.id === id)));
    const anchor = added[added.length - 1];
    setThreads((ts) => ts.map((x) => (anchor && gone.has(x.lineId) ? { ...x, lineId: anchor } : x)));
    setApplied((s) => new Set(s).add(t.id));
    // The thread moves under the new line, which remounts its band: put focus back on the same button there.
    if (document.activeElement === threadBtns.current.get(`${t.id}:apply`)) pendingFocus.current = () => threadBtns.current.get(`${t.id}:apply`)?.focus();
    setFlash(new Set(added));
    later(1200, () => setFlash(new Set()));
    onSuggestionApply?.(t, lines);
    setSay(`Proposal accepted in ${target.path}.`);
    // Applied shows on the same button for a beat, then the thread resolves and folds.
    later(650, () => {
      const focused = document.activeElement === threadBtns.current.get(`${t.id}:apply`);
      setThreads((ts) => ts.map((x) => (x.id === t.id ? { ...x, resolved: true } : x)));
      onResolvedChange?.(t.id, true);
      if (focused) pendingFocus.current = () => threadBtns.current.get(`${t.id}:summary`)?.focus();
    });
  };
  const postReply = () => {
    if (!reply || !reply.text.trim()) return;
    const c: ReviewComment = { id: `cm-${nextId.current++}`, author: reviewer, at: "Just now", body: reply.text.trim() };
    const id = reply.threadId;
    setThreads((ts) => ts.map((x) => (x.id === id ? { ...x, comments: [...x.comments, c] } : x)));
    setReply(null);
    onReplyAdd?.(id, c);
    setSay("Reply posted.");
    pendingFocus.current = () => threadBtns.current.get(`${id}:reply`)?.focus();
  };

  /* ── Submit ── */
  const submit = async (verdict: ReviewVerdict) => {
    if (locked) return;
    if (verdict === "request_changes" && pendingThreads.length === 0) {
      setHint("Add a comment on a line first so the author knows what to change.");
      setSay("Add a comment on a line first so the author knows what to change.");
      return;
    }
    setHint("");
    const mine = ++attempt.current;
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setPhase({ state: "sending", verdict });
    setBox(null);
    setReply(null);
    try {
      await (onSubmit ? onSubmit({ verdict, comments: pendingThreads }, c.signal) : wait(900, c.signal));
    } catch (err) {
      if (mine !== attempt.current) return;
      const message = err instanceof Error && err.message ? err.message : "The review wasn't sent. Your comments are still here.";
      setPhase({ state: "error", verdict, message });
      setSay(message);
      return;
    }
    if (mine !== attempt.current) return;
    const sent = pendingThreads.length;
    setThreads((ts) => ts.map((x) => (x.pending ? { ...x, pending: false, comments: x.comments.map((cm) => (cm.at === "Pending" ? { ...cm, at: "Just now" } : cm)) } : x)));
    setPhase({ state: "done", verdict, sent });
    setSay(`${verdict === "approve" ? "Approved" : "Changes requested"}${sent ? ` with ${plural(sent, "comment", "comments")}` : ""}.`);
    // The two buttons go away; the result band takes focus.
    pendingFocus.current = () => band.current?.focus();
  };

  if (!file) {
    return <section className={cn("w-full max-w-[720px] rounded-[14px] bg-card p-6 text-sm text-muted-foreground shadow-[0_0_0_1px_var(--border)]", className)}>No changed files.</section>;
  }

  const lines = numberLines(file.lines);
  const commentable = lines.filter((l) => l.kind !== "hunk");
  const tabStop = focusLine[file.id] && commentable.some((l) => l.id === focusLine[file.id]) ? focusLine[file.id] : commentable[0]?.id;
  const onLineKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === "ArrowDown" ? Math.min(commentable.length - 1, i + 1) : e.key === "ArrowUp" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? commentable.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    const l = commentable[to];
    if (!l) return;
    setFocusLine((m) => ({ ...m, [file.id]: l.id }));
    lineBtns.current.get(l.id)?.focus();
  };
  const stat = diffStat(file.lines);
  const byLine = new Map<string, ReviewThread[]>();
  for (const t of threads) if (t.fileId === file.id) byLine.set(t.lineId, [...(byLine.get(t.lineId) ?? []), t]);
  const sending = phase.state === "sending";

  const threadBand = (t: ReviewThread) => {
    const isOpen = !t.resolved || expanded.has(t.id);
    const people = [...new Map(t.comments.map((c) => [c.author.name, c.author])).values()];
    return (
      <div key={t.id} className="border-y border-border bg-card px-3 py-2.5 @md:px-4">
        {t.resolved && (
          <button
            ref={(el) => {
              if (el) threadBtns.current.set(`${t.id}:summary`, el);
              else threadBtns.current.delete(`${t.id}:summary`);
            }}
            type="button"
            aria-expanded={expanded.has(t.id)}
            onClick={() =>
              setExpanded((s) => {
                const n = new Set(s);
                if (n.has(t.id)) n.delete(t.id);
                else n.add(t.id);
                return n;
              })
            }
            className={cn("flex w-full items-center gap-2 rounded-[8px] text-left text-[12.5px] [animation:su-code-review-in_240ms_var(--su-ease-out)] motion-reduce:animate-none", focusRing)}
          >
            <span className="flex shrink-0 -space-x-1 [--avatar-ring:var(--card)]" aria-hidden="true">
              {people.slice(0, 3).map((p) => (
                <Avatar key={p.name} label={p.name} src={p.avatar} size="xs" shape="circle" ring decorative />
              ))}
            </span>
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              <span className="sr-only">{t.label}: </span>
              {t.comments[0]?.body}
            </span>
            <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-1.5 py-px text-[11.5px] font-medium", STATE_TEXT.finished)}>
              <Check className="size-3" />
              {applied.has(t.id) ? "Code accepted" : "Closed"}
            </span>
            <svg {...S} className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", expanded.has(t.id) && "rotate-90")}>
              <path d="m6.25 4 4 4-4 4" />
            </svg>
          </button>
        )}
        <Fold open={isOpen} ms={180}>
          <div className={cn("flex flex-col gap-3 px-0.5 pb-0.5", t.resolved && "pt-3")}>
            {t.comments.map((c) => (
              <div key={c.id} className="flex gap-2.5">
                <Avatar label={c.author.name} src={c.author.avatar} size="sm" shape="circle" decorative />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] leading-5">
                    <span className="font-medium">{c.author.name}</span> <span className="text-muted-foreground">{c.at}</span>
                    {t.pending && c.author.name === reviewer.name && c.at === "Pending" && <span className="ml-1.5 rounded-full bg-amber-500/15 px-1.5 py-px text-[11px] font-medium text-amber-800 dark:text-amber-300">Pending</span>}
                  </p>
                  <p className="text-[13px] leading-5 break-words whitespace-pre-wrap">{c.body}</p>
                </div>
              </div>
            ))}
            {t.suggestion && (
              <div className="overflow-hidden rounded-[8px] shadow-[0_0_0_1px_var(--border)]">
                <p className="bg-muted/60 px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground">Proposed code</p>
                <div dir="ltr" className="font-mono text-[12px] leading-5">
                  {t.suggestion.replaces.map((id) => {
                    const old = file.lines.find((l) => l.id === id) ?? initialFiles.find((f) => f.id === t.fileId)?.lines.find((l) => l.id === id);
                    return old && !applied.has(t.id) ? (
                      <div key={id} className={cn("flex gap-2 px-2.5 whitespace-pre-wrap [overflow-wrap:anywhere]", ROW_TINT.del)}>
                        <span aria-hidden="true" className="text-red-700 dark:text-red-300">
                          −
                        </span>
                        <span className="sr-only">Removed: </span>
                        <span className="min-w-0">{old.text || "\u00a0"}</span>
                      </div>
                    ) : null;
                  })}
                  {t.suggestion.lines.map((text, i) => (
                    <div key={i} className={cn("flex gap-2 px-2.5 whitespace-pre-wrap [overflow-wrap:anywhere]", ROW_TINT.add)}>
                      <span aria-hidden="true" className="text-emerald-700 dark:text-emerald-300">
                        +
                      </span>
                      <span className="sr-only">Added: </span>
                      <span className="min-w-0">{text || "\u00a0"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {reply?.threadId === t.id && (
              <div className="flex flex-col gap-2">
                <textarea
                  ref={replyField}
                  value={reply.text}
                  aria-label={`Reply on ${t.label.toLowerCase()}`}
                  placeholder="Write a reply"
                  rows={2}
                  onChange={(e) => setReply({ threadId: t.id, text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      postReply();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      setReply(null);
                      threadBtns.current.get(`${t.id}:reply`)?.focus();
                    }
                  }}
                  className={cn("w-full resize-y rounded-[8px] bg-background px-2.5 py-2 text-[13px] leading-5 shadow-[inset_0_0_0_1px_var(--border)] outline-none placeholder:text-muted-foreground", focusRing)}
                />
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => {
                    setReply(null);
                    threadBtns.current.get(`${t.id}:reply`)?.focus();
                  }}>
                    Cancel
                  </Button>
                  <Button size="sm" aria-disabled={!reply.text.trim() || undefined} onClick={postReply}>
                    Post reply
                  </Button>
                </div>
              </div>
            )}
            {!locked && (
              <div className="flex flex-wrap items-center gap-1.5">
                {/* Your own suggestion is not applied by you before it is even sent. */}
                {t.suggestion && !t.resolved && !t.pending && (
                  <Button
                    ref={(el) => {
                      if (el) threadBtns.current.set(`${t.id}:apply`, el);
                      else threadBtns.current.delete(`${t.id}:apply`);
                    }}
                    size="sm"
                    variant={applied.has(t.id) ? "secondary" : "primary"}
                    icon={applied.has(t.id) ? <Check /> : undefined}
                    aria-disabled={applied.has(t.id) || undefined}
                    onClick={() => apply(t)}
                  >
                    {applied.has(t.id) ? "Accepted" : "Accept proposal"}
                  </Button>
                )}
                <Button
                  ref={(el) => {
                    if (el) threadBtns.current.set(`${t.id}:reply`, el);
                    else threadBtns.current.delete(`${t.id}:reply`);
                  }}
                  size="sm"
                  variant="ghost"
                  aria-expanded={reply?.threadId === t.id}
                  onClick={() => {
                    if (reply?.threadId === t.id) return setReply(null);
                    setBox(null);
                    setReply({ threadId: t.id, text: "" });
                    pendingFocus.current = () => replyField.current?.focus();
                  }}
                >
                  Reply
                </Button>
                <Button
                  ref={(el) => {
                    if (el) threadBtns.current.set(`${t.id}:resolve`, el);
                    else threadBtns.current.delete(`${t.id}:resolve`);
                  }}
                  size="sm"
                  variant="ghost"
                  onClick={() => resolve(t, !t.resolved)}
                >
                  {t.resolved ? "Reopen thread" : "Close thread"}
                </Button>
              </div>
            )}
          </div>
        </Fold>
      </div>
    );
  };

  return (
    <section aria-labelledby={`${uid}-h`} className={cn("@container w-full max-w-[720px] overflow-hidden rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <div className="flex flex-col gap-3 p-4 @lg:flex-row @lg:items-start @lg:justify-between @md:p-5">
        <div className="min-w-0">
          <h2 id={`${uid}-h`} className="text-[17px] leading-6 font-semibold tracking-tight break-words">
            {pullRequest ? <>{pullRequest.title} <span className="font-normal text-muted-foreground">#{pullRequest.number}</span></> : "Review changes"}
          </h2>
          {pullRequest && <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-muted-foreground">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Avatar label={pullRequest.author.name} src={pullRequest.author.avatar} size="xs" shape="circle" decorative />
              <span className="truncate">
                <span className="text-foreground">{pullRequest.author.name}</span> opened {pullRequest.opened}
              </span>
            </span>
            <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-[6px] bg-muted px-1.5 py-0.5 font-mono text-[11.5px]">
              <Branch />
              <span className="truncate">{pullRequest.head}</span>
              <span aria-hidden="true">→</span>
              <span className="sr-only">into</span>
              <span className="truncate">{pullRequest.base}</span>
            </span>
            <span>{plural(pullRequest.commits, "commit", "commits")}</span>
          </div>}
        </div>
        {phase.state === "done" ? (
          <span className={cn("inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-muted px-3 py-1.5 text-[13px] font-medium [animation:su-code-review-in_240ms_var(--su-ease-out)] motion-reduce:animate-none", phase.verdict === "approve" ? STATE_TEXT.finished : STATE_TEXT.blocked)}>
            <Check className="size-4" /> {phase.verdict === "approve" ? "Approved" : "Changes requested"}
          </span>
        ) : (
          <div className="flex shrink-0 flex-col gap-1.5 @lg:items-end">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="md" loading={sending && phase.verdict === "request_changes"} aria-disabled={(sending && phase.verdict !== "request_changes") || undefined} onClick={() => void submit("request_changes")}>
                {phase.state === "error" && phase.verdict === "request_changes" ? "Try again" : "Request changes"}
              </Button>
              <Button size="md" loading={sending && phase.verdict === "approve"} aria-disabled={(sending && phase.verdict !== "approve") || undefined} onClick={() => void submit("approve")}>
                {phase.state === "error" && phase.verdict === "approve" ? "Try again" : "Approve"}
              </Button>
            </div>
            <p className="text-[12px] text-muted-foreground tabular-nums">{pendingThreads.length ? `${plural(pendingThreads.length, "comment", "comments")} will be sent` : "No pending comments"}</p>
          </div>
        )}
      </div>

      <Fold open={phase.state === "done" || phase.state === "error" || !!hint}>
        <div
          ref={band}
          tabIndex={-1}
          role={phase.state === "error" ? "alert" : undefined}
          className={cn("mx-4 mb-3 rounded-[10px] px-3 py-2.5 text-[13px] break-words outline-none @md:mx-5", phase.state === "error" ? cn("bg-red-500/[0.07] dark:bg-red-400/10", STATE_TEXT.failed) : phase.state === "done" ? "bg-muted" : cn("bg-amber-500/10", STATE_TEXT.blocked))}
        >
          {phase.state === "done"
            ? `${phase.verdict === "approve" ? "You approved this pull request" : "You asked for changes"}${phase.sent ? `, with ${plural(phase.sent, "comment", "comments")}` : ""}.${pullRequest ? ` ${pullRequest.author.name} has been notified.` : ""}`
            : phase.state === "error"
              ? phase.message
              : hint}
        </div>
      </Fold>

      {files.length === 0 && <p className="border-t border-border px-4 py-8 text-center text-[13px] text-muted-foreground @md:px-5">No changed files to review.</p>}
      {files.length > 0 && <div className="border-t border-border px-4 pt-3 @md:px-5">
        <div className="flex items-center justify-between gap-3 text-[12.5px]">
          <span className="font-medium">Files</span>
          <span className="text-muted-foreground tabular-nums">
            <Odometer value={viewed.size} /> of {files.length} reviewed
          </span>
        </div>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {files.map((f) => (
            <span key={f.id} className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
              <span className={cn("block h-full origin-left rounded-full bg-primary transition-transform duration-[420ms] ease-(--su-ease-out) motion-reduce:transition-none", viewed.has(f.id) ? "scale-x-100" : "scale-x-0")} />
            </span>
          ))}
        </div>
        <div role="tablist" aria-label="Changed files" aria-orientation="vertical" className="-mx-2 mt-2 mb-2 flex flex-col">
          {files.map((f, i) => {
            const st = diffStat(f.lines);
            const open = openCount(f.id);
            const dirName = f.path.includes("/") ? f.path.slice(0, f.path.lastIndexOf("/") + 1) : "";
            const base = f.path.slice(dirName.length);
            const sel = f.id === file.id;
            return (
              <button
                key={f.id}
                ref={(el) => {
                  if (el) tabs.current.set(f.id, el);
                  else tabs.current.delete(f.id);
                }}
                type="button"
                role="tab"
                id={`${uid}-tab-${f.id}`}
                aria-selected={sel}
                aria-controls={`${uid}-panel`}
                tabIndex={sel ? 0 : -1}
                aria-label={`${f.path}, ${f.status}, ${viewed.has(f.id) ? "reviewed" : "not reviewed"}${open ? `, ${plural(open, "open conversation", "open conversations")}` : ""}`}
                onClick={() => selectFile(f.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={cn("flex min-w-0 items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-muted/60 pointer-coarse:py-2.5", sel && "bg-muted", focusRing)}
              >
                <span className={cn("grid size-4 shrink-0 place-items-center", viewed.has(f.id) ? STATE_TEXT.finished : "")}>{viewed.has(f.id) ? <Check className="size-4" /> : <FileGlyph />}</span>
                <span className="min-w-0 flex-1 truncate font-mono text-[12.5px]">
                  <span className="text-muted-foreground">{dirName}</span>
                  <span className={cn(sel && "font-semibold")}>{base}</span>
                </span>
                {open > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-[11.5px] text-muted-foreground tabular-nums">
                    <Bubble />
                    {open}
                  </span>
                )}
                <span className="shrink-0 font-mono text-[11.5px] tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-400">+{st.add}</span> <span className="text-red-700 dark:text-red-400">−{st.del}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>}

      {files.length > 0 && <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${file.id}`} className="border-t border-border">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 @md:px-5">
          <span className="min-w-0 flex-1 truncate font-mono text-[12.5px]">{file.path}</span>
          <span className="rounded-full bg-muted px-1.5 py-px text-[11px] text-muted-foreground capitalize">{file.status}</span>
          <span className="font-mono text-[11.5px] tabular-nums">
            <span className="text-emerald-700 dark:text-emerald-400">+{stat.add}</span> <span className="text-red-700 dark:text-red-400">−{stat.del}</span>
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px]">
            <input type="checkbox" checked={viewed.has(file.id)} onChange={() => toggleViewed(file.id)} className={cn("size-4 cursor-pointer accent-(--primary)", focusRing)} />
            Reviewed
          </label>
        </div>

        <div key={file.id} className={cn("font-mono text-[12.5px] leading-5 motion-reduce:animate-none", dir === 1 && "[animation:su-code-review-next_220ms_var(--su-ease-out)]", dir === -1 && "[animation:su-code-review-prev_220ms_var(--su-ease-out)]")}>
          {lines.map((l) => {
            if (l.kind === "hunk") {
              return (
                <div key={l.id} className={cn("px-4 py-1 text-[12px] @md:px-5", ROW_TINT.hunk)}>
                  <span aria-hidden="true">
                    @@ -{l.oldStart} +{l.newStart} @@
                  </span>
                  <span className="sr-only">Changes from line {l.newStart}</span>
                  {l.text && <span className="ml-2 font-sans">{l.text}</span>}
                </div>
              );
            }
            const ci = commentable.indexOf(l);
            const here = byLine.get(l.id) ?? [];
            const boxHere = box?.lineId === l.id;
            const lineThreads = here.length;
            return (
              <div key={l.id}>
                <div className={cn("group/line grid grid-cols-[2.75rem_1rem_minmax(0,1fr)] @md:grid-cols-[2.75rem_2.75rem_1rem_minmax(0,1fr)]", ROW_TINT[l.kind], flash.has(l.id) && "[animation:su-code-review-flash_1100ms_var(--su-ease-out)] motion-reduce:animate-none")}>
                  <span aria-hidden="true" className="hidden pr-2 text-right text-[11.5px] text-muted-foreground select-none @md:block">
                    {l.oldNo ?? ""}
                  </span>
                  <button
                    ref={(el) => {
                      if (el) lineBtns.current.set(l.id, el);
                      else lineBtns.current.delete(l.id);
                    }}
                    type="button"
                    tabIndex={l.id === tabStop ? 0 : -1}
                    aria-label={`New comment at ${lineName(l)}${lineThreads ? `, ${plural(lineThreads, "conversation", "conversations")}` : ""}`}
                    aria-expanded={boxHere}
                    aria-disabled={locked || undefined}
                    onClick={(e: MouseEvent<HTMLButtonElement>) => {
                      setFocusLine((m) => ({ ...m, [file.id]: l.id }));
                      if (e.detail <= 1) openBox(l);
                    }}
                    onKeyDown={(e) => onLineKey(e, ci)}
                    onFocus={() => setFocusLine((m) => (m[file.id] === l.id ? m : { ...m, [file.id]: l.id }))}
                    className={cn("relative flex items-start justify-end pr-2 text-[11.5px] text-muted-foreground select-none hover:text-foreground", focusRing, "focus-visible:-outline-offset-2")}
                  >
                    <span className="@md:hidden">{l.kind === "del" ? l.oldNo : l.newNo}</span>
                    <span className="hidden @md:inline">{l.newNo ?? ""}</span>
                    {!locked && (
                      <span aria-hidden="true" className="absolute top-0.5 -left-0.5 grid size-4 scale-50 place-items-center rounded-[4px] bg-primary text-primary-foreground opacity-0 transition-[opacity,scale] delay-0 duration-150 group-hover/line:scale-100 group-hover/line:opacity-100 group-hover/line:delay-150 group-focus-within/line:scale-100 group-focus-within/line:opacity-100 motion-reduce:transition-none">
                        <Plus />
                      </span>
                    )}
                  </button>
                  <span aria-hidden="true" className={cn("text-center select-none", l.kind === "add" ? "text-emerald-700 dark:text-emerald-400" : l.kind === "del" ? "text-red-700 dark:text-red-400" : "")}>
                    {SIGN[l.kind]}
                  </span>
                  <span className="min-w-0 pr-4 break-all whitespace-pre-wrap @md:pr-5">
                    <span className="sr-only">{SR_SIGN[l.kind]}</span>
                    <Code text={l.text} language={file.language} />
                  </span>
                </div>
                <div className="font-sans">
                  {here.map(threadBand)}
                  <Fold open={boxHere} ms={180}>
                    {boxHere && box && (
                      <div className="border-y border-border bg-card px-3 py-3 @md:px-4">
                        <div className="flex flex-col gap-2 px-0.5 pb-0.5">
                          <textarea
                            ref={boxField}
                            value={box.text}
                            rows={3}
                            aria-label={`Comment for ${lineName(l)}`}
                            placeholder="Leave a comment"
                            onChange={(e) => setBox({ ...box, text: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                e.preventDefault();
                                postBox(lines);
                              } else if (e.key === "Escape") {
                                e.preventDefault();
                                e.stopPropagation();
                                closeBox();
                              }
                            }}
                            className={cn("w-full resize-y rounded-[8px] bg-background px-2.5 py-2 text-[13px] leading-5 shadow-[inset_0_0_0_1px_var(--border)] outline-none placeholder:text-muted-foreground", focusRing)}
                          />
                          {box.suggest && (
                            <label className="flex flex-col gap-1 text-[12px] text-muted-foreground">
                              Code to put in place of this line
                              <textarea
                                value={box.code}
                                rows={2}
                                onChange={(e) => setBox({ ...box, code: e.target.value })}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                    e.preventDefault();
                                    postBox(lines);
                                  } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    closeBox();
                                  }
                                }}
                                className={cn("max-h-40 min-h-14 w-full resize-y rounded-[8px] bg-emerald-500/[0.07] px-2.5 py-2 font-mono [field-sizing:content] text-[12.5px] leading-5 text-foreground shadow-[inset_0_0_0_1px_var(--border)] outline-none dark:bg-emerald-400/10", focusRing)}
                              />
                            </label>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            {l.kind !== "del" && (
                              <Button size="sm" variant="ghost" aria-pressed={box.suggest} onClick={() => setBox({ ...box, suggest: !box.suggest })} className={cn(box.suggest && "bg-muted")}>
                                Propose code
                              </Button>
                            )}
                            <span className="ml-auto flex gap-2">
                              <Button size="sm" variant="ghost" onClick={closeBox}>
                                Cancel
                              </Button>
                              <Button size="sm" aria-disabled={!box.text.trim() || undefined} onClick={() => postBox(lines)}>
                                Add comment
                              </Button>
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </Fold>
                </div>
              </div>
            );
          })}
        </div>
      </div>}
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </section>
  );
}
