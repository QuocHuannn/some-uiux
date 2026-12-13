"use client";

/**
 * GrowthActivationTemplate: did last month's trials reach first value, on the App Shell. A sidebar grouped into
 * Review, Onboarding and Audience under caps labels, three KPI cards, activations per day as a dot grid with the days
 * since the flow change highlighted, the steps from signup to first value with their drop-off, an AI note that says
 * why the number moved with its sources and follow-up questions, and a cohort heatmap by signup week.
 *
 * Every number, name and answer is in the arrays at the top of the file (ACTIVATED_30, STEPS, COHORT, NAV, GROUPS,
 * NOTES): a fictional product. NOTES holds the scripted answers; wire `onAsk` to your own model instead.
 */
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { AppShell, type AppShellGroup, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { AiAnswer, type AnswerSource } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { FunnelChart } from "@/components/ui/some-uiux/blocks/analytics/funnel-chart";
import { DitherBarChart } from "@/components/ui/some-uiux/dither-bar-chart/dither-bar-chart";
import { DitherHeatmap } from "@/components/ui/some-uiux/dither-heatmap/dither-heatmap";
import { MetricCard } from "@/components/ui/some-uiux/live-metrics/live-metrics";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn } from "@/lib/some-uiux/utils";

const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const G = {
  home: "M2.5 7.5 8 3l5.5 4.5V13H2.5z",
  agent: "M8 1.8 9.4 6.6 14.2 8 9.4 9.4 8 14.2 6.6 9.4 1.8 8 6.6 6.6z",
  goal: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  reports: "M3 13V8M6.3 13V4M9.7 13V6.5M13 13V9.5",
  activity: "M1.75 8h2.5l2-4.5 3.5 9 2-4.5h2.5",
  flows: "M4 2.5v4a2 2 0 0 0 2 2h4M10 6.5l2 2-2 2M4 13.5V11",
  checklist: "M6.5 4h7M6.5 8h7M6.5 12h7M2.5 4l1 1 1.5-2M2.5 8l1 1 1.5-2M2.5 12l1 1 1.5-2",
  tour: "M2.5 3.5h11v8h-11zM5.5 14h5M6.5 7.5l1.5 1.5 2.5-3",
  nudge: "M2.5 3.5h11v7.5H6L3 13.5v-2.5h-.5z",
  users: "M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.75 13.5c.4-2.3 2.1-3.75 4.25-3.75s3.85 1.45 4.25 3.75M10.5 2.75a2.5 2.5 0 0 1 0 4.5M12 9.9c1.2.5 2 1.75 2.25 3.6",
  segments: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  companies: "M2.5 13.5V4l5-2v11.5M7.5 6.5h6v7M4.5 6h1M4.5 8.5h1M4.5 11h1M10 9h1.5M10 11.5h1.5M1.5 13.5h13",
  share: "M8 10V2.5M5 5.25 8 2.25l3 3M3.5 8.5v3.75c0 .7.55 1.25 1.25 1.25h6.5c.7 0 1.25-.55 1.25-1.25V8.5",
  plus: "M8 3v10M3 8h10",
  bell: "M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3",
  up: "M8 12.5v-9M4.5 7 8 3.5 11.5 7",
  down: "M8 3.5v9M4.5 9 8 12.5 11.5 9",
  steps: "M3 3.5h4v3H3zM9 9.5h4v3H9zM5 6.5v3.5a1 1 0 0 0 1 1h3",
  grid: "M2.5 2.5h11v11h-11zM2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11",
  bars: "M3 13V9M6.3 13V5M9.7 13V7.5M13 13V3.5",
} as const;

/* ── Data: a fictional product analytics tool, dated to November 30, 2026. Replace with yours. ── */

const OWNER = { name: "Tessa Valk", email: "tessa@loomwise.example" };

