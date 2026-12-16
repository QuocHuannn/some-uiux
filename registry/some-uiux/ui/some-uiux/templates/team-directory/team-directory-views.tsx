"use client";
/** @registry part-of="template-team-directory" */
/**
 * The three pages of TeamDirectoryTemplate: People (hub clocks, search, crew filter, cards by hub or a sortable
 * table), reporting lines where a card dropped on someone makes them its lead, and Leave (requests to approve, the
 * next five weeks and what is already approved).
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CREWS, HUBS, daysIn, isoDay, type Leave, type Person } from "./team-directory-data";
import { ICON, PresenceLabel, below, clock, glyph, hubOf, isoAt, onShiftCount, presenceOf, shortDate } from "./team-directory-parts";

const DAY = 86_400_000;

export function PageHead({ title, lead, headingRef, children }: { title: string; lead: string; headingRef?: Ref<HTMLHeadingElement>; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 ref={headingRef} tabIndex={-1} className="text-[19px] leading-6 font-semibold tracking-[-0.01em] outline-none">
          {title}
        </h1>
        <p className="text-[14px] leading-[22px] text-muted-foreground">{lead}</p>
      </div>
      {children}
    </header>
  );
}

/* ── People ── */

type SortKey = "name" | "crew" | "hub" | "presence" | "since";

export interface PeopleViewProps {
  people: Person[];
  leave: Leave[];
  now: Date;
  hub: string | null;
  onHub: (hub: string | null) => void;
  onOpen: (person: Person) => void;
  headingRef?: Ref<HTMLHeadingElement>;
}

