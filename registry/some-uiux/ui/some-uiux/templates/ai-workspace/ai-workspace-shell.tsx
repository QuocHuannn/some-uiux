"use client";

/**
 * WorkspaceShell: the frame every AI workspace screen shares. The App Shell with every module in the sidebar (Agents,
 * Dashboard, then Workspaces, Leads and Customers under Company and Invoices under Finance); only installed screens
 * are links, the rest are disabled rows marked "not installed". The topbar has search, Quick chat and the account
 * menu. Quick chat opens a sheet named after the agent, with the screen's context as its description, and answers
 * from the `answer` function the screen passes (a scripted stand-in for your agent).
 */
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Dropdown } from "@/components/ui/some-uiux/dropdown";
import { DEFAULT_MENU } from "@/components/ui/some-uiux/live-metrics/metric-card";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { AiAnswer, type AnswerSource } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { Button } from "@/components/ui/some-uiux/button";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn } from "@/lib/some-uiux/utils";
import { COMPANY, INVOICES, LEADS, ME, WORKSPACES, agent, type Agent, type AgentId } from "./ai-workspace-data";

/* ── Routes ── */

export type Screen = "agents" | "workspace" | "dashboard" | "customers" | "invoices";
export interface Route {
  screen: Screen;
  /** agents: "home" | "chat". customers: "customers" | "leads" | "record". */
  view?: string;
  /** A workspace id, or a customer id for the record. */
  id?: string;
}
export const ALL_SCREENS: Screen[] = ["agents", "workspace", "dashboard", "customers", "invoices"];

/* ── Small shared pieces ── */

export const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const GLYPHS = {
  agents: "M8 1.8 9.4 6.6 14.2 8 9.4 9.4 8 14.2 6.6 9.4 1.8 8 6.6 6.6z",
  dashboard: "M2.5 3.5h11v7h-11zM6 13.5h4M8 10.5v3",
  workspaces: "M3.5 14V2.5M3.5 3h8.5l-1.5 2.75L12 8.5H3.5",
  leads: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 8.01V8",
  customers: "M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.75 13.5c.4-2.3 2.1-3.75 4.25-3.75s3.85 1.45 4.25 3.75M10.5 2.75a2.5 2.5 0 0 1 0 4.5M12 9.9c1.2.5 2 1.75 2.25 3.6",
  invoices: "M3.5 1.75h9v12.5l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1zM6 5h4M6 7.75h4M6 10.5h2.5",
  plus: "M8 3v10M3 8h10",
  export: "M8 10V2.5M5 5.5l3-3 3 3M3 10v3h10v-3",
  share: "M8 10V2.5M5 5.25 8 2.25l3 3M3.5 8.5v3.75c0 .7.55 1.25 1.25 1.25h6.5c.7 0 1.25-.55 1.25-1.25V8.5",
  open: "M9.5 2.5h4v4M13.5 2.5 8 8M6.5 3.5h-3v9h9v-3",
  back: "M10 3.5 5.5 8l4.5 4.5",
  bank: "M2.5 6.5 8 3l5.5 3.5M3.5 6.5v6M6.5 6.5v6M9.5 6.5v6M12.5 6.5v6M2.5 13h11",
  pencil: "M10.5 2.75 13.25 5.5 6 12.75H3.25V10z",
  check: "M3.5 8.5 6.5 11.5 12.5 4.5",
  target: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  receipt: "M3.5 1.75h9v12.5l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1zM6 5h4M6 7.75h4",
  monitor: "M2.5 3.5h11v7h-11zM6 13.5h4M8 10.5v3",
  funnel: "M2.5 3h11L9.5 8.5V13l-3-1.5v-3z",
  pie: "M8 2a6 6 0 1 0 6 6H8z M10 1.8A6 6 0 0 1 14.2 6H10z",
  message: "M2.5 3.5h11v7.5H6L3 13.5v-2.5h-.5z",
  warning: "M8 2.5 14 13H2zM8 6.5v3M8 11.5v.01",
  invite: "M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.75 13.5c.4-2.3 2.1-3.75 4.25-3.75 1 0 1.9.3 2.6.85M12 9v5M9.5 11.5h5",
  payments: "M2.5 6.5 8 3l5.5 3.5M3.5 6.5v6M6.5 6.5v6M9.5 6.5v6M12.5 6.5v6M2.5 13h11",
  sheets: "M2.5 2.5h11v11h-11zM2.5 6h11M6.5 6v7.5",
  mailroom: "M2.5 3.5h11v9h-11zM2.5 4l5.5 4.5L13.5 4",
  calendar: "M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3",
  mic: "M8 10.5a2.5 2.5 0 0 0 2.5-2.5V4.5a2.5 2.5 0 0 0-5 0V8A2.5 2.5 0 0 0 8 10.5zM4 8a4 4 0 0 0 8 0M8 12v2",
} as const;

