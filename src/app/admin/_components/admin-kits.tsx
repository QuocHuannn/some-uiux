"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { SparkChart } from "@/components/ui/some-uiux/spark-chart/spark-chart";
import { KIT_STATES } from "@/content/kits.generated";
import type { HitSource } from "@/lib/hits";
import { kitItem } from "@/lib/kit-paths";
import { REPO_URL } from "@/lib/site";
import { BarList, formatDay, LoadError, LoadingBlocks, Nothing, Panel, RangeControl, Stat, whole } from "./shared";
import { itemHref, numberFmt, percentFmt, type KitsReport, type KitUsage, type Range } from "./types";
import { useAdminData } from "./use-admin-data";

const FROM: Record<HitSource, string> = {
  home: "The home page",
  start: "The list of kits",
  kit: "A kit's page",
  news: "What's new",
  templates: "Templates",
  docs: "An item's page",
  other: "Another page here",
  direct: "Typed or opened directly",
  outside: "Another site",
};
const FILES: Record<string, string> = { install: "Install command", items: "Install command, items only", prompt: "Agent prompt", page: "Kit as Markdown", list: "List of all kits" };

const sum = (counts: Record<string, number>, keep: (name: string) => boolean = () => true) => Object.entries(counts).reduce((n, [name, count]) => (keep(name) ? n + count : n), 0);
const rate = (part: number, of: number) => (of > 0 ? part / of : null);
/** "kit-night-glow" → "Night Glow". */
const titleOf = (id: string) => id.replace(/^kit-/, "").replaceAll("-", " ").replace(/\b[a-z]/g, (c) => c.toUpperCase());
const byCount = (counts: Record<string, number>, names: Record<string, string>) =>
  Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ key, label: names[key] ?? key, value }));
/** Fetches by the shadcn CLI, scripts and agents: a kit being used, not looked at. */
const isUse = (name: string) => /:(tool|agent)$/.test(name);
const installs = (k: KitUsage) => sum(k.fetches, (f) => isUse(f) && /^(install|items):/.test(f));

/** Fewer cases than this say nothing about a rate. */
const ENOUGH = 20;
/** A target from the 30-day plan: met or not, once the rate is taken over enough cases. */
function Goal({ value, goal, of, children }: { value: number | null; goal: number; of: number; children: ReactNode }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {value !== null && of >= ENOUGH && (
        <Badge size="sm" tone={value >= goal ? "success" : "neutral"}>
          {value >= goal ? "Goal met" : "Below goal"}
        </Badge>
      )}
      <span>{children}</span>
    </span>
  );
}

