"use client";
/**
 * TeamDirectoryTemplate: a company's people directory on the App Shell, for a team spread over time zones. People
 * shows each hub's local time and who is on shift, cards by hub or a sortable table, and a profile with the shift
 * overlap you share; Reporting lines rearrange by dragging someone onto a new lead (or from Led by in the profile);
 * Leave holds requests to approve, the next five weeks and what is already approved. Every change has Undo.
 *
 * All data is in team-directory-data.ts (a fictional wind-energy co-op). Replace it and the handlers with your API.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { useSidebar } from "@/components/ui/some-uiux/blocks/sidebar/sidebar";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { HUBS, LEAVE, ME, NOW, PEOPLE, type Leave, type Person } from "./team-directory-data";
import { ICON, ProfileSheet, clock, glyph, onShiftCount } from "./team-directory-parts";
import { LeaveView, OrgView, PeopleView } from "./team-directory-views";

type Page = "people" | "org" | "leave";

export interface TeamDirectoryTemplateProps {
  /** Everyone in the directory. Default: the sample co-op. */
  defaultPeople?: Person[];
  /** Leave requests, approved and waiting. */
  defaultLeave?: Leave[];
  /** Someone's lead changed, from a drop on Reporting lines or Led by in a profile. */
  onLeadChange?: (personId: string, leadId: string) => void;
  /** A leave request was approved or declined. */
  onLeaveDecision?: (request: Leave, state: "approved" | "declined") => void;
  /** The person viewing: shift overlap is measured against them. */
  viewerId?: string;
  defaultPage?: Page;
  /** A pinned clock. Default: the sample's Wednesday afternoon in Europe. */
  now?: Date;
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

export function TeamDirectoryTemplate(props: TeamDirectoryTemplateProps) {
  return (
    <ToastProvider>
      <TeamDirectory {...props} />
    </ToastProvider>
  );
}

const subscribeNone = () => () => {};

