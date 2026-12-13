"use client";

import { useState, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Progress } from "@/components/ui/some-uiux/progress";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";

export const title = "App Shell";
export const flush = true;

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const folder = glyph("M2.5 4.5a1 1 0 0 1 1-1h3l1.5 1.5h4.5a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z");

const NAV: SidebarNode[] = [
  { id: "home", label: "Home", href: "#/home", icon: glyph("M2.5 7.5 8 3l5.5 4.5V13H2.5z") },
  { id: "approvals", label: "Approvals", href: "#/approvals", icon: glyph("M2.5 9.5 4 3.5h8l1.5 6v3h-11zM2.5 9.5H6l.5 1.5h3l.5-1.5h3.5"), count: 1 },
  { id: "runs", label: "Runs", href: "#/runs", icon: glyph("M3 3.5v9l9-4.5z") },
  {
    id: "agents",
    label: "Agents",
    icon: glyph("M8 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM3.5 14c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5"),
    children: [
      { id: "researcher", label: "Researcher", href: "#/agents/researcher" },
      { id: "writer", label: "Writer", href: "#/agents/writer" },
      { id: "reviewer", label: "Reviewer", href: "#/agents/reviewer", badge: <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">New</span> },
    ],
  },
  { id: "tools", label: "Tools", href: "#/tools", icon: glyph("M10 3.5a2.5 2.5 0 0 0-2.4 3.2L3 11.3V13h1.7l4.6-4.6A2.5 2.5 0 1 0 10 3.5z") },
  { id: "settings", label: "Settings", href: "#/settings", icon: glyph("M3 4.5h6M11.5 4.5H13M3 11.5h1.5M7 11.5h6M9 3v3M5 10v3") },
];

const PINNED: SidebarNode[] = [
  { id: "pin-pricing", label: "Pricing research", href: "#/pinned/pricing", icon: folder },
  { id: "pin-support", label: "Support triage", href: "#/pinned/support", icon: folder, count: 12 },
];

const WORKSPACES = [
  { id: "northwind", name: "Northwind", description: "Pro · 12 members" },
  { id: "northwind-labs", name: "Northwind Labs", description: "Free · 3 members" },
];

const STATS: [string, string][] = [
  ["Runs today", "148"],
  ["Waiting on you", "1"],
  ["Cost this week", "$41.20"],
];

const WARN = "text-[#b45309] dark:text-[#f5b015]";
const FAIL = "text-[#dc2626] dark:text-[#f87171]";
const RUNS = [
  { id: "r1", text: "Draft the Q4 pricing email for Northwind Pro", status: "Waiting for approval", tone: WARN, at: "2m ago" },
  { id: "r2", text: "Summarise 14 support tickets about invoices", status: "Done", at: "9m ago" },
  { id: "r3", text: "Rewrite the onboarding checklist", status: "Running", at: "12m ago" },
  { id: "r4", text: "Compare plan limits with last quarter", status: "Done", at: "1h ago" },
  { id: "r5", text: "Check the docs for broken links", status: "Failed: rate limited", tone: FAIL, at: "2h ago" },
];

const find = (id: string): { node?: SidebarNode; parent?: SidebarNode } => {
  for (const n of [...NAV, ...PINNED]) {
    if (n.id === id) return { node: n };
    const c = n.children?.find((x) => x.id === id);
    if (c) return { node: c, parent: n };
  }
  return {};
};

const Bell = () => (
  <button
    type="button"
    aria-label="Notifications, 2 unread"
    className="relative grid size-8 place-items-center rounded-[9px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
  >
    <span className="grid size-4 [&_svg]:size-4">{glyph("M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3")}</span>
    <span aria-hidden="true" className="absolute top-1 right-1 size-2 rounded-full bg-[#0ea5e9] ring-2 ring-background" />
  </button>
);

export function AppShellDemo({ collapsed = false, prefix }: { collapsed?: boolean; prefix: string }) {
  const [ws, setWs] = useState("northwind");
  const [active, setActive] = useState("writer");
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href]")) e.preventDefault();
  };
  const { node, parent } = find(active);
  const crumbs = parent ? [{ label: parent.label, href: "#/agents" }, { label: node!.label }] : [{ label: node?.label ?? "Home" }];
  return (
    <div onClickCapture={keepHere} className="h-[600px] overflow-hidden rounded-b-2xl">
      <AppShell
        layout="fill"
        embedded
        labelPrefix={prefix}
        hotkey={false}
        defaultCollapsed={collapsed}
        className="h-full"
        workspaces={WORKSPACES}
        workspace={ws}
        onWorkspaceChange={setWs}
        onCreateWorkspace={() => {}}
        nav={NAV}
        active={active}
        onSelect={(n) => n.href && setActive(n.id)}
        groups={[{ id: "pinned", label: "Pinned", items: PINNED, collapsible: true }]}
        sidebarFooter={
          <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-2.5">
            <Progress label="Runs this month" value={7_420} max={10_000} format={(v) => `${v.toLocaleString("en-US")} / 10,000`} valueLabel="bottom" size="sm" />
            <a href="#/billing" className="text-[12.5px] font-medium underline decoration-border underline-offset-4 hover:decoration-foreground/40">
              Upgrade for more
            </a>
          </div>
        }
        breadcrumb={crumbs}
        onHome={() => setActive("home")}
        search={{ onOpen: () => {} }}
        notifications={<Bell />}
        user={<UserMenu user={{ name: "Noor Haddad", email: "noor@northwind.dev" }} items={[{ id: "profile", label: "Profile" }, { id: "billing", label: "Billing" }]} onSignOut={() => {}} sheet="never" />}
      >
        <div className="flex w-full flex-col gap-5 p-6">
          <h1 className="text-[18px] font-semibold">{node?.label ?? "Home"}</h1>
          <dl className="grid grid-cols-3 divide-x border-y">
            {STATS.map(([t, v]) => (
              <div key={t} className="flex min-w-0 flex-col gap-1 px-3 py-3.5 first:pl-0">
                <dt className="truncate text-[12.5px] text-muted-foreground">{t}</dt>
                <dd className="text-[18px] font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <section className="flex flex-col">
            <h2 className="pt-2 pb-1 text-[13px] font-medium">Recent runs</h2>
            <ul className="divide-y">
              {RUNS.map((r) => (
                <li key={r.id} className="flex items-center gap-6 py-2.5 text-[13px]">
                  <span className="min-w-0 flex-1 truncate">{r.text}</span>
                  <span className={`shrink-0 whitespace-nowrap ${r.tone ?? "text-muted-foreground"}`}>{r.status}</span>
                  <span className="shrink-0 whitespace-nowrap text-right text-muted-foreground">{r.at}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </AppShell>
    </div>
  );
}

export default function AppShellExample() {
  return <AppShellDemo prefix="Example" />;
}
