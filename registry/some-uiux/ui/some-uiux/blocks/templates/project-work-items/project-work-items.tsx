"use client";
/** @registry name="template-project-work-items" type="block" title="Project work items" description="A project page for a team of people and agents: the work items on a Gantt timeline grouped by phase, with details in a row under the item, plus Table, List and Calendar views. When an item runs late the Planner proposes new dates for it and what waits on it; the old bars stay as ghosts and nothing moves until you approve." */

/**
 * ProjectWorkItemsTemplate: one project's work items in four views on the App Shell. The data is in
 * project-work-items-data.tsx; replace it with yours.
 *
 * The window scrolls and the sidebar and topbar stick (layout "page"). Put it in a box with layout="fill".
 * On a phone (under 768px) it opens on the list, the timeline gets a sticky id column and an item or the plan
 * opens in a bottom sheet.
 */
import { useEffect, useMemo, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { GanttTimeline } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline";
import { applyChanges, fromDay, toDay } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline-utils";
import { AGENTS, GROUPS, ITEMS, PEOPLE, PLAN, PROJECT, RANGE, TODAY, type Group, type WorkItem } from "./project-work-items-data";
import { glyph, ItemCard, ItemFacts, ItemSide, SubtaskList, WhoAvatar } from "./project-work-items-parts";
import { formatDay, lateOf, planFor, planOutcome, planReason, resolveOwner, toGantt, type Screen, type Shift, type View } from "./project-work-items-utils";
import { CalendarView, ListView, TableView } from "./project-work-items-views";

export interface ProjectWorkItemsTemplateProps {
  /** "page": the window scrolls. "fill": the app fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** What it opens on. "proposal" is the timeline with the Planner's plan open. A phone opens on the list. Default "timeline". */
  defaultScreen?: Screen;
  /** For an app shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the navigation labels so several apps on a page stay unique. */
  labelPrefix?: string;
  className?: string;
}

const COMPACT = "(max-width: 767.98px)";
const subscribeCompact = (cb: () => void) => {
  const mq = window.matchMedia(COMPACT);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** True below 768px, the width the App Shell turns its sidebar into a sheet. False on the server. */
function useCompact() {
  return useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT).matches, () => false);
}

const NAV: SidebarNode[] = [
  { id: "home", label: "Home", href: "#/home", icon: glyph("M2.75 7L8 2.75 13.25 7v6.25H2.75z") },
  { id: "mine", label: "My work", href: "#/mine", icon: glyph("M3 3h10v10H3zM5.75 8l1.5 1.5 3-3") },
  { id: "inbox", label: "Inbox", href: "#/inbox", icon: glyph("M2.75 9.5l1.5-6h7.5l1.5 6v3.75H2.75zM2.75 9.5h3l.75 1.5h3l.75-1.5h3"), count: 3 },
  {
    id: "agents",
    label: "Agents",
    href: "#/agents",
    icon: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.75" y="5" width="10.5" height="7.5" rx="2" />
        <path d="M8 5V3M6 8.75v.5M10 8.75v.5" />
      </svg>
    ),
    mark: <span aria-label="1 running" className="size-1.5 rounded-full bg-sky-500" />,
  },
  { id: "docs", label: "Docs", href: "#/docs", icon: glyph("M4 2.75h5.5l2.5 2.5v8H4zM9.5 2.75v2.5H12M6 8.5h4M6 10.75h4") },
];

function ProjectMark({ color, path, size, radius }: { color: string; path: string; size: number; radius: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex flex-none items-center justify-center text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)]"
      style={{ width: size, height: size, borderRadius: radius, background: `linear-gradient(160deg, color-mix(in srgb, ${color} 82%, white 18%), ${color})` }}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ width: size * 0.6, height: size * 0.6 }}>
        <path d={path} fill={path.startsWith("M8 2.75l1.4") ? "currentColor" : "none"} stroke={path.startsWith("M8 2.75l1.4") ? "none" : "currentColor"} />
      </svg>
    </span>
  );
}

