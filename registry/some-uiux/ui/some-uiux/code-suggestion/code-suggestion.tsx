"use client";

/**
 * CodeSuggestion: an AI's proposed edit to one file, shown inside a small editor while it is written. The header says
 * what was asked and which model answers; the editor shows the file with every change in place: a short note above
 * it with Reject and Accept, the removed lines tinted with a minus and the new lines with a plus. New lines arrive
 * one by one while the model writes. Accepting folds the removed lines away and the new ones settle into the file;
 * rejecting does the opposite. Cmd/Ctrl+Enter accepts and Cmd/Ctrl+Backspace rejects everything still open.
 * The component never writes the file: onDecide and onDone hand you the text as it stands.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { TOKEN_CLASS, tokenize, type CodeToken } from "../code-block/code-block-utils";
import { applySuggestion, changeCounts, suggestionRows, usableHunks, type CodeSuggestionDecision, type CodeSuggestionHunk } from "./code-suggestion-plan";

export { applySuggestion, changeCounts, suggestionRows, usableHunks } from "./code-suggestion-plan";
export type { CodeSuggestionDecision, CodeSuggestionHunk } from "./code-suggestion-plan";

/** reading: the model looks at the file · writing: hunks grow · review: Accept / Reject · error: it stopped. */
export type CodeSuggestionStatus = "reading" | "writing" | "review" | "error";

export interface CodeSuggestionProps {
  /** The file as it is now. */
  code: string;
  /** The proposed changes. Grow the list, and each hunk's `add`, while `status` is "writing". */
  hunks: CodeSuggestionHunk[];
  status?: CodeSuggestionStatus;
  /** File name in the tab, e.g. "eta.py". Its extension picks the colours. */
  file: string;
  /** Folder after the name, shown on wide cards. */
  folder?: string;
  /** Overrides the language from the extension: ts, js, py, json, yaml, css, html, bash. */
  language?: string;
  /** What the person asked for: the card's title. */
  instruction: string;
  /** The model's name under the title. */
  model?: string;
  /** Shown with status "error". */
  error?: string;
  /** Fires per decided change (once for each when you decide them all together) with the file's current text. */
  onDecide?: (hunk: CodeSuggestionHunk, decision: CodeSuggestionDecision, code: string) => void;
  /** When nothing is left undecided: the final text and which hunks went which way. Write the file here. */
  onDone?: (result: { text: string; acceptedIds: string[]; rejectedIds: string[] }) => void;
  /** Shows Stop while reading or writing. */
  onStop?: () => void;
  /** Shows Try again on error, and Ask again once every hunk is decided or nothing changed. */
  onRetry?: () => void;
  /** Cmd/Ctrl+Enter accepts and Cmd/Ctrl+Backspace rejects the open hunks while focus is in the card. Default true. */
  shortcuts?: boolean;
  /** Announce status changes (decisions are always announced). Turn off while a scripted demo plays by itself. */
  announce?: boolean;
  /** Caps the editor's height (px); taller files get their own scrollbar. */
  maxHeight?: number;
  className?: string;
}

const LINE = "h-5 leading-5";
const TINT = {
  same: "",
  del: "bg-red-500/[0.07] dark:bg-red-400/[0.11]",
  add: "bg-emerald-500/[0.08] dark:bg-emerald-400/[0.11]",
} as const;
const SIGN = { same: "", del: "text-red-700 dark:text-red-400", add: "text-emerald-700 dark:text-emerald-400" } as const;

