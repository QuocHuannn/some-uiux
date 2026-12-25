"use client";
/** @registry name="branch-conflicts" type="ui" title="Branch Conflicts" description="Parallel agents on branches, one row per file and one column per agent: who is writing what, which edits collide, and a short pick between their approaches. Merge turns on once nobody is writing and every conflict is settled." */

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type TouchState = "writing" | "changed" | "kept";

export interface ConflictAgent {
  id: string;
  name: string;
  model?: string;
  branch: string;
}

export interface FileTouch {
  file: string;
  agent: string;
  state: TouchState;
  /** First and last line the edit covers. */
  lines?: [number, number];
}

export interface Conflict {
  id: string;
  file: string;
  /** The agents whose edits collide. */
  agents: string[];
  /** The lines they share. */
  lines?: [number, number];
  /** The agent whose approach was picked. */
  chosen?: string;
}

export interface BranchConflictsProps {
  agents: ConflictAgent[];
  touches: FileTouch[];
  /** Row order. Default: first touch order. */
  files?: string[];
  /** One sentence per agent and file, keyed `"file#agent"`. */
  approaches?: Record<string, string>;
  /** Your own conflicts (controlled). Without them, finished edits whose line ranges overlap become conflicts. */
  conflicts?: Conflict[];
  onChoose?: (conflictId: string, agentId: string) => void;
  onMerge?: () => void;
  merged?: boolean;
  title?: string;
  className?: string;
}

const STYLE = `
@keyframes su-bc-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .45; transform: scale(.8); } }
@keyframes su-bc-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
`;
const PULSE = "motion-safe:[animation:su-bc-pulse_1.2s_ease-in-out_infinite]";
const IN = "motion-safe:[animation:su-bc-in_var(--su-dur)_var(--su-ease-out)]";
const ACCENT = "var(--su-accent, #6366f1)";

