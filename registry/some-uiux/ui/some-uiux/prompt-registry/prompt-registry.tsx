"use client";
/**
 * Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/prompts/id/{PromptEditor.tsx,
 * DeployDialog.tsx,arrayDiffViewer.tsx,PromptMetricsTab.tsx} @9254d10e5f11 and langfuse/langfuse (MIT, © 2023-2026
 * ClickHouse, Inc.) web/src/features/prompts/components/{PromptHistoryNode.tsx,SetPromptVersionLabels/index.tsx,
 * PromptVersionDiffDialogContent.tsx} @d20df5ee86a5. Modified by some-uiux.
 *
 * PromptRegistry: one prompt and its numbered versions. Labels such as production and staging sit on one version each
 * and move with a click (production asks first, with what changes and how the numbers compare); a diff between any
 * two versions; and per-version calls, cost, score and latency.
 *
 * Controlled with `labels` + `onLabelChange`, or let the block keep them (`defaultLabels`, else the versions' labels).
 */
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { InlineDiff } from "@/components/ui/some-uiux/diff/inline-diff";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import {
  PRODUCTION,
  better,
  changeCount,
  compactNumber,
  formatDelta,
  formatMetric,
  formatDay,
  formatWhen,
  labelProblem,
  labelsFromVersions,
  labelsOn,
  metricOf,
  promptText,
  variablesOf,
  type LabelMap,
  type MetricKey,
  type PromptRecord,
  type PromptVersion,
} from "./prompt-registry-utils";

export * from "./prompt-registry-utils";

export interface PromptRegistryProps {
  prompt: PromptRecord;
  /** Which version each label is on. Pass it to control the labels. */
  labels?: LabelMap;
  /** Or let the block keep them, starting from these. Default: the labels in `prompt.versions`. */
  defaultLabels?: LabelMap;
  /** A label moved to a version, or was removed (null). A rejection puts it back and shows the message. Without it the registry is read-only. */
  onLabelChange?: (label: string, version: number | null) => Promise<unknown> | void;
  /** Labels that ask before they move. Default ["production"]. */
  protectedLabels?: string[];
  /** Labels offered even when no version has them yet. Default ["production", "staging"]. */
  labelOptions?: string[];
  /** The version open at first. Default: the production one, else the newest. */
  defaultVersion?: number;
  /** Sets the height too: the default is h-[40rem]. */
  className?: string;
}

const S = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Rocket = () => (
  <svg {...S}>
    <path d="M9.5 10.5 5.5 6.5c1.6-2.8 4-4.3 7.5-4.5-.2 3.5-1.7 5.9-4.5 7.5ZM5.5 6.5H3l1.5-2h3M9.5 10.5V13l2-1.5v-3M4.5 11.5l-1.5 1.5" />
  </svg>
);
const Tag = () => (
  <svg {...S}>
    <path d="M2.75 2.75h5l5.5 5.5-5 5-5.5-5.5v-5Z" />
    <circle cx="5.5" cy="5.5" r=".75" fill="currentColor" />
  </svg>
);
const Chevron = ({ up }: { up?: boolean }) => (
  <svg {...S}>
    <path d={up ? "m4 10 4-4 4 4" : "m4 6 4 4 4-4"} />
  </svg>
);
const ArrowUp = () => (
  <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9.5v-7M3 5.5l3-3 3 3" />
  </svg>
);
const ArrowDown = () => (
  <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 2.5v7M3 6.5l3 3 3-3" />
  </svg>
);

/** A protected label move waiting for its confirm; `from` is where the label was when the dialog opened. */
interface PendingMove {
  label: string;
  version: number;
  from: number | undefined;
}

const toneOf = (label: string): BadgeTone => (label === PRODUCTION ? "success" : label === "staging" ? "warning" : "neutral");
const METRICS: { key: MetricKey; label: string }[] = [
  { key: "score", label: "Score" },
  { key: "costPerCall", label: "Cost per call" },
  { key: "latencyMs", label: "Latency" },
];

