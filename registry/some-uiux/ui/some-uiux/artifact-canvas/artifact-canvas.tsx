"use client";
/** @registry name="artifact-canvas" type="ui" title="Artifact canvas" description="The panel beside a chat for what the agent made: a document or code with its versions, a diff against the previous one, copy and Apply. ArtifactSplit puts it next to the chat with a draggable divider, and in a bottom sheet on a phone." */

import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Popover } from "@/components/ui/some-uiux/popover";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { languageLabel, tokenize, TOKEN_CLASS } from "@/components/ui/some-uiux/code-block/code-block-utils";
import { changedLines, diffSegments, diffStats, parseDocument, type Artifact, type ArtifactVersion, type DiffRow, type DocInline } from "./artifact-diff";

export type { Artifact, ArtifactVersion } from "./artifact-diff";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const codeIcon = (
  <svg {...svg} className="size-4 flex-none">
    <path d="M6 4.5L2.5 8 6 11.5M10 4.5L13.5 8 10 11.5" />
  </svg>
);
const docIcon = (
  <svg {...svg} className="size-4 flex-none">
    <path d="M4 2.25h5.5L12.5 5.25v8.5H4z" />
    <path d="M9.25 2.5v3h3M6 8.5h4M6 11h4" />
  </svg>
);
const kindIcon = (a: Artifact) => (a.kind === "code" ? codeIcon : docIcon);

/* ------------------------------------------------------------------------------------------------------------------ */
/* ArtifactCard                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface ArtifactCardProps {
  artifact: Artifact;
  /** The version the card names. Default the newest. */
  versionId?: string;
  /** The canvas is showing this artifact. */
  active?: boolean;
  onOpen: () => void;
  className?: string;
}

/** The reference inside a chat message: one button that opens the canvas. */
export function ArtifactCard({ artifact, versionId, active = false, onOpen, className }: ArtifactCardProps) {
  const v = artifact.versions.find((x) => x.id === versionId) ?? artifact.versions[artifact.versions.length - 1];
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onOpen}
      className={cn(
        "grid w-full max-w-sm cursor-pointer grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-3 text-left text-[13px] transition-[background-color,transform,box-shadow] duration-(--su-dur) ease-(--su-ease-out) hover:bg-muted/50 active:scale-[.97] motion-reduce:transition-none motion-reduce:active:scale-100",
        active && "bg-muted/50 shadow-[0_0_0_2px_color-mix(in_srgb,var(--foreground)_45%,transparent)]",
        focusRing,
        className,
      )}
    >
      <span className="grid size-8 place-items-center rounded-lg border border-border bg-muted/40 text-muted-foreground">{kindIcon(artifact)}</span>
      <span className="min-w-0">
        <span className="block truncate font-medium">{artifact.title}</span>
        {v && (
          <span className="block truncate text-xs text-muted-foreground">
            {v.id} · {v.summary}
          </span>
        )}
      </span>
      <span className="text-xs font-medium text-muted-foreground">{active ? "Showing" : "View"}</span>
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Views                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------ */

function Stats({ added, removed, className }: { added: number; removed: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-1.5 font-mono text-[12px] tabular-nums", className)} aria-label={`${added} added, ${removed} removed`}>
      <span className="text-emerald-700 dark:text-emerald-400">+{added}</span>
      <span className="text-red-700 dark:text-red-400">−{removed}</span>
    </span>
  );
}