const range = (l?: [number, number]) => (l ? `L${l[0]}-${l[1]}` : "");
const overlap = (a?: [number, number], b?: [number, number]): [number, number] | null => {
  if (!a || !b) return null;
  const lo = Math.max(a[0], b[0]);
  const hi = Math.min(a[1], b[1]);
  return lo <= hi ? [lo, hi] : null;
};
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const join = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/** Finished edits of one file whose line ranges overlap, grouped into conflicts. */
export function detectConflicts(touches: FileTouch[], files: string[]): Conflict[] {
  const out: Conflict[] = [];
  for (const file of files) {
    const t = touches.filter((x) => x.file === file && x.state !== "writing" && x.lines);
    const seen = new Set<string>();
    for (const a of t) {
      if (seen.has(a.agent)) continue;
      const group = new Set<string>([a.agent]);
      let lo = Infinity;
      let hi = -Infinity;
      for (let grew = true; grew; ) {
        grew = false;
        for (const x of t)
          for (const y of t) {
            const o = x.agent !== y.agent && (group.has(x.agent) || group.has(y.agent)) ? overlap(x.lines, y.lines) : null;
            if (!o) continue;
            lo = Math.min(lo, o[0]);
            hi = Math.max(hi, o[1]);
            for (const id of [x.agent, y.agent]) {
              if (group.has(id)) continue;
              group.add(id);
              grew = true;
            }
          }
      }
      if (group.size < 2) continue;
      group.forEach((id) => seen.add(id));
      const agents = [...group];
      out.push({ id: `${file}#${agents.join("+")}`, file, agents, lines: [lo, hi] });
    }
  }
  return out;
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const PILL = "inline-flex h-7 max-w-full items-center gap-1.5 rounded-full px-2.5 text-[12.5px] whitespace-nowrap";

type Cell = "none" | "writing" | "changed" | "conflict" | "kept" | "unused";

/** Parallel agents on branches as a file by agent matrix, with a pick between approaches where edits collide. */
export function BranchConflicts({ agents, touches, files, approaches = {}, conflicts, onChoose, onMerge, merged, title = "Branch conflicts", className }: BranchConflictsProps) {
  const rows = useMemo(() => files ?? [...new Set(touches.map((t) => t.file))], [files, touches]);
  const base = useMemo(() => conflicts ?? detectConflicts(touches, rows), [conflicts, touches, rows]);
  const [picked, setPicked] = useState<Record<string, string | null>>({});
  const [ownMerged, setOwnMerged] = useState(false);
  const isMerged = merged ?? ownMerged;
  const list = base.map((c) => ({ ...c, chosen: c.id in picked ? (picked[c.id] ?? undefined) : c.chosen }));
  const choose = (c: Conflict, agent: string) => {
    setPicked((p) => ({ ...p, [c.id]: agent }));
    onChoose?.(c.id, agent);
  };
  const reopen = (c: Conflict) => setPicked((p) => ({ ...p, [c.id]: null }));

  const writing = new Set(touches.filter((t) => t.state === "writing").map((t) => t.agent));
  const open = list.filter((c) => !c.chosen).length;
  const ready = writing.size === 0 && open === 0 && touches.length > 0;
  const status = isMerged ? "Merged" : writing.size > 0 ? `Waiting for ${plural(writing.size, "agent")}` : open > 0 ? `${plural(open, "conflict")} to settle` : "Ready to merge";
  const dot = isMerged || ready ? "rgb(16, 185, 129)" : writing.size > 0 ? ACCENT : "rgb(239, 68, 68)";

  const name = (id: string) => agents.find((a) => a.id === id)?.name ?? id;
  const cols = `minmax(10rem, 1.3fr) repeat(${agents.length}, minmax(9rem, 1fr))`;
  const cellOf = (file: string, agent: string): { kind: Cell; touch?: FileTouch; conflict?: (typeof list)[number] } => {
    const touch = touches.find((t) => t.file === file && t.agent === agent);
    if (!touch) return { kind: "none" };
    if (touch.state === "writing") return { kind: "writing", touch };
    const conflict = list.find((c) => c.file === file && c.agents.includes(agent));
    if (conflict) return { kind: !conflict.chosen ? "conflict" : conflict.chosen === agent ? "kept" : "unused", touch, conflict };
    return { kind: touch.state, touch };
  };

  return (
    <section
      aria-label={title}
      className={cn(
        "w-full rounded-2xl bg-card text-card-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent),0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <style href="su-branch-conflicts" precedence="default">
        {STYLE}
      </style>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3.5 pb-3">
        <span className="min-w-[10rem] flex-1 truncate text-[14px] font-semibold text-foreground">{title}</span>
        <span className="flex items-center gap-2 text-[13px] text-muted-foreground" aria-live="polite">
          <span aria-hidden="true" className={cn("size-2 rounded-full", writing.size > 0 && !isMerged && PULSE)} style={{ background: dot }} />
          {status}
        </span>
        <span className="inline-flex">
          <Button
            variant={ready && !isMerged ? "primary" : "secondary"}
            size="sm"
            aria-disabled={!ready || isMerged || undefined}
            className={cn((!ready || isMerged) && "cursor-not-allowed text-muted-foreground")}
            onClick={() => {
              if (!ready || isMerged) return;
              if (merged === undefined) setOwnMerged(true);
              onMerge?.();
            }}
          >
            {isMerged ? "Merged" : "Merge"}
          </Button>
        </span>
      </header>
      <div className="@container/bc su-scroll-fade-x overflow-x-auto px-4 pb-2">
        <div role="table" aria-label="Files and agents" className="min-w-max">
          <div role="row" className="grid items-end gap-x-3 border-b border-[color-mix(in_srgb,var(--foreground)_8%,transparent)] pb-2.5" style={{ gridTemplateColumns: cols }}>
            <span role="columnheader" className="text-[13px] text-muted-foreground">
              File
            </span>
            {agents.map((a) => (
              <span key={a.id} role="columnheader" className="min-w-0">
                <span className="flex min-w-0 items-center gap-2">
                  <Avatar size="sm" decorative label={a.name} icon={modelIcon(a.model)} />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-foreground">{a.name}</span>
                    <span className="block truncate font-mono text-[12px] text-muted-foreground">{a.branch}</span>
                  </span>
                </span>
              </span>
            ))}
          </div>
          {rows.map((file) => {
            const slash = file.lastIndexOf("/") + 1;
            const cells = agents.map((a) => ({ a, ...cellOf(file, a.id) }));
            const fileConflicts = list.filter((c) => c.file === file);
            const brackets = fileConflicts
              .filter((c) => !c.chosen)
              .map((c) => {
                const idx = c.agents.map((id) => agents.findIndex((a) => a.id === id)).filter((i) => i >= 0);
                return { c, from: Math.min(...idx) + 2, to: Math.max(...idx) + 3 };
              });
            return (
              <div key={file} role="presentation" className="contents">
                <div role="row" className="relative grid items-center gap-x-3 pt-2.5 pb-3" style={{ gridTemplateColumns: cols }}>
                  <span role="rowheader" className="min-w-0 truncate font-mono text-[12.5px]" title={file} style={{ gridArea: "1 / 1" }}>
                    <span className="text-muted-foreground">{file.slice(0, slash)}</span>
                    <span className="text-foreground">{file.slice(slash)}</span>
                  </span>
                  {cells.map(({ a, kind, touch }, i) => (
                    <span key={a.id} role="cell" className="flex min-w-0 items-center" aria-label={`${a.name}: ${label(kind)}${touch?.lines ? `, ${range(touch.lines)}` : ""}`} style={{ gridArea: `1 / ${i + 2}` }}>
                      <CellView kind={kind} lines={touch?.lines} />
                    </span>
                  ))}
                  {brackets.map(({ c, from, to }) => (
                    <span
                      key={c.id}
                      aria-hidden="true"
                      className="pointer-events-none -mb-2 h-2 self-end rounded-b-[4px] border-x border-b border-red-500/55"
                      style={{ gridArea: `1 / ${from} / auto / ${to}`, marginLeft: 18, marginRight: `calc(${100 / (to - from)}% - 18px)` } as CSSProperties}
                    />
                  ))}
                </div>
                {fileConflicts.map((c) => (
                  <div key={c.id} role="row">
                    <div role="cell" aria-colspan={agents.length + 1} className={cn("sticky left-0 mb-3 w-full max-w-[calc(100cqw-2rem)] border-l-2 border-[color-mix(in_srgb,var(--foreground)_10%,transparent)] pl-3", IN)}>
                      {c.chosen ? (
                        <p className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
                          <span className="text-emerald-700 dark:text-emerald-300">
                            <Check />
                          </span>
                          <span className="min-w-0 truncate">
                            Kept <span className="font-semibold text-foreground">{name(c.chosen)}</span>’s approach: {approaches[`${file}#${c.chosen}`] ?? "their edits"}
                          </span>
                          {!isMerged && (
                            <button type="button" onClick={() => reopen(c)} className={cn("shrink-0 rounded-[6px] px-1 text-[13px] text-foreground underline decoration-foreground/25 underline-offset-[3px] hover:decoration-foreground/60", focusRing)}>
                              Change
                            </button>
                          )}
                        </p>
                      ) : (
                        <Picker c={c} file={file} name={name} approaches={approaches} onPick={(id) => choose(c, id)} />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
          <div role="row" className="grid items-center gap-x-3 border-t border-[color-mix(in_srgb,var(--foreground)_8%,transparent)] pt-2.5 pb-2" style={{ gridTemplateColumns: cols }}>
            <span role="rowheader" className="text-[13px] text-muted-foreground">
              Summary
            </span>
            {agents.map((a) => {
              const mine = touches.filter((t) => t.agent === a.id);
              const files = new Set(mine.map((t) => t.file)).size;
              const conf = list.filter((c) => c.agents.includes(a.id)).length;
              const kept = mine.filter((t) => {
                const k = cellOf(t.file, a.id).kind;
                return k === "changed" || k === "kept";
              }).length;
              const parts = files === 0 ? ["No changes"] : [plural(files, "file"), ...(conf ? [plural(conf, "conflict")] : []), ...(kept ? [`${kept} kept`] : [])];
              return (
                <span key={a.id} role="cell" className="truncate text-[13px] text-muted-foreground tabular-nums">
                  {parts.join(" · ")}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function label(kind: Cell): string {
  return { none: "Not touched", writing: "Writing", changed: "Changed", conflict: "Conflict", kept: "Kept", unused: "Not used" }[kind];
}

function CellView({ kind, lines }: { kind: Cell; lines?: [number, number] }): ReactNode {
  const l = lines && (
    <span className={cn("font-mono text-[12px]", kind === "kept" ? "opacity-70" : "text-muted-foreground")}>{range(lines)}</span>
  );
  switch (kind) {
    case "none":
      return <span aria-hidden="true" className="ml-2.5 block h-px w-4 bg-[color-mix(in_srgb,var(--foreground)_16%,transparent)]" />;
    case "writing":
      return (
        <span className={cn(PILL, "bg-card text-foreground/85 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)]")}>
          <span aria-hidden="true" className={cn("size-2 rounded-full", PULSE)} style={{ background: ACCENT }} />
          Writing{l}
        </span>
      );
    case "changed":
      return (
        <span className={cn(PILL, "bg-card text-foreground/85 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)]")}>
          <span aria-hidden="true" className="size-2 rounded-full" style={{ background: "color-mix(in srgb, var(--foreground) 38%, transparent)" }} />
          Changed{l}
        </span>
      );
    case "conflict":
      return (
        <span className={cn(PILL, "bg-red-500/10")} style={{ color: "color-mix(in srgb, rgb(220 38 38) 72%, var(--foreground))" }}>
          Conflict{l}
        </span>
      );
    case "kept":
      return (
        <span className={cn(PILL, "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300")}>
          <Check />
          Kept{l}
        </span>
      );
    case "unused":
      return <span className={cn(PILL, "text-muted-foreground line-through decoration-foreground/30")}>Not used</span>;
  }
}

function Picker({ c, file, name, approaches, onPick }: { c: Conflict; file: string; name: (id: string) => string; approaches: Record<string, string>; onPick: (agent: string) => void }) {
  return (
    <div role="radiogroup" aria-label={`${file} ${range(c.lines)}: pick an approach`}>
      <p className="text-[13px] text-muted-foreground">
        {c.lines && <span className="font-mono text-foreground/80">{range(c.lines)}</span>}
        {c.lines && " · "}
        {join(c.agents.map(name))} changed the same lines. Keep one:
      </p>
      <div className="mt-1.5 flex flex-col divide-y divide-[color-mix(in_srgb,var(--foreground)_8%,transparent)]">
        {c.agents.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={false}
            onClick={() => onPick(id)}
            className={cn("flex w-full min-w-0 items-start gap-2.5 px-2 py-2 text-left text-[13.5px] leading-snug transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)]", focusRing)}
          >
            <span aria-hidden="true" className="mt-[3px] grid size-3.5 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1.25px_color-mix(in_srgb,var(--foreground)_45%,transparent)]" />
            <span className="min-w-0">
              <span className="font-semibold text-foreground">{name(id)}</span>
              <span className="text-muted-foreground"> · {approaches[`${file}#${id}`] ?? "Keep their edits."}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