/** The sidebar's hub clocks: each one opens People on that hub, and closes the sheet on a phone. */
function HubClocks({ people, leave, now, onPick }: { people: Person[]; leave: Leave[]; now: Date; onPick: (hub: string) => void }) {
  const { setMobileOpen } = useSidebar();
  return (
    <div className="flex flex-col gap-1 px-1 pb-1">
      <p className="mb-1 text-[12px] font-medium text-muted-foreground">On shift now</p>
      {HUBS.map((h) => {
        const on = onShiftCount(h, people, leave, now);
        return (
          <button
            key={h.id}
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onPick(h.id);
            }}
            aria-label={`${h.name}, ${clock(now, h.timeZone)}, ${on} on shift. Show their people.`}
            className={cn("flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[12.5px] hover:bg-muted", focusRing)}
          >
            <span>{h.name}</span>
            <span className="text-muted-foreground tabular-nums">
              {clock(now, h.timeZone)} · {on}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TeamDirectory({ defaultPeople = PEOPLE, defaultLeave = LEAVE, onLeadChange, onLeaveDecision, viewerId = ME, defaultPage = "people", now = NOW, layout = "page", embedded, labelPrefix, className }: TeamDirectoryTemplateProps) {
  const toast = useToast();
  const [page, setPage] = useState<Page>(defaultPage);
  const [people, setPeople] = useState<Person[]>(defaultPeople);
  const [leave, setLeave] = useState<Leave[]>(defaultLeave);
  const [hub, setHub] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ open: boolean; id: string | null }>({ open: false, id: null });
  const heading = useRef<HTMLHeadingElement>(null);
  const paged = useRef(false);
  // Local clocks are words: paint them on the client only, so server and browser never disagree.
  const mounted = useSyncExternalStore(subscribeNone, () => true, () => false);

  useEffect(() => {
    if (!paged.current) return;
    paged.current = false;
    heading.current?.focus();
  }, [page, hub]);

  const me = people.find((p) => p.id === viewerId) ?? people[0]!;
  const nameOf = (id: string | null) => people.find((p) => p.id === id)?.name ?? "nobody";
  const waiting = leave.filter((l) => l.state === "requested").length;

  const go = (p: Page, h: string | null = hub) => {
    paged.current = true;
    setHub(h);
    setPage(p);
  };

  // From the profile there is no Undo: the sheet is modal, so a toast button behind it cannot be pressed, and its
  // Led by field changes it back.
  const setLead = (person: Person, lead: string, undo = true) => {
    const before = person.lead;
    if (before === lead) return;
    setPeople((all) => all.map((p) => (p.id === person.id ? { ...p, lead } : p)));
    onLeadChange?.(person.id, lead);
    toast({
      title: `${person.name} now reports to ${nameOf(lead)}`,
      description: `Before: ${nameOf(before)}.`,
      tone: "success",
      action: undo ? { label: "Undo", onClick: () => setPeople((all) => all.map((p) => (p.id === person.id ? { ...p, lead: before } : p))) } : undefined,
    });
  };

  const decide = (request: Leave, state: "approved" | "declined") => {
    setLeave((all) => all.map((l) => (l.id === request.id ? { ...l, state } : l)));
    onLeaveDecision?.(request, state);
    const who = nameOf(request.person);
    toast({
      title: `${state === "approved" ? "Approved" : "Turned down"}: ${who}, ${request.kind.toLowerCase()}`,
      description: state === "approved" ? "It is on the team calendar and in their profile." : `${who.split(" ")[0]} gets a note to talk it over with you.`,
      tone: state === "approved" ? "success" : "neutral",
      action: { label: "Undo", onClick: () => setLeave((all) => all.map((l) => (l.id === request.id ? { ...l, state: "requested" } : l))) },
    });
  };

  const open = (p: Person) => setSheet({ open: true, id: p.id });
  const sheetPerson = sheet.id ? (people.find((p) => p.id === sheet.id) ?? null) : null;

  const NAV: SidebarNode[] = [
    { id: "people", label: "People", href: "#/people", icon: glyph(ICON.people), count: people.length },
    { id: "org", label: "Reporting lines", href: "#/org", icon: glyph(ICON.tree) },
    { id: "leave", label: "Leave", href: "#/leave", icon: glyph(ICON.leave), count: waiting || undefined },
  ];
  const titles: Record<Page, string> = { people: "People", org: "Reporting lines", leave: "Leave" };

  // Hash links in the demo switch pages instead of leaving the page.
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "tallgrass", name: "Tallgrass Co-op", description: `${people.length} people, ${HUBS.length} hubs` }]}
        workspace="tallgrass"
        nav={NAV}
        active={page}
        onSelect={(n) => n.href && go(n.id as Page)}
        onHome={() => go("people", null)}
        breadcrumb={[{ label: "Tallgrass Co-op", href: "#/people" }, { label: titles[page] }]}
        sidebarFooter={mounted && <HubClocks people={people} leave={leave} now={now} onPick={(h) => go("people", h)} />}
        user={<UserMenu user={{ name: me.name, email: me.email }} items={[{ id: "profile", label: "Your profile" }]} onSelect={() => open(me)} onSignOut={() => toast({ title: "Signed out of the demo", description: "Nothing happened: this is a preview." })} sheet="never" />}
      >
        <div className="@container min-w-0">
          {!mounted ? (
            <div className="h-[640px]" aria-busy="true" />
          ) : page === "people" ? (
            <PeopleView people={people} leave={leave} now={now} hub={hub} onHub={setHub} onOpen={open} headingRef={heading} />
          ) : page === "org" ? (
            <OrgView people={people} leave={leave} now={now} onOpen={open} onLead={setLead} headingRef={heading} />
          ) : (
            <LeaveView people={people} leave={leave} now={now} onDecide={decide} onOpen={open} headingRef={heading} />
          )}
        </div>
      </AppShell>
      <ProfileSheet
        person={sheetPerson}
        open={sheet.open}
        onOpenChange={(o) => setSheet((s) => ({ ...s, open: o }))}
        people={people}
        leave={leave}
        me={me}
        now={now}
        onLead={(p, lead) => setLead(p, lead, false)}
        onCopy={(p) => {
          void navigator.clipboard?.writeText(p.email).catch(() => undefined);
          toast({ title: "Address copied", description: p.email, tone: "success" });
        }}
      />
    </div>
  );
}

export default TeamDirectoryTemplate;