/** People activated per day, Oct 31 to Nov 29. The flow change shipped on Nov 18 (index 18). */
export const ACTIVATED_30: { d: string; n: number }[] = [26, 31, 18, 44, 39, 22, 47, 35, 41, 29, 16, 43, 38, 24, 45, 33, 21, 40, 66, 52, 61, 74, 34, 49, 70, 57, 66, 49, 61, 37].map((n, i) => ({
  d: new Date(Date.UTC(2026, 9, 31 + i)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
  n,
}));
const CHANGE_AT = 18;

export const STEPS = [
  { label: "Signed up", n: 3476 },
  { label: "Verified email", n: 3058 },
  { label: "Connected a data source", n: 1968 },
  { label: "Built a first report", n: 1544 },
  { label: "Shared a report", n: 1307 },
];

/** Share of each signup week (rows) that reached first value by day since signup (columns), in percent. */
export const COHORT_WEEKS = ["Oct 5", "Oct 12", "Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23"];
export const COHORT: (number | null)[][] = COHORT_WEEKS.map((_, w) =>
  Array.from({ length: 14 }, (_, d) => {
    if (w * 7 + d > 7 * 7 + 6) return null;
    const lift = w >= 6 ? 1.5 : 1;
    return Math.round(Math.min(46, (6 + 30 * (1 - Math.exp(-d / 3.2))) * lift * (0.92 + ((w * 3 + d) % 5) / 40)));
  }),
);

export const NAV: SidebarNode[] = [
  { id: "home", label: "Home", href: "#/home", icon: glyph(G.home) },
  { id: "agent", label: "Agent", href: "#/agent", icon: glyph(G.agent) },
];
export const GROUPS: AppShellGroup[] = [
  {
    id: "review",
    label: "Review",
    labelStyle: "caps",
    items: [
      { id: "goals", label: "Goals", href: "#/goals", icon: glyph(G.goal), count: 4 },
      { id: "reports", label: "Reports", href: "#/reports", icon: glyph(G.reports) },
      { id: "activity", label: "User activity", href: "#/activity", icon: glyph(G.activity) },
    ],
  },
  {
    id: "onboarding",
    label: "Onboarding",
    labelStyle: "caps",
    items: [
      { id: "flows", label: "Flows", href: "#/flows", icon: glyph(G.flows), count: 6 },
      { id: "checklists", label: "Checklists", href: "#/checklists", icon: glyph(G.checklist), count: 3 },
      { id: "tours", label: "Product tours", href: "#/tours", icon: glyph(G.tour) },
      { id: "nudges", label: "Nudges", href: "#/nudges", icon: glyph(G.nudge), count: 2 },
    ],
  },
  {
    id: "audience",
    label: "Audience",
    labelStyle: "caps",
    items: [
      { id: "users", label: "Users", href: "#/users", icon: glyph(G.users) },
      { id: "segments", label: "Segments", href: "#/segments", icon: glyph(G.segments), count: 12 },
      { id: "companies", label: "Companies", href: "#/companies", icon: glyph(G.companies) },
    ],
  },
];

const SOURCES: AnswerSource[] = [
  { title: "Onboarding flow v4: the invite step is optional for solo plans", site: "Flows", url: "#/flows", excerpt: "Shipped Nov 18. Solo workspaces land on Connect a data source first." },
  { title: "Cohort report, signup week by day since signup", site: "Reports", url: "#/reports", excerpt: "Day-one activation of the Nov 16 cohort is 1.5 times the October cohorts." },
  { title: "Step drop-off: Connect a data source", site: "User activity", url: "#/activity", excerpt: "1,090 people stopped at the import, most on a spreadsheet upload." },
];

export interface Note {
  question: string;
  text: string;
  suggestions: string[];
}

export const NOTES: Note[] = [
  {
    question: "Why did activation go up this month?",
    text: "Activation rose to **37.6%** from 31.2% because solo workspaces now skip the invite step: since Nov 18 they land on Connect a data source first [1]. Day-one activation for the Nov 16 cohort is 1.5 times the October cohorts [2].\n\n- The largest drop is still Connect a data source: 1,090 people stopped there, most of them on the spreadsheet upload [3].\n- Paid ads signups did not move, so the lift is the flow change, not the traffic mix [2].",
    suggestions: ["Which segment stalls at the import?", "What would reach the 40% goal?"],
  },
  {
    question: "Which segment stalls at the import?",
    text: "Teams of one to three on the free plan: 61% of the people who stop at Connect a data source [3]. They try a spreadsheet first and leave when a column type is wrong; teams that connect a database rarely stop there [1].\n\n- A sample sheet on that step would cover most of them.",
    suggestions: ["What would reach the 40% goal?"],
  },
  {
    question: "What would reach the 40% goal?",
    text: "About 83 more activations a month [2]. Saving a third of the people who stop at the spreadsheet upload would do it: that step loses 1,090 a month today [3].\n\n- A nudge on the upload error is the cheapest try; it can ship this week [1].",
    suggestions: ["Which segment stalls at the import?"],
  },
];

/* ── The page ── */

export interface GrowthActivationTemplateProps {
  /** Answers a follow-up question. Without it the scripted NOTES answer. */
  onAsk?: (question: string, signal: AbortSignal) => Promise<{ text: string; sources?: AnswerSource[]; suggestions?: string[] }>;
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

export function GrowthActivationTemplate({ onAsk, layout = "page", embedded, labelPrefix, className }: GrowthActivationTemplateProps) {
  const [active, setActive] = useState("goals");
  const [note, setNote] = useState<{ question: string; text: string; suggestions: string[]; sources: AnswerSource[]; status: "thinking" | "done" | "stopped" | "error"; reveal: boolean }>({ ...NOTES[0], sources: SOURCES, status: "done", reveal: false });
  const run = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      run.current?.abort();
      clearTimeout(timer.current);
    },
    [],
  );

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  const ask = (question: string) => {
    run.current?.abort();
    clearTimeout(timer.current);
    const ctrl = new AbortController();
    run.current = ctrl;
    setNote((n) => ({ ...n, question, text: "", status: "thinking", reveal: true }));
    if (onAsk) {
      onAsk(question, ctrl.signal).then(
        (a) => !ctrl.signal.aborted && setNote((n) => ({ ...n, text: a.text, sources: a.sources ?? n.sources, suggestions: a.suggestions ?? [], status: "done" })),
        () => !ctrl.signal.aborted && setNote((n) => ({ ...n, status: "error" })),
      );
      return;
    }
    const scripted = NOTES.find((x) => x.question === question) ?? NOTES[0];
    timer.current = setTimeout(() => setNote((n) => ({ ...n, text: scripted.text, suggestions: scripted.suggestions, sources: SOURCES, status: "done" })), 900);
  };

  const signups = STEPS[0].n;
  const activated = STEPS.at(-1)!.n;
  const rate = (activated / signups) * 100;
  const all = [...NAV, ...GROUPS.flatMap((g) => g.items)];

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "loomwise", name: "Loomwise", description: "Growth team" }]}
        workspace="loomwise"
        nav={NAV}
        groups={GROUPS}
        active={active}
        onSelect={(n) => n.href && setActive(n.id)}
        onHome={() => setActive("goals")}
        breadcrumb={[{ label: "Goals", href: "#/goals" }, { label: active === "goals" ? "Trial activation" : (all.find((n) => n.id === active)?.label ?? "") }]}
        search={{ onOpen: () => {} }}
        notifications={
          <button type="button" aria-label="Notifications, 1 unread" className="relative grid size-8 place-items-center rounded-[9px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            {glyph(G.bell, "size-4")}
            <span aria-hidden="true" className="absolute top-1 right-1.5 size-2 rounded-full bg-foreground ring-2 ring-background" />
          </button>
        }
        user={<UserMenu user={OWNER} items={[{ id: "profile", label: "Profile" }, { id: "team", label: "Team" }]} onSignOut={() => {}} sheet="never" compact />}
      >
        <div className="flex w-full flex-col gap-6 px-4 pt-6 pb-12 sm:px-6">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex items-center gap-2.5">
                <h1 className="text-[20px] leading-6 font-semibold tracking-[-0.01em]">Trial activation</h1>
                <Badge tone="success" dot shape="pill" size="sm">
                  On track
                </Badge>
              </div>
              <p className="max-w-[460px] text-[14px] leading-[22px] text-muted-foreground">From signup to the first shared report, for trials that started in the last 30 days.</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="secondary" size="sm" icon={glyph(G.share)}>
                Share
              </Button>
              <Button variant="primary" size="sm" icon={glyph(G.plus)}>
                New nudge
              </Button>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <MetricCard quiet icon={glyph(G.users, "text-blue-500")} title="Activated">
              <p className="mt-3 flex items-center gap-2.5">
                <span className="text-[30px] leading-9 tracking-[-0.015em] tabular-nums">{activated.toLocaleString("en-US")}</span>
                <Badge tone="success" shape="pill" icon={glyph(G.up)}>
                  +13.9%
                </Badge>
              </p>
              <p className="text-[13.5px] text-muted-foreground">Users activated in the last 30 days.</p>
            </MetricCard>
            <MetricCard quiet icon={glyph(G.goal, "text-blue-500")} title="Activation rate">
              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-[30px] leading-9 tracking-[-0.015em] tabular-nums">{rate.toFixed(1)}%</span>
                <span className="text-[13px] text-muted-foreground">goal 40%</span>
              </p>
              <p className="text-[13.5px] text-muted-foreground">Of {signups.toLocaleString("en-US")} trial signups. Was 31.2% in October.</p>
            </MetricCard>
            <MetricCard quiet icon={glyph(G.activity, "text-blue-500")} title="Time to first value">
              <p className="mt-3 flex items-center gap-2.5">
                <span className="text-[30px] leading-9 tracking-[-0.015em] tabular-nums">1 d 7 h</span>
                <Badge tone="success" shape="pill" icon={glyph(G.down)}>
                  -18.4%
                </Badge>
              </p>
              <p className="text-[13.5px] text-muted-foreground">Median, signup to first shared report.</p>
            </MetricCard>
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-3">
              <MetricCard title="Activations per day" icon={glyph(G.bars, "text-blue-500")} quiet>
                <ul className="mt-3 flex gap-4 text-[12.5px] text-muted-foreground">
                  <li className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="size-2 rounded-[2px] bg-blue-500" />
                    Since flow v4, {ACTIVATED_30[CHANGE_AT].d}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="size-2 rounded-[2px] bg-foreground/35" />
                    Before
                  </li>
                </ul>
                <DitherBarChart
                  data={ACTIVATED_30}
                  x="d"
                  series={[{ key: "n", label: "Activated", color: "var(--color-blue-500)" }]}
                  fill="dots"
                  dot="rounded"
                  dotSize={4}
                  dotGap={2}
                  highlight={[CHANGE_AT, ACTIVATED_30.length - 1]}
                  dim={0.4}
                  height={200}
                  label={`People activated per day, last 30 days, the days since flow v4 (${ACTIVATED_30[CHANGE_AT].d}) highlighted`}
                  className="mt-3"
                />
              </MetricCard>
              <MetricCard title="Signup to first value" icon={glyph(G.steps, "text-blue-500")} quiet>
                <FunnelChart steps={STEPS} unit="people" className="mt-3" />
              </MetricCard>
            </div>
            <MetricCard title="Why it moved" icon={glyph(G.agent, "text-blue-500")} quiet>
              <AiAnswer
                question={note.question}
                text={note.text}
                sources={note.sources}
                status={note.status}
                reveal={note.reveal}
                suggestions={note.status === "done" ? note.suggestions : []}
                onSuggestion={ask}
                onRegenerate={() => ask(note.question)}
                onStop={() => {
                  run.current?.abort();
                  clearTimeout(timer.current);
                  setNote((n) => ({ ...n, status: "stopped" }));
                }}
                sourceTarget="_self"
                card={false}
                className="mt-3"
              />
            </MetricCard>
          </div>

          <MetricCard title="Activation by signup week" icon={glyph(G.grid, "text-blue-500")} quiet>
            <p className="mt-2 text-[13px] text-muted-foreground">Share of each week&apos;s signups that reached first value, by day since signup.</p>
            <div className="mt-4 overflow-x-auto">
              <DitherHeatmap
                rows={COHORT_WEEKS}
                columns={Array.from({ length: 14 }, (_, d) => `Day ${d}`)}
                values={COHORT}
                min={0}
                max={46}
                color="var(--color-blue-500)"
                format={(n) => `${n}%`}
                columnLabelEvery={2}
                label="Activation by signup week and day since signup"
                className="min-w-[560px]"
              />
            </div>
          </MetricCard>
        </div>
      </AppShell>
    </div>
  );
}

export default GrowthActivationTemplate;
