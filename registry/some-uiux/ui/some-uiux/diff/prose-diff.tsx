"use client";
/**
 * ProseDiff: an AI's rewrite of a text, shown inside the text itself. The suggestions are worked out word by word;
 * each one shows the old words struck and the new ones beside them, and takes Accept or Reject from a popover, from
 * keys (Y / N, arrows), or from the toolbar. `mode="read"` draws the same marks for a history view with nothing to decide.
 */
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { diffSeq } from "./diff-core";

export type ProseDecision = "accept" | "reject";
export type ProseDecisions = Record<number, ProseDecision>;

export type ProseSegment = { kind: "same"; text: string } | { kind: "change"; index: number; oldText: string; newText: string };

const UNITS = /\S+\s*|\s+/g;
const word = (u: string) => u.trim();

/** The text as a run of unchanged and changed parts, by words. Neighbouring changes are one suggestion. */
export function proseSegments(before: string, after: string): ProseSegment[] {
  const a = before.match(UNITS) ?? [];
  const b = after.match(UNITS) ?? [];
  const ops = diffSeq(a, b, (x, y) => word(x) === word(y));
  // Runs: unchanged text, or a change with the words it removes and adds.
  type Run = { same: true; text: string; n: number } | { same: false; del: string; add: string };
  const runs: Run[] = [];
  for (let k = 0; k < ops.length; ) {
    if (ops[k]!.kind === "eq") {
      let text = "";
      let n = 0;
      while (k < ops.length && ops[k]!.kind === "eq") {
        text += ops[k]!.b;
        n++;
        k++;
      }
      runs.push({ same: true, text, n });
    } else {
      let del = "";
      let add = "";
      while (k < ops.length && ops[k]!.kind !== "eq") {
        if (ops[k]!.kind === "del") del += ops[k]!.a;
        else add += ops[k]!.b;
        k++;
      }
      runs.push({ same: false, del, add });
    }
  }
  // A single unchanged word right after a pure deletion is only an anchor the diff happened to find: fold it into the suggestion.
  const merged: Run[] = [];
  for (let k = 0; k < runs.length; k++) {
    const r = runs[k]!;
    const prev = merged[merged.length - 1];
    const next = runs[k + 1];
    if (r.same && r.n === 1 && prev && next && !prev.same && !next.same && !prev.add) {
      merged[merged.length - 1] = { same: false, del: prev.del + r.text + next.del, add: r.text + next.add };
      k++;
    } else merged.push(r);
  }
  // Line breaks that both sides end with belong to the text around the suggestion, not to the suggestion.
  const out: ProseSegment[] = [];
  const same = (text: string) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last?.kind === "same") last.text += text;
    else out.push({ kind: "same", text });
  };
  let index = 0;
  for (const r of merged) {
    if (r.same) {
      same(r.text);
      continue;
    }
    let del = r.del;
    let add = r.add;
    let tail = "";
    if (del && add) {
      const a = /\s+$/.exec(del)?.[0] ?? "";
      const b = /\s+$/.exec(add)?.[0] ?? "";
      let n = 0;
      while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
      tail = a.slice(a.length - n);
      if (tail.includes("\n")) {
        del = del.slice(0, del.length - n);
        add = add.slice(0, add.length - n);
      } else tail = "";
    }
    out.push({ kind: "change", index: index++, oldText: del, newText: add });
    same(tail);
  }
  return out;
}

/** The text with each suggestion decided: accepted ones take the new words, rejected and undecided ones keep the old. */
export function applyProse(segments: readonly ProseSegment[], decisions: ProseDecisions): string {
  return segments.map((s) => (s.kind === "same" ? s.text : decisions[s.index] === "accept" ? s.newText : s.oldText)).join("");
}

export interface ProseDiffProps {
  /** The text and the AI's rewrite. */
  before: string;
  after: string;
  /** After every decision, with the resulting text. Undecided suggestions keep the old words. */
  onChange?: (text: string, decisions: ProseDecisions) => void;
  /** Once every suggestion has a decision. */
  onDone?: (text: string) => void;
  /** Counts, previous / next, Undo, Reject all and Accept all. Default true. */
  toolbar?: boolean;
  /** "read" (or readOnly) draws the marks for a history view: nothing to decide, no toolbar, no status line. Default "review". */
  mode?: "review" | "read";
  readOnly?: boolean;
  /** Fold each long unchanged stretch into a "… N unchanged lines" button. Default false. */
  collapseUnchanged?: boolean;
  /** Lines kept around every change when folding. Default 2. */
  contextLines?: number;
  /** A co-writer writing the suggestions live, one after the other, behind a cursor with this name. `speed` is characters per second. */
  author?: { name: string; speed?: number };
  /** Fires once the last suggestion is written. */
  onWritten?: () => void;
  /** "slim" is one compact row docked above the text, starting with `lead`. Default "full". */
  toolbarStyle?: "full" | "slim";
  lead?: ReactNode;
  /** "icons" shows only a check and a cross in each suggestion's popover. Default "labels". */
  decide?: "labels" | "icons";
  /** Take the text size and colour of the surroundings. */
  inherit?: boolean;
  /** Something at the right end of the status line (a Reset button, say). */
  footer?: ReactNode;
  className?: string;
}