const SPARK = "M8 2.75l1.4 3.85L13.25 8l-3.85 1.4L8 13.25 6.6 9.4 2.75 8l3.85-1.4z";
const PROJECTS = [
  { id: "p-launch", label: PROJECT.short, color: "#4f46e5", path: SPARK },
  { id: "p-mobile", label: "Mobile app", color: "#0d9488", path: "M5.25 2.75h5.5v10.5h-5.5zM7.25 11h1.5" },
  { id: "p-help", label: "Help center", color: "#d97706", path: "M8 3.25a4.75 4.75 0 1 0 0 9.5 4.75 4.75 0 0 0 0-9.5zM8 6.25a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5z" },
];

const VIEW_ICONS: Record<View, ReactNode> = {
  timeline: glyph("M3 4.5h6M5 8h7M3 11.5h5"),
  table: glyph("M2.75 3.25h10.5v9.5H2.75zM2.75 6.5h10.5M6.5 6.5v6.25"),
  list: glyph("M5.5 4.5h7.5M5.5 8h7.5M5.5 11.5h7.5M3 4.5h.01M3 8h.01M3 11.5h.01"),
  calendar: glyph("M2.75 4h10.5v9.25H2.75zM2.75 7h10.5M5.5 2.5v2.5M10.5 2.5v2.5"),
};
const VIEW_LABEL: Record<View, string> = { timeline: "Timeline", table: "Table", list: "List", calendar: "Calendar" };
const DESKTOP_VIEWS: View[] = ["timeline", "table", "list", "calendar"];
const COMPACT_VIEWS: View[] = ["list", "timeline", "table", "calendar"];

const ACTORS: Actor[] = AGENTS.map((a) => ({ id: a.id, type: "agent", label: `${a.name} · ${a.role}`, model: a.model }));

/** The body of the Planner's request: why, what moves, and what holds. */
function PlanDetail({ items, shifts }: { items: WorkItem[]; shifts: Shift[] }) {
  return (
    <div className="mx-4 mb-3 flex flex-col gap-3">
      <p className="text-[13px] leading-5 text-muted-foreground">{planReason(items, shifts, TODAY)}</p>
      <ul className="flex flex-col rounded-xl bg-foreground/[0.03] px-3 py-1.5 ring-1 ring-foreground/8">
        {shifts.map((s) => (
          <li key={s.id} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-3 py-1.5 text-[13px] sm:grid-cols-[56px_minmax(0,1fr)_auto_auto_auto]">
            <span className="font-mono text-[11px] text-muted-foreground">{s.id}</span>
            <span className="truncate">{s.title}</span>
            <span className="text-muted-foreground line-through decoration-foreground/40 max-sm:hidden">
              {formatDay(s.from.start)} to {formatDay(s.from.end)}
            </span>
            <span className="flex items-center gap-2 max-sm:col-start-2 max-sm:row-start-2 max-sm:text-[12px]">
              <span aria-hidden="true" className="text-muted-foreground">
                →
              </span>
              <span className="sr-only">moves to</span>
              {formatDay(s.to.start)} to {formatDay(s.to.end)}
            </span>
            <span className="rounded-md bg-foreground/8 px-1.5 py-0.5 text-center text-[11px] font-medium tabular-nums max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1">+{s.days}d</span>
          </li>
        ))}
      </ul>
      <p className="flex items-center gap-1.5 text-[13px] text-foreground">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 text-emerald-600 dark:text-emerald-400">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {planOutcome(items, shifts)}
      </p>
    </div>
  );
}

/** The Planner's request as an Approval Prompt: Deny or Approve. */
function PlanPrompt({ items, shifts, onDecision }: { items: WorkItem[]; shifts: Shift[]; onDecision: (d: ApprovalDecision) => void }) {
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setAt(Date.now());
  }, []);
  if (at === null) return <div className="h-[330px]" />;
  const approvals: Approval[] = [{ id: PLAN.id, actor: PLAN.agent, title: `Reschedule ${shifts.length} work items`, requestedAt: at }];
  return <ApprovalPrompt approvals={approvals} actors={ACTORS} history={0} live={false} onDecision={(_, d) => onDecision(d)} renderDetail={() => <PlanDetail items={items} shifts={shifts} />} />;
}