/** An agent's mark: a four-point star with soft tips in the agent's colour. */
export function AgentMark({ agent: a, size = 16, className }: { agent: Agent; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={cn("shrink-0", className)} style={{ color: a.hue }}>
      <path d="M12 2.2c.9 0 1.5 3.4 2.6 5.2 1.8 1.1 5.2 1.7 5.2 4.6s-3.4 3.5-5.2 4.6c-1.1 1.8-1.7 5.2-2.6 5.2s-1.5-3.4-2.6-5.2C7.6 15.5 4.2 14.9 4.2 12s3.4-3.5 5.2-4.6C10.5 5.6 11.1 2.2 12 2.2z" fill="currentColor" opacity="0.92" />
      <circle cx="12" cy="12" r="2.1" fill="var(--background)" opacity="0.55" />
    </svg>
  );
}

/** A square tile with the first letter of a company, in its colour. */
export function CompanyTile({ name, hue, size = "sm", className }: { name: string; hue: string; size?: "xs" | "sm" | "md" | "lg"; className?: string }) {
  const box = { xs: "size-4 rounded-[4px] text-[9.5px]", sm: "size-5 rounded-[5px] text-[11px]", md: "size-8 rounded-[8px] text-[14px]", lg: "size-11 rounded-[11px] text-[18px]" }[size];
  return (
    <span aria-hidden="true" className={cn("grid shrink-0 place-items-center font-semibold text-white", box, className)} style={{ background: hue }}>
      {name[0]}
    </span>
  );
}

/** Initials of a person on a quiet square, the way the tables show owners. */
export function Initials({ name, className }: { name: string; className?: string }) {
  const letters = name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
  return (
    <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-items-center rounded-[5px] border bg-muted/50 text-[9.5px] font-medium text-muted-foreground", className)}>
      {letters}
    </span>
  );
}

/** A section title in small caps with an optional count, as the overview screens use. */
export function CapsHeading({ id, children, count, action }: { id: string; children: ReactNode; count?: number; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b pb-2">
      <h2 id={id} className="flex items-center gap-2 text-[12px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
        {children}
        {count !== undefined && <span className="text-foreground tabular-nums">{count}</span>}
      </h2>
      {action}
    </div>
  );
}

/** A card with a quiet title, controls (a range switch) and the ... menu, as the charts use. */
export function Panel({ title, icon, controls, className, children }: { title: string; icon: ReactNode; controls?: ReactNode; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("flex min-w-0 flex-col rounded-2xl border bg-card p-5 text-card-foreground shadow-xs", className)}>
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="grid size-4 flex-none place-items-center [&_svg]:size-4">
          {icon}
        </span>
        <h3 id={id} className="min-w-0 flex-1 text-[14px] font-medium text-muted-foreground">
          {title}
        </h3>
        {controls}
        <Dropdown aria-label={`${title} options`} align="end" trigger={<Button variant="ghost" size="sm" icon={glyph("M3.5 8h.01M8 8h.01M12.5 8h.01", "[stroke-width:2.4]")} aria-label="More options" />} items={DEFAULT_MENU} />
      </div>
      {children}
    </section>
  );
}