const G = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Check = () => (
  <svg {...G}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Cross = () => (
  <svg {...G}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </svg>
);
const ArrowL = () => (
  <svg {...G} width={14} height={14}>
    <path d="M13 8H3m4-4L3 8l4 4" />
  </svg>
);
const ArrowR = () => (
  <svg {...G} width={14} height={14}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
const ChevronR = () => (
  <svg {...G} width={14} height={14}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);

const DEL = "rounded-[3px] bg-red-500/[0.06] text-red-700 line-through decoration-red-500/60 dark:bg-red-400/10 dark:text-red-300";
const INS = "rounded-[3px] bg-emerald-500/[0.08] text-emerald-800 underline decoration-emerald-600/40 underline-offset-[3px] dark:bg-emerald-400/10 dark:text-emerald-300 dark:decoration-emerald-300/40";

type Piece = { kind: "text"; text: string } | { kind: "change"; seg: Extract<ProseSegment, { kind: "change" }> };

/** The display lines: pieces of text and suggestions, split where the text has a line break. */
function toLines(segments: readonly ProseSegment[]): Piece[][] {
  const lines: Piece[][] = [[]];
  for (const s of segments) {
    if (s.kind === "change") {
      lines[lines.length - 1]!.push({ kind: "change", seg: s });
      continue;
    }
    s.text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ kind: "text", text: part });
    });
  }
  return lines;
}

