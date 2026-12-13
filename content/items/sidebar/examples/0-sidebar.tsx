"use client";

import { useState, type MouseEvent } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarNav,
  SidebarProvider,
  SidebarSearch,
  SidebarSwitcher,
  SidebarTrigger,
  type SidebarNode,
} from "@/components/ui/some-uiux/blocks/sidebar/sidebar";

export const title = "Sidebar";
export const flush = true;

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const star = glyph("m8 2.2 1.8 3.7 4 .6-2.9 2.8.7 4L8 11.4l-3.6 1.9.7-4-2.9-2.8 4-.6z");

const NAV: SidebarNode[] = [
  { id: "inbox", label: "Inbox", href: "#/inbox", icon: glyph("M2.5 9.5 4 3.5h8l1.5 6v3h-11zM2.5 9.5H6l.5 1.5h3l.5-1.5h3.5"), count: 4 },
  { id: "runs", label: "Runs", href: "#/runs", icon: glyph("M3 3.5v9l9-4.5z") },
  { id: "agents", label: "Agents", href: "#/agents", icon: glyph("M8 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM3.5 14c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5") },
  {
    id: "projects",
    label: "Projects",
    icon: glyph("M2.5 4.5a1 1 0 0 1 1-1h3l1.5 1.5h4.5a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z"),
    children: [
      { id: "pricing", label: "Pricing research", href: "#/projects/pricing" },
      { id: "support", label: "Support triage", href: "#/projects/support", count: 12 },
      { id: "onboarding", label: "Onboarding emails", href: "#/projects/onboarding" },
    ],
  },
  { id: "evals", label: "Evals", href: "#/evals", icon: glyph("M2.5 11.5 6 8l2.5 2.5 5-5"), badge: <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">Beta</span> },
  {
    id: "settings",
    label: "Settings",
    icon: glyph("M3 4.5h6M11.5 4.5H13M3 11.5h1.5M7 11.5h6M9 3v3M5 10v3"),
    children: [
      { id: "general", label: "General", href: "#/settings/general" },
      { id: "members", label: "Members", href: "#/settings/members" },
      { id: "billing", label: "Billing", href: "#/settings/billing" },
    ],
  },
];

const FAVORITES = [
  { id: "weekly", label: "Weekly report agent" },
  { id: "refunds", label: "Refund approvals", count: 2 },
];

const WORKSPACES = [
  { id: "northwind", name: "Northwind", description: "Pro · 12 members" },
  { id: "northwind-labs", name: "Northwind Labs", description: "Free · 3 members" },
];

const ALL: { id: string; label: string }[] = [...NAV.flatMap((n) => [n, ...(n.children ?? [])]), ...FAVORITES];

export function SidebarDemo({ collapsed = false, initial }: { collapsed?: boolean; initial: string }) {
  const [ws, setWs] = useState("northwind");
  const [active, setActive] = useState(initial);
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href]")) e.preventDefault();
  };
  return (
    <div onClickCapture={keepHere} className="p-4">
      <SidebarProvider defaultCollapsed={collapsed} hotkey={false} className="h-[560px] overflow-hidden rounded-xl border bg-background">
        <Sidebar sticky={false} landmark={false} className="border-r">
          <SidebarHeader toggle>
            <SidebarSwitcher workspaces={WORKSPACES} value={ws} onChange={setWs} onCreate={() => {}} />
            <SidebarSearch onOpen={() => {}} />
          </SidebarHeader>
          <SidebarContent>
            <SidebarNav items={NAV} active={active} onSelect={(n) => n.href && setActive(n.id)} />
            <SidebarGroup label="Favorites" collapsible>
              {FAVORITES.map((f) => (
                <SidebarItem key={f.id} label={f.label} icon={star} count={f.count} active={active === f.id} onClick={() => setActive(f.id)} />
              ))}
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarItem label="Help and docs" href="#/help" icon={glyph("M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM6.3 6.2a1.8 1.8 0 0 1 3.4.6c0 1.2-1.7 1.5-1.7 2.4M8 11.2h.01")} />
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <header className="flex h-12 shrink-0 items-center gap-1.5 border-b px-4">
            <SidebarTrigger />
            <span className="text-[14px] font-medium">{ALL.find((n) => n.id === active)?.label}</span>
          </header>
          <div className="flex flex-col gap-3 p-5">
            <div className="h-6 w-1/2 rounded-md bg-muted" />
            <div className="h-4 w-full rounded bg-muted/60" />
            <div className="mt-2 grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 rounded-xl border bg-card" />
              ))}
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

export default function SidebarExample() {
  return <SidebarDemo initial="support" />;
}
