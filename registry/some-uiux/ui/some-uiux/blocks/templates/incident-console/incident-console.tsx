"use client";
/** @registry name="template-incident-console" type="block" title="Incident Console" description="An on-call console: incidents as dense rows grouped by status with severity marks, search, severity and service filters and a status switch, an inspector beside the list (resizable) or in a bottom sheet on small screens, where you move an incident on, raise its severity, take command and post timeline updates, and a form to declare a new one." */
// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/incident-console/page.tsx @ a934e92.
/**
 * IncidentConsoleTemplate: rows, not cards, sized for scanning a busy night. Rows are grouped Investigating, Mitigated,
 * Resolved; the filter bar narrows them by words, severity and service, and the status switch by group. Choosing a row
 * shows it in the inspector beside the list from 64rem of width (drag or arrow-key the divider to resize it); narrower,
 * it opens in a bottom sheet. The inspector moves the incident on (mitigated, resolved, reopened), raises its
 * severity, hands command to you and takes timeline updates. Every change is local state; `onIncidentChange` writes it
 * through. The clock is the data's NOW, moved on by each action, so the page renders the same on server and client.
 */
import { useEffect, useId, useRef, useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { INCIDENTS, ME, NEXT_NOTE, NEXT_STATUS, NOW, SERVICES, STATUS_LABEL, STATUS_ORDER, filterIncidents, nextId, type Incident, type IncidentStatus, type Severity } from "./incident-console-data";
import { DeclareForm, IncidentInspector, IncidentRows, ResizeHandle, type NewIncident } from "./incident-console-parts";

export interface IncidentConsoleTemplateProps {
  /** The incidents to show. Default: a made-up night on a video platform. */
  incidents?: Incident[];
  /** The incident selected first. Default: the first one. */
  defaultSelectedId?: string;
  /** Writes a change through to your backend: a patch of status, severity, commander or timeline, or a new incident. */
  onIncidentChange?: (id: string, patch: Partial<Incident>) => void;
  /** page: fills the window (100dvh). fill: fills its parent. Either way the list and the inspector scroll on their own. */
  layout?: "page" | "fill";
  /** For a console inside another page: no main landmark of its own. */
  embedded?: boolean;
  /** Prefixes landmark names so several consoles on one page stay distinct. */
  labelPrefix?: string;
  className?: string;
}

const MIN_W = 320;
const MAX_W = 520;
const SEVERITIES: Severity[] = [1, 2, 3];

const Search = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-4">
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3 3" />
  </svg>
);

const Plus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

export function IncidentConsoleTemplate(props: IncidentConsoleTemplateProps) {
  return (
    <ToastProvider>
      <IncidentConsole {...props} />
    </ToastProvider>
  );
}