/** Which display lines to fold: runs of unchanged lines at least two long beyond `context` lines around every change. */
function foldRuns(lines: Piece[][], context: number): { from: number; to: number }[] {
  const changed = lines.map((l) => l.some((p) => p.kind === "change"));
  if (!changed.some(Boolean)) return [];
  const keep = lines.map((_, i) => changed[i] || changed.some((c, j) => c && Math.abs(i - j) <= context));
  const runs: { from: number; to: number }[] = [];
  for (let i = 0; i < lines.length; ) {
    if (keep[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j < lines.length && !keep[j]) j++;
    if (j - i >= 2) runs.push({ from: i, to: j });
    i = j;
  }
  return runs;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function ProseDiff({
  before,
  after,
  onChange,
  onDone,
  toolbar = true,
  mode = "review",
  readOnly,
  collapseUnchanged = false,
  contextLines = 2,
  author,
  onWritten,
  toolbarStyle = "full",
  lead,
  decide = "labels",
  inherit = false,
  footer,
  className,
}: ProseDiffProps) {
  const read = readOnly || mode === "read";
  const segments = useMemo(() => proseSegments(before, after), [before, after]);
  const changes = useMemo(() => segments.filter((s): s is Extract<ProseSegment, { kind: "change" }> => s.kind === "change"), [segments]);
  const total = changes.length;
  const [decisions, setDecisions] = useState<ProseDecisions>({});
  const [history, setHistory] = useState<number[]>([]);
  const [status, setStatus] = useState("");
  const [opened, setOpened] = useState<ReadonlySet<number>>(() => new Set());
  const refs = useRef(new Map<number, HTMLElement>());
  const baseId = useId();

  // Live writing: suggestions appear one after the other; `written` suggestions are complete, the next is typed.
  const [writing, setWriting] = useState<{ k: number; typed: number } | null>(() => (author && !read && total ? { k: 0, typed: -1 } : null));
  const authorKey = author ? `${author.name}:${author.speed ?? 45}` : "";
  const onWrittenRef = useRef(onWritten);
  useEffect(() => {
    onWrittenRef.current = onWritten;
  });
  const [prevKey, setPrevKey] = useState(`${before}\u0000${after}\u0000${authorKey}`);
  const key = `${before}\u0000${after}\u0000${authorKey}`;
  if (key !== prevKey) {
    setPrevKey(key);
    setDecisions({});
    setHistory([]);
    setStatus("");
    setOpened(new Set());
    setWriting(author && !read && total ? { k: 0, typed: -1 } : null);
  }
  useEffect(() => {
    if (!writing || !author) return;
    const c = changes[writing.k];
    if (!c) return;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const step = 1000 / Math.max(1, author.speed ?? 45);
    const finish = (k: number) => {
      if (k + 1 >= total) {
        setWriting(null);
        onWrittenRef.current?.();
      } else setWriting({ k: k + 1, typed: -1 });
    };
    if (reduce) {
      finish(writing.k);
      return;
    }
    // typed -1: the old words are struck first; then the new ones come one letter at a time.
    const t = setTimeout(
      () => {
        if (writing.typed < 0) setWriting({ k: writing.k, typed: 0 });
        else if (writing.typed >= c.newText.length) finish(writing.k);
        else setWriting({ k: writing.k, typed: writing.typed + 1 });
      },
      writing.typed < 0 ? 380 : writing.typed >= c.newText.length ? 260 : step,
    );
    return () => clearTimeout(t);
  }, [writing, author, changes, total]);

  const live = !read && !writing;
  const pending = changes.filter((c) => !decisions[c.index]);
  const lines = useMemo(() => toLines(segments), [segments]);
  const folds = useMemo(() => (collapseUnchanged ? foldRuns(lines, contextLines) : []), [collapseUnchanged, lines, contextLines]);

  const commit = useCallback(
    (next: ProseDecisions) => {
      const text = applyProse(segments, next);
      onChange?.(text, next);
      if (total && changes.every((c) => next[c.index])) onDone?.(text);
    },
    [segments, onChange, onDone, total, changes],
  );

  const focusIndex = (i: number | undefined) => {
    if (i === undefined) return;
    refs.current.get(i)?.focus();
  };

  const decideOne = (index: number, d: ProseDecision) => {
    if (!live || decisions[index]) return;
    const next = { ...decisions, [index]: d };
    setDecisions(next);
    setHistory((h) => [...h, index]);
    const left = changes.filter((c) => !next[c.index]);
    setStatus(
      left.length
        ? `${d === "accept" ? "Accepted" : "Rejected"}. ${plural(left.length, "suggestion", "suggestions")} left.`
        : `${d === "accept" ? "Accepted" : "Rejected"}. All ${total} reviewed: ${changes.filter((c) => next[c.index] === "accept").length} accepted, ${changes.filter((c) => next[c.index] === "reject").length} rejected.`,
    );
    commit(next);
    const following = left.find((c) => c.index > index) ?? left[0];
    // Wait for the new markup, then move to the next suggestion that still needs an answer.
    queueMicrotask(() => requestAnimationFrame(() => focusIndex(following?.index)));
  };

  const decideAll = (d: ProseDecision) => {
    if (!live || !pending.length) return;
    const next = { ...decisions };
    const hist: number[] = [];
    for (const c of pending) {
      next[c.index] = d;
      hist.push(c.index);
    }
    setDecisions(next);
    setHistory((h) => [...h, ...hist]);
    setStatus(`${d === "accept" ? "Accepted" : "Rejected"} all ${pending.length}. All ${total} reviewed.`);
    commit(next);
  };

  const undo = () => {
    if (!live || !history.length) return;
    const index = history[history.length - 1]!;
    const next = { ...decisions };
    delete next[index];
    setDecisions(next);
    setHistory((h) => h.slice(0, -1));
    setStatus(`Undone. ${plural(changes.filter((c) => !next[c.index]).length, "suggestion", "suggestions")} left.`);
    commit(next);
    queueMicrotask(() => requestAnimationFrame(() => focusIndex(index)));
  };

  const move = (from: number | null, dir: 1 | -1) => {
    if (!pending.length) return;
    const order = pending.map((c) => c.index);
    const last = order.length - 1;
    const to = from === null ? (dir === 1 ? order[0]! : order[last]!) : dir === 1 ? (order.find((i) => i > from) ?? order[0]!) : ([...order].reverse().find((i) => i < from) ?? order[last]!);
    focusIndex(to);
  };

  const onKey = (e: KeyboardEvent<HTMLElement>, index: number) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "y" || k === "Y" || k === "Enter") decideKey(e, () => decideOne(index, "accept"));
    else if (k === "n" || k === "N" || k === "Backspace") decideKey(e, () => decideOne(index, "reject"));
    else if (k === "ArrowRight" || k === "ArrowDown" || k === "j" || k === "J") decideKey(e, () => move(index, 1));
    else if (k === "ArrowLeft" || k === "ArrowUp" || k === "k" || k === "K") decideKey(e, () => move(index, -1));
  };
  const decideKey = (e: KeyboardEvent, run: () => void) => {
    e.preventDefault();
    run();
  };
  const onRootKey = (e: KeyboardEvent<HTMLElement>) => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z" && live && history.length) {
      e.preventDefault();
      undo();
    }
  };

  const popover = (c: Extract<ProseSegment, { kind: "change" }>) => (
    <span
      role="group"
      aria-label="Decide"
      className="pointer-events-none absolute bottom-full left-0 z-20 hidden pb-1 group-focus-within/s:pointer-events-auto group-focus-within/s:block group-hover/s:pointer-events-auto group-hover/s:block"
    >
      <span className="flex items-center gap-0.5 rounded-lg border bg-popover p-0.5 text-popover-foreground shadow-[0_4px_14px_rgb(0_0_0/0.12)]">
        {decide === "icons" ? (
          <>
            <Button size="xs" variant="ghost" tabIndex={-1} aria-label="Accept" onClick={() => decideOne(c.index, "accept")} className="size-6 px-0 text-emerald-700 dark:text-emerald-400">
              <Check />
            </Button>
            <Button size="xs" variant="ghost" tabIndex={-1} aria-label="Reject" onClick={() => decideOne(c.index, "reject")} className="size-6 px-0 text-red-600 dark:text-red-400">
              <Cross />
            </Button>
          </>
        ) : (
          <>
            <Button size="xs" variant="ghost" tabIndex={-1} onClick={() => decideOne(c.index, "accept")} className="text-emerald-700 dark:text-emerald-400" icon={<Check />}>
              Accept
            </Button>
            <Button size="xs" variant="ghost" tabIndex={-1} onClick={() => decideOne(c.index, "reject")} className="text-red-600 dark:text-red-400" icon={<Cross />}>
              Reject
            </Button>
          </>
        )}
      </span>
    </span>
  );

  const renderChange = (c: Extract<ProseSegment, { kind: "change" }>) => {
    const decided = decisions[c.index];
    if (writing && !read) {
      if (c.index > writing.k) return c.oldText;
      if (c.index < writing.k) {
        // written: shown like any other suggestion, not yet decidable
      } else {
        const typed = writing.typed < 0 ? "" : c.newText.slice(0, writing.typed);
        return (
          <span key={c.index} className="relative">
            {c.oldText ? <del className={DEL}>{c.oldText}</del> : null}
            <ins className={cn(INS, "no-underline")}>
              {typed}
              <span aria-hidden="true" className="relative inline-block h-[1.1em] w-0 align-middle">
                <span className="absolute -top-px left-0 h-full w-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                <span className="absolute bottom-full left-0 mb-0.5 -translate-x-0 rounded-[4px] bg-emerald-600 px-1.5 py-px font-sans text-[10.5px] leading-4 font-medium whitespace-nowrap text-white dark:bg-emerald-500 dark:text-emerald-950">{author?.name}</span>
              </span>
            </ins>
          </span>
        );
      }
    }
    if (decided) return decided === "accept" ? c.newText : c.oldText;
    if (read) {
      return (
        <span key={c.index}>
          {c.oldText ? <del className={DEL}>{c.oldText}</del> : null}
          {c.newText ? <ins className={INS}>{c.newText}</ins> : null}
        </span>
      );
    }
    const i = c.index;
    const idx = changes.indexOf(c) + 1;
    return (
      <span
        key={i}
        ref={(el) => {
          if (el) refs.current.set(i, el);
          else refs.current.delete(i);
        }}
        role="group"
        tabIndex={live ? 0 : -1}
        aria-label={`Suggestion ${idx} of ${total}: ${c.oldText.trim() ? `replace "${c.oldText.trim()}"` : "insert"}${c.newText.trim() ? ` with "${c.newText.trim()}"` : ", remove it"}. Y accepts, N rejects.`}
        onKeyDown={(e) => live && onKey(e, i)}
        className={cn("group/s relative cursor-default rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring", !live && "pointer-events-none")}
      >
        {c.oldText ? <del className={DEL}>{c.oldText}</del> : null}
        {c.newText ? <ins className={INS}>{c.newText}</ins> : null}
        {live ? popover(c) : null}
      </span>
    );
  };

  const renderLine = (line: Piece[], i: number) => (
    <div key={i} className="min-h-[1lh] whitespace-pre-wrap">
      {line.length ? (
        line.map((p, k) => <Fragment key={k}>{p.kind === "text" ? p.text : renderChange(p.seg)}</Fragment>)
      ) : (
        <br />
      )}
    </div>
  );

  const body: ReactNode[] = [];
  for (let i = 0; i < lines.length; ) {
    const run = folds.find((f) => f.from === i);
    if (run && !opened.has(run.from)) {
      const n = run.to - run.from;
      body.push(
        <button
          key={`fold-${i}`}
          type="button"
          aria-expanded={false}
          onClick={() => setOpened((s) => new Set(s).add(run.from))}
          className={cn("my-0.5 flex h-6 w-full cursor-pointer items-center gap-2 rounded-md bg-muted/50 px-3 text-left font-sans text-[12.5px] leading-none text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
        >
          <ChevronR />… {plural(n, "unchanged line", "unchanged lines")}
        </button>,
      );
      i = run.to;
      continue;
    }
    body.push(renderLine(lines[i]!, i));
    i++;
  }

  const left = pending.length;
  const summary = !total ? "No suggestions" : writing ? `${author?.name ?? "The author"} is writing… ${Math.min(total, writing.k + 1)} of ${total}` : left ? `${left} of ${total} suggestions left` : "All suggestions reviewed";
  const hint = writing ? `${author?.name ?? "The author"} is writing the suggestions. You can decide once they are all there.` : left ? "Hover or Tab to a suggestion: Y accepts, N rejects, arrows move" : "";
  const showToolbar = toolbar && !read;
  const slim = toolbarStyle === "slim";
  const disabled = !live || !left;

  const toolbarEl = showToolbar ? (
    slim ? (
      <div className="flex items-center gap-2 rounded-t-lg border-b bg-muted/40 px-2.5 py-1 font-sans text-[12.5px] leading-5 text-muted-foreground">
        {lead ? <span className="min-w-0 truncate text-foreground">{lead}</span> : null}
        <span className="truncate">{summary}</span>
        <span className="ml-auto flex shrink-0 items-center gap-0.5">
          <Button size="xs" variant="ghost" aria-label="Previous suggestion" disabled={disabled} onClick={() => move(null, -1)} icon={<ArrowL />} />
          <Button size="xs" variant="ghost" aria-label="Next suggestion" disabled={disabled} onClick={() => move(null, 1)} icon={<ArrowR />} />
          <Button size="xs" variant="ghost" disabled={!live || !history.length} onClick={undo}>
            Undo
          </Button>
          <Button size="xs" variant="ghost" disabled={disabled} onClick={() => decideAll("reject")}>
            Reject all
          </Button>
          <Button size="xs" variant="secondary" disabled={disabled} onClick={() => decideAll("accept")}>
            Accept all
          </Button>
        </span>
      </div>
    ) : (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-sans">
        {lead ? <span className="text-[13px] text-foreground">{lead}</span> : null}
        <span className="mr-auto text-[13px] text-muted-foreground">{summary}</span>
        <span className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ghost" aria-label="Previous suggestion" className="w-9 px-0" disabled={disabled} onClick={() => move(null, -1)} icon={<ArrowL />} />
          <Button size="sm" variant="ghost" aria-label="Next suggestion" className="w-9 px-0" disabled={disabled} onClick={() => move(null, 1)} icon={<ArrowR />} />
          <Button size="sm" variant="ghost" disabled={!live || !history.length} onClick={undo}>
            Undo
          </Button>
          <Button size="sm" variant="secondary" disabled={disabled} onClick={() => decideAll("reject")}>
            Reject all
          </Button>
          <Button size="sm" variant="primary" disabled={disabled} onClick={() => decideAll("accept")}>
            Accept all
          </Button>
        </span>
      </div>
    )
  ) : null;

  return (
    <div className={cn("flex flex-col", !slim && showToolbar && "gap-6", className)} onKeyDown={onRootKey}>
      {toolbarEl}
      <div id={`${baseId}-text`} className={cn(inherit ? "text-inherit" : read ? "text-[15px] leading-7 text-foreground/90" : "text-[15px] leading-[29px] text-foreground/90", showToolbar && !slim && "pt-3.5 pb-4")}>
        {body}
      </div>
      {!read && !slim && (hint || footer || status) ? (
        <div className="flex items-center justify-between gap-3 font-sans text-[12.5px] text-muted-foreground">
          <span>{status && !left ? status : hint}</span>
          {footer}
        </div>
      ) : null}
      {!read ? (
        <span role="status" aria-live="polite" className="sr-only">
          {status}
        </span>
      ) : null}
    </div>
  );
}