function CodeView({ artifact, version, previous }: { artifact: Artifact; version: ArtifactVersion; previous?: ArtifactVersion }) {
  const lines = useMemo(() => tokenize(version.content, artifact.language), [version.content, artifact.language]);
  const lit = useMemo(() => (previous ? changedLines(previous.content, version.content) : new Set<number>()), [previous, version.content]);
  const label = languageLabel(artifact.language);
  const width = Math.max(2, String(lines.length).length);
  return (
    <div>
      {(artifact.filename || label) && (
        <div className="flex items-baseline gap-2 px-3.5 pt-[7px] pb-1.5 text-[12px] text-muted-foreground">
          {artifact.filename && <span className="font-mono text-[12.5px] text-foreground">{artifact.filename}</span>}
          {artifact.filename && label && (
            <span aria-hidden="true" className="text-border">
              /
            </span>
          )}
          {label && <span>{label}</span>}
        </div>
      )}
      <div className="su-scroll su-scroll-fade-x overflow-x-auto pt-[13px] pb-4 font-mono text-[13px] leading-[1.65]">
        <div className="min-w-max">
          {lines.map((tokens, i) => {
            const on = lit.has(i + 1);
            return (
              <div key={i} className={cn("flex border-l-2 border-transparent", on && "border-foreground bg-foreground/[0.06]")}>
                <span aria-hidden="true" className="sticky left-0 shrink-0 pr-3 text-right text-muted-foreground tabular-nums select-none" style={{ width: `calc(${width}ch + 1.15rem)` }}>
                  {i + 1}
                </span>
                <span className="pr-4 whitespace-pre">
                  {on && <span className="sr-only">Changed: </span>}
                  {tokens.length === 0 ? "​" : tokens.map((t, k) => <span key={k} className={t.kind === "plain" || t.kind === "inserted" || t.kind === "deleted" ? undefined : TOKEN_CLASS[t.kind]}>{t.text}</span>)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const inline = (parts: DocInline[]) =>
  parts.map((p, i) =>
    p.kind === "bold" ? (
      <strong key={i}>{p.text}</strong>
    ) : p.kind === "code" ? (
      <code key={i}>{p.text}</code>
    ) : (
      <Fragment key={i}>{p.text}</Fragment>
    ),
  );

function DocumentView({ version }: { version: ArtifactVersion }) {
  const blocks = useMemo(() => parseDocument(version.content), [version.content]);
  return (
    <div className="max-w-none px-5 py-4 text-[14px] leading-[1.7] text-foreground/85 [&_:not(pre)>code]:rounded-[5px] [&_:not(pre)>code]:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-px [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.86em] [&_:not(pre)>code]:text-foreground [&_h1]:mt-0 [&_h1]:mb-3 [&_h1]:text-[22px] [&_h1]:font-semibold [&_h1]:text-foreground [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:text-[16px] [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-7 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:my-1.5 [&_li]:pl-1 [&_li::marker]:text-muted-foreground [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-3 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-5 [&>:first-child]:mt-0">
      {blocks.map((b, i) => {
        if ("items" in b) {
          const List = b.kind;
          return (
            <List key={i}>
              {b.items.map((it, k) => (
                <li key={k}>{inline(it)}</li>
              ))}
            </List>
          );
        }
        if (b.kind === "h1") return <h1 key={i}>{inline(b.inline)}</h1>;
        if (b.kind === "h2") return <h2 key={i}>{inline(b.inline)}</h2>;
        if (b.kind === "h3") return <h3 key={i}>{inline(b.inline)}</h3>;
        return <p key={i}>{inline(b.inline)}</p>;
      })}
    </div>
  );
}

const ROW = "grid grid-cols-[3.25rem_3.25rem_1.25rem_1fr] transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)";

function DiffLine({ row }: { row: DiffRow }) {
  const kind = row.type;
  const cells = [row.type === "add" ? "" : row.a, row.type === "del" ? "" : row.b];
  const parts: ReactNode[] = [];
  if (row.marks?.length) {
    let pos = 0;
    row.marks.forEach(([s, e], i) => {
      if (s > pos) parts.push(row.text.slice(pos, s));
      parts.push(
        <mark key={`m${i}`} className={cn("rounded-[3px] text-inherit", kind === "del" ? "bg-red-500/25 dark:bg-red-400/30" : "bg-emerald-500/25 dark:bg-emerald-400/30")}>
          {row.text.slice(s, e)}
        </mark>,
      );
      pos = e;
    });
    if (pos < row.text.length) parts.push(row.text.slice(pos));
  } else parts.push(row.text || "​");
  return (
    <div className={cn(ROW, kind === "del" && "bg-red-500/[0.055] dark:bg-red-400/[0.09]", kind === "add" && "bg-emerald-500/[0.06] dark:bg-emerald-400/[0.09]")}>
      {cells.map((n, i) => (
        <span key={i} className="px-2 text-right text-muted-foreground tabular-nums select-none">
          {n}
        </span>
      ))}
      <span aria-hidden="true" className={cn("text-center select-none", kind === "del" && "text-red-700 dark:text-red-400", kind === "add" && "text-emerald-700 dark:text-emerald-400")}>
        {kind === "del" ? "−" : kind === "add" ? "+" : ""}
      </span>
      <span className="pr-3 whitespace-pre">
        {kind !== "eq" && <span className="sr-only">{kind === "del" ? "Removed: " : "Added: "}</span>}
        {parts.map((p, i) => (typeof p === "string" ? <Fragment key={`t${i}`}>{p}</Fragment> : p))}
      </span>
    </div>
  );
}

function ChangesView({ previous, version }: { previous?: ArtifactVersion; version: ArtifactVersion }) {
  const segments = useMemo(() => (previous ? diffSegments(previous.content, version.content) : []), [previous, version.content]);
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  // Another pair of versions starts with its unchanged lines folded.
  const pair = `${previous?.id} ${version.id}`;
  const [lastPair, setLastPair] = useState(pair);
  if (pair !== lastPair) {
    setLastPair(pair);
    setOpen(new Set());
  }
  if (!previous)
    return <p className="px-6 py-9 text-center text-[13px] text-muted-foreground">This is the first version, so there is nothing to compare. Pick a later one to see what changed.</p>;
  if (!segments.some((s) => s.kind === "hunk")) return <p className="px-6 py-9 text-center text-[13px] text-muted-foreground">No changes from {previous.id}.</p>;
  const hunks = segments.filter((s) => s.kind === "hunk").length;
  let h = 0;
  return (
    <div className="overflow-hidden bg-card text-foreground">
      <div className="su-scroll su-scroll-fade-x overflow-x-auto font-mono text-[12.5px] leading-5">
        <div className="min-w-max">
          {segments.map((seg, i) => {
            if (seg.kind === "gap") {
              if (open.has(i)) return <div key={i}>{seg.rows.map((r, k) => <DiffLine key={k} row={r} />)}</div>;
              return (
                <button key={i} type="button" onClick={() => setOpen((o) => new Set(o).add(i))} className={cn("sticky left-0 block w-full bg-muted/40 px-3 py-1.5 text-left font-sans text-[12px] text-muted-foreground hover:bg-muted/70 hover:text-foreground", focusRing)}>
                  Show {seg.rows.length} unchanged {seg.rows.length === 1 ? "line" : "lines"}
                </button>
              );
            }
            h++;
            const first = seg.rows[0]!;
            const lastRow = seg.rows[seg.rows.length - 1]!;
            const from = first.b ?? first.a ?? 1;
            const to = lastRow.b ?? lastRow.a ?? from;
            return (
              <section key={i} aria-label={`Change ${h} of ${hunks}, lines ${from}–${to}`}>
                <div className="sticky left-0 flex items-center gap-2 border-y bg-indigo-500/[0.05] px-3 py-1 font-sans text-[12px] text-muted-foreground first:border-t-0 dark:bg-indigo-400/[0.06]">
                  <span className="truncate font-mono">{seg.header}</span>
                </div>
                {seg.rows.map((r, k) => (
                  <DiffLine key={k} row={r} />
                ))}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* ArtifactCanvas                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

export type ArtifactTab = "view" | "changes";

export interface ArtifactCanvasProps {
  /** { id, title, kind, language?, filename?, versions }, versions oldest first. Documents read #, ##, ### headings, - and 1. lists, **bold** and `code`. */
  artifact: Artifact;
  /** The version on screen, by id. Default the newest. */
  version?: string;
  defaultVersion?: string;
  onVersionChange?: (id: string) => void;
  /** The code or document as it is, or a line diff against the previous version. Default "view". */
  tab?: ArtifactTab;
  defaultTab?: ArtifactTab;
  onTabChange?: (tab: ArtifactTab) => void;
  /** The version id that is applied now. */
  applied?: string;
  /** Apply is a callback to your app: it writes the file or the page, and you set `applied` afterwards. */
  onApply?: (version: ArtifactVersion) => void;
  /** Shows a close button. */
  onClose?: () => void;
  className?: string;
}

/** The panel beside a chat for what the agent made: its versions, a diff against the one before, copy and Apply. */
export function ArtifactCanvas({ artifact, version, defaultVersion, onVersionChange, tab, defaultTab = "view", onTabChange, applied, onApply, onClose, className }: ArtifactCanvasProps) {
  const versions = artifact.versions;
  const newest = versions[versions.length - 1];
  const [ownVersion, setOwnVersion] = useState(defaultVersion ?? newest?.id);
  const [ownTab, setOwnTab] = useState<ArtifactTab>(defaultTab);
  const [picker, setPicker] = useState(false);
  const [copied, setCopied] = useState(false);
  const [announce, setAnnounce] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const index = Math.max(0, versions.findIndex((v) => v.id === (version ?? ownVersion)));
  const current = versions[index];
  const previous = index > 0 ? versions[index - 1] : undefined;
  const activeTab = tab ?? ownTab;
  const stats = useMemo(() => (current && previous ? diffStats(previous.content, current.content) : null), [current, previous]);
  const allStats = useMemo(() => versions.map((v, i) => (i > 0 ? diffStats(versions[i - 1]!.content, v.content) : null)), [versions]);
  if (!current) return null;

  const setVersion = (id: string) => {
    if (version === undefined) setOwnVersion(id);
    onVersionChange?.(id);
  };
  const setTab = (t: ArtifactTab) => {
    if (tab === undefined) setOwnTab(t);
    onTabChange?.(t);
  };
  const copy = async () => {
    try {
      await writeClipboard(current.content);
    } catch {
      setAnnounce("Copy was blocked by the browser");
      return;
    }
    setCopied(true);
    setAnnounce(`Copied ${current.id}`);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setCopied(false);
      setAnnounce("");
    }, 1600);
  };
  const isApplied = applied === current.id;

  return (
    <section aria-label={`${artifact.title}, ${current.id}`} className={cn("flex h-full min-h-0 min-w-0 flex-col bg-card text-card-foreground", className)}>
      <div className="flex flex-none items-center gap-2 border-b px-3 py-2.5">
        <span className="text-muted-foreground">{kindIcon(artifact)}</span>
        <h2 className="m-0 min-w-0 flex-1 truncate text-[14px] font-semibold">{artifact.title}</h2>
        <Popover
          open={picker}
          onOpenChange={setPicker}
          align="end"
          className="w-80 p-1.5"
          aria-label="Versions"
          trigger={
            <Button variant="secondary" size="sm" aria-label={`Version ${current.id}, choose another`}>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                {current.id}
                <svg {...svg} className="size-3.5">
                  <path d="M4 6.5L8 10l4-3.5" />
                </svg>
              </span>
            </Button>
          }
        >
          <ul className="flex flex-col gap-0.5">
            {[...versions].reverse().map((v) => {
              const vi = versions.indexOf(v);
              const s = allStats[vi];
              const here = v.id === current.id;
              return (
                <li key={v.id}>
                  <button
                    type="button"
                    aria-current={here ? "true" : undefined}
                    onClick={() => {
                      setVersion(v.id);
                      setPicker(false);
                    }}
                    className={cn("grid w-full grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-x-3 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-muted/60", here && "bg-muted/70", focusRing)}
                  >
                    <span className="row-span-2 font-mono font-semibold tabular-nums">{v.id}</span>
                    <span className="truncate">{v.summary}</span>
                    {s ? <Stats added={s.added} removed={s.removed} className="text-[12px]" /> : <span />}
                    <span className="col-span-2 text-xs text-muted-foreground">
                      {[v.time, v.id === applied ? "Applied" : null].filter(Boolean).join(" · ")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Popover>
        {onApply &&
          (isApplied ? (
            <Button variant="secondary" size="sm" disabled>
              Applied
            </Button>
          ) : (
            <Button size="sm" onClick={() => onApply(current)}>
              Apply {current.id}
            </Button>
          ))}
        {onClose && (
          <Button
            variant="ghost"
            size="sm"
            aria-label="Close"
            onClick={onClose}
            icon={
              <svg {...svg}>
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            }
          />
        )}
      </div>
      <div className="flex flex-none flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2">
        <SegmentedControl
          size="sm"
          aria-label="Show"
          value={activeTab}
          onValueChange={(v) => setTab(v as ArtifactTab)}
          options={[
            { value: "view", label: artifact.kind === "code" ? "Code" : "Document" },
            { value: "changes", label: "Changes" },
          ]}
        />
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {previous && stats ? (
            <>
              {previous.id} to {current.id} <Stats added={stats.added} removed={stats.removed} className="ml-1" />
            </>
          ) : (
            "First version"
          )}
        </span>
        <Button variant="ghost" size="sm" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </Button>
        <span role="status" aria-live="polite" className="sr-only">
          {announce}
        </span>
      </div>
      <div className="su-scroll-auto min-h-0 flex-1 overflow-auto overscroll-contain">
        {activeTab === "changes" ? <ChangesView previous={previous} version={current} /> : artifact.kind === "code" ? <CodeView artifact={artifact} version={current} previous={previous} /> : <DocumentView version={current} />}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* ArtifactSplit                                                                                                      */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface ArtifactSplitProps {
  chat: ReactNode;
  canvas: ReactNode;
  /** Whether the canvas is showing. While false only the chat shows. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called when the container is measured and when it crosses `mobileBelow`. Open the canvas on load only in "inline" mode: in "sheet" mode it is a modal over the page. */
  onModeChange?: (mode: "inline" | "sheet") => void;
  /** Below this container width the canvas opens in a bottom sheet. Default 720. */
  mobileBelow?: number;
  /** Remembers the divider. */
  storageKey?: string;
  className?: string;
}

const MIN = 30;
const MAX = 70;
const DEFAULT = 46;
const clamp = (n: number) => Math.min(MAX, Math.max(MIN, n));

/** Chat and canvas side by side with a draggable divider; in a bottom sheet when the container is narrow. */
export function ArtifactSplit({ chat, canvas, open, onOpenChange, onModeChange, mobileBelow = 720, storageKey, className }: ArtifactSplitProps) {
  const root = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"inline" | "sheet" | null>(null);
  const [pct, setPct] = useState(DEFAULT);
  const [drag, setDrag] = useState(false);
  const modeRef = useRef(onModeChange);
  useEffect(() => {
    modeRef.current = onModeChange;
  });
  const key = storageKey ? `su-artifact-split:${storageKey}` : undefined;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let last: "inline" | "sheet" | null = null;
    const measure = () => {
      const next = el.clientWidth < mobileBelow ? "sheet" : "inline";
      if (next === last) return;
      last = next;
      setMode(next);
      modeRef.current?.(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mobileBelow]);

  // The saved divider is read once the page is on screen (no mismatch with the server render), in a render of its own.
  useEffect(() => {
    if (!key) return;
    try {
      const saved = Number(localStorage.getItem(key));
      if (saved) queueMicrotask(() => setPct(clamp(saved)));
    } catch {
      /* private mode */
    }
  }, [key]);

  const commit = (next: number) => {
    const v = clamp(next);
    setPct(v);
    if (!key) return;
    try {
      localStorage.setItem(key, String(Math.round(v * 10) / 10));
    } catch {
      /* private mode or full */
    }
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(true);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag || !root.current) return;
    const r = root.current.getBoundingClientRect();
    commit(((r.right - e.clientX) / r.width) * 100);
  };
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === "ArrowLeft") commit(pct + step);
    else if (e.key === "ArrowRight") commit(pct - step);
    else if (e.key === "Home") commit(MAX);
    else if (e.key === "End") commit(MIN);
    else return;
    e.preventDefault();
  };

  const inline = mode !== "sheet" && open;
  return (
    <div ref={root} className={cn("flex h-full min-h-0 min-w-0 overflow-hidden", className)}>
      <div className="h-full min-h-0 min-w-0 flex-1 overflow-auto">{chat}</div>
      {inline && (
        <>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize the canvas"
            aria-valuemin={MIN}
            aria-valuemax={MAX}
            aria-valuenow={Math.round(pct)}
            tabIndex={0}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={() => setDrag(false)}
            onPointerCancel={() => setDrag(false)}
            onKeyDown={onKey}
            onDoubleClick={() => commit(DEFAULT)}
            className={cn("group relative z-10 w-px flex-none cursor-col-resize touch-none bg-border outline-none before:absolute before:inset-y-0 before:-inset-x-1.5 before:content-['']", drag && "bg-foreground/40", "focus-visible:bg-ring")}
          >
            <span aria-hidden="true" className="absolute top-1/2 left-1/2 grid h-5 w-3 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[4px] border bg-card text-muted-foreground shadow-xs">
              <svg viewBox="0 0 6 10" className="h-2.5 w-1.5" fill="currentColor">
                <circle cx="1.5" cy="2" r=".8" />
                <circle cx="4.5" cy="2" r=".8" />
                <circle cx="1.5" cy="5" r=".8" />
                <circle cx="4.5" cy="5" r=".8" />
                <circle cx="1.5" cy="8" r=".8" />
                <circle cx="4.5" cy="8" r=".8" />
              </svg>
            </span>
          </div>
          <div className="h-full min-h-0 min-w-0 flex-none" style={{ width: `${pct}%` }}>
            {canvas}
          </div>
        </>
      )}
      {mode === "sheet" && (
        <Sheet open={open} onOpenChange={onOpenChange} side="bottom" bare label="Artifact" className="h-[85dvh] p-0">
          {open && canvas}
        </Sheet>
      )}
    </div>
  );
}
