"use client";
/** @registry part-of="agent-board" */

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { actorIcon } from "@/lib/some-uiux/icons/actor-icon";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import type { AgentSnapshot } from "@/lib/some-uiux/types";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { formatAgo, formatElapsed, taskSpans, type AgentItem, type BoardItem, type KanbanColumn, type KanbanPerson } from "./board-utils";

const ic = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;
const Bell = () => (
  <svg {...ic}>
    <path d="M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3zM6.5 14h3" />
  </svg>
);
const Link = () => (
  <svg {...ic}>
    <path d="M6.5 9.5a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.7.7M9.5 6.5a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.7-.7" />
  </svg>
);
const Out = () => (
  <svg {...ic}>
    <path d="M9 3h4v4M13 3L7.5 8.5M11 9.5V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h2.5" />
  </svg>
);
const Dots = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-4">
    <circle cx="3.5" cy="8" r="1.1" />
    <circle cx="8" cy="8" r="1.1" />
    <circle cx="12.5" cy="8" r="1.1" />
  </svg>
);
const Close = () => (
  <svg {...ic}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);
const Arrow = () => (
  <svg {...ic}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
const Check = () => (
  <svg {...ic}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Clock = () => (
  <svg {...ic} className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.8V8l2 1.3" />
  </svg>
);
const Coin = () => (
  <svg {...ic} className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.5v7M9.8 6.3c-.4-.5-1-.8-1.8-.8-1 0-1.8.5-1.8 1.3 0 1.9 3.8.9 3.8 2.8 0 .8-.8 1.3-1.9 1.3-.8 0-1.5-.3-1.9-.9" />
  </svg>
);
const StepDone = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 text-emerald-600 dark:text-emerald-400">
    <circle cx="8" cy="8" r="6.2" />
    <path d="M5.3 8.2l1.9 1.9 3.5-3.8" />
  </svg>
);
const StepFail = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" className="size-4 text-red-600 dark:text-red-400">
    <circle cx="8" cy="8" r="6.2" />
    <path d="M6 6l4 4M10 6l-4 4" />
  </svg>
);
const StepRun = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-4 animate-spin text-sky-600 motion-reduce:animate-none dark:text-sky-400">
    <circle cx="8" cy="8" r="6" strokeOpacity=".25" />
    <path d="M14 8a6 6 0 0 0-6-6" />
  </svg>
);