function IncidentConsole({ incidents: initial = INCIDENTS, defaultSelectedId, onIncidentChange, layout = "page", embedded, labelPrefix, className }: IncidentConsoleTemplateProps) {
  const toast = useToast();
  const [incidents, setIncidents] = useState(initial);
  const [now, setNow] = useState(NOW);
  const [selectedId, setSelectedId] = useState<string | null>(defaultSelectedId ?? initial[0]?.id ?? null);
  const [status, setStatus] = useState<IncidentStatus | "all">("all");
  const [text, setText] = useState("");
  const [severities, setSeverities] = useState<Severity[]>([]);
  const [service, setService] = useState("");
  const [width, setWidth] = useState(384);
  const [wide, setWide] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [declaring, setDeclaring] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const searchBox = useRef<HTMLInputElement>(null);
  const sheetHeading = useId();
  const name = (s: string) => (labelPrefix ? `${labelPrefix} ${s.toLowerCase()}` : s);

  // The inspector panel shows from 64rem of the console's own width (a container query); below that a row opens a sheet.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const isWide = e.contentRect.width >= 64 * rem;
      setWide(isWide);
      // Widening closes the sheet, so narrowing later does not reopen it without a tap.
      if (isWide) setSheetOpen(false);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visible = filterIncidents(incidents, { text, status, severities, service });
  // The selection comes from the full list, so an incident that leaves the filtered view stays open in the inspector.
  const selected = incidents.find((i) => i.id === selectedId) ?? null;
  const open = incidents.filter((i) => i.status === "investigating").length;
  const sev1 = incidents.filter((i) => i.severity === 1 && i.status !== "resolved").length;
  const filtered = Boolean(text.trim() || severities.length || service || status !== "all");
  const count = (s: IncidentStatus | "all") => (s === "all" ? incidents.length : incidents.filter((i) => i.status === s).length);

  /** Applies a change, adds a timeline line by you, moves the demo clock on a minute and writes it through. */
  const change = (id: string, patch: Partial<Incident>, note: string) => {
    const t = now + 60_000;
    setNow(t);
    const entry = { at: new Date(t).toISOString(), text: note, by: ME };
    const current = incidents.find((i) => i.id === id);
    if (!current) return;
    const timeline = [...current.timeline, entry];
    setIncidents((all) => all.map((i) => (i.id === id ? { ...i, ...patch, timeline } : i)));
    onIncidentChange?.(id, { ...patch, timeline });
  };

  const advance = (i: Incident) => {
    const to = NEXT_STATUS[i.status];
    change(i.id, { status: to }, NEXT_NOTE[i.status]);
    toast({ title: `${i.id} ${STATUS_LABEL[to].toLowerCase()}`, description: i.title, tone: to === "resolved" ? "success" : undefined });
  };
  const escalate = (i: Incident) => {
    if (i.severity === 1) return;
    const to = (i.severity - 1) as Severity;
    change(i.id, { severity: to }, `Raised to SEV ${to}`);
    toast({ title: `${i.id} raised to SEV ${to}`, description: to === 1 ? "The whole on-call rota is paged." : "The service owner is paged." });
  };
  const takeCommand = (i: Incident) => {
    change(i.id, { commander: ME }, i.commander ? `Took command from ${i.commander}` : "Took command");
    toast({ title: `You lead ${i.id}`, tone: "success" });
  };
  const post = (i: Incident, note: string) => change(i.id, {}, note);

  const declare = (n: NewIncident) => {
    const id = nextId(incidents);
    const t = now + 60_000;
    setNow(t);
    const at = new Date(t).toISOString();
    const created: Incident = { id, ...n, status: "investigating", commander: ME, startedAt: at, timeline: [{ at, text: "Declared and took command", by: ME }] };
    setIncidents((all) => [created, ...all]);
    onIncidentChange?.(id, created);
    setSelectedId(id);
    // Make sure the new incident shows in the list.
    setStatus("all");
    setText("");
    setSeverities([]);
    setService("");
    setDeclaring(false);
    toast({ title: `${id} declared`, description: n.title, tone: "success" });
  };

  const select = (id: string) => {
    setSelectedId(id);
    if (!wide) setSheetOpen(true);
  };
  // Closing the phone sheet returns focus to the row that opened it; when a change has moved that row out of the
  // filtered list, focus goes to the incident's row if shown, else to the search box, never to the page.
  const onSheetChange = (o: boolean) => {
    setSheetOpen(o);
    if (o) return;
    requestAnimationFrame(() => {
      const el = root.current;
      const a = document.activeElement;
      // Focus still on a button of the closed sheet counts as lost too: the browser only moves it off later.
      const lost = !a || a === document.body || !a.isConnected || Boolean(a.closest("dialog:not([open])"));
      if (!el || !lost) return;
      const row = selectedId ? el.querySelector<HTMLButtonElement>(`button[data-incident="${CSS.escape(selectedId)}"]`) : null;
      (row ?? searchBox.current)?.focus({ preventScroll: true });
    });
  };
  const clearFilters = () => {
    setText("");
    setSeverities([]);
    setService("");
    setStatus("all");
    searchBox.current?.focus();
  };
  const inspector = (headingId?: string) =>
    selected ? (
      <IncidentInspector
        key={selected.id}
        incident={selected}
        now={now}
        headingId={headingId}
        onAdvance={() => advance(selected)}
        onEscalate={() => escalate(selected)}
        onTakeCommand={() => takeCommand(selected)}
        onPost={(note) => post(selected, note)}
      />
    ) : null;

  const Main = embedded ? "div" : "main";

  return (
    <div
      ref={root}
      className={cn("@container/ic flex flex-col overflow-hidden bg-background text-foreground", layout === "fill" ? "h-full" : "h-dvh", className)}
    >
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-b border-border px-4 py-3">
        <div className="flex min-w-0 flex-col @[40rem]/ic:flex-row @[40rem]/ic:items-baseline @[40rem]/ic:gap-2.5">
          <h1 className="text-[17px] font-semibold tracking-[-0.01em]">Incidents</h1>
          <p className="text-[12.5px] whitespace-nowrap text-muted-foreground tabular-nums">
            {open} investigating{sev1 > 0 && <span className="text-red-700 dark:text-red-400"> · {sev1} SEV 1 open</span>}
          </p>
        </div>
        {/* Narrow: title and Declare share the first line, the status switch takes the second. Wide: one line. */}
        <Button size="sm" icon={<Plus />} onClick={() => setDeclaring(true)} className="order-2 ms-auto @[56rem]/ic:order-3 @[56rem]/ic:ms-0">
          Declare incident
        </Button>
        <div className="order-3 w-full @[56rem]/ic:order-2 @[56rem]/ic:ms-auto @[56rem]/ic:w-auto">
          <div className="max-w-full overflow-x-auto">
            <SegmentedControl
              aria-label="Show"
              size="sm"
              value={status}
              onValueChange={(v) => setStatus(v as IncidentStatus | "all")}
              options={(["all", ...STATUS_ORDER] as const).map((s) => ({
                value: s,
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    {s === "all" ? "All" : STATUS_LABEL[s]}
                    <span className="hidden text-[11px] text-muted-foreground tabular-nums @[30rem]/ic:inline">{count(s)}</span>
                  </span>
                ),
              }))}
            />
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <Main aria-label={embedded ? name("Incident list") : undefined} role={embedded ? "region" : undefined} className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
            <Input
              ref={searchBox}
              type="search"
              size="sm"
              icon={<Search />}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Search title, id, service, person"
              aria-label="Search incidents"
              className="min-w-0 flex-[1_1_14rem]"
            />
            <div role="group" aria-label="Severity" className="flex gap-1">
              {SEVERITIES.map((s) => {
                const on = severities.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSeverities((all) => (on ? all.filter((x) => x !== s) : [...all, s].sort()))}
                    className={cn(
                      "h-7 rounded-md border px-2 text-[12px] font-medium whitespace-nowrap tabular-nums transition-colors duration-(--su-dur-fast) pointer-coarse:h-9",
                      on ? "border-foreground bg-foreground text-background" : "border-border bg-background text-muted-foreground hover:text-foreground",
                      focusRing,
                    )}
                  >
                    SEV {s}
                  </button>
                );
              })}
            </div>
            <Select
              size="sm"
              aria-label="Service"
              value={service}
              onChange={(e) => setService(e.target.value)}
              options={[{ value: "", label: "All services" }, ...SERVICES.map((s) => ({ value: s, label: s }))]}
              className="w-40 flex-none"
            />
            <p role="status" className="ms-auto text-[12px] whitespace-nowrap text-muted-foreground tabular-nums">
              {visible.length} of {incidents.length}
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <IncidentRows
              incidents={visible}
              selectedId={wide || sheetOpen ? selectedId : null}
              now={now}
              onSelect={select}
              onMove={(id) => wide && setSelectedId(id)}
              empty={
                <div className="grid justify-items-center gap-3 px-6 py-16 text-center">
                  <p className="text-[14px] font-medium">No incidents match</p>
                  <p className="max-w-xs text-[13px] text-muted-foreground">{filtered ? "Nothing fits these filters. A quiet night, or a filter too narrow." : "Nothing is on fire. Declared incidents show up here."}</p>
                  {filtered && (
                    <Button size="sm" variant="secondary" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  )}
                </div>
              }
            />
          </div>
        </Main>

        <ResizeHandle width={width} min={MIN_W} max={MAX_W} onWidth={setWidth} label="Resize incident details" />
        <aside aria-label={name("Incident details")} style={{ width }} className="hidden min-h-0 flex-none overflow-y-auto overscroll-contain bg-card p-5 @[64rem]/ic:block">
          {inspector() ?? (
            <div className="grid h-full place-items-center text-center">
              <p className="text-[13px] text-muted-foreground">Pick an incident to see its details and timeline.</p>
            </div>
          )}
        </aside>
      </div>

      {!wide && selected && (
        <Sheet open={sheetOpen} onOpenChange={onSheetChange} side="bottom" label={selected.title} title="Incident details" bodyClassName="px-5 pt-1 pb-6">
          {inspector(sheetHeading)}
        </Sheet>
      )}
      <Sheet open={declaring} onOpenChange={setDeclaring} side="right" title="Declare an incident" description="You take command. Others can take it from you.">
        {declaring && <DeclareForm onSubmit={declare} onCancel={() => setDeclaring(false)} />}
      </Sheet>
    </div>
  );
}
