"use client";
/** @registry name="commit-card" type="ui" title="Commit Card" description="A git commit an agent made: subject and body, author and time, branch, short hash to copy, pushed or not, and the files it changed with counts and their diffs." */
// Adapted from vercel/ai-elements (Apache-2.0, © 2023 Vercel, Inc.) packages/elements/src/commit.tsx @ca8be60. Modified by some-uiux.

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";

export type CommitFileStatus = "A" | "M" | "D" | "R";

export interface CommitFile {
  path: string;
  /** Where a renamed file was. */
  oldPath?: string;
  status: CommitFileStatus;
  added?: number;
  removed?: number;
  /** This file's unified diff; the row opens to show it. */
  patch?: string;
}

export interface CommitPerson {
  name: string;
  email?: string;
  /** 1–2 letters. Default: from the name. */
  initials?: string;
  /** A photo URL. */
  avatar?: string;
}

export interface Commit {
  /** Full hash; the card shows the first 7 characters and copies all of it. */
  hash: string;
  /** Subject line, then a blank line and the body, as git stores it. */
  message: string;
  author: CommitPerson;
  /** Co-authors from `Co-authored-by:` trailers, e.g. the agent. */
  coAuthors?: CommitPerson[];
  date: Date | string | number;
  branch?: string;
  files?: CommitFile[];
}

export interface CommitCardProps {
  commit: Commit;
  /** false shows "Not pushed". Leave it out when you do not know. */
  pushed?: boolean;
  /** Makes the short hash a link (the commit on your git host). */
  href?: string;
  /** Files list open on first render. Default false. */
  defaultOpen?: boolean;
  /** Files whose diff starts open. */
  defaultOpenFiles?: string[];
  onCopy?: (hash: string) => void;
  /** Buttons at the end of the header, e.g. Push or Revert. */
  actions?: ReactNode;
  /** Fixes "now" for the relative time (tests, screenshots). */
  now?: number;
  className?: string;
}

const STATUS: Record<CommitFileStatus, { label: string; ink: string }> = {
  A: { label: "Added", ink: "bg-emerald-500/[0.12] text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-400" },
  M: { label: "Modified", ink: "bg-amber-500/[0.14] text-amber-700 dark:bg-amber-400/15 dark:text-amber-400" },
  D: { label: "Deleted", ink: "bg-red-500/[0.12] text-red-700 dark:bg-red-400/15 dark:text-red-400" },
  R: { label: "Renamed", ink: "bg-sky-500/[0.12] text-sky-700 dark:bg-sky-400/15 dark:text-sky-400" },
};

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);
const CommitGlyph = () => (
  <svg {...S} className="size-3.5">
    <circle cx="8" cy="8" r="2.5" />
    <path d="M1.75 8h3.75M10.5 8h3.75" />
  </svg>
);
const BranchGlyph = () => (
  <svg {...S} className="size-3.5">
    <circle cx="4.5" cy="3.75" r="1.5" />
    <circle cx="4.5" cy="12.25" r="1.5" />
    <circle cx="11.5" cy="5.25" r="1.5" />
    <path d="M4.5 5.25v5.5M11.5 6.75c0 2.5-2 3.25-4.25 3.6-1.3.2-2.4.75-2.75 1.9" />
  </svg>
);
const CopyGlyph = () => (
  <svg {...S} className="size-3.5">
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);
const CheckGlyph = () => (
  <svg {...S} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : undefined;
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
];

/** "just now", "5 minutes ago", "yesterday", "3 weeks ago". */
export function relativeTime(date: Date, now: number): string {
  const s = Math.round((date.getTime() - now) / 1000);
  if (Math.abs(s) < 45 || !rtf) return "just now";
  for (const [unit, size] of STEPS) if (Math.abs(s) >= size || unit === "minute") return rtf.format(Math.round(s / size), unit);
  return "just now";
}

/** Subject and body from a commit message. Trailers (`Co-authored-by:` …) are dropped from the body. */
export function splitMessage(message: string): { subject: string; body: string } {
  const [subject = "", ...rest] = message.replace(/\r\n?/g, "\n").split("\n");
  const body = rest
    .filter((l) => !/^[A-Z][\w-]*-by: /.test(l))
    .join("\n")
    .trim();
  return { subject: subject.trim(), body };
}

/**
 * Body text as paragraphs: git wraps lines at 72 columns, so single line breaks inside a paragraph are joined; blank
 * lines split paragraphs, and lines that start a list item (-, *, 1.) keep their own line.
 */
export function bodyParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((para) => para.split("\n").reduce((out, line) => (out && !/^\s*([-*•]|\d+[.)])\s/.test(line) ? `${out} ${line.trim()}` : out ? `${out}\n${line.trim()}` : line.trim()), ""))
    .filter(Boolean);
}