function Header({ count, late, name }: { count: number; late: number; name: string }) {
  const agents = AGENTS.slice(0, 2);
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="max-sm:hidden">
          <ProjectMark color="#4f46e5" path={SPARK} size={44} radius={12} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="sm:hidden">
              <ProjectMark color="#4f46e5" path={SPARK} size={28} radius={8} />
            </span>
            <h1 className="truncate text-[20px] leading-7 font-semibold tracking-[-0.01em] sm:text-[22px]">{name}</h1>
            {late > 0 && (
              <Badge size="sm" tone="warning" dot className="flex-none">
                {late} late
              </Badge>
            )}
          </div>
          <p className="text-[13px] text-muted-foreground">
            {count} work items · {formatDay(PROJECT.start)} to {formatDay(PROJECT.end)}, 2027 · {PEOPLE.length} people, {AGENTS.length} agents
          </p>
        </div>
      </div>
      <div className="flex items-center max-sm:hidden" role="img" aria-label={`${PEOPLE.length} people and ${AGENTS.length} agents`}>
        {PEOPLE.map((p) => (
          <span key={p.id} title={p.name} className="-ml-1.5 flex rounded-full ring-2 ring-background first:ml-0">
            <WhoAvatar who={resolveOwner({ person: p.id })} size={28} ring="" />
          </span>
        ))}
        {agents.map((a) => (
          <span key={a.id} title={`${a.name} · ${a.role}`} className="-ml-1.5 flex rounded-full ring-2 ring-background">
            <WhoAvatar who={resolveOwner({ agent: a.id })} size={28} ring="" />
          </span>
        ))}
        <span className="ml-1 text-[12px] text-muted-foreground tabular-nums">+{AGENTS.length - agents.length}</span>
      </div>
    </header>
  );
}

function PlanBanner({ shifts, onReview }: { shifts: Shift[]; onReview: () => void }) {
  const planner = AGENTS.find((a) => a.id === PLAN.agent)!;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 lg:max-w-xl">
      <WhoAvatar who={resolveOwner({ agent: planner.id })} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] leading-5 font-medium">
          <span className="max-sm:hidden">
            {planner.name} · {planner.role} has a{" "}
          </span>
          <span className="sm:hidden">{planner.name} has a </span>new plan for {PLAN.item}
        </p>
        <p className="truncate text-[12px] leading-4 text-muted-foreground">
          {shifts.length} items move {PLAN.extend} days<span className="max-sm:hidden">, the launch holds</span>
        </p>
      </div>
      <Button variant="secondary" size="sm" onClick={onReview}>
        Review
      </Button>
    </div>
  );
}

const Legend = () => (
  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground max-md:hidden">
    <span className="font-medium text-foreground">Keyboard</span>
    {(
      [
        [["←", "→"], "Move a day"],
        [["Shift", "←"], "Shorten"],
        [["Shift", "→"], "Extend"],
        [["Enter"], "Details"],
        [["D"], "Link a dependency"],
        [["Esc"], "Cancel"],
      ] as [string[], string][]
    ).map(([keys, label]) => (
      <span key={label} className="flex items-center gap-1.5">
        {keys.map((k) => (
          <Kbd key={k} size="sm">
            {k}
          </Kbd>
        ))}
        {label}
      </span>
    ))}
  </div>
);

interface AddForm {
  title: string;
  group: string;
  start: string;
  end: string;
}