/** Outline badges in the version list, where a selected row sits on a muted fill that soft badges lose contrast on. */
function LabelBadges({ labels, latest, outline }: { labels: string[]; latest?: boolean; outline?: boolean }) {
  return (
    <>
      {labels.map((l) => (
        <Badge key={l} size="sm" variant={outline ? "outline" : "soft"} tone={toneOf(l)} dot={l === PRODUCTION}>
          {l}
        </Badge>
      ))}
      {latest ? (
        <Badge size="sm" variant="outline">
          latest
        </Badge>
      ) : null}
    </>
  );
}

/** A metric's change with an arrow and a word, never colour alone. */
function Delta({ k, from, to }: { k: MetricKey; from?: number; to?: number }) {
  if (from === undefined || to === undefined) return <span className="text-muted-foreground">—</span>;
  if (Math.abs(to - from) < 1e-9) return <span className="text-muted-foreground">no change</span>;
  const good = better(k, from, to);
  return (
    <span className={cn("inline-flex items-center gap-0.5 tabular-nums", good ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
      {to > from ? <ArrowUp /> : <ArrowDown />}
      {formatDelta(k, from, to)}
      <span className="sr-only">{good ? " (better)" : " (worse)"}</span>
    </span>
  );
}

/** Message text with {{variables}} picked out. */
function Template({ text }: { text: string }) {
  const parts = text.split(/(\{\{\s*[\w.-]+\s*\}\})/g);
  return (
    <>
      {parts.map((p, i) =>
        /^\{\{/.test(p) ? (
          <mark key={i} className="rounded-[4px] bg-[color-mix(in_srgb,var(--su-accent,var(--color-indigo-500))_14%,transparent)] px-0.5 font-mono text-[12.5px] text-[color:var(--su-accent,var(--color-indigo-700))] dark:text-[color:var(--su-accent,var(--color-indigo-300))]">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

export function PromptRegistry({ prompt, labels: controlled, defaultLabels, onLabelChange, protectedLabels = [PRODUCTION], labelOptions = [PRODUCTION, "staging"], defaultVersion, className }: PromptRegistryProps) {
  const uid = useId();
  const versions = useMemo(() => [...prompt.versions].sort((a, b) => b.version - a.version), [prompt.versions]);
  // Until a label moves here, the labels are those of the versions there are: they can come after mount.
  const [own, setOwn] = useState<LabelMap | null>(defaultLabels ?? null);
  const labels = useMemo(() => controlled ?? own ?? labelsFromVersions(prompt.versions), [controlled, own, prompt.versions]);
  const prodVersion = labels[PRODUCTION];
  const newest = versions[0]?.version;
  const [selected, setSelected] = useState(defaultVersion);
  const current = versions.find((v) => v.version === (selected ?? prodVersion ?? newest)) ?? versions[0];
  // The production version stays open when production moves on elsewhere: the text must not change under a reader.
  if (selected === undefined && prodVersion !== undefined && current?.version === prodVersion) setSelected(prodVersion);
  const [tab, setTab] = useState("prompt");
  const [compareWith, setCompareWith] = useState<number | null>(null);
  // `from` is read when the dialog opens: the optimistic move must not rewrite what the dialog compares.
  const [confirm, setConfirm] = useState<PendingMove | null>(null);
  const [newLabel, setNewLabel] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [announce, setAnnounce] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const editable = !!onLabelChange;

  const allLabels = useMemo(() => [...new Set([...labelOptions, ...Object.keys(labels)])].sort((a, b) => (a === PRODUCTION ? -1 : b === PRODUCTION ? 1 : a === "staging" ? -1 : b === "staging" ? 1 : a.localeCompare(b))), [labelOptions, labels]);
  const rowId = (v: number) => `${uid}-v${v}`;

  const select = (v: number, from?: "sheet") => {
    setSelected(v);
    setCompareWith(null);
    setAnnounce(`Version ${v}.`);
    if (from === "sheet") setSheet(false);
    requestAnimationFrame(() => document.getElementById(rowId(v))?.scrollIntoView?.({ block: "nearest" }));
  };
  const step = (d: number) => {
    const i = versions.findIndex((v) => v.version === current?.version);
    const to = versions[Math.min(versions.length - 1, Math.max(0, i + d))];
    if (to) select(to.version);
  };

  /** Moves a label (or removes it with null), optimistic, put back on a rejection. */
  const apply = async (label: string, version: number | null) => {
    const before = labels[label];
    const next = { ...labels };
    if (version === null) delete next[label];
    else next[label] = version;
    if (controlled === undefined) setOwn(next);
    // The open version stays open when the label that opened it moves on.
    setSelected(current?.version);
    setBusy(label);
    setNote(null);
    try {
      await onLabelChange?.(label, version);
      const text = version === null ? `Removed ${label} from v${before}.` : before !== undefined && before !== version ? `${label} moved from v${before} to v${version}.` : `${label} is on v${version}.`;
      setNote({ kind: "ok", text });
      setAnnounce(text);
      return true;
    } catch (e) {
      if (controlled === undefined) setOwn((s) => {
        const back = { ...s };
        if (before === undefined) delete back[label];
        else back[label] = before;
        return back;
      });
      const text = e instanceof Error && e.message ? e.message : `${label} could not be moved. Nothing changed; try again.`;
      setNote({ kind: "error", text });
      setAnnounce(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const toggle = (label: string, version: number) => {
    const on = labels[label] === version;
    if (on && protectedLabels.includes(label)) return;
    if (!on && protectedLabels.includes(label)) setConfirm({ label, version, from: labels[label] });
    else void apply(label, on ? null : version);
  };

  if (!current) {
    return <div className={cn("grid h-[40rem] place-items-center rounded-[14px] border bg-card p-6 text-[13px] text-muted-foreground", className)}>This prompt has no versions yet.</div>;
  }

  const onList = (e: KeyboardEvent<HTMLElement>) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "j") step(1);
    else if (k === "ArrowUp" || k === "k") step(-1);
    else if (k === "Home") select(versions[0]!.version);
    else if (k === "End") select(versions[versions.length - 1]!.version);
    else return;
    e.preventDefault();
  };

  const rows = (where: "list" | "sheet") =>
    versions.map((v) => {
      const on = v.version === current.version;
      const ls = labelsOn(labels, v.version);
      return (
        <div
          key={v.version}
          id={where === "list" ? rowId(v.version) : `${rowId(v.version)}-s`}
          role="option"
          aria-selected={on}
          aria-label={`Version ${v.version}${ls.length ? `, ${ls.join(", ")}` : ""}${v.version === newest ? ", latest" : ""}. ${v.commitMessage ?? ""}`}
          onClick={() => select(v.version, where === "sheet" ? "sheet" : undefined)}
          className={cn("group/row mx-1.5 flex cursor-default flex-col gap-1 rounded-[10px] px-2.5 py-2 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "bg-muted/80" : "hover:bg-muted/45")}
        >
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[12.5px] font-medium tabular-nums">v{v.version}</span>
            <LabelBadges labels={ls} latest={v.version === newest} outline />
          </span>
          {v.commitMessage ? <span className="truncate text-[13px] leading-snug">{v.commitMessage}</span> : null}
          <span className="flex flex-wrap gap-x-1.5 text-[12px] text-muted-foreground tabular-nums">
            <span>{v.author}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDay(v.createdAt)}</span>
            {v.metrics ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{compactNumber(v.metrics.calls)} calls</span>
              </>
            ) : null}
          </span>
        </div>
      );
    });

  const ls = labelsOn(labels, current.version);
  const isProd = prodVersion === current.version;
  const prodV = versions.find((v) => v.version === prodVersion);
  const others = versions.filter((v) => v.version !== current.version);
  const defaultOther = (prodV && prodV.version !== current.version ? prodV : versions.find((v) => v.version < current.version) ?? others[0])?.version;
  const otherVersion = others.find((v) => v.version === (compareWith ?? defaultOther));

  const menuItems: MenuItem[] = [
    ...allLabels.map<MenuItem>((l) => {
      const on = labels[l] === current.version;
      const where = labels[l];
      const locked = on && protectedLabels.includes(l);
      return {
        id: `label:${l}`,
        kind: "checkbox",
        checked: on,
        label: l,
        disabled: locked || busy === l,
        description: locked ? "Promote another version to move it" : where !== undefined && !on ? `Now on v${where}` : undefined,
      };
    }),
    { id: "new", label: "New label…", icon: <Tag /> },
  ];

  const maxScore = Math.max(...versions.map((v) => v.metrics?.score ?? 0), 0.0001);

  return (
    <div className={cn("@container/pr relative flex h-[40rem] min-w-0 flex-col overflow-hidden rounded-[14px] border bg-card text-foreground", className)}>
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-3.5 py-2.5">
        <h2 className="m-0 min-w-0 truncate text-[14px] font-semibold tracking-tight">{prompt.name}</h2>
        <span className="font-mono text-[12px] text-muted-foreground">{prompt.id}</span>
        <span className="flex-1" />
        <span className="text-[12.5px] text-muted-foreground tabular-nums">
          {versions.length} versions{prodVersion !== undefined ? ` · production v${prodVersion}` : " · nothing in production"}
        </span>
      </div>
      {note ? (
        <p role={note.kind === "error" ? "alert" : undefined} className={cn("m-0 border-b px-3.5 py-1.5 text-[12.5px]", note.kind === "error" ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
          {note.text}
        </p>
      ) : null}

      <div className="flex items-center gap-2 border-b px-3.5 py-2.5 @3xl/pr:hidden">
        <Button variant="secondary" size="sm" aria-haspopup="dialog" onClick={() => setSheet(true)}>
          All versions
        </Button>
        <span className="min-w-0 flex-1 truncate text-[12.5px] text-muted-foreground tabular-nums">
          {versions.findIndex((v) => v.version === current.version) + 1} of {versions.length} versions
        </span>
        <Button variant="ghost" size="sm" aria-label="Newer version" disabled={current.version === newest} onClick={() => step(-1)} icon={<Chevron up />} />
        <Button variant="ghost" size="sm" aria-label="Older version" disabled={current.version === versions[versions.length - 1]?.version} onClick={() => step(1)} icon={<Chevron />} />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 @3xl/pr:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div
          ref={listRef}
          role="listbox"
          tabIndex={0}
          aria-label="Versions"
          aria-activedescendant={rowId(current.version)}
          onKeyDown={onList}
          className="hidden min-h-0 overflow-y-auto overscroll-contain border-r py-1.5 outline-none focus-visible:[box-shadow:inset_0_0_0_2px_var(--ring)] @3xl/pr:block"
        >
          {rows("list")}
        </div>

        <section aria-label={`Version ${current.version}`} className="flex min-h-0 min-w-0 flex-col">
          <Tabs value={tab} onValueChange={setTab} variant="underline" size="sm">
            <div className="flex flex-none flex-col gap-2.5 px-4 pt-3.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                <h3 className="m-0 text-[16px] font-semibold tracking-tight">Version {current.version}</h3>
                <LabelBadges labels={ls} latest={current.version === newest} />
                <span className="flex-1" />
                {editable ? (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <Menu
                      aria-label={`Labels on version ${current.version}`}
                      align="end"
                      items={menuItems}
                      onSelect={(item) => (item.id === "new" ? setNewLabel(true) : toggle(item.id.slice(6), current.version))}
                      trigger={
                        <Button variant="secondary" size="sm" icon={<Tag />}>
                          Labels
                        </Button>
                      }
                    />
                    {!isProd ? (
                      <Button size="sm" icon={<Rocket />} loading={busy === PRODUCTION} onClick={() => setConfirm({ label: PRODUCTION, version: current.version, from: prodVersion })}>
                        {prodVersion !== undefined && current.version < prodVersion ? "Roll back to this" : "Promote"}
                      </Button>
                    ) : null}
                  </span>
                ) : null}
              </div>
              <p className="m-0 text-[12.5px] text-muted-foreground">
                {current.commitMessage ? <span className="text-foreground">{current.commitMessage}</span> : null}
                {current.commitMessage ? " · " : ""}
                {current.author}, {formatWhen(current.createdAt)}
              </p>
              <TabsList aria-label="Version details" flush>
                <TabsTrigger value="prompt">Prompt</TabsTrigger>
                <TabsTrigger value="changes">Changes</TabsTrigger>
                <TabsTrigger value="metrics">Metrics</TabsTrigger>
              </TabsList>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <TabsContent value="prompt" className="flex flex-col gap-4 px-4 py-4 focus-visible:outline-offset-[-2px]!">
                {current.messages.map((m, i) => (
                  <div key={i} className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-muted-foreground capitalize">{m.role}</span>
                    <p className={cn("m-0 rounded-xl px-3 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap", m.role === "system" ? "bg-muted/60" : "border")}>
                      <Template text={m.content} />
                    </p>
                  </div>
                ))}
                <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[12.5px]">
                  {current.model ? (
                    <>
                      <dt className="text-muted-foreground">Model</dt>
                      <dd className="m-0">{current.model}</dd>
                    </>
                  ) : null}
                  {current.temperature !== undefined ? (
                    <>
                      <dt className="text-muted-foreground">Temperature</dt>
                      <dd className="m-0 tabular-nums">{current.temperature}</dd>
                    </>
                  ) : null}
                  <dt className="text-muted-foreground">Variables</dt>
                  <dd className="m-0 flex flex-wrap gap-1">
                    {variablesOf(current).length ? variablesOf(current).map((v) => <code key={v} className="rounded-[5px] bg-muted px-1 font-mono text-[12px]">{v}</code>) : <span className="text-muted-foreground">None</span>}
                  </dd>
                </dl>
              </TabsContent>
              <TabsContent value="changes" className="flex flex-col gap-3 px-4 py-4 focus-visible:outline-offset-[-2px]!">
                {otherVersion ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor={`${uid}-cmp`} className="text-[12.5px] text-muted-foreground">
                        Compared with
                      </label>
                      <Select
                        id={`${uid}-cmp`}
                        size="sm"
                        className="w-auto min-w-44"
                        value={String(otherVersion.version)}
                        onChange={(e) => setCompareWith(Number(e.target.value))}
                        options={others.map((v) => ({ value: String(v.version), label: `v${v.version}${labelsOn(labels, v.version).length ? ` · ${labelsOn(labels, v.version).join(", ")}` : ""}` }))}
                      />
                    </div>
                    <InlineDiff before={promptText(otherVersion)} after={promptText(current)} path={`v${otherVersion.version} → v${current.version}`} context={2} />
                  </>
                ) : (
                  <p className="m-0 text-[13px] text-muted-foreground">This is the only version.</p>
                )}
              </TabsContent>
              <TabsContent value="metrics" className="flex flex-col gap-4 px-4 py-4 focus-visible:outline-offset-[-2px]!">
                {prodV && !isProd ? (
                  <div className="grid grid-cols-1 gap-2 @lg/pr:grid-cols-3">
                    {METRICS.map((m) => (
                      <div key={m.key} className="rounded-[12px] border px-3 py-2.5">
                        <div className="text-[12px] text-muted-foreground">{m.label}</div>
                        <div className="mt-0.5 text-[15px] font-semibold tabular-nums">{formatMetric(m.key, metricOf(current, m.key))}</div>
                        <div className="text-[12px]">
                          <Delta k={m.key} from={metricOf(prodV, m.key)} to={metricOf(current, m.key)} />
                          <span className="text-muted-foreground"> vs production</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="relative overflow-x-auto rounded-[12px] border">
                  <table className="w-full min-w-[30rem] border-separate border-spacing-0 text-[13px]">
                    <caption className="sr-only">Metrics of every version</caption>
                    <thead>
                      <tr className="text-left text-[12px] text-muted-foreground">
                        <th scope="col" className="border-b px-3 py-2 font-medium">
                          Version
                        </th>
                        <th scope="col" className="border-b px-3 py-2 text-right font-medium">
                          Calls
                        </th>
                        <th scope="col" className="border-b px-3 py-2 text-right font-medium">
                          Cost per call
                        </th>
                        <th scope="col" className="w-[30%] border-b px-3 py-2 font-medium">
                          Score
                        </th>
                        <th scope="col" className="border-b px-3 py-2 text-right font-medium">
                          Latency
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {versions.map((v) => {
                        const score = v.metrics?.score;
                        return (
                          <tr key={v.version} className={cn(v.version === current.version && "bg-muted/60")}>
                            <th scope="row" className="border-b px-3 py-2 text-left font-normal">
                              <span className="flex items-center gap-1.5">
                                <span className="font-mono text-[12.5px] tabular-nums">v{v.version}</span>
                                {labels[PRODUCTION] === v.version ? (
                                  <Badge size="sm" variant="outline" tone="success" dot>
                                    production
                                  </Badge>
                                ) : null}
                              </span>
                            </th>
                            <td className="border-b px-3 py-2 text-right tabular-nums">{v.metrics ? compactNumber(v.metrics.calls) : "—"}</td>
                            <td className="border-b px-3 py-2 text-right tabular-nums">{formatMetric("costPerCall", metricOf(v, "costPerCall"))}</td>
                            <td className="border-b px-3 py-2">
                              <span className="flex items-center gap-2">
                                <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]">
                                  <span className="block h-full rounded-full bg-[color:var(--chart-1,var(--color-indigo-500))]" style={{ width: `${((score ?? 0) / maxScore) * 100}%` }} />
                                </span>
                                <span className="w-9 text-right tabular-nums">{formatMetric("score", score)}</span>
                              </span>
                            </td>
                            <td className="border-b px-3 py-2 text-right tabular-nums">{formatMetric("latencyMs", metricOf(v, "latencyMs"))}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </section>
      </div>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announce}
      </div>

      <Sheet open={sheet} onOpenChange={setSheet} side="bottom" title="All versions" description={`${prompt.name} · ${versions.length} versions`} bodyClassName="px-0 py-1">
        <div role="listbox" tabIndex={0} aria-label="All versions" aria-activedescendant={`${rowId(current.version)}-s`} onKeyDown={onList} className={cn("outline-none", focusRing)}>
          {rows("sheet")}
        </div>
      </Sheet>

      <PromoteDialog
        confirm={confirm}
        versions={versions}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          if (!confirm) return;
          const ok = await apply(confirm.label, confirm.version);
          if (ok) setConfirm(null);
          return ok;
        }}
      />
      <NewLabelDialog
        open={newLabel}
        existing={allLabels}
        version={current.version}
        onClose={() => setNewLabel(false)}
        onCreate={(name) => {
          setNewLabel(false);
          void apply(name, current.version);
        }}
      />
    </div>
  );
}

function PromoteDialog({ confirm, versions, onClose, onConfirm }: { confirm: PendingMove | null; versions: PromptVersion[]; onClose: () => void; onConfirm: () => Promise<boolean | undefined> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const target = versions.find((v) => v.version === confirm?.version);
  const fromNo = confirm?.from;
  const from = versions.find((v) => v.version === fromNo);
  const changes = target && from ? changeCount(from, target) : null;
  let body: ReactNode = null;
  if (confirm && target) {
    body = (
      <div className="flex flex-col gap-3 pb-2 text-[13px]">
        <p className="m-0 leading-relaxed">
          {from ? (
            <>
              <strong className="font-medium">{confirm.label}</strong> moves from v{from.version} to v{target.version}. Every request that asks for {confirm.label} gets v{target.version} from now on.
            </>
          ) : (
            <>
              v{target.version} becomes <strong className="font-medium">{confirm.label}</strong>. Every request that asks for {confirm.label} gets it from now on.
            </>
          )}
        </p>
        {changes ? (
          <p className="m-0 text-[12.5px] text-muted-foreground tabular-nums">
            Changes from v{from!.version}: <span className="text-emerald-700 dark:text-emerald-400">+{changes.added}</span> <span className="text-red-700 dark:text-red-400">−{changes.removed}</span> lines
          </p>
        ) : null}
        {from ? (
          <table className="w-full border-separate border-spacing-0 text-[12.5px]">
            <caption className="sr-only">How the two versions compare</caption>
            <thead>
              <tr className="text-left text-muted-foreground">
                <th scope="col" className="border-b py-1.5 pr-2 font-medium">
                  Metric
                </th>
                <th scope="col" className="border-b px-2 py-1.5 text-right font-medium">
                  v{from.version}
                </th>
                <th scope="col" className="border-b px-2 py-1.5 text-right font-medium">
                  v{target.version}
                </th>
                <th scope="col" className="border-b py-1.5 pl-2 text-right font-medium">
                  Change
                </th>
              </tr>
            </thead>
            <tbody>
              {METRICS.map((m) => (
                <tr key={m.key}>
                  <th scope="row" className="border-b py-1.5 pr-2 text-left font-normal">
                    {m.label}
                  </th>
                  <td className="border-b px-2 py-1.5 text-right tabular-nums">{formatMetric(m.key, metricOf(from, m.key))}</td>
                  <td className="border-b px-2 py-1.5 text-right tabular-nums">{formatMetric(m.key, metricOf(target, m.key))}</td>
                  <td className="border-b py-1.5 pl-2 text-right">
                    <Delta k={m.key} from={metricOf(from, m.key)} to={metricOf(target, m.key)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        {error ? (
          <p role="alert" className="m-0 text-[12.5px] text-red-700 dark:text-red-300">
            It did not move. {confirm.label} stays on {from ? `v${from.version}` : "no version"}; try again.
          </p>
        ) : null}
      </div>
    );
  }
  const close = () => {
    if (busy) return;
    setError(false);
    onClose();
  };
  return (
    <Dialog
      open={!!confirm && !!target}
      onOpenChange={(o) => !o && close()}
      size="md"
      sheet
      title={confirm ? `${confirm.label === PRODUCTION && fromNo !== undefined && confirm.version < fromNo ? "Roll back" : "Promote"} v${confirm.version} to ${confirm.label}?` : ""}
      footer={
        <>
          <Button variant="ghost" size="sm" disabled={busy} onClick={close}>
            Cancel
          </Button>
          <Button
            size="sm"
            data-autofocus=""
            loading={busy}
            icon={<Rocket />}
            onClick={async () => {
              setBusy(true);
              setError(false);
              const ok = await onConfirm();
              setBusy(false);
              if (!ok) setError(true);
            }}
          >
            {confirm ? `Move ${confirm.label} to v${confirm.version}` : "Move"}
          </Button>
        </>
      }
    >
      {body}
    </Dialog>
  );
}

function NewLabelDialog({ open, existing, version, onClose, onCreate }: { open: boolean; existing: string[]; version: number; onClose: () => void; onCreate: (name: string) => void }) {
  const uid = useId();
  const [name, setName] = useState("");
  const [tried, setTried] = useState(false);
  const problem = labelProblem(name, existing);
  const submit = () => {
    setTried(true);
    if (!problem) {
      onCreate(name.trim());
      setName("");
      setTried(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setName("");
          setTried(false);
          onClose();
        }
      }}
      size="sm"
      sheet
      title="New label"
      description={`It goes on v${version}. Code can ask for this label instead of a version number.`}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={submit}>
            Add label
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-1.5 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor={`${uid}-n`} className="text-[12.5px] font-medium">
          Name
        </label>
        <Input id={`${uid}-n`} data-autofocus="" value={name} placeholder="canary" invalid={tried && !!problem} aria-describedby={tried && problem ? `${uid}-e` : undefined} onChange={(e) => setName(e.target.value)} />
        {tried && problem ? (
          <p id={`${uid}-e`} className="m-0 text-[12.5px] text-red-700 dark:text-red-300">
            {problem}
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}