export function PeopleView({ people, leave, now, hub, onHub, onOpen, headingRef }: PeopleViewProps) {
  const [query, setQuery] = useState("");
  const [crew, setCrew] = useState("all");
  const [layout, setLayout] = useState<"cards" | "table">("cards");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "name", dir: 1 });
  const [active, setActive] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const countId = useId();

  // "/" anywhere on the page goes to the search field.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t.closest("input, textarea, select, [contenteditable=true]")) return;
      e.preventDefault();
      search.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const shown = people.filter((p) => (hub === null || p.hub === hub) && (crew === "all" || p.crew === crew) && (q === "" || [p.name, p.title, p.crew, hubOf(p).name, ...p.skills].some((s) => s.toLowerCase().includes(q))));
  // Cards read hub by hub; the roving card falls back to the first one shown when its person is filtered away.
  const ordered = HUBS.flatMap((h) => shown.filter((p) => p.hub === h.id));
  const current = shown.some((p) => p.id === active) ? active : (ordered[0]?.id ?? null);

  const presenceRank = { shift: 0, off: 1, leave: 2, soon: 3 } as const;
  const sorted = [...shown].sort((a, b) => {
    const k = sort.key;
    const v =
      k === "name" ? a.name.localeCompare(b.name)
      : k === "crew" ? a.crew.localeCompare(b.crew) || a.name.localeCompare(b.name)
      : k === "hub" ? hubOf(a).name.localeCompare(hubOf(b).name) || a.name.localeCompare(b.name)
      : k === "since" ? a.since.localeCompare(b.since)
      : presenceRank[presenceOf(a, leave, now).kind] - presenceRank[presenceOf(b, leave, now).kind] || a.name.localeCompare(b.name);
    return v * sort.dir;
  });

  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const cards = [...(list.current?.querySelectorAll<HTMLElement>("[data-card]") ?? [])];
    const at = cards.findIndex((c) => c === document.activeElement);
    if (at < 0) return;
    let next = -1;
    if (e.key === "ArrowRight") next = Math.min(cards.length - 1, at + 1);
    else if (e.key === "ArrowLeft") next = Math.max(0, at - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = cards.length - 1;
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      // The nearest card in the next row up or down, by centre.
      const box = (el: HTMLElement) => el.getBoundingClientRect();
      const me = box(cards[at]!);
      const cx = me.left + me.width / 2;
      const down = e.key === "ArrowDown";
      const rows = cards.map((c, i) => ({ i, b: box(c) })).filter(({ b }) => (down ? b.top > me.top + 4 : b.top < me.top - 4));
      if (rows.length) {
        const rowTop = down ? Math.min(...rows.map((r) => r.b.top)) : Math.max(...rows.map((r) => r.b.top));
        const row = rows.filter((r) => Math.abs(r.b.top - rowTop) < 4);
        next = row.reduce((best, r) => (Math.abs(r.b.left + r.b.width / 2 - cx) < Math.abs(best.b.left + best.b.width / 2 - cx) ? r : best)).i;
      }
    } else return;
    e.preventDefault();
    if (next < 0) return;
    setActive(cards[next]!.dataset.card!);
    cards[next]!.focus();
  };

  const header = (key: SortKey, label: string, className?: string) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={cn("px-3 py-2 text-left text-[12px] font-medium text-muted-foreground", className)}>
      <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? ((-s.dir) as 1 | -1) : 1 }))} className={cn("-mx-1 flex items-center gap-1 rounded px-1 hover:text-foreground", focusRing)}>
        {label}
        <span aria-hidden="true" className={cn("text-[10px]", sort.key !== key && "opacity-0")}>
          {sort.dir === 1 ? "▲" : "▼"}
        </span>
      </button>
    </th>
  );

  const card = (p: Person) => (
    <li key={p.id}>
      <button
        type="button"
        data-card={p.id}
        tabIndex={p.id === current ? 0 : -1}
        onFocus={() => setActive(p.id)}
        onClick={() => onOpen(p)}
        aria-label={`${p.name}, ${p.title}, ${p.crew}, ${presenceOf(p, leave, now).word}`}
        className={cn("flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-3.5 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/50", focusRing)}
      >
        <span className="flex items-center gap-3">
          <Avatar label={p.name} size="md" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[14px] font-medium">{p.name}</span>
            <span className="truncate text-[12.5px] text-muted-foreground">{p.title}</span>
          </span>
        </span>
        <span className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
          <span className="truncate text-[12px] text-muted-foreground">{p.crew}</span>
          <PresenceLabel presence={presenceOf(p, leave, now)} className="flex-none" />
        </span>
      </button>
    </li>
  );

  return (
    <div className="flex w-full flex-col gap-5 px-4 pt-6 pb-10 sm:px-6">
      <PageHead title="People" lead="Everyone at Tallgrass by hub, with the time where they are and whether they are on shift." headingRef={headingRef} />

      <div role="group" aria-label="Hubs" className="grid grid-cols-2 gap-2 @min-[640px]:grid-cols-4">
        <button type="button" aria-pressed={hub === null} onClick={() => onHub(null)} className={cn("flex flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 text-left", hub === null ? "border-primary bg-primary/[0.06]" : "border-border hover:bg-muted/50", focusRing)}>
          <span className="text-[13.5px] font-medium">All hubs</span>
          <span className="text-[12px] text-muted-foreground tabular-nums">{people.length} people</span>
        </button>
        {HUBS.map((h) => {
          const on = onShiftCount(h, people, leave, now);
          const total = people.filter((p) => p.hub === h.id).length;
          return (
            <button key={h.id} type="button" aria-pressed={hub === h.id} aria-label={`${h.name}, ${clock(now, h.timeZone)} local time, ${on} of ${total} on shift`} onClick={() => onHub(hub === h.id ? null : h.id)} className={cn("flex flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 text-left", hub === h.id ? "border-primary bg-primary/[0.06]" : "border-border hover:bg-muted/50", focusRing)}>
              <span className="flex w-full items-baseline justify-between gap-2">
                <span className="text-[13.5px] font-medium">{h.name}</span>
                <span className="text-[13px] tabular-nums">{clock(now, h.timeZone)}</span>
              </span>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                {on} of {total} on shift
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          ref={search}
          type="search"
          size="md"
          icon={glyph(ICON.search)}
          shortcut="/"
          aria-label="Find by name, job or skill"
          placeholder="Find by name, job or skill"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && query) {
              e.preventDefault();
              setQuery("");
            } else if (e.key === "ArrowDown" || e.key === "Enter") {
              const first = list.current?.querySelector<HTMLElement>("[data-card][tabindex='0'], tbody button");
              if (!first) return;
              e.preventDefault();
              first.focus();
            }
          }}
          className="min-w-0 flex-1 basis-[220px]"
        />
        <Select aria-label="Crew" size="md" value={crew} onChange={(e) => setCrew(e.currentTarget.value)} options={[{ value: "all", label: "All crews" }, ...CREWS.map((c) => ({ value: c, label: c }))]} className="w-auto" />
        <SegmentedControl aria-label="Layout" size="md" value={layout} onValueChange={(v) => setLayout(v as "cards" | "table")} options={[{ value: "cards", label: "Cards" }, { value: "table", label: "Table" }]} />
      </div>

      <p id={countId} role="status" aria-live="polite" className="-mt-2 text-[12.5px] text-muted-foreground tabular-nums">
        {shown.length === people.length ? `${people.length} people` : `${shown.length} of ${people.length} people`}
      </p>

      <div ref={list}>
        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-10 text-center">
            <p className="text-[13.5px] text-muted-foreground">Nobody matches. Try another word or hub.</p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCrew("all");
                onHub(null);
                search.current?.focus();
              }}
            >
              Clear the search and filters
            </Button>
          </div>
        ) : layout === "cards" ? (
          <div onKeyDown={move} className="flex flex-col gap-6">
            {HUBS.filter((h) => ordered.some((p) => p.hub === h.id)).map((h) => (
              <section key={h.id} aria-label={h.name} className="flex flex-col gap-2.5">
                <h2 className="flex items-baseline gap-2 text-[13.5px] font-semibold">
                  {h.name}
                  <span className="font-normal text-muted-foreground tabular-nums">
                    {clock(now, h.timeZone)} · {shown.filter((p) => p.hub === h.id).length}
                  </span>
                </h2>
                <ul className="grid gap-2.5 @min-[560px]:grid-cols-2 @min-[900px]:grid-cols-3 @min-[1180px]:grid-cols-4">{shown.filter((p) => p.hub === h.id).map(card)}</ul>
              </section>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-0 border-collapse text-[13px]">
              <caption className="sr-only">People, sorted by {sort.key === "presence" ? "status" : sort.key}</caption>
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  {header("name", "Name")}
                  {header("crew", "Crew", "max-[600px]:hidden")}
                  {header("hub", "Hub", "max-[480px]:hidden")}
                  {header("presence", "Status")}
                  {header("since", "Since", "max-[760px]:hidden")}
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => (
                  <tr key={p.id} className="border-b border-border last:border-b-0 hover:bg-muted/40">
                    <td className="px-3 py-2">
                      <button type="button" onClick={() => onOpen(p)} className={cn("flex min-w-0 items-center gap-2.5 rounded text-left", focusRing)}>
                        <Avatar label={p.name} size="sm" />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate font-medium">{p.name}</span>
                          <span className="truncate text-[12px] text-muted-foreground">{p.title}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground max-[600px]:hidden">{p.crew}</td>
                    <td className="px-3 py-2 whitespace-nowrap tabular-nums max-[480px]:hidden">
                      {hubOf(p).name} <span className="text-muted-foreground">{clock(now, hubOf(p).timeZone)}</span>
                    </td>
                    <td className="px-3 py-2">
                      <PresenceLabel presence={presenceOf(p, leave, now)} />
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-muted-foreground tabular-nums max-[760px]:hidden">
                      {shortDate(p.since)} {p.since.slice(0, 4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Org chart ── */

export interface OrgViewProps {
  people: Person[];
  leave: Leave[];
  now: Date;
  onOpen: (person: Person) => void;
  onLead: (person: Person, lead: string) => void;
  headingRef?: Ref<HTMLHeadingElement>;
}

interface DragState {
  id: string;
  pointerId: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  live: boolean;
  over: string | null;
  touchTimer?: ReturnType<typeof setTimeout>;
}

export function OrgView({ people, leave, now, onOpen, onLead, headingRef }: OrgViewProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const root = people.find((p) => p.lead === null)!;
  const reports = (id: string) => people.filter((p) => p.lead === id);
  const illegal = drag ? new Set([drag.id, ...below(drag.id, people), people.find((p) => p.id === drag.id)?.lead ?? ""]) : new Set<string>();

  const set = (d: DragState | null) => {
    dragRef.current = d;
    setDrag(d);
  };
  useEffect(() => () => clearTimeout(dragRef.current?.touchTimer), []);

  /** The card under the pointer, looking through the one being dragged. */
  const targetAt = (x: number, y: number, dragged: string) => {
    const el = document.elementsFromPoint(x, y).find((n) => (n as HTMLElement).dataset?.node && (n as HTMLElement).dataset.node !== dragged) as HTMLElement | undefined;
    return el?.dataset.node ?? null;
  };

  const down = (e: ReactPointerEvent<HTMLButtonElement>, p: Person) => {
    if (p.lead === null || e.button !== 0) return;
    const d: DragState = { id: p.id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, live: false, over: null };
    // On touch, a short hold starts the drag so a swipe still scrolls.
    if (e.pointerType === "touch") d.touchTimer = setTimeout(() => dragRef.current && set({ ...dragRef.current, live: true }), 350);
    e.currentTarget.setPointerCapture(e.pointerId);
    set(d);
  };
  const moveTo = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.live) {
      if (e.pointerType === "touch") {
        if (Math.hypot(dx, dy) > 8) {
          clearTimeout(d.touchTimer);
          set(null);
        }
        return;
      }
      if (Math.hypot(dx, dy) < 6) return;
    }
    set({ ...d, live: true, dx, dy, over: targetAt(e.clientX, e.clientY, d.id) });
  };
  const up = (e: ReactPointerEvent<HTMLButtonElement>, p: Person) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    clearTimeout(d.touchTimer);
    set(null);
    if (!d.live) return onOpen(p);
    e.preventDefault();
    const over = targetAt(e.clientX, e.clientY, d.id);
    const blocked = new Set([d.id, ...below(d.id, people), p.lead ?? ""]);
    if (!over || blocked.has(over)) return;
    // The card is drawn again under its new lead: keep focus on it if it had focus, instead of dropping to the page.
    const hadFocus = document.activeElement === e.currentTarget;
    onLead(p, over);
    if (hadFocus) requestAnimationFrame(() => chart.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(p.id)}"]`)?.focus());
  };

  const node = (p: Person, depth: number) => {
    const isDragged = drag?.live && drag.id === p.id;
    const canDrop = drag?.live && !illegal.has(p.id);
    const kids = reports(p.id);
    return (
      <li key={p.id} className="flex flex-col gap-1.5">
        <button
          type="button"
          data-node={p.id}
          aria-label={`${p.name}, ${p.title}${kids.length ? `, ${kids.length} report${kids.length === 1 ? "" : "s"}` : ""}, ${presenceOf(p, leave, now).word.toLowerCase()}. Open the profile to change who they report to.`}
          onPointerDown={(e) => down(e, p)}
          onPointerMove={moveTo}
          onPointerUp={(e) => up(e, p)}
          onPointerCancel={() => (clearTimeout(dragRef.current?.touchTimer), set(null))}
          onClick={(e) => {
            // Pointer clicks on someone who can move are handled on pointerup; this is Enter, Space and the top of the chart.
            if (e.detail === 0 || p.lead === null) onOpen(p);
          }}
          onKeyDown={(e) => e.key === "Escape" && drag && set(null)}
          className={cn(
            "relative flex w-full min-w-0 items-center gap-2.5 rounded-xl border bg-card px-3 py-2 text-left select-none",
            p.lead !== null && "cursor-grab touch-pan-y",
            drag?.live && drag.over === p.id && canDrop ? "border-primary bg-primary/[0.08] ring-2 ring-primary/30" : "border-border",
            drag?.live && !canDrop && !isDragged && "opacity-50",
            isDragged && "z-20 cursor-grabbing shadow-lg [transform:translate(var(--su-td-dx),var(--su-td-dy))_rotate(var(--su-td-tilt))] motion-reduce:[transform:translate(var(--su-td-dx),var(--su-td-dy))]",
            focusRing,
          )}
          style={isDragged ? ({ "--su-td-dx": `${drag.dx}px`, "--su-td-dy": `${drag.dy}px`, "--su-td-tilt": `${Math.max(-3, Math.min(3, drag.dx / 60))}deg` } as CSSProperties) : undefined}
        >
          <Avatar label={p.name} size="sm" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[13px] font-medium">{p.name}</span>
            <span className="truncate text-[12px] text-muted-foreground">{p.title}</span>
          </span>
          <span className={cn("size-2 flex-none rounded-full", presenceOf(p, leave, now).kind === "shift" ? "bg-emerald-500" : "bg-muted-foreground/40")} aria-hidden="true" />
        </button>
        {kids.length > 0 && depth > 0 && <ul className="flex flex-col gap-1.5 border-l border-border pl-2">{kids.map((k) => node(k, depth + 1))}</ul>}
      </li>
    );
  };

  return (
    <div className="flex w-full flex-col gap-5 px-4 pt-6 pb-10 sm:px-6">
      <PageHead title="Reporting lines" lead="Who leads whom. Drag someone onto their new lead, or change Led by in their profile. A dot marks who is on shift." headingRef={headingRef} />
      <div ref={chart} className="flex flex-col items-stretch gap-4">
        <ul className="mx-auto w-full max-w-[280px]">{node(root, 0)}</ul>
        <ul className="grid gap-4 @min-[600px]:grid-cols-2 @min-[1000px]:grid-cols-4">
          {reports(root.id).map((p) => (
            <li key={p.id} className="flex min-w-0 flex-col gap-1.5">
              <ul className="flex flex-col gap-1.5">{node(p, 1)}</ul>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ── Leave ── */

export interface LeaveViewProps {
  people: Person[];
  leave: Leave[];
  now: Date;
  onDecide: (request: Leave, state: "approved" | "declined") => void;
  onOpen: (person: Person) => void;
  headingRef?: Ref<HTMLHeadingElement>;
}

export function LeaveView({ people, leave, now, onDecide, onOpen, headingRef }: LeaveViewProps) {
  const ids = useId();
  const nameOf = (id: string) => people.find((p) => p.id === id)!;
  const waiting = leave.filter((l) => l.state === "requested").sort((a, b) => a.from.localeCompare(b.from));
  const today = isoAt(now, "UTC");
  const approved = leave.filter((l) => l.state === "approved" && l.to >= today).sort((a, b) => a.from.localeCompare(b.from));
  /** After a decision the card goes: focus moves to the same button on the next card, else to the list heading. */
  const pending = useRef<{ at: number; action: "approved" | "declined" } | null>(null);
  const waitHead = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (pending.current === null) return;
    const { at, action } = pending.current;
    pending.current = null;
    const cards = listRef.current?.querySelectorAll<HTMLElement>("[data-request]");
    const target = cards?.[Math.min(at, cards.length - 1)]?.querySelector<HTMLElement>(`[data-action="${action}"]`);
    (target ?? waitHead.current)?.focus();
  });

  // Five weeks from this Monday.
  const t0 = isoDay(today);
  const wd = (new Date(t0).getUTCDay() + 6) % 7;
  const start = t0 - wd * DAY;
  const span = 35;
  const inWindow = leave.filter((l) => l.state !== "declined" && isoDay(l.to) >= start && isoDay(l.from) < start + span * DAY);
  const rows = [...new Set(inWindow.map((l) => l.person))];
  const fmtD = (t: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(t));

  const clash = (l: Leave) => {
    const crew = nameOf(l.person).crew;
    return leave.filter((o) => o.id !== l.id && o.state === "approved" && nameOf(o.person).crew === crew && o.from <= l.to && o.to >= l.from).map((o) => nameOf(o.person).name.split(" ")[0]);
  };

  return (
    <div className="flex w-full max-w-[960px] flex-col gap-6 px-4 pt-6 pb-10 sm:px-6">
      <PageHead title="Leave" lead="Requests from your crews, and who is away over the coming weeks." headingRef={headingRef} />
      <section aria-labelledby={`${ids}w`} className="flex flex-col gap-3">
        <h2 id={`${ids}w`} ref={waitHead} tabIndex={-1} className="text-[14px] font-semibold outline-none">
          Needs your OK <span className="font-normal text-muted-foreground tabular-nums">{waiting.length}</span>
        </h2>
        {waiting.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted-foreground">Nothing to decide. New requests land here.</p>
        ) : (
          <ul ref={listRef} className="flex flex-col gap-2">
            {waiting.map((l, i) => {
              const p = nameOf(l.person);
              const others = clash(l);
              return (
                <li key={l.id} data-request={l.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 @min-[640px]:flex-row @min-[640px]:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar label={p.name} size="sm" />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <button type="button" onClick={() => onOpen(p)} className={cn("self-start rounded text-left text-[14px] font-medium hover:underline", focusRing)}>
                        {p.name}
                      </button>
                      <span className="text-[12.5px] text-muted-foreground tabular-nums">
                        {l.kind}, {l.from === l.to ? shortDate(l.from) : `${shortDate(l.from)} to ${shortDate(l.to)}`} · {daysIn(l) === 1 ? "1 day" : `${daysIn(l)} days`}
                      </span>
                      {l.note && <span className="text-[13px]">{l.note}</span>}
                      {others.length > 0 && <span className={cn("text-[12.5px]", STATE_TEXT.blocked)}>{others.join(" and ")} from {p.crew} {others.length === 1 ? "is" : "are"} away then too</span>}
                    </div>
                  </div>
                  <div className="flex flex-none gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={glyph(ICON.close, "size-3.5")}
                      data-action="declined"
                      onClick={() => {
                        pending.current = { at: i, action: "declined" };
                        onDecide(l, "declined");
                      }}
                      aria-label={`Turn down ${p.name}'s ${l.kind.toLowerCase()}`}
                    >
                      Turn down
                    </Button>
                    <Button
                      size="sm"
                      icon={glyph(ICON.check, "size-3.5")}
                      data-action="approved"
                      onClick={() => {
                        pending.current = { at: i, action: "approved" };
                        onDecide(l, "approved");
                      }}
                      aria-label={`Approve ${p.name}'s ${l.kind.toLowerCase()}`}
                    >
                      Approve
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby={`${ids}n`} className="flex flex-col gap-3">
        <h2 id={`${ids}n`} className="text-[14px] font-semibold">
          Who is away, week by week
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border">
          <div className="min-w-[560px] p-3">
            <div aria-hidden="true" className="grid grid-cols-[120px_1fr] gap-2 pb-2">
              <span />
              <div className="relative h-4 text-[11px] text-muted-foreground tabular-nums">
                {[0, 7, 14, 21, 28].map((d) => (
                  <span key={d} className="absolute" style={{ left: `${(d / span) * 100}%` }}>
                    {fmtD(start + d * DAY)}
                  </span>
                ))}
              </div>
            </div>
            <ul className="flex flex-col gap-1.5">
              {rows.map((id) => (
                <li key={id} className="grid grid-cols-[120px_1fr] items-center gap-2">
                  <span className="truncate text-[12.5px]">{nameOf(id).name}</span>
                  <span className="relative h-6 rounded-md bg-muted/50">
                    <span aria-hidden="true" className="absolute -inset-y-1 w-px bg-primary" style={{ left: `${((t0 - start) / DAY / span) * 100}%` }} />
                    {inWindow
                      .filter((l) => l.person === id)
                      .map((l) => {
                        const a = Math.max(0, (isoDay(l.from) - start) / DAY);
                        const b = Math.min(span, (isoDay(l.to) - start) / DAY + 1);
                        return (
                          <span
                            key={l.id}
                            className={cn("absolute inset-y-0.5 flex items-center overflow-hidden rounded px-1.5 text-[11px] whitespace-nowrap", l.state === "approved" ? "bg-[color-mix(in_srgb,var(--primary)_16%,var(--card))] text-foreground" : "border border-dashed border-primary/60 text-muted-foreground")}
                            style={{ left: `${(a / span) * 100}%`, width: `${((b - a) / span) * 100}%` }}
                          >
                            <span className={cn("truncate", b - a < 3 && "sr-only")}>
                              {l.kind}
                              <span className="sr-only">
                                , {l.from === l.to ? shortDate(l.from) : `${shortDate(l.from)} to ${shortDate(l.to)}`}, {l.state === "approved" ? "approved" : "waiting for an OK"}
                              </span>
                            </span>
                          </span>
                        );
                      })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-[12px] text-muted-foreground">Solid bars are approved, dashed ones still need your OK. The line is today.</p>
      </section>

      <section aria-labelledby={`${ids}a`} className="flex flex-col gap-3">
        <h2 id={`${ids}a`} className="text-[14px] font-semibold">
          Booked off <span className="font-normal text-muted-foreground tabular-nums">{approved.length}</span>
        </h2>
        {approved.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted-foreground">Nobody is booked off from today on.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
            {approved.map((l) => {
              const p = nameOf(l.person);
              const now0 = l.from <= today && l.to >= today;
              return (
                <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[13px]">
                  <span className="min-w-0 flex-1 font-medium">{p.name}</span>
                  <span className="text-muted-foreground">{l.kind}</span>
                  {now0 && <span className={cn("text-[12px] font-medium", STATE_TEXT.blocked)}>Away now</span>}
                  <span className="tabular-nums">
                    {l.from === l.to ? shortDate(l.from) : `${shortDate(l.from)} to ${shortDate(l.to)}`} · {daysIn(l) === 1 ? "1 day" : `${daysIn(l)} days`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