function AddDialog({ open, groups, onClose, onAdd }: { open: boolean; groups: Group[]; onClose: () => void; onAdd: (f: AddForm) => void }) {
  const [form, setForm] = useState<AddForm>({ title: "", group: groups[0]?.id ?? "", start: TODAY, end: fromDay(toDay(TODAY) + 3) });
  const valid = form.title.trim() !== "" && form.start !== "" && form.end >= form.start;
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Add work item"
      description="It joins the plan as a planned item with no owner."
      sheet
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!valid}
            onClick={() => {
              onAdd({ ...form, title: form.title.trim() });
              setForm((f) => ({ ...f, title: "" }));
            }}
          >
            Add
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 py-1">
        <label className="flex flex-col gap-1 text-[12.5px] text-muted-foreground">
          Title
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What needs doing" />
        </label>
        <div className="flex flex-col gap-1 text-[12.5px] text-muted-foreground">
          Phase
          <SegmentedControl aria-label="Phase" size="sm" value={form.group} onValueChange={(group) => setForm({ ...form, group })} options={groups.map((g) => ({ value: g.id, label: g.title }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-[12.5px] text-muted-foreground">
            Starts
            <Input type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value, end: e.target.value > form.end ? e.target.value : form.end })} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-muted-foreground">
            Ends
            <Input type="date" value={form.end} min={form.start} onChange={(e) => setForm({ ...form, end: e.target.value })} />
          </label>
        </div>
      </div>
    </Dialog>
  );
}

type SheetState = { kind: "item"; id: string } | { kind: "plan" } | null;