const Sparkle = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M8 2.2c.4 2.6 1.2 3.4 3.8 3.8-2.6.4-3.4 1.2-3.8 3.8-.4-2.6-1.2-3.4-3.8-3.8 2.6-.4 3.4-1.2 3.8-3.8Z" />
    <path d="M12 10.2c.2 1.1.6 1.5 1.7 1.7-1.1.2-1.5.6-1.7 1.7-.2-1.1-.6-1.5-1.7-1.7 1.1-.2 1.5-.6 1.7-1.7Z" />
  </svg>
);
const FileGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M4 2h5l3 3v8.4a.6.6 0 0 1-.6.6H4.6a.6.6 0 0 1-.6-.6V2.6A.6.6 0 0 1 4.6 2Z" />
    <path d="M9 2v3h3" />
  </svg>
);
const g = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Check = () => (
  <svg {...g} strokeWidth={1.9} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Cross = () => (
  <svg {...g} strokeWidth={1.7} className="size-3.5">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
const Alert = () => (
  <svg {...g} strokeWidth={1.6} className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.4M8 10.8v.1" />
  </svg>
);
const Square = () => (
  <svg {...g} className="size-3">
    <rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" stroke="none" />
  </svg>
);
const Again = () => (
  <svg {...g} strokeWidth={1.6} className="size-3.5">
    <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.2h2.2" />
  </svg>
);
const Ring = () => (
  <svg {...g} strokeWidth={1.6} className="size-3.5">
    <circle cx="8" cy="8" r="5" />
  </svg>
);

/** Every distinct line of the file and of the changes, coloured once with the code-block tokenizer. */
function useLineTokens(lines: string[], hunks: CodeSuggestionHunk[], language: string | undefined) {
  return useMemo(() => {
    const map = new Map<string, CodeToken[]>();
    for (const text of [...lines, ...hunks.flatMap((h) => h.add ?? [])]) if (!map.has(text)) map.set(text, tokenize(text, language)[0] ?? []);
    return map;
  }, [lines, hunks, language]);
}

function Tokens({ tokens }: { tokens: CodeToken[] | undefined }) {
  return tokens?.map((t, i) => (
    <span key={i} className={t.kind === "plain" || t.kind === "inserted" || t.kind === "deleted" ? undefined : TOKEN_CLASS[t.kind]}>
      {t.text}
    </span>
  ));
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** An AI's edit to one file, written into a small editor and reviewed change by change. */
export function CodeSuggestion({
  code,
  hunks: hunksProp,
  status = "review",
  file,
  folder,
  language,
  instruction,
  model,
  error = "The model stopped before it finished. Nothing was changed.",
  onDecide,
  onDone,
  onStop,
  onRetry,
  shortcuts = true,
  announce = true,
  maxHeight,
  className,
}: CodeSuggestionProps) {
  const lines = useMemo(() => code.replace(/\r\n?/g, "\n").split("\n"), [code]);
  const hunks = useMemo(() => usableHunks(hunksProp, lines.length), [hunksProp, lines.length]);
  const lang = language ?? file.split(".").pop();
  const tokens = useLineTokens(lines, hunks, lang);
  const [decisions, setDecisions] = useState<Record<string, CodeSuggestionDecision>>({});
  const [said, setSaid] = useState("");
  // A status change: a new suggestion (reading or writing again) starts with nothing decided, and the change is
  // announced once when announce is on.
  const [seenStatus, setSeenStatus] = useState(status);
  if (status !== seenStatus) {
    setSeenStatus(status);
    if (status === "reading" || status === "writing") setDecisions({});
    if (announce) {
      if (status === "reading") setSaid(`Looking through ${file}`);
      else if (status === "review") setSaid(hunks.length ? `${plural(hunks.length, "open change")}` : "Nothing to change");
      else if (status === "error") setSaid(`The suggestion failed: ${error}`);
    }
  }
  // The shortcut hint follows the platform, read after mount.
  const [mac, setMac] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- navigator is read after mount so the server render matches
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);
  const reviewing = status === "review";
  const pending = reviewing ? hunks.filter((h) => !decisions[h.id]) : [];
  const decided = hunks.filter((h) => decisions[h.id]);
  const allDone = reviewing && hunks.length > 0 && pending.length === 0;
  const counts = changeCounts(hunks, decisions);
  const rows = suggestionRows(lines, hunks);

  const rootRef = useRef<HTMLElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const regionId = useId();
  const labelOf = (h: CodeSuggestionHunk) => h.note ?? `the change at line ${h.at + 1}`;

  // The editor's visible width, for the sticky change bars, while long lines scroll sideways.
  useLayoutEffect(() => {
    const el = codeRef.current;
    if (!el) return;
    const set = () => el.style.setProperty("--cs-w", `${el.clientWidth}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Where focus goes after a decision: the next open change's Accept, or the editor.
  const focusNext = useRef<string | null>(null);
  useLayoutEffect(() => {
    const key = focusNext.current;
    if (!key) return;
    focusNext.current = null;
    const el = key === "code" ? codeRef.current : rootRef.current?.querySelector<HTMLElement>(`[data-cs-accept="${CSS.escape(key)}"]`);
    (el ?? codeRef.current)?.focus({ preventScroll: false });
  });

  const decide = (list: CodeSuggestionHunk[], decision: CodeSuggestionDecision, from: "one" | "all") => {
    if (!reviewing || !list.length) return;
    const next = { ...decisions };
    for (const h of list) next[h.id] = decision;
    setDecisions(next);
    for (const h of list) onDecide?.(h, decision, applySuggestion(lines, hunks, next));
    const left = hunks.filter((h) => !next[h.id]);
    if (from === "one") {
      const at = hunks.indexOf(list[0]);
      const after = hunks.slice(at + 1).find((h) => !next[h.id]) ?? left[0];
      focusNext.current = after ? after.id : "code";
    } else focusNext.current = "code";
    const word = decision === "accepted" ? "Accepted" : "Rejected";
    const what = list.length === 1 ? labelOf(list[0]) : plural(list.length, "change");
    if (left.length) setSaid(`${word}: ${what}. ${plural(left.length, "open change")} left.`);
    else {
      const accepted = hunks.filter((h) => next[h.id] === "accepted").map((h) => h.id);
      const rejected = hunks.filter((h) => next[h.id] === "rejected").map((h) => h.id);
      setSaid(`${word}: ${what}. Done: ${accepted.length} accepted, ${rejected.length} rejected.`);
      onDone?.({ text: applySuggestion(lines, hunks, next), acceptedIds: accepted, rejectedIds: rejected });
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!shortcuts || !reviewing || !pending.length || e.nativeEvent.isComposing || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
    if (e.key === "Enter") {
      e.preventDefault();
      decide(pending, "accepted", "all");
    } else if (e.key === "Backspace") {
      e.preventDefault();
      decide(pending, "rejected", "all");
    }
  };

  const busy = status === "reading" || status === "writing";
  const lastHunk = hunks[hunks.length - 1];
  const gutter = `${Math.max(2, String(lines.length + counts.added).length) + 1.5}ch`;
  let n = 0;

  const line = (key: string, text: string, tone: keyof typeof TINT, opts: { number?: boolean; fresh?: boolean; caret?: boolean } = {}) => {
    const num = opts.number === false ? "" : String(++n);
    return (
      <div key={key} data-tone={tone} className={cn("flex w-max min-w-full transition-colors duration-(--su-dur-slow) ease-(--su-ease-out)", LINE, TINT[tone])}>
        <span className="sticky left-0 z-[1] shrink-0 bg-[var(--cs-bg)] text-right text-muted-foreground tabular-nums select-none" style={{ width: gutter }}>
          <span className={cn("block h-full pr-2", TINT[tone])}>{num}</span>
        </span>
        <span aria-hidden="true" className={cn("w-4 shrink-0 text-center select-none", SIGN[tone])}>
          {tone === "add" ? "+" : tone === "del" ? "−" : ""}
        </span>
        {tone !== "same" && <span className="sr-only">{tone === "add" ? "Added: " : "Removed: "}</span>}
        <span className={cn("whitespace-pre pr-4", opts.fresh && "motion-safe:animate-[su-code-suggestion-line_180ms_var(--su-ease-out)_both]")}>
          <Tokens tokens={tokens.get(text)} />
          {opts.caret && <span aria-hidden="true" className="ml-px inline-block h-3.5 w-[2px] translate-y-[2px] bg-foreground/70 motion-safe:animate-[su-code-suggestion-caret_1s_steps(1)_infinite]" />}
        </span>
      </div>
    );
  };

  const footer: { icon: ReactNode; text: ReactNode; tone?: string } = (() => {
    if (status === "reading") return { icon: <Spinner label="" className="size-3.5" />, text: <ShimmerText text={`Looking through ${file}`} /> };
    if (status === "writing") return { icon: <Spinner label="" className="size-3.5" />, text: <ShimmerText text={hunks.length ? `Writing, ${plural(hunks.length, "change")} so far` : "Writing the first change"} /> };
    if (status === "error") return { icon: <Alert />, text: error, tone: "text-red-700 dark:text-red-300" };
    if (!hunks.length) return { icon: <Ring />, text: "Nothing to change" };
    if (pending.length) return { icon: <span className="size-2 rounded-full bg-primary" />, text: plural(pending.length, "open change") };
    const acc = decided.filter((h) => decisions[h.id] === "accepted").length;
    return { icon: <Check />, text: `${acc} accepted · ${decided.length - acc} rejected`, tone: "text-foreground" };
  })();

  return (
    <section
      ref={rootRef}
      role="group"
      aria-label={`Code suggestion: ${instruction}`}
      onKeyDown={onKeyDown}
      className={cn(
        "@container w-full max-w-[45rem] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <header className="flex items-start gap-3 px-4 pt-3.5 pb-3">
        <span aria-hidden="true" className="mt-px grid size-6 shrink-0 place-items-center rounded-[7px] bg-[color-mix(in_srgb,var(--primary)_12%,var(--card))] text-primary shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_22%,transparent)]">
          <Sparkle />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-medium leading-5 text-foreground [overflow-wrap:anywhere]">{instruction}</h3>
          {model && <p className="truncate text-[12.5px] leading-5 text-muted-foreground">{model}</p>}
        </div>
      </header>

      <div className="mx-2 overflow-hidden rounded-xl border border-border [--cs-bg:var(--card)] dark:[--cs-bg:color-mix(in_srgb,var(--card)_55%,var(--background))]">
        <div className="flex h-9 items-center gap-2 border-b border-border bg-[var(--cs-bg)] px-3 text-[12.5px]">
          <span className="text-muted-foreground">
            <FileGlyph />
          </span>
          <span className="truncate font-medium text-foreground">{file}</span>
          {folder && <span className="hidden truncate text-muted-foreground @lg:inline">{folder}</span>}
          <span className="ml-auto flex shrink-0 gap-2 font-mono text-[12px] tabular-nums">
            <span className={counts.added ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}>+{counts.added}</span>
            <span className={counts.removed ? "text-red-700 dark:text-red-400" : "text-muted-foreground"}>−{counts.removed}</span>
            <span className="sr-only">lines changed</span>
          </span>
        </div>
        <div
          ref={codeRef}
          id={regionId}
          role="region"
          dir="ltr"
          aria-label={`${file}${hunks.length ? `, ${plural(hunks.length, "suggested change")}` : ""}`}
          tabIndex={0}
          className={cn("relative overflow-auto bg-[var(--cs-bg)] py-2 font-mono text-[12.5px] text-foreground @max-md:text-[12px]", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70")}
          style={maxHeight ? { maxHeight } : undefined}
        >
          {rows.map((row) => {
            if (row.type === "line") return line(`l${row.index}`, row.text, "same");
            const h = row.hunk;
            const d = decisions[h.id];
            const open = reviewing && !d;
            const writingThis = status === "writing" && h === lastHunk;
            return (
              <div key={`h-${h.id}`} data-hunk={h.id}>
                {/* The change bar: its note, then Reject and Accept, kept to the visible width while code scrolls sideways. */}
                <Fold open={busy ? Boolean(h.note) : !d && (reviewing || status === "error")}>
                  <div className="sticky left-0 flex min-h-8 items-center gap-2 px-2 py-1 font-sans" style={{ width: "var(--cs-w, 100%)" }}>
                    <span className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">{h.note}</span>
                    {open && (
                      <span className="ml-auto flex shrink-0 gap-1 motion-safe:animate-[su-code-suggestion-line_180ms_var(--su-ease-out)_both]">
                        <Button size="xs" variant="ghost" icon={<Cross />} aria-label={`Reject ${labelOf(h)}`} onClick={() => decide([h], "rejected", "one")}>
                          Reject
                        </Button>
                        <Button size="xs" variant="secondary" icon={<Check />} data-cs-accept={h.id} aria-label={`Accept ${labelOf(h)}`} onClick={() => decide([h], "accepted", "one")}>
                          Accept
                        </Button>
                      </span>
                    )}
                  </div>
                </Fold>
                <Fold open={d !== "accepted"}>{row.removed.map((t, j) => line(`h${h.id}-r${j}`, t, d === "rejected" ? "same" : "del", { number: d !== "accepted" }))}</Fold>
                <Fold open={d !== "rejected"}>
                  {row.added.map((t, j) =>
                    line(`h${h.id}-a${j}`, t, d === "accepted" ? "same" : "add", { number: d !== "rejected", fresh: status === "writing", caret: writingThis && j === row.added.length - 1 }),
                  )}
                </Fold>
              </div>
            );
          })}
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 @max-md:flex-col @max-md:items-stretch">
        <p key={`${status}-${pending.length}-${allDone}`} className={cn("flex min-w-0 flex-1 items-center gap-2 text-[12.5px] text-muted-foreground motion-safe:animate-[su-code-suggestion-line_160ms_var(--su-ease-out)_both]", footer.tone)}>
          <span className="flex shrink-0 [&>svg]:size-3.5">{footer.icon}</span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{footer.text}</span>
        </p>
        <div className="flex shrink-0 items-center gap-2 @max-md:[&>*]:flex-1">
          {/* Stop, Try again and Ask again leave with the state they act on: focus moves to the editor first. */}
          {busy && onStop && (
            <Button
              size="sm"
              variant="secondary"
              icon={<Square />}
              onClick={() => {
                codeRef.current?.focus({ preventScroll: true });
                onStop();
              }}
            >
              Stop
            </Button>
          )}
          {reviewing && pending.length > 0 && (
            <>
              <Button size="sm" variant="ghost" aria-keyshortcuts={shortcuts ? "Meta+Backspace Control+Backspace" : undefined} onClick={() => decide(pending, "rejected", "all")}>
                Reject all
              </Button>
              <Button size="sm" variant="primary" aria-keyshortcuts={shortcuts ? "Meta+Enter Control+Enter" : undefined} onClick={() => decide(pending, "accepted", "all")}>
                Accept all
                {shortcuts && (
                  <Kbd aria-hidden="true" size="sm" tone="inverse" className="ml-1.5 hidden @sm:inline-flex">
                    {mac ? "⌘↵" : "Ctrl ↵"}
                  </Kbd>
                )}
              </Button>
            </>
          )}
          {((reviewing && (allDone || !hunks.length)) || status === "error") && onRetry && (
            <Button
              size="sm"
              variant="secondary"
              icon={<Again />}
              onClick={() => {
                codeRef.current?.focus({ preventScroll: true });
                onRetry();
              }}
            >
              {status === "error" ? "Try again" : "Ask again"}
            </Button>
          )}
        </div>
      </footer>
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </section>
  );
}

export default CodeSuggestion;
