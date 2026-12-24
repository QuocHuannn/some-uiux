"use client";

import { useState, type ReactNode } from "react";
import { AppShell, type SidebarNode } from "../../blocks/app-shell/app-shell";
import { CommandMenu, type CommandItem } from "../../command-menu/command-menu";
import { UserMenu } from "../../user-menu";
import { SITES, USER } from "./back-office-content";

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const NAV: SidebarNode[] = [
  { id: "overview", label: "Overview", href: "#overview", icon: glyph("M2.5 7.5 8 3l5.5 4.5V13H2.5z") },
  { id: "consignments", label: "Consignments", href: "#consignments", icon: glyph("M2.5 5 8 2.5 13.5 5v6L8 13.5 2.5 11zM2.5 5 8 7.5 13.5 5M8 7.5v6") },
  { id: "docks", label: "Docks", href: "#docks", icon: glyph("M2.5 13V4h11v9M5 13V7.5h6V13M5 10h6"), count: 4 },
  { id: "rooms", label: "Rooms", href: "#rooms", icon: glyph("M8 2.5v11M3.2 5.3l9.6 5.4M12.8 5.3l-9.6 5.4") },
  { id: "customers", label: "Customers", href: "#customers", icon: glyph("M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c0-2.6 2.2-4 5-4s5 1.4 5 4") },
  { id: "settings", label: "Settings", href: "#settings", icon: glyph("M3 4.5h6M11.5 4.5H13M3 11.5h1.5M7 11.5h6M9 3v3M5 10v3") },
];

const COMMANDS: CommandItem[] = [
  ...NAV.map((n) => ({ id: n.id, label: n.label, icon: n.icon, group: "Go to" })),
  { id: "book", label: "Book a delivery", group: "Do", keywords: ["new", "lorry", "dock"] },
  { id: "hold", label: "Put a consignment on hold", group: "Do", keywords: ["stop", "block"] },
  { id: "log", label: "Download a temperature log", group: "Do", keywords: ["export", "pdf"] },
];

/** What every screen shares: the sidebar, the bar with the search, and the command menu (⌘K). */
export function BackOfficeFrame({ active, children }: { active: string; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [site, setSite] = useState(SITES[0]!.id);
  return (
    <>
      <AppShell
        workspaces={SITES}
        workspace={site}
        onWorkspaceChange={setSite}
        nav={NAV}
        active={active}
        sidebarWidth={224}
        // The search gets the outline every other field on these screens has.
        className="[&_header_button.w-56]:bg-card [&_header_button.w-56]:shadow-[inset_0_0_0_1px_var(--border)]"
        breadcrumb={[{ label: SITES.find((s) => s.id === site)?.name ?? "", href: "#overview" }, { label: NAV.find((n) => n.id === active)?.label ?? "" }]}
        search={{ onOpen: () => setMenu(true) }}
        user={<UserMenu user={USER} items={[{ id: "profile", label: "Your profile" }, { id: "shifts", label: "Shifts" }]} onSignOut={() => {}} />}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:px-6 sm:py-5">{children}</div>
      </AppShell>
      <CommandMenu items={COMMANDS} groups={["Go to", "Do"]} open={menu} onOpenChange={setMenu} placeholder="Find a page or do something" />
    </>
  );
}

/** The top of a screen: its name, one line about now, and the one main button. */
export function ScreenHeader({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="font-heading text-[22px] font-semibold tracking-[-0.015em]">{title}</h1>
        <p className="mt-1 text-[13.5px] leading-5 text-muted-foreground">{text}</p>
      </div>
      {action}
    </header>
  );
}