/** Five blocks of green and red in proportion to the change, like a git host's diffstat. */
function Bar({ added, removed }: { added: number; removed: number }) {
  const total = added + removed;
  // Each side that changed gets at least one block, so "+24 −2" still shows its red one.
  let green = added ? Math.max(1, Math.round((added / total) * 5)) : 0;
  let red = removed ? Math.max(1, Math.round((removed / total) * 5)) : 0;
  while (green + red > 5) {
    if (green >= red) green--;
    else red--;
  }
  return (
    <span aria-hidden="true" className="hidden gap-[3px] @[26rem]:inline-flex">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={cn("size-[7px] rounded-[2.5px]", i < green ? "bg-emerald-500" : i < green + red ? "bg-red-500" : "bg-foreground/[0.14]")} />
      ))}
    </span>
  );
}

function Counts({ added = 0, removed = 0 }: { added?: number; removed?: number }) {
  return (
    <span className="inline-flex gap-1.5 font-mono text-[12px] tabular-nums">
      <span className="text-emerald-700 dark:text-emerald-400">+{added}</span>
      <span className="text-red-700 dark:text-red-400">−{removed}</span>
      <span className="sr-only">{`, ${added} added and ${removed} removed lines`}</span>
    </span>
  );
}

function FileRow({ f, defaultOpen }: { f: CommitFile; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const slash = f.path.lastIndexOf("/");
  const body = (
    <>
      {f.patch !== undefined ? <Chevron open={open} /> : <span className="w-3.5 flex-none" />}
      <span title={STATUS[f.status].label} className={cn("inline-flex size-[18px] flex-none items-center justify-center rounded-[5px] font-mono text-[10.5px] leading-none font-semibold", STATUS[f.status].ink)}>
        <span aria-hidden="true">{f.status}</span>
        <span className="sr-only">{STATUS[f.status].label}</span>
      </span>
      <span className="sr-only">{f.oldPath ? `${f.oldPath} renamed to ${f.path}` : f.path}</span>
      <span aria-hidden="true" className="flex min-w-0 flex-1 text-left font-mono text-[12.5px]" title={f.oldPath ? `${f.oldPath} → ${f.path}` : f.path}>
        <span className="min-w-0 truncate whitespace-pre text-muted-foreground">
          {f.oldPath ? `${f.oldPath} → ` : ""}
          {f.path.slice(0, slash + 1)}
        </span>
        <span className={cn("max-w-full flex-none truncate text-foreground", f.status === "D" && "line-through")}>{f.path.slice(slash + 1)}</span>
      </span>
      <span className="inline-flex flex-none items-center gap-2">
        <Counts added={f.added} removed={f.removed} />
        <Bar added={f.added ?? 0} removed={f.removed ?? 0} />
      </span>
    </>
  );
  const row = "flex min-h-9 w-full items-center gap-2.5 px-3 py-1.5 @[30rem]:px-4";
  return (
    <li>
      {f.patch !== undefined ? (
        <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className={cn(row, "cursor-pointer transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.03]", focusRing, "focus-visible:-outline-offset-2")}>
          {body}
        </button>
      ) : (
        <div className={row}>{body}</div>
      )}
      {f.patch !== undefined && (
        <Fold open={open}>
          <div id={id} className="px-3 pb-3 @[30rem]:px-4">
            <CodeBlock code={f.patch} language="diff" label="Diff" wrapToggle={false} collapseAfter={24} aria-label={`Diff of ${f.path}`} />
          </div>
        </Fold>
      )}
    </li>
  );
}

const noSubscription = () => () => {};

/** A commit: message, author, time, branch, hash to copy, and the files it changed with their diffs. */
export function CommitCard({ commit, pushed, href, defaultOpen = false, defaultOpenFiles, onCopy, actions, now: nowProp, className }: CommitCardProps) {
  const { subject, body } = splitMessage(commit.message);
  const date = commit.date instanceof Date ? commit.date : new Date(commit.date);
  const short = commit.hash.slice(0, 7);
  const files = commit.files ?? [];
  const added = files.reduce((n, f) => n + (f.added ?? 0), 0);
  const removed = files.reduce((n, f) => n + (f.removed ?? 0), 0);
  const [open, setOpen] = useState(defaultOpen);
  const filesId = useId();

  // The relative time needs the client clock: the first paint shows the date, then it ticks once a minute.
  const [clock, setClock] = useState<number | null>(null);
  const ticking = nowProp === undefined;
  useEffect(() => {
    if (!ticking) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setClock(Date.now());
    const t = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(t);
  }, [ticking]);
  const now = nowProp ?? clock;
  // The full local date in the tooltip depends on the reader's time zone, so it waits for the browser too.
  const mounted = useSyncExternalStore(noSubscription, () => true, () => false);
  const valid = !Number.isNaN(date.getTime());
  const absolute = valid ? date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" }) : "";
  // Before the clock is known (server render) only the UTC date, so the server and the browser print the same text.
  const when = !valid ? "" : now === null ? date.toISOString().slice(0, 10) : relativeTime(date, now);

  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await writeClipboard(commit.hash);
    } catch {
      return;
    }
    onCopy?.(commit.hash);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  const people = [commit.author, ...(commit.coAuthors ?? [])];
  const names = people.map((p) => p.name);
  const byline = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

  return (
    <article data-slot="commit-card" aria-label={`Commit ${short}: ${subject}`} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <div className="flex flex-col gap-3 px-3 py-3.5 @[30rem]:px-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="m-0 text-[14px] leading-snug font-semibold break-words">{subject}</h3>
            {body &&
              bodyParagraphs(body).map((para, i) => (
                <p key={i} className="m-0 mt-1.5 text-[13px] leading-[1.55] break-words whitespace-pre-line text-muted-foreground">
                  {para}
                </p>
              ))}
          </div>
          {actions && <div className="flex flex-none items-center gap-1.5">{actions}</div>}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] text-muted-foreground">
          <span className="flex min-w-0 items-center gap-2">
            <span className="flex flex-none -space-x-1">
              {people.slice(0, 3).map((p, i) => (
                <Avatar key={i} size="sm" shape="circle" label={p.name} initials={p.initials} src={p.avatar} decorative ring={people.length > 1} />
              ))}
            </span>
            <span className="min-w-0">
              <span className="font-medium text-foreground">{byline}</span> committed{" "}
              {valid && (
                <time dateTime={date.toISOString()} title={mounted ? absolute : undefined}>
                  {when}
                </time>
              )}
            </span>
          </span>
          {commit.branch && (
            <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-[6px] bg-foreground/[0.05] px-1.5 py-0.5 font-mono text-[12px] text-foreground/80">
              <BranchGlyph />
              <span className="sr-only">Branch </span>
              <span className="truncate">{commit.branch}</span>
            </span>
          )}
          <span className="ml-auto flex flex-none items-center gap-2">
            {pushed === false && <span className="inline-flex items-center rounded-full bg-amber-500/[0.14] px-2 py-0.5 text-[11.5px] font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">Not pushed</span>}
            <span className="inline-flex flex-none items-center rounded-[8px] border border-border">
              {href ? (
                <a href={href} className={cn("inline-flex h-7 items-center gap-1.5 rounded-l-[7px] px-2 font-mono text-[12px] text-foreground hover:bg-foreground/[0.05] pointer-coarse:h-9", focusRing)}>
                  <CommitGlyph />
                  <span className="sr-only">Commit </span>
                  {short}
                </a>
              ) : (
                <span className="inline-flex h-7 items-center gap-1.5 px-2 font-mono text-[12px] text-foreground pointer-coarse:h-9">
                  <CommitGlyph />
                  <span className="sr-only">Commit </span>
                  {short}
                </span>
              )}
              <button type="button" onClick={copy} aria-label={copied ? "Copied to clipboard" : "Copy full commit hash"} title="Copy full hash" className={cn("inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-r-[7px] border-l border-border text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground pointer-coarse:h-9 pointer-coarse:w-9", focusRing)}>
                {copied ? <CheckGlyph /> : <CopyGlyph />}
              </button>
            </span>
          </span>
          <span role="status" aria-live="polite" className="sr-only">
            {copied ? "Commit hash copied to clipboard" : ""}
          </span>
        </div>
      </div>
      {files.length > 0 && (
        <div className="border-t border-border">
          <button type="button" aria-expanded={open} aria-controls={open ? filesId : undefined} onClick={() => setOpen(!open)} className={cn("flex min-h-10 w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.03] @[30rem]:px-4", focusRing, "focus-visible:-outline-offset-2")}>
            <Chevron open={open} />
            <span className="font-medium text-foreground">
              {files.length} {files.length === 1 ? "file" : "files"} changed
            </span>
            <span className="ml-auto">
              <Counts added={added} removed={removed} />
            </span>
          </button>
          <Fold open={open}>
            <ul id={filesId} aria-label="Changed files" className="m-0 list-none divide-y divide-border border-t border-border p-0">
              {files.map((f) => (
                <FileRow key={f.path} f={f} defaultOpen={defaultOpenFiles?.includes(f.path) ?? false} />
              ))}
            </ul>
          </Fold>
        </div>
      )}
    </article>
  );
}