const PILL = {
  running: { label: "Working", cls: "bg-sky-500/10 text-sky-700 dark:text-sky-300", dot: "bg-sky-500" },
  review: { label: "Needs you", cls: "bg-amber-500/12 text-amber-800 dark:text-amber-300", dot: "bg-amber-500" },
  done: { label: "Done", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  failed: { label: "Failed", cls: "bg-red-500/10 text-red-700 dark:text-red-300", dot: "bg-red-500" },
} as const;

export function StatusPill({ label, cls, dot }: { label: string; cls: string; dot: string }) {
  return (
    <span className={cn("inline-flex h-[22px] flex-none items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium", cls)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", dot)} />
      {label}
    </span>
  );
}

const Tabs = ({ tabs, value, onChange }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) => (
  <div role="tablist" className="flex gap-6 border-b">
    {tabs.map((t) => (
      <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={cn("relative -mb-px flex cursor-pointer items-center gap-1.5 border-b-2 pb-2.5 pt-1 text-[14px] outline-none focus-visible:rounded focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring", value === t.id ? "border-foreground font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
        {t.label}
        {t.count !== undefined && <span className="rounded-full bg-muted px-1.5 text-[11.5px] leading-[18px] text-muted-foreground">{t.count}</span>}
      </button>
    ))}
  </div>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-7">
    <h3 className="mb-3 text-[14px] font-semibold">{title}</h3>
    {children}
  </section>
);

export interface TaskSheetProps {
  item: BoardItem | null;
  onClose: () => void;
  snapshot: AgentSnapshot | undefined;
  boardTitle: ReactNode;
  columns: KanbanColumn[];
  people: KanbanPerson[];
  now: number;
  onApprove: (a: NonNullable<AgentItem["approval"]>) => void;
  onDeny: (a: NonNullable<AgentItem["approval"]>) => void;
  onRetry?: (task: NonNullable<AgentItem["task"]>) => void;
  onOpenInRun?: (task: NonNullable<AgentItem["task"]>) => void;
  onMove: (cardId: string, column: string) => void;
}

/** The sheet a card opens: what the task is, its steps and its activity, with Approve / Deny / Retry. */
export function TaskSheet(p: TaskSheetProps) {
  const { item, onClose, snapshot, now } = p;
  const [tab, setTab] = useState("overview");
  const [followed, setFollowed] = useState(false);
  const [copied, setCopied] = useState(false);
  const open = !!item;
  // Keep the last item while the sheet slides out.
  const [last, setLast] = useState<BoardItem | null>(null);
  if (item && item !== last) setLast(item);
  const it = item ?? last;
  const key = it?.id;
  const [shown, setShown] = useState<string | undefined>();
  if (key !== shown && open) {
    setShown(key);
    setTab("overview");
    setFollowed(false);
  }

  const copy = () => {
    void navigator.clipboard?.writeText(`${typeof window === "undefined" ? "" : window.location.href.split("#")[0]}#${it?.id ?? ""}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  let body: ReactNode = null;
  if (it?.kind === "own") {
    const c = it.card;
    const col = p.columns.find((x) => x.id === it.column);
    const idx = p.columns.findIndex((x) => x.id === it.column);
    const next = p.columns.slice(idx + 1).find((x) => !x.locked);
    const person = c.assignee ? [...p.people].find((x) => x.id === c.assignee) : undefined;
    body = (
      <Frame
        onClose={onClose}
        crumbs={[p.boardTitle, c.key ?? col?.title]}
        actions={
          <>
            <Button variant="secondary" icon={<Link />} onClick={copy}>
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Menu aria-label="More actions" align="end" trigger={<Button variant="secondary" aria-label="More actions" icon={<Dots />} />} items={p.columns.filter((x) => !x.locked && x.id !== it.column).map((x) => ({ id: x.id, label: `Move to ${x.title}` }))} onSelect={(m) => p.onMove(c.id, m.id)} />
            {next && (
              <Button icon={<Arrow />} onClick={() => p.onMove(c.id, next.id)}>
                Move to {next.title}
              </Button>
            )}
          </>
        }
        title={c.title}
        pill={<StatusPill label={col?.title ?? it.column} cls="bg-muted text-muted-foreground" dot="bg-neutral-400" />}
        meta={
          <>
            <span className="flex items-center gap-2 text-[13px] font-medium">
              <span className="grid size-5 place-items-center rounded-full bg-muted text-muted-foreground [&>svg]:size-3">{person?.icon ?? <PersonGlyph />}</span>
              {person?.name ?? "Unassigned"}
            </span>
            {c.tags?.map((t) => (
              <span key={t} className="rounded-md bg-muted px-1.5 py-0.5 text-[12px] text-muted-foreground">
                {t}
              </span>
            ))}
            {c.due && <span className="text-[13px] text-muted-foreground">Due {c.due}</span>}
          </>
        }
        subtitle={c.description}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "activity", label: "Activity", count: 0 },
        ]}
        tab={tab}
        setTab={setTab}
      >
        <Section title="Recent activity">
          <p className="text-[13.5px] text-muted-foreground">No activity yet.</p>
        </Section>
      </Frame>
    );
  } else if (it?.kind === "agent") {
    const { task, approval, actor, status } = it;
    const spans = task && snapshot ? taskSpans(snapshot, task) : [];
    const pill = status === "review" ? PILL.review : PILL[status];
    const started = task?.startedAt ?? approval?.requestedAt ?? now;
    const doneSteps = spans.filter((s) => s.endedAt).length;
    const label = (s: (typeof spans)[number]) => s.summary ?? snapshot?.actors.find((a) => a.id === s.to)?.label ?? "Step";
    const events: { at: number; who: ReactNode; what: string }[] = [];
    const who = actor ? actor.label : "Agent";
    const whoEl = (
      <span className="flex items-center gap-2">
        <span className="grid size-[22px] place-items-center rounded-md border bg-card p-0.5 [&>*]:size-full [&_svg]:size-full">{actor ? actorIcon(actor) : null}</span>
        <b className="font-medium text-foreground">{who}</b>
      </span>
    );
    if (task) events.push({ at: task.startedAt, who: whoEl, what: "started the task" });
    if (approval) events.push({ at: approval.requestedAt, who: whoEl, what: `asked to “${approval.title}”` });
    if (approval?.decision && approval.decidedAt) events.push({ at: approval.decidedAt, who: <b className="font-medium text-foreground">You</b>, what: `${approval.decision} the request` });
    if (task?.endedAt) events.push({ at: task.endedAt, who: whoEl, what: task.outcome === "failure" ? "failed the task" : "finished the task" });
    events.sort((a, b) => b.at - a.at);
    const total = spans.length;
    const crumbs = [p.boardTitle, status === "running" ? "Running" : status === "review" ? "Needs review" : status === "failed" ? "Failed" : "Done"];
    const actions = (
      <>
        {approval && !approval.decision && (
          <Button variant="secondary" onClick={() => p.onDeny(approval)}>
            Deny
          </Button>
        )}
        <Button variant="secondary" icon={<Bell />} aria-pressed={followed} onClick={() => setFollowed((f) => !f)}>
          {followed ? "Following" : "Follow"}
        </Button>
        <Button variant="secondary" icon={<Link />} onClick={copy}>
          {copied ? "Copied" : "Copy link"}
        </Button>
        {status === "review" && <Menu aria-label="More actions" align="end" trigger={<Button variant="secondary" aria-label="More actions" icon={<Dots />} />} items={[{ id: "copy", label: "Copy link" }]} onSelect={copy} />}
        {status === "failed" && task && p.onRetry && (
          <Button onClick={() => p.onRetry?.(task)}>Retry</Button>
        )}
        {status === "review" && approval && (
          <Button icon={<Check />} onClick={() => p.onApprove(approval)}>
            Approve
          </Button>
        )}
        {status !== "review" && task && p.onOpenInRun && (
          <Button icon={<Out />} onClick={() => p.onOpenInRun?.(task)}>
            Open in run
          </Button>
        )}
      </>
    );
    body = (
      <Frame
        onClose={onClose}
        crumbs={crumbs}
        actions={actions}
        title={it.title}
        pill={<StatusPill {...pill} label={status === "review" ? "Needs you" : pill.label} />}
        quote={status === "review" ? approval?.detail : undefined}
        subtitle={status === "review" ? undefined : (task?.outcome ? task.summary : actor?.activity) ?? undefined}
        meta={
          <>
            <span className="flex items-center gap-2 text-[13px]">
              <span className="grid size-5 place-items-center rounded-md border bg-card p-0.5 [&>*]:size-full [&_svg]:size-full">{actor ? actorIcon(actor) : null}</span>
              <b className="font-medium">{who}</b>
              {actor?.model && <span className="text-muted-foreground">{actor.model}</span>}
            </span>
            <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <Clock /> Started <b className="font-medium text-foreground">{formatAgo(now - started)}</b>
            </span>
            {actor?.spend !== undefined && (
              <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                <Coin /> Spend <b className="font-medium text-foreground">${actor.spend.toFixed(2)}</b>
              </span>
            )}
          </>
        }
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "steps", label: "Steps", count: total },
          { id: "activity", label: "Activity", count: events.length },
        ]}
        tab={tab}
        setTab={setTab}
      >
        {tab === "overview" && total > 0 && (
          <div className="mt-6">
            <p className="text-[14px]">
              {doneSteps} of {total} steps done
            </p>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${(doneSteps / total) * 100}%` }} />
            </div>
          </div>
        )}
        {(tab === "overview" || tab === "steps") && (
          <Section title="Steps">
            {spans.length === 0 ? (
              <p className="text-[13.5px] text-muted-foreground">Nothing yet.</p>
            ) : (
              <ul>
                {spans.map((s, i) => {
                  const tool = snapshot?.actors.find((a) => a.id === s.to);
                  return (
                    <li key={s.id} className={cn("flex items-center gap-3 py-2.5 text-[14px]", i > 0 && "border-t")}>
                      {s.outcome === "failure" ? <StepFail /> : s.endedAt ? <StepDone /> : <StepRun />}
                      <span className="grid size-4 place-items-center text-muted-foreground [&_svg]:size-full">{toolIcon(tool?.label)}</span>
                      <span className="min-w-0 flex-1 truncate">{label(s)}</span>
                      <span className="text-[13px] text-muted-foreground">{s.endedAt ? (s.endedAt - s.startedAt < 1000 ? `${Math.max(1, Math.round(s.endedAt - s.startedAt))} ms` : `${((s.endedAt - s.startedAt) / 1000).toFixed(1)}s`) : formatElapsed(now - s.startedAt)}</span>
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 text-muted-foreground">
                        <path d="M6 3.5L10.5 8 6 12.5" />
                      </svg>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        )}
        {(tab === "overview" || tab === "activity") && (
          <Section title="Recent activity">
            <ul className="grid gap-3.5">
              {events.map((e, i) => (
                <li key={i} className="flex items-center gap-2 text-[14px] text-muted-foreground">
                  {e.who}
                  <span className="min-w-0 flex-1 truncate">{e.what}</span>
                  <span className="flex-none text-[13px]">{formatAgo(now - e.at)}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </Frame>
    );
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()} bare label={it ? `Details: ${it.kind === "own" ? it.card.title : it.title}` : "Details"} className="w-[min(45rem,calc(100vw-2rem))] max-w-none">
      {body}
    </Sheet>
  );
}

export const PersonGlyph = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="8" cy="5.5" r="2.7" />
    <path d="M2.8 13.5c.4-2.6 2.5-4 5.2-4s4.8 1.4 5.2 4z" />
  </svg>
);

function Frame({
  crumbs,
  actions,
  title,
  pill,
  quote,
  subtitle,
  meta,
  tabs,
  tab,
  setTab,
  children,
  onClose,
}: {
  crumbs: ReactNode[];
  actions: ReactNode;
  title: ReactNode;
  pill: ReactNode;
  quote?: string;
  subtitle?: string;
  meta: ReactNode;
  tabs: { id: string; label: string; count?: number }[];
  tab: string;
  setTab: (t: string) => void;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6 pb-8 pt-6">
      <div className="flex items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
          {crumbs.map((c, i) => (
            <span key={i} className={cn("flex items-center gap-2", i === crumbs.length - 1 ? "min-w-0" : "flex-none")}>
              {i > 0 && <span aria-hidden="true">/</span>}
              <span className="truncate">{c}</span>
            </span>
          ))}
        </nav>
        <div className="flex flex-none items-center gap-2">
          {actions}
          <Button variant="ghost" aria-label="Close" icon={<Close />} onClick={onClose} data-autofocus />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-[34px] font-semibold leading-tight tracking-tight">{title}</h2>
        {pill}
      </div>
      {quote && <blockquote className="mt-3 whitespace-pre-line border-l-2 border-amber-400 pl-3.5 text-[14.5px] leading-relaxed text-muted-foreground">{quote}</blockquote>}
      {subtitle && <p className="mt-3 text-[14.5px] text-muted-foreground">{subtitle}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">{meta}</div>
      <div className="mt-6">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
      </div>
      {children}
    </div>
  );
}
