"use client";

/**
 * WorkspaceOverviewTemplate: a quiet overview of one engagement with a customer on the App Shell. The apps and
 * services it runs with a live state and this month's cost, what needs a person with one action each, the month's
 * budget as a two-part bar with a projection, and the customer's facts and team in a rail (below the content on a
 * phone). Tabs switch between the workspaces of the shared dataset; every button goes to `onAction`.
 */
import { useState } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { cn } from "@/lib/some-uiux/utils";
import { WORKSPACES, agent, contractOf, customer, fmtDate, person, sum, usd, type Workspace } from "./ai-workspace-data";
import { AgentMark, CapsHeading, CompanyTile, GLYPHS, WorkspaceShell, glyph, useRoute, type QuickChatConfig, type Route, type Screen } from "./ai-workspace-shell";

export interface WorkspaceAction {
  workspace: string;
  /** "open:payments", "reconnect", "resend", "message:leo", "share", "add-app", "edit-budget", "invite". */
  action: string;
}

function Budget({ w, onAction }: { w: Workspace; onAction: (a: string) => void }) {
  const spent = w.budget.platform + w.budget.apps;
  const left = Math.max(0, w.budget.total - spent);
  const over = w.budget.projected > w.budget.total;
  const parts = [
    { label: "Platform", value: w.budget.platform, color: "bg-foreground" },
    { label: "Apps and services", value: w.budget.apps, color: "bg-sky-500" },
  ];
  return (
    <section aria-labelledby={`${w.id}-budget`} className="flex flex-col gap-3">
      <CapsHeading
        id={`${w.id}-budget`}
        action={
          <Button variant="ghost" size="xs" icon={glyph(GLYPHS.pencil)} onClick={() => onAction("edit-budget")}>
            Edit
          </Button>
        }
      >
        November budget
      </CapsHeading>
      <p className="text-[13px] text-muted-foreground">Spent</p>
      <p className="-mt-2 flex items-baseline gap-1.5">
        <span className="text-[26px] leading-8 font-semibold tracking-[-0.01em] tabular-nums">{usd(spent, true)}</span>
        <span className="text-[13px] text-muted-foreground">of {usd(w.budget.total)}</span>
      </p>
      <p className={cn("flex items-center gap-1.5 text-[13px]", over ? "text-amber-700 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-300")}>
        {glyph(over ? GLYPHS.warning : GLYPHS.check, "size-3.5")}
        {over ? "Over budget" : "On track"} · projected {usd(w.budget.projected)} by {w.budget.by} · {w.budget.daysLeft} days left
      </p>
      <div role="img" aria-label={`${parts.map((p) => `${p.label} ${usd(p.value, true)}`).join(", ")}, ${usd(left, true)} left of ${usd(w.budget.total)}`} className="flex h-2 overflow-hidden rounded-full bg-foreground/[0.08]">
        {parts.map((p) => (
          <span key={p.label} className={p.color} style={{ width: `${Math.min(100, (p.value / w.budget.total) * 100)}%` }} />
        ))}
      </div>
      <dl className="flex flex-col gap-1.5 text-[13px]">
        {[...parts, { label: "Left", value: left, color: "bg-foreground/15" }].map((p) => (
          <div key={p.label} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("size-2 rounded-full", p.color)} />
            <dt className="flex-1 text-muted-foreground">{p.label}</dt>
            <dd className="tabular-nums">{usd(p.value, true)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export interface WorkspaceOverviewScreenProps {
  route: Route;
  onNavigate: (route: Route) => void;
  onAction?: (a: WorkspaceAction) => void;
  onAsk?: () => void;
}

export function WorkspaceOverviewScreen({ route, onNavigate, onAction, onAsk }: WorkspaceOverviewScreenProps) {
  const w = WORKSPACES.find((x) => x.id === route.id) ?? WORKSPACES[0];
  const c = customer(w.customer);
  const k = contractOf(c.id);
  const [done, setDone] = useState<string[]>([]);
  const act = (action: string) => onAction?.({ workspace: w.id, action });
  const a = agent("basil");
  const open = w.attention.filter((x) => !done.includes(`${w.id}:${x.id}`));

  return (
    <div className="flex w-full flex-col gap-6 px-4 pt-6 pb-12 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3.5">
          <CompanyTile name={c.name} hue={c.hue} size="md" className="mt-0.5" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[21px] leading-7 font-semibold tracking-[-0.01em]">{w.title}</h1>
              <Badge tone={w.status.tone} dot shape="pill" size="sm">
                {w.status.label}
              </Badge>
            </div>
            <p className="max-w-[560px] text-[14px] leading-[22px] text-muted-foreground">{w.description}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="secondary" size="sm" icon={glyph(GLYPHS.share)} onClick={() => act("share")}>
            Share
          </Button>
          <Button variant="primary" size="sm" icon={<AgentMark agent={a} size={14} />} onClick={onAsk} aria-haspopup="dialog">
            Ask {a.name}
          </Button>
        </div>
      </header>

      <Tabs value={w.id} onValueChange={(id) => onNavigate({ screen: "workspace", id })}>
        <TabsList aria-label="Workspaces">
          {WORKSPACES.map((x) => (
            <TabsTrigger key={x.id} value={x.id}>
              {customer(x.customer).name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby={`${w.id}-apps`} className="flex flex-col gap-3">
            <CapsHeading
              id={`${w.id}-apps`}
              count={w.apps.length}
              action={
                <Button variant="ghost" size="xs" icon={glyph(GLYPHS.plus)} onClick={() => act("add-app")}>
                  Add app
                </Button>
              }
            >
              Apps and services
            </CapsHeading>
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {w.apps.map((app) => {
                const syncing = app.state.kind === "sync";
                return (
                  <li key={app.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3.5 gap-y-2 p-4 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,220px)_auto_auto] lg:items-center">
                    <span className="grid size-8 place-items-center rounded-[9px] bg-muted [&_svg]:size-4">{glyph(GLYPHS[app.icon])}</span>
                    <div className="min-w-0">
                      <h3 className="text-[14.5px] font-medium">{app.name}</h3>
                      <p className="text-[13px] leading-5 text-muted-foreground">
                        {app.line} · {person(app.owner).name}
                      </p>
                    </div>
                    <div className="col-start-2 row-start-2 min-w-0 lg:col-start-3 lg:row-start-1">
                      {app.state.kind === "sync" ? (
                        <div className="flex flex-col gap-1.5">
                          <p className="flex justify-between gap-2 text-[12.5px]">
                            <span>{app.state.text}</span>
                            <span className="text-muted-foreground">{app.state.left}</span>
                          </p>
                          <Progress value={app.state.step - 0.5} max={app.state.of} aria-label={`${app.name} import`} format={() => app.state.kind === "sync" ? `${app.state.text}, ${app.state.left}` : ""} valueLabel="none" tone="info" size="sm" />
                        </div>
                      ) : (
                        <Badge tone={app.state.kind === "warning" ? "warning" : "success"} dot size="sm">
                          {app.state.text}
                        </Badge>
                      )}
                    </div>
                    <p className="hidden text-right text-[13px] tabular-nums lg:block">
                      {usd(app.cost, true)}
                      <span className="block text-[12px] text-muted-foreground">this month</span>
                    </p>
                    <Button variant="secondary" size="sm" iconRight={glyph(GLYPHS.open)} disabled={syncing} onClick={() => act(`open:${app.id}`)} aria-label={`Open ${app.name}`} className="col-start-3 row-start-1 lg:col-start-5">
                      Open
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <section aria-labelledby={`${w.id}-attention`} className="flex flex-col gap-1">
              <CapsHeading id={`${w.id}-attention`} count={open.length}>
                Needs attention
              </CapsHeading>
              {open.length === 0 ? (
                <p className="rounded-lg border border-dashed px-3 py-4 text-[13px] text-muted-foreground">Nothing needs a person right now.</p>
              ) : (
                <ul className="divide-y">
                  {open.map((x) => (
                    <li key={x.id} className="flex items-start gap-3 py-3">
                      <span className={cn("mt-0.5 [&_svg]:size-4", x.icon === "warning" ? "text-amber-600 dark:text-amber-400" : x.icon === "failed" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>{glyph(GLYPHS[x.icon === "failed" ? "warning" : x.icon])}</span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[14px] font-medium">{x.title}</h3>
                        <p className="text-[12.5px] text-muted-foreground">
                          {x.line} ·{" "}
                          <a href={`#/message/${x.owner}`} onClick={() => act(`message:${x.owner}`)} className="underline-offset-2 hover:text-foreground hover:underline">
                            Message {person(x.owner).name.split(" ")[0]}
                          </a>
                        </p>
                      </div>
                      <Button
                        variant={x.action.primary ? "primary" : "secondary"}
                        size="xs"
                        onClick={() => {
                          act(x.action.id);
                          setDone((d) => [...d, `${w.id}:${x.id}`]);
                        }}
                      >
                        {x.action.label}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <Budget w={w} onAction={act} />
          </div>
        </div>

        <aside aria-labelledby={`${w.id}-customer`} className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <CapsHeading id={`${w.id}-customer`}>{c.name}</CapsHeading>
            <p className="text-[13.5px] leading-[21px]">
              {c.about} {c.employees} people, a customer since {c.since}. {usd(k?.arr ?? 0)} a year.
            </p>
            <dl className="divide-y text-[13px]">
              {[
                ["Sponsor", w.sponsor],
                ["Data region", w.region],
                ["Contract", k ? `${k.id} · renews ${fmtDate(k.renews, false)}` : "-"],
                ["Spent this month", usd(sum(w.apps.map((x) => x.cost)), true)],
              ].map(([l, v]) => (
                <div key={l} className="grid grid-cols-[110px_1fr] gap-3 py-2">
                  <dt className="text-muted-foreground">{l}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-labelledby={`${w.id}-team`} className="flex flex-col gap-2">
            <CapsHeading id={`${w.id}-team`}>Team</CapsHeading>
            <ul className="divide-y">
              {w.team.map((t) => {
                const p = person(t.person);
                return (
                  <li key={t.person} className="flex items-center gap-3 py-2.5">
                    <Avatar label={p.name} src={p.face} size="sm" decorative />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium">{p.name}</p>
                      <p className="text-[12.5px] text-muted-foreground">{t.does}</p>
                    </div>
                    <Button variant="ghost" size="xs" icon={glyph(GLYPHS.message)} aria-label={`Message ${p.name}`} onClick={() => act(`message:${t.person}`)} />
                  </li>
                );
              })}
            </ul>
            <Button variant="ghost" size="sm" icon={glyph(GLYPHS.plus)} className="self-start" onClick={() => act("invite")}>
              Invite
            </Button>
          </section>
        </aside>
      </div>
    </div>
  );
}

export const workspaceQuick = (id?: string): QuickChatConfig => {
  const w = WORKSPACES.find((x) => x.id === id) ?? WORKSPACES[0];
  const spent = w.budget.platform + w.budget.apps;
  return {
    agent: "basil",
    context: `Looking at ${w.title} · ${usd(spent, true)} of ${usd(w.budget.total)} spent`,
    suggestions: ["Will we stay inside the budget?", "What is blocking the rollout?"],
    answer: (q) =>
      /budget|spend|cost/i.test(q)
        ? { text: `${usd(spent, true)} is spent of ${usd(w.budget.total)}. At this pace the month ends at **${usd(w.budget.projected)}** [1], ${w.budget.projected > w.budget.total ? `${usd(w.budget.projected - w.budget.total)} over` : `${usd(w.budget.total - w.budget.projected)} under`} the budget.`, sources: [{ title: `${w.title} budget`, site: "Workspaces" }] }
        : { text: `${w.attention.length} things wait on a person [1]:\n\n${w.attention.map((x) => `- ${x.title} (${person(x.owner).name})`).join("\n")}`, sources: [{ title: "Needs attention", site: "Workspaces" }] },
  };
};

export interface WorkspaceOverviewTemplateProps {
  /** The workspace to open on. Default the first. */
  defaultWorkspace?: string;
  onAction?: (a: WorkspaceAction) => void;
  installed?: Screen[];
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

export function WorkspaceOverviewTemplate({ defaultWorkspace = WORKSPACES[0].id, onAction, installed = ["workspace"], layout = "page", embedded, labelPrefix, className }: WorkspaceOverviewTemplateProps) {
  const [route, navigate] = useRoute({ screen: "workspace", id: defaultWorkspace }, installed);
  const [ask, setAsk] = useState(false);
  const w = WORKSPACES.find((x) => x.id === route.id) ?? WORKSPACES[0];
  return (
    <WorkspaceShell route={route} installed={installed} onNavigate={navigate} crumb={w.title} quick={workspaceQuick(route.id)} quickOpen={ask} onQuickOpenChange={setAsk} layout={layout} embedded={embedded} labelPrefix={labelPrefix} className={className}>
      <WorkspaceOverviewScreen route={route} onNavigate={navigate} onAction={onAction} onAsk={() => setAsk(true)} />
    </WorkspaceShell>
  );
}

export default WorkspaceOverviewTemplate;