/* ── Quick chat ── */

export interface QuickAnswer {
  text: string;
  sources: AnswerSource[];
}
export interface QuickChatConfig {
  agent: AgentId;
  /** The screen's context: the sheet's description, e.g. "Looking at Dashboard · $1.02M ARR". */
  context: string;
  /** Questions offered before the first ask. */
  suggestions: string[];
  /** Answers a question. A scripted stand-in: wire it to your agent. */
  answer: (question: string) => QuickAnswer;
}

interface Turn {
  id: number;
  question: string;
  answer: QuickAnswer;
  status: "thinking" | "done" | "stopped";
}

function QuickChat({ open, onOpenChange, config }: { open: boolean; onOpenChange: (open: boolean) => void; config: QuickChatConfig }) {
  const a = agent(config.agent);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const busy = turns.at(-1)?.status === "thinking";

  const ask = (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    const id = Date.now();
    setTurns((t) => [...t, { id, question: q, answer: config.answer(q), status: "thinking" }]);
    timer.current = setTimeout(() => setTurns((t) => t.map((x) => (x.id === id ? { ...x, status: "done" } : x))), 700);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      size="md"
      title={
        <span className="flex items-center gap-2">
          <AgentMark agent={a} />
          Ask {a.name}
        </span>
      }
      label={`Ask ${a.name}`}
      description={config.context}
      bodyClassName="flex min-h-0 flex-1 flex-col gap-4 px-5 py-4"
      footer={
        <ChatComposer
          value={draft}
          onValueChange={setDraft}
          placeholder={`Ask ${a.name} about this page`}
          onSubmit={(m) => ask(m.text)}
          busy={busy}
          onStop={() => setTurns((t) => t.map((x) => (x.status === "thinking" ? { ...x, status: "stopped" } : x)))}
          frame={false}
          footer={false}
          modeMenu={false}
          attachMenu={false}
          maxRows={4}
          className="w-full"
        />
      }
    >
      {turns.length === 0 ? (
        <div className="flex flex-col gap-3">
          <p className="text-[13.5px] text-muted-foreground">Ask about what is on this screen. {a.name} reads the same records you see.</p>
          <ul className="flex flex-col items-start gap-2">
            {config.suggestions.map((s) => (
              <li key={s}>
                <button type="button" onClick={() => ask(s)} className="rounded-full border bg-background px-3 py-1.5 text-left text-[13px] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ol className="flex flex-col gap-5">
          {turns.map((t) => (
            <li key={t.id} className="flex flex-col gap-3">
              <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px]">{t.question}</p>
              <AiAnswer question={t.question} text={t.status === "thinking" ? "" : t.answer.text} sources={t.answer.sources} status={t.status === "thinking" ? "thinking" : t.status} card={false} sourceTarget="_self" />
            </li>
          ))}
        </ol>
      )}
    </Sheet>
  );
}

/* ── The shell ── */

export interface WorkspaceShellProps {
  route: Route;
  /** Screens that exist in this app. The others are dimmed sidebar rows. */
  installed: Screen[];
  onNavigate: (route: Route) => void;
  /** The trail after the section, e.g. a customer's name on its record. */
  crumb?: string;
  quick: QuickChatConfig;
  /** Opens Quick chat from outside (an Ask button on the page). */
  quickOpen?: boolean;
  onQuickOpenChange?: (open: boolean) => void;
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
  children: ReactNode;
}

const SECTION: Record<Screen, string> = { agents: "Agents", workspace: "Workspaces", dashboard: "Dashboard", customers: "Customers", invoices: "Invoices" };

/** Which sidebar row a route lights. */
export const activeRow = (r: Route) => (r.screen === "workspace" ? "workspaces" : r.screen === "customers" && r.view === "leads" ? "leads" : r.screen);

export function WorkspaceShell({ route, installed, onNavigate, crumb, quick, quickOpen, onQuickOpenChange, layout = "page", embedded, labelPrefix, className, children }: WorkspaceShellProps) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = quickOpen ?? ownOpen;
  const setOpen = (v: boolean) => (onQuickOpenChange ? onQuickOpenChange(v) : setOwnOpen(v));
  const has = (s: Screen) => installed.includes(s);
  const row = (id: string, label: string, screen: Screen, icon: keyof typeof GLYPHS, count?: number): SidebarNode =>
    has(screen)
      ? { id, label, href: `#/${id}`, icon: glyph(GLYPHS[icon]), count }
      : { id, label, icon: glyph(GLYPHS[icon]), disabled: true, mark: <span className="text-[11px] text-muted-foreground">Not installed</span> };

  const overdue = INVOICES.filter((i) => i.status === "Overdue").length;
  const nav = [row("agents", "Agents", "agents", "agents"), row("dashboard", "Dashboard", "dashboard", "dashboard")];
  const groups = [
    { id: "company", label: "Company", items: [row("workspaces", "Workspaces", "workspace", "workspaces", WORKSPACES.length), row("leads", "Leads", "customers", "leads", LEADS.length), row("customers", "Customers", "customers", "customers")] },
    { id: "finance", label: "Finance", items: [row("invoices", "Invoices", "invoices", "invoices", overdue)] },
  ];
  const go = (id: string) => {
    const to: Record<string, Route> = {
      agents: { screen: "agents", view: "home" },
      dashboard: { screen: "dashboard" },
      workspaces: { screen: "workspace" },
      leads: { screen: "customers", view: "leads" },
      customers: { screen: "customers", view: "customers" },
      invoices: { screen: "invoices" },
    };
    if (to[id] && has(to[id].screen)) onNavigate(to[id]);
  };
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };
  const a = agent(quick.agent);
  const section = { label: SECTION[route.screen], onClick: () => onNavigate({ screen: route.screen, view: route.screen === "customers" ? "customers" : route.screen === "agents" ? "home" : undefined }) };

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "larchmere", name: COMPANY.name, description: `Team · ${COMPANY.members} members`, swatch: "linear-gradient(135deg, #2d7f9a, #5c8f2e)" }]}
        workspace="larchmere"
        nav={nav}
        groups={groups}
        active={activeRow(route)}
        onSelect={(n) => go(n.id)}
        breadcrumb={crumb ? [{ ...section, href: "#/" }, { label: crumb }] : [{ label: SECTION[route.screen] }]}
        search={{ onOpen: () => setOpen(true), label: "Search or ask" }}
        actions={
          <Button variant="ghost" size="sm" icon={<AgentMark agent={a} size={14} />} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Quick chat with ${a.name}`}>
            <span className="max-sm:hidden">Quick chat</span>
          </Button>
        }
        user={<UserMenu user={{ name: ME.name, email: ME.email }} items={[{ id: "profile", label: "Profile" }, { id: "settings", label: "Settings" }]} onSignOut={() => {}} sheet="never" compact />}
      >
        {children}
      </AppShell>
      <QuickChat open={open} onOpenChange={setOpen} config={quick} />
    </div>
  );
}

/** Keeps a route in state for a template that is one screen of the suite; links to screens that are not installed do nothing. */
export function useRoute(initial: Route, installed: Screen[], external?: { route?: Route; onRouteChange?: (r: Route) => void }) {
  const [own, setOwn] = useState(initial);
  const route = external?.route ?? own;
  const navigate = (r: Route) => {
    if (!installed.includes(r.screen)) return;
    setOwn(r);
    external?.onRouteChange?.(r);
  };
  return [route, navigate] as const;
}