/** How the style kits are used: visits, copies, installs and sign-ups, against the goals set for the first 30 days. */
export function AdminKits({ range, onRangeChange }: { range: Range; onRangeChange: (range: Range) => void }) {
  const { data, error, reload } = useAdminData<KitsReport>(`/kits?days=${range}`);
  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-[15px] font-medium">Style kits, last {range} days</h2>
      <RangeControl value={range} onChange={onRangeChange} />
    </div>
  );
  if (error)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <LoadError what="the kits" error={error} retry={reload} />
      </div>
    );
  if (!data)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <LoadingBlocks label="Loading the kits" cards={4} />
      </div>
    );
  if (!data.since)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <Nothing>Nothing counted yet. The first visit to a kit or an item starts the count.</Nothing>
      </div>
    );

  const { days, start, compare, signUps } = data;
  const seen = new Map(data.kits.map((k) => [k.id, k]));
  const none: Omit<KitUsage, "id"> = { views: 0, from: {}, prompts: 0, commands: 0, people: 0, stopped: 0, fetches: {}, shares: 0, reports: 0, perDay: new Array<number>(days).fill(0) };
  // Every kit has a row, also one nobody opened; a kit since taken down keeps the counts it had.
  const ids = new Set([...Object.keys(KIT_STATES).map(kitItem), ...seen.keys()]);
  ids.delete("kits");
  const rows = [...ids].map((id): KitUsage => seen.get(id) ?? { id, ...none });
  const choose = seen.get("kits");

  const picked = rate(start.picks, start.views);
  const kitRate = rate(compare.kits.taken, compare.kits.views);
  const itemRate = rate(compare.items.taken, compare.items.views);
  const times = kitRate !== null && itemRate ? kitRate / itemRate : null;
  const fromKits = (signUps.from.kit ?? 0) + (signUps.from.start ?? 0);
  const signUpShare = rate(fromKits, signUps.total);
  const commands = rows.reduce((n, k) => n + k.commands, 0);
  const ran = rows.reduce((n, k) => n + installs(k), 0);
  const runRate = rate(ran, commands);

  const from: Record<string, number> = {};
  const files: Record<string, number> = {};
  for (const k of data.kits) {
    for (const [name, n] of Object.entries(k.from)) from[name] = (from[name] ?? 0) + n;
    for (const [name, n] of Object.entries(k.fetches)) if (isUse(name)) files[name.split(":")[0]] = (files[name.split(":")[0]] ?? 0) + n;
  }
  const last = Date.parse(data.until);
  const perDay = Array.from({ length: days }, (_, i) => ({
    day: new Date(last - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10),
    kits: rows.reduce((n, k) => n + k.perDay[i], 0),
    start: start.perDay[i],
  }));
  const percent = (value: number | null) => (value === null ? "–" : percentFmt.format(value));

  const columns: DataColumn<KitUsage>[] = [
    {
      id: "kit",
      header: "Kit",
      accessor: (k) => titleOf(k.id),
      sortable: true,
      hideable: false,
      cell: (k) => (
        <a href={itemHref(k.id)} className="font-medium hover:underline">
          {titleOf(k.id)}
        </a>
      ),
    },
    { id: "views", header: "Visits", accessor: (k) => k.views, sortable: true, align: "end", searchable: false },
    { id: "prompts", header: "Prompts", label: "Prompts copied", accessor: (k) => k.prompts, sortable: true, align: "end", searchable: false },
    { id: "commands", header: "Commands", label: "Commands copied", accessor: (k) => k.commands, sortable: true, align: "end", searchable: false },
    { id: "people", header: "People", label: "People with an account who copied", accessor: (k) => k.people, sortable: true, align: "end", searchable: false },
    { id: "stopped", header: "At sign-in", label: "Copies that stopped at the sign-in", accessor: (k) => k.stopped, sortable: true, align: "end", searchable: false },
    { id: "installs", header: "Installs", label: "Install files fetched by a tool or an agent", accessor: installs, sortable: true, align: "end", searchable: false },
    { id: "shares", header: "Shared", accessor: (k) => k.shares, sortable: true, align: "end", searchable: false },
    { id: "reports", header: "Looks off", label: "Looks-off clicks", accessor: (k) => k.reports, sortable: true, align: "end", searchable: false },
    {
      id: "trend",
      header: "Visits per day",
      searchable: false,
      width: 140,
      cell: (k) =>
        k.views > 0 && (
          <SparkChart
            type="bar"
            data={k.perDay.map((count, i) => ({ day: String(i), count }))}
            x="day"
            series={[{ key: "count", label: "Visits" }]}
            label={`Visits to ${titleOf(k.id)} per day, last ${days} days`}
            formatX={(x) => (Number(x) === days - 1 ? "Today" : `${days - 1 - Number(x)} days ago`)}
            height={28}
            className="w-[120px]"
          />
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      {header}
      <p className="text-[13px] text-muted-foreground">
        Counted since {formatDay(data.since)}, without cookies or names. Not counted: admins, crawlers, and browsers that ask not to be tracked. Days are in UTC.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Open a kit from the list"
          value={percent(picked)}
          note={
            <Goal value={picked} goal={0.4} of={start.views}>
              {numberFmt.format(start.picks)} of {numberFmt.format(start.views)} visits. Goal: 40%
            </Goal>
          }
        />
        <Stat
          label="Kits copied, against single items"
          value={times === null ? "–" : `${times.toFixed(1)}×`}
          note={
            <Goal value={times} goal={1.5} of={Math.min(compare.kits.views, compare.items.views)}>
              {percent(kitRate)} of kit visits, {percent(itemRate)} of item visits. Goal: 1.5×
            </Goal>
          }
        />
        <Stat
          label="New accounts made on kit pages"
          value={percent(signUpShare)}
          note={
            <Goal value={signUpShare} goal={0.2} of={signUps.total}>
              {numberFmt.format(fromKits)} of {numberFmt.format(signUps.total)}. Goal: 20%
            </Goal>
          }
        />
        <Stat
          label="Installs per command copied"
          value={runRate === null ? "–" : runRate.toFixed(1)}
          note={
            <Goal value={runRate} goal={0.5} of={commands}>
              {numberFmt.format(ran)} installs, {numberFmt.format(commands)} commands. Goal: 0.5
            </Goal>
          }
        />
      </div>
      <Panel title="Visits per day">
        <Chart
          type="bar"
          data={perDay}
          x="day"
          series={[
            { key: "kits", label: "Kit pages", color: "var(--su-accent, #7c6cff)" },
            { key: "start", label: "List of kits" },
          ]}
          label={`Visits to kit pages and to the list of kits per day, last ${days} days`}
          height={220}
          formatX={formatDay}
          format={whole}
        />
      </Panel>
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(k) => k.id}
        title="Kits"
        titleAs="h2"
        noun={["kit", "kits"]}
        defaultSort={[{ id: "views", desc: true }]}
        pageSize={25}
        empty={<p className="py-10 text-center text-muted-foreground">No kits match.</p>}
      />
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="What led to a kit's page">{sum(from) > 0 ? <BarList label="Visits to kit pages by the page before" rows={byCount(from, FROM)} /> : <Nothing>No visits to a kit in this range.</Nothing>}</Panel>
        <Panel title="Files fetched by tools and agents">{sum(files) > 0 ? <BarList label="Kit files fetched by tools and agents" rows={byCount(files, FILES)} /> : <Nothing>No kit file was fetched in this range.</Nothing>}</Panel>
        <Panel title="New accounts, by the page they were made on">{sum(signUps.from) > 0 ? <BarList label="New accounts by page" rows={byCount(signUps.from, { ...FROM, outside: "Elsewhere", direct: "Elsewhere" })} /> : <Nothing>No new account was counted in this range.</Nothing>}</Panel>
        <Panel title="Asked for">
          {data.votes.length > 0 ? (
            <BarList
              label="What visitors asked for"
              rows={data.votes.map(({ what, n }) => {
                const [id, part] = what.split(":");
                return { key: what, value: n, label: id.startsWith("type-") ? `A kit for: ${id.slice(5).replaceAll("-", " ")}` : `${titleOf(id)}: ${part.replaceAll("-", " ")}` };
              })}
            />
          ) : (
            <Nothing>Nobody has pressed &ldquo;I need this&rdquo; yet.</Nothing>
          )}
        </Panel>
      </div>
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        A visit, and a prompt or command copied without an account, count once per browser tab. &ldquo;Copied&rdquo; includes them and the copies that stopped at the sign-in.
        {choose ? ` The prompt that lets the agent choose a kit was copied ${numberFmt.format(choose.prompts)} times and stopped at the sign-in ${numberFmt.format(choose.stopped)} times.` : ""} Reports are kept{" "}
        <a href={`${REPO_URL}/issues?q=label%3Akit-report`} className="font-medium text-foreground underline underline-offset-4 hover:no-underline">
          on GitHub
        </a>
        .
      </p>
    </div>
  );
}