export function ProjectWorkItemsTemplate({ layout = "page", defaultScreen = "timeline", embedded, labelPrefix, className }: ProjectWorkItemsTemplateProps) {
  const compact = useCompact();
  const [items, setItems] = useState<WorkItem[]>(ITEMS);
  const [choice, setChoice] = useState<View | null>(null);
  const [selected, setSelected] = useState<string | null>(defaultScreen === "proposal" ? PLAN.item : "LRK-084");
  const [planOpen, setPlanOpen] = useState(defaultScreen === "proposal");
  const [decided, setDecided] = useState<ApprovalDecision | null>(null);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [adding, setAdding] = useState(false);
  const [live, setLive] = useState("");

  const base: View = defaultScreen === "proposal" ? "timeline" : defaultScreen;
  const view: View = choice ?? (compact && base === "timeline" ? "list" : base);
  const plan = useMemo(() => planFor(items, TODAY), [items]);
  const late = items.filter((i) => lateOf(i, TODAY) > 0).length;
  const showPlan = planOpen && view === "timeline" && !compact && decided === null;
  const open = (id: string) => (compact || view !== "timeline" ? setSheet({ kind: "item", id }) : setSelected(id));
  const groupsOf = GROUPS;

  const review = () => {
    if (compact) return setSheet({ kind: "plan" });
    setChoice("timeline");
    setSelected(PLAN.item);
    setPlanOpen(true);
  };
  const decide = (d: ApprovalDecision) => {
    if (d === "approved") {
      setItems((prev) => {
        const next = applyChanges(toGantt(prev, TODAY), plan.changes);
        return prev.map((i) => {
          const c = next.find((n) => n.id === i.id);
          return c ? { ...i, start: c.start, end: c.end } : i;
        });
      });
      setLive(`Approved. ${plan.shifts.length} items moved by +${PLAN.extend}d.`);
    } else setLive("Denied. Nothing moved.");
    setDecided(d === "approved" ? "approved" : "denied");
    setPlanOpen(false);
    setSelected("LRK-084");
    setSheet(null);
  };
  const toggleSubtask = (itemId: string, subId: string, done: boolean) =>
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, subtasks: i.subtasks?.map((s) => (s.id === subId ? { ...s, done } : s)) } : i)));

  const addItem = (f: { title: string; group: string; start: string; end: string }) => {
    const n = Math.max(...items.map((i) => Number(i.id.slice(4)))) + 1;
    setItems((prev) => [...prev, { id: `LRK-${String(n).padStart(3, "0")}`, title: f.title, emoji: "📌", group: f.group, start: f.start, end: f.end, status: "planned" }]);
    setAdding(false);
    setLive(`${f.title} added.`);
  };

  const sheetItem = sheet?.kind === "item" ? items.find((i) => i.id === sheet.id) : undefined;
  const selectedItem = selected ? items.find((i) => i.id === selected) : undefined;
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href]")) e.preventDefault();
  };
  const named = (s: string) => (labelPrefix ? `${labelPrefix} ${s}` : s);
  const pending = decided !== "approved";

  const expanded = showPlan
    ? {
        id: PLAN.item,
        list: (
          <div className="px-4 py-3">
            <div className="pl-7 text-[12px] leading-5">
              <p className="font-medium text-foreground">Proposal for {PLAN.item}</p>
              <p className="text-muted-foreground">{plan.shifts.length} items move, launch date holds. Nothing changes until you approve.</p>
            </div>
          </div>
        ),
        content: (
          <div className="py-2 pr-4" style={{ paddingLeft: 104 }}>
            <div className="w-[min(640px,100%)]">
              <PlanPrompt items={items} shifts={plan.shifts} onDecision={decide} />
            </div>
          </div>
        ),
      }
    : selectedItem && !compact
      ? {
          id: selectedItem.id,
          list: <ItemSide item={selectedItem} items={items} onToggle={(s, d) => toggleSubtask(selectedItem.id, s, d)} />,
          content: (
            <div className="py-2 pr-4" style={{ paddingLeft: 104 }}>
              <ItemCard item={selectedItem} items={items} today={TODAY} onClose={() => setSelected(null)} onMore={() => setSheet({ kind: "item", id: selectedItem.id })} />
            </div>
          ),
        }
      : undefined;

  const timeline = (
    <GanttTimeline
      items={toGantt(items, TODAY)}
      range={RANGE}
      today={TODAY}
      groups={groupsOf.map((g) => ({ id: g.id, title: g.title, icon: g.emoji }))}
      aria-label={`${PROJECT.short} timeline`}
      compact={compact}
      listWidth={compact ? 128 : 332}
      dayWidth={compact ? 30 : "fit"}
      minDayWidth={14}
      scrollTo={compact ? fromDay(toDay(TODAY) - 5) : undefined}
      selected={compact ? null : showPlan ? PLAN.item : selected}
      onSelect={(id) => {
        if (compact) return id ? setSheet({ kind: "item", id }) : undefined;
        if (showPlan && id !== PLAN.item) setPlanOpen(false);
        setSelected(id);
      }}
      onOpen={(g) => (compact ? setSheet({ kind: "item", id: g.id }) : setSelected(g.id))}
      onEscape={() => setSelected(null)}
      expanded={expanded}
      proposal={showPlan ? plan.changes : undefined}
      onItemChange={(next) => setItems((prev) => prev.map((i) => (i.id === next.id ? { ...i, start: next.start, end: next.end } : i)))}
      onLinkCreate={(from, to) => setItems((prev) => prev.map((i) => (i.id === to && !i.after?.includes(from) ? { ...i, after: [...(i.after ?? []), from] } : i)))}
    />
  );

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "larkfield", name: PROJECT.workspace, description: `${PEOPLE.length} people, ${AGENTS.length} agents`, icon: <span className="flex size-full items-center justify-center rounded-md bg-foreground text-background">{glyph("M4.5 3.5v9h7", "size-4")}</span> }]}
        workspace="larkfield"
        nav={NAV}
        groups={[
          {
            id: "projects",
            label: "Projects",
            collapsible: false,
            items: PROJECTS.map((p) => ({ id: p.id, label: p.label, href: `#/projects/${p.id.slice(2)}`, icon: <ProjectMark color={p.color} path={p.path} size={16} radius={4} /> })),
          },
        ]}
        active="p-launch"
        sidebarFooter={
          <div className="flex flex-col gap-1">
            <p className="px-2 pb-1 text-[12px] text-muted-foreground">Agents on this project</p>
            {AGENTS.map((a) => (
              <div key={a.id} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
                <WhoAvatar who={resolveOwner({ agent: a.id })} size={28} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[13px] leading-5">
                    {a.name}
                    <span className="text-muted-foreground"> · {a.role}</span>
                  </span>
                  <span className={cn("flex items-center gap-1 text-[12px] leading-4", a.state === "running" ? "text-sky-700 dark:text-sky-300" : "text-muted-foreground")}>
                    {a.state === "running" && <span aria-hidden="true" className="size-1.5 rounded-full bg-sky-500" />}
                    {a.activity}
                  </span>
                </span>
              </div>
            ))}
          </div>
        }
        breadcrumb={[{ label: "Projects", onClick: () => setChoice("list") }, { label: PROJECT.short }]}
        search={{ onOpen: () => setChoice("table") }}
        actions={
          <Button size="sm" icon={glyph("M8 3.5v9M3.5 8h9")} onClick={() => setAdding(true)}>
            Add work item
          </Button>
        }
      >
        <div className="flex w-full min-w-0 flex-col gap-4 px-4 pt-4 pb-10 sm:px-6 lg:px-7">
          <Header count={items.length} late={late} name={PROJECT.name} />
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
              role="tablist"
              size="sm"
              aria-label={named("Views")}
              className="max-sm:w-full"
              value={view}
              onValueChange={(v) => setChoice(v as View)}
              options={(compact ? COMPACT_VIEWS : DESKTOP_VIEWS).map((v) => ({ value: v, label: VIEW_LABEL[v], icon: VIEW_ICONS[v], id: `wi-tab-${v}`, controls: "wi-panel" }))}
            />
            <span className="ml-auto text-[12px] text-muted-foreground max-sm:hidden">Grouped by phase</span>
          </div>
          <div id="wi-panel" role="tabpanel" aria-labelledby={`wi-tab-${view}`} className="min-w-0">
            <div className="flex flex-col gap-4">
              {pending && !showPlan && <PlanBanner shifts={plan.shifts} onReview={review} />}
              {view === "timeline" && (
                <>
                  {timeline}
                  <Legend />
                </>
              )}
              {view === "list" && <ListView items={items} groups={groupsOf} today={TODAY} range={RANGE} onOpen={open} />}
              {view === "table" && <TableView items={items} groups={groupsOf} today={TODAY} onOpen={open} />}
              {view === "calendar" && <CalendarView items={items} today={TODAY} month={RANGE.start} onOpen={open} />}
            </div>
          </div>
          <p className="text-right text-[12px] text-muted-foreground">Demo content</p>
        </div>
      </AppShell>
      <Sheet
        open={sheetItem !== undefined}
        onOpenChange={(o) => !o && setSheet(null)}
        side={compact ? "bottom" : "right"}
        title={sheetItem?.title}
        description={sheetItem ? <>{sheetItem.id} · {statusLabel(sheetItem)}</> : undefined}
      >
        {sheetItem && (
          <div className="flex flex-col gap-4 pb-3">
            <ItemFacts item={sheetItem} items={items} compact />
            {sheetItem.subtasks?.length ? <SubtaskList item={sheetItem} onToggle={(s, d) => toggleSubtask(sheetItem.id, s, d)} className="pl-7" /> : null}
          </div>
        )}
      </Sheet>
      <Sheet open={sheet?.kind === "plan" && compact} onOpenChange={(o) => !o && setSheet(null)} side="bottom" title="Atlas · Planner's plan" description={`For ${PLAN.item}. Nothing changes until you approve.`}>
        {sheet?.kind === "plan" && compact && <PlanPrompt items={items} shifts={plan.shifts} onDecision={decide} />}
      </Sheet>
      <AddDialog open={adding} groups={groupsOf} onClose={() => setAdding(false)} onAdd={addItem} />
      <p aria-live="polite" className="sr-only">
        {live}
      </p>
    </div>
  );
}

function statusLabel(i: WorkItem) {
  return i.status === "done" ? "Done" : i.status === "progress" ? "In progress" : i.status === "running" ? "Running" : "Planned";
}

export default ProjectWorkItemsTemplate;
