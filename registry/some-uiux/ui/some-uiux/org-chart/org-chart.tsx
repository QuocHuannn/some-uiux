"use client";
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/org-chart/org-chart.tsx at 5752467.
   Rewritten for some-uiux: one ARIA tree drawn as a chart or, where there is no room, as an indented list; open posts,
   head counts, the kit's canvas, combobox and avatars, and no animation library. */

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Combobox } from "@/components/ui/some-uiux/combobox";
import { CanvasGrid, trackPointer, useElementSize, usePanZoom, ZoomControls } from "@/components/ui/some-uiux/canvas-kit/use-canvas";
import { boundsOf, fitView, zoomAt, type View } from "@/components/ui/some-uiux/canvas-kit/viewport";
import { edgePath, headcount, indexOrg, layoutOrg, managersOf, NODE_H, NODE_W, visibleOrg, type OrgEntry, type OrgPerson, type Spot } from "./org-chart-utils";

export * from "./org-chart-utils";

export interface OrgChartProps {
  /** The person at the top, with everyone else in `reports`. Keep the object stable between renders. */
  root: OrgPerson;
  /** Names the chart for screen readers, such as "Riverside School staff". */
  label: string;
  /** Levels open at first: 1 shows the top person's reports. Default 2. */
  defaultDepth?: number;
  /** A colour per team name. Default: the chart colours, in the order teams appear. */
  teamColors?: Readonly<Record<string, string>>;
  /** Id of the person whose profile is open. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (person: OrgPerson | null) => void;
  /** "auto" (default) draws the chart from 640px and the list below. */
  view?: "auto" | "chart" | "list";
  /** Height in px. Default 560. */
  height?: number;
  /** For the local time in the profile. Default "en-US". */
  locale?: string;
  /** Buttons or lines at the end of the profile. */
  renderExtra?: (person: OrgPerson) => ReactNode;
  className?: string;
}

const LIST_BELOW = 640;
const PROFILE_W = 304;
const LIST_PROFILE_H = 264;
const glideCss = `${MOTION.glide}ms ${EASE.glide}`;
const HUES = ["var(--chart-1)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-2)"];

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3.5 transition-transform duration-(--su-dur) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);
const Search = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3 3" />
  </svg>
);

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function OrgChart({ root, label, defaultDepth = 2, teamColors, selected: selectedProp, defaultSelected = null, onSelect, view = "auto", height = 560, locale = "en-US", renderExtra, className }: OrgChartProps) {
  const index = useMemo(() => indexOrg(root), [root]);
  // Null until somebody folds or opens: the people can come after mount, and start as deep as the ones there at first.
  const [ownOpen, setOpen] = useState<ReadonlySet<string> | null>(null);
  const [firstPicked] = useState(selectedProp ?? defaultSelected);
  const startOpen = useMemo<ReadonlySet<string>>(() => {
    const ids = [...index.values()].filter((e) => e.depth < defaultDepth && e.person.reports?.length).map((e) => e.person.id);
    // A profile that is open from the start has to be in sight.
    return new Set(firstPicked ? [...ids, ...managersOf(index, firstPicked)] : ids);
  }, [index, defaultDepth, firstPicked]);
  const open = ownOpen ?? startOpen;
  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelected);
  const selected = selectedProp !== undefined ? selectedProp : ownSelected;
  const picked = selected ? index.get(selected) : undefined;
  const [stop, setStop] = useState<string>(selected ?? root.id);

  const box = useRef<HTMLDivElement>(null);
  const size = useElementSize(box);
  const list = view === "list" || (view === "auto" && size.w > 0 && size.w < LIST_BELOW);
  const visible = useMemo(() => visibleOrg(root, open), [root, open]);
  const { spots, edges } = useMemo(() => layoutOrg(root, open), [root, open]);
  const tabStop = visible.includes(stop) ? stop : root.id;
  const hues = useMemo(() => {
    const teams = [...new Set([...index.values()].map((e) => e.person.team).filter((t): t is string => !!t))];
    return new Map(teams.map((t, i) => [t, teamColors?.[t] ?? HUES[i % HUES.length]!]));
  }, [index, teamColors]);
  const count = useMemo(() => headcount(index), [index]);

  /* ── Camera ── */
  const [cam, setCam] = useState<View>({ x: 0, y: 0, k: 1 });
  const [gliding, setGliding] = useState(false);
  const world = useRef<HTMLDivElement>(null);
  /** Freezes a glide where it is drawn, so the hand takes over without a jump. */
  const grab = () => {
    if (!gliding || !world.current) return;
    const m = new DOMMatrixReadOnly(getComputedStyle(world.current).transform);
    setCam({ x: m.m41, y: m.m42, k: m.a || 1 });
    setGliding(false);
  };
  const moveTo = (v: View) => {
    setGliding(true);
    setCam(v);
  };
  const { panning, handlers } = usePanZoom(box, {
    view: cam,
    setView: (update) => {
      setGliding(false);
      setCam(update);
    },
    enabled: !list,
    ignore: "[data-canvas-ui],[data-org-node]",
  });
  const rects = (from: ReadonlyMap<string, Spot>) => boundsOf([...from.values()].map((s) => ({ ...s, w: NODE_W, h: NODE_H })));
  const pad = { t: 28, b: 60, l: 28, r: picked && size.w > 860 ? PROFILE_W + 40 : 28 };
  const fit = (from = spots) => fitView(rects(from), size, pad);
  const centre = (s: Spot, k: number, hasProfile: boolean): View => ({ k, x: (size.w - (hasProfile ? PROFILE_W + 12 : 0)) / 2 - (s.x + NODE_W / 2) * k, y: size.h / 2 - (s.y + NODE_H / 2) * k });
  const placed = useRef<{ root: OrgPerson; cam: View; selected: string | null } | null>(null);
  // As soon as the size is known, and again for another tree (it can come or fill in after mount) while nobody moved the
  // view, folded a branch or picked somebody.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const was = placed.current;
    if (list || !size.w || (was && (was.root === root || (was.root.id === root.id && (was.cam !== cam || was.selected !== selected || ownOpen))))) return;
    const v = fit();
    const start = spots.get(selected ?? root.id)!;
    // Too small to read when it all fits: start at the top person, or at the one who is picked.
    const next = v.k >= 0.6 ? v : selected ? centre(start, 0.85, true) : { k: 0.85, x: size.w / 2 - (start.x + NODE_W / 2) * 0.85, y: 28 };
    placed.current = { root, cam: next, selected };
    setCam(next);
  });
  const reveal = (id: string) => {
    const s = spots.get(id);
    if (!s || list) return;
    const left = s.x * cam.k + cam.x;
    const top = s.y * cam.k + cam.y;
    const over = (from: number, len: number, lo: number, hi: number) => (from < lo ? lo - from : from + len > hi ? hi - from - len : 0);
    const dx = over(left, NODE_W * cam.k, 16, size.w - (picked ? PROFILE_W + 28 : 16));
    const dy = over(top, NODE_H * cam.k, 16, size.h - 56);
    if (dx || dy) moveTo({ ...cam, x: cam.x + dx, y: cam.y + dy });
  };

  /* ── Tree ── */
  const focusId = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!focusId.current) return;
    const el = box.current?.querySelector<HTMLElement>(`[data-org-node="${CSS.escape(focusId.current)}"]`);
    focusId.current = null;
    el?.focus({ preventScroll: !list });
  });
  /** Focus lands after the next render, when the person may have just been unfolded. */
  const [, wake] = useState(0);
  const focus = (id: string) => {
    focusId.current = id;
    setStop(id);
    wake((n) => n + 1);
  };
  const known = !!picked; // the person can come after mount
  // In the list the profile lies over the lower part: bring the person it is about above it, without moving the page.
  useLayoutEffect(() => {
    const el = list && selected ? box.current?.querySelector<HTMLElement>(`[data-org-node="${CSS.escape(selected)}"]`) : null;
    if (!el || !box.current) return;
    const top = el.offsetTop;
    const room = box.current.clientHeight - LIST_PROFILE_H - 16;
    if (top < box.current.scrollTop) box.current.scrollTop = top - 8;
    else if (top + el.offsetHeight > box.current.scrollTop + room) box.current.scrollTop = top + el.offsetHeight - room;
  }, [list, selected, known]);
  /** The person this component picked itself. Any other change of `selected` comes from the page. */
  const ours = useRef(selected);
  const seen = useRef(selected);
  useLayoutEffect(() => {
    if (seen.current === selected) return;
    seen.current = selected;
    if (!selected || !index.has(selected)) return;
    if (ours.current === selected) {
      // The profile has just opened, maybe over the card it is about.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- it needs the layout with the profile open
      if (size.w) reveal(selected);
      return;
    }
    ours.current = selected;
    const next = new Set([...open, ...managersOf(index, selected)]);
    setOpen(next);
    setStop(selected);
    if (!list && size.w) moveTo(centre(layoutOrg(root, next).spots.get(selected)!, Math.max(cam.k, 0.85), true));
    // Only a new `selected` counts; the rest is read as it is at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);
  const select = (id: string | null) => {
    ours.current = id;
    if (selectedProp === undefined) setOwnSelected(id);
    onSelect?.(id ? index.get(id)!.person : null);
  };
  const [folding, setFolding] = useState<{ id: string; from: Spot; to: Spot }[]>([]);
  const setBranch = (id: string, to: boolean) => {
    const next = new Set(open);
    if (to) next.add(id);
    else {
      // The whole branch closes, so it opens again one level at a time.
      for (const other of open) if (other === id || managersOf(index, other).includes(id)) next.delete(other);
      // Focus and the profile never stay on somebody who has just been folded away.
      if (selected && managersOf(index, selected).includes(id)) select(null);
    }
    if (!list) {
      const after = layoutOrg(root, next).spots;
      const a = spots.get(id)!;
      const b = after.get(id)!;
      // The card that was pressed stays under the pointer.
      moveTo({ ...cam, x: cam.x + (a.x - b.x) * cam.k, y: cam.y + (a.y - b.y) * cam.k });
      if (!to && !prefersReducedMotion()) setFolding([...spots].filter(([k]) => !after.has(k)).map(([k, from]) => ({ id: k, from, to: b })));
      else setFolding([]);
    }
    setOpen(next);
    focus(id);
  };
  const go = (id: string) => {
    const next = new Set([...open, ...managersOf(index, id)]);
    setOpen(next);
    select(id);
    setFolding([]);
    if (!list) moveTo(centre(layoutOrg(root, next).spots.get(id)!, Math.max(cam.k, 0.85), true));
    focus(id);
  };
  const onTreeKey = (e: KeyboardEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-org-node]")?.dataset.orgNode;
    const entry = id ? index.get(id) : undefined;
    if (!id || !entry || e.altKey || e.ctrlKey || e.metaKey) return;
    const at = visible.indexOf(id);
    const kids = entry.person.reports?.length ?? 0;
    const to = (next: string | undefined | null) => {
      if (!next) return;
      focus(next);
      reveal(next);
    };
    if (e.key === "ArrowDown") to(visible[at + 1]);
    else if (e.key === "ArrowUp") to(visible[at - 1]);
    else if (e.key === "Home") to(visible[0]);
    else if (e.key === "End") to(visible[visible.length - 1]);
    else if (e.key === "ArrowRight" && kids && !open.has(id)) setBranch(id, true);
    else if (e.key === "ArrowRight") to(kids ? visible[at + 1] : null);
    else if (e.key === "ArrowLeft" && open.has(id)) setBranch(id, false);
    else if (e.key === "ArrowLeft") to(entry.parent);
    else if (e.key === "Enter" || e.key === " ") select(selected === id ? null : id);
    else if (e.key === "Escape" && selected) select(null);
    else if (!list && (e.key === "+" || e.key === "=")) moveTo(zoomAt(cam, cam.k * 1.2, size.w / 2, size.h / 2));
    else if (!list && e.key === "-") moveTo(zoomAt(cam, cam.k / 1.2, size.w / 2, size.h / 2));
    else if (!list && e.key === "0") moveTo(fit());
    else return;
    e.preventDefault();
  };

  // A drag that starts on a card moves the chart too; a press that did not move is a click.
  const dragged = useRef(false);
  const untrack = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => untrack.current?.(), []);
  const onNodeDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    dragged.current = false;
    const start = { x: e.clientX, y: e.clientY };
    let last = start;
    untrack.current = trackPointer(
      e,
      (x, y) => {
        if (!dragged.current && Math.hypot(x - start.x, y - start.y) < 5) return;
        if (!dragged.current) setGliding(false);
        dragged.current = true;
        const [dx, dy] = [x - last.x, y - last.y];
        last = { x, y };
        setCam((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
      },
      // The click of this press comes first; one without a press, from a screen reader, must not be mistaken for its end.
      () => setTimeout(() => (dragged.current = false)),
    );
  };
  // The cards are memoised: panning re-renders the frame, not every person in it.
  const actions = useRef({ select, setBranch, selected, open });
  useLayoutEffect(() => {
    actions.current = { select, setBranch, selected, open };
  });
  const [press] = useState(() => (id: string, toggle: boolean) => {
    if (dragged.current) return;
    const a = actions.current;
    if (toggle) a.setBranch(id, !a.open.has(id));
    else {
      setStop(id);
      a.select(a.selected === id ? null : id);
    }
  });

  const options = useMemo(() => [...index.values()].map(({ person: p }) => ({ value: p.id, label: p.name, description: [p.title, p.team].filter(Boolean).join(" · "), keywords: [p.title, p.team, p.location].filter(Boolean).join(" "), avatar: <Avatar label={p.vacant ? "" : p.name} src={p.avatar} size="sm" shape="circle" decorative /> })), [index]);
  const allOpen = [...index.values()].every((e) => !e.person.reports?.length || open.has(e.person.id));
  const world4 = !list && rects(spots);
  const fits = world4 && world4.w * cam.k + 32 < size.w && world4.h * cam.k + 32 < size.h;
  const items = visible.map((id) => {
    const e = index.get(id)!;
    const spot = spots.get(id)!;
    return (
      <Person
        key={`${list}-${id}`}
        entry={e}
        list={list}
        x={spot.x}
        y={spot.y}
        fromX={e.parent ? spots.get(e.parent)!.x : spot.x}
        fromY={e.parent ? spots.get(e.parent)!.y : spot.y}
        open={open.has(id)}
        selected={selected === id}
        stop={tabStop === id}
        hue={e.person.team ? hues.get(e.person.team) : undefined}
        press={press}
      />
    );
  });

  return (
    <section data-slot="org-chart" aria-label={label} className={cn("@container flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b p-2.5">
        <Combobox aria-label="Find a person" placeholder="Find a person" icon={<Search />} searchable emptyText="Nobody found" options={options} value={null} onValueChange={(id) => requestAnimationFrame(() => go(id))} className="min-w-44 flex-1 @lg:max-w-60" popupClassName="min-w-64" />
        <p className="order-last basis-full px-1 text-[12.5px] text-muted-foreground tabular-nums @lg:order-none @lg:ml-auto @lg:basis-auto">
          {plural(count.people, "person", "people")}
          {count.vacant > 0 && `, ${plural(count.vacant, "open post", "open posts")}`}
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            const next = new Set(allOpen ? [root.id] : [...index.values()].filter((e) => e.person.reports?.length).map((e) => e.person.id));
            if (allOpen && selected && (index.get(selected)?.depth ?? 0) > 1) select(null);
            setFolding([]);
            setOpen(next);
            if (!list) {
              const after = layoutOrg(root, next).spots;
              const v = fit(after);
              const top = after.get(root.id)!;
              moveTo(v.k >= 0.6 ? v : { k: 0.7, x: size.w / 2 - (top.x + NODE_W / 2) * 0.7, y: 28 });
            }
          }}
        >
          {allOpen ? "Fold all" : "Open all"}
        </Button>
      </div>

      <div className="relative" style={{ height }}>
        <div
          ref={box}
          {...(list ? undefined : handlers)}
          onPointerDownCapture={list ? undefined : grab}
          onWheelCapture={list ? undefined : grab}
          className={cn("absolute inset-0", list ? "overflow-y-auto overscroll-contain" : cn("touch-none overflow-clip rounded-b-[min(15px,calc(var(--radius,1rem)*99))] bg-muted/30 select-none", panning ? "cursor-grabbing" : "cursor-grab"), !size.w && "invisible")}
        >
          {list ? (
            <div role="tree" aria-label={label} onKeyDown={onTreeKey} className={cn("p-2", picked && "pb-72")}>
              {items}
            </div>
          ) : (
            <>
              <CanvasGrid view={cam} />
              <div
                ref={world}
                role="tree"
                aria-label={label}
                onKeyDown={onTreeKey}
                onPointerDown={(e) => (e.target as Element).closest("[data-org-node]") && onNodeDown(e)}
                onFocus={(e) => {
                  const el = e.target as HTMLElement;
                  if (el.dataset.orgNode && !focusId.current && el.matches(":focus-visible")) reveal(el.dataset.orgNode);
                }}
                onTransitionEnd={(e) => e.target === e.currentTarget && setGliding(false)}
                className="absolute top-0 left-0 size-0 origin-top-left motion-reduce:!transition-none"
                style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`, transition: gliding ? `transform ${glideCss}` : undefined }}
              >
                <Edges edges={edges} spots={spots} />
                {folding.filter((f) => index.has(f.id)).map((f) => (
                  <Folding key={f.id} {...f} person={index.get(f.id)!.person} onDone={() => setFolding((all) => all.filter((x) => x.id !== f.id))} />
                ))}
                {items}
              </div>
            </>
          )}
        </div>

        {!list && (
          <>
            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end gap-3">
              <ZoomControls view={cam} onZoom={(k) => moveTo(zoomAt(cam, k, size.w / 2, size.h / 2))} onFit={() => moveTo(fit())} className="pointer-events-auto" />
              {hues.size > 1 && (
                <ul aria-label="Teams" className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 rounded-[min(10px,calc(var(--radius,1rem)*99))] border bg-card/95 px-2.5 py-1.5 text-[12px] text-muted-foreground shadow-sm">
                  {[...hues].map(([team, hue]) => (
                    <li key={team} className="flex items-center gap-1.5">
                      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: hue }} />
                      {team}
                    </li>
                  ))}
                </ul>
              )}
              {world4 && !fits && !picked && <Overview spots={spots} bounds={world4} cam={cam} size={size} onMove={(x, y) => { setGliding(false); setCam((v) => ({ ...v, x: size.w / 2 - x * v.k, y: size.h / 2 - y * v.k })); }} />}
            </div>
          </>
        )}
        {picked && (
          <Profile
            key={picked.person.id}
            entry={picked}
            index={index}
            hue={picked.person.team ? hues.get(picked.person.team) : undefined}
            locale={locale}
            list={list}
            onGo={go}
            onClose={() => {
              select(null);
              focus(picked.person.id);
            }}
          >
            {renderExtra?.(picked.person)}
          </Profile>
        )}
      </div>
    </section>
  );
}

/* ── One person: a card on the chart, a row in the list ── */

interface PersonProps {
  entry: OrgEntry;
  list: boolean;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  open: boolean;
  selected: boolean;
  stop: boolean;
  hue?: string;
  press: (id: string, toggle: boolean) => void;
}

const Person = memo(function Person({ entry, list, x, y, fromX, fromY, open, selected, stop, hue, press }: PersonProps) {
  const { person: p, depth, place, siblings } = entry;
  const kids = p.reports?.length ?? 0;
  const el = useRef<HTMLDivElement>(null);
  const start = useRef({ x: fromX, y: fromY, depth });
  // A card that has just been unfolded comes out of its manager.
  useLayoutEffect(() => {
    const s = start.current;
    if (list || s.depth === 0 || prefersReducedMotion()) return;
    const run = el.current?.animate([{ transform: `translate(${s.x}px, ${s.y}px) scale(.9)`, opacity: 0 }, {}], { duration: MOTION.glide, easing: EASE.glide });
    return () => run?.cancel();
  }, [list]);

  const item = {
    ref: el,
    role: "treeitem",
    "data-org-node": p.id,
    "aria-level": depth + 1,
    "aria-posinset": place,
    "aria-setsize": siblings,
    "aria-expanded": kids ? open : undefined,
    "aria-selected": selected,
    tabIndex: stop ? 0 : -1,
    onClick: (e: { target: EventTarget }) => press(p.id, !!(e.target as Element).closest("[data-org-toggle]")),
  } as const;
  const face = <Avatar label={p.vacant ? "" : p.name} src={p.avatar} size="md" shape="circle" decorative className={cn(!list && "size-9", p.vacant && "opacity-60")} />;
  const text = (
    <span className="min-w-0 flex-1">
      <span className={cn("block truncate text-[13.5px] leading-tight font-medium", p.vacant && "text-muted-foreground italic")}>{p.name}</span>
      <span className="mt-0.5 flex items-center gap-1.5 text-[12px] leading-tight text-muted-foreground">
        {hue && !list && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ background: hue }} />}
        <span className="truncate">{p.title}</span>
      </span>
      {kids > 0 && <span className="sr-only">, {plural(kids, "direct report", "direct reports")}</span>}
    </span>
  );
  if (list)
    return (
      <div {...item} className={cn("relative flex min-h-13 cursor-pointer items-center gap-2.5 rounded-xl py-1.5 pr-2.5", selected ? "bg-muted" : "hover:bg-muted/50", focusRing, "focus-visible:-outline-offset-2")} style={{ paddingLeft: depth * 18 + 36 }}>
        {Array.from({ length: depth }, (_, i) => (
          <span key={i} aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ left: i * 18 + 18 }} />
        ))}
        {kids > 0 && (
          <span data-org-toggle="" aria-hidden="true" className="absolute inset-y-0 grid w-9 place-items-center text-muted-foreground" style={{ left: depth * 18 }}>
            <Chevron open={open} />
          </span>
        )}
        {face}
        {text}
        {kids > 0 && !open && <span aria-hidden="true" className="text-[12px] text-muted-foreground tabular-nums">{kids}</span>}
      </div>
    );
  return (
    <div
      {...item}
      className={cn(
        "absolute top-0 left-0 flex cursor-pointer items-center gap-2.5 rounded-xl border bg-card pr-2 pl-3 text-left transition-[box-shadow,border-color] motion-reduce:!transition-none",
        p.vacant ? "border-dashed shadow-none" : "shadow-xs",
        selected ? "border-[color:var(--su-accent,var(--primary))] shadow-[0_0_0_1px_var(--su-accent,var(--primary))]" : "hover:border-foreground/25",
        focusRing,
      )}
      style={{ width: NODE_W, height: NODE_H, transform: `translate(${x}px, ${y}px)`, transition: `transform ${glideCss}` }}
    >
      {face}
      {text}
      {kids > 0 && (
        <span data-org-toggle="" aria-hidden="true" title={open ? "Fold" : `Show ${kids}`} className={cn("grid h-7 min-w-7 place-items-center rounded-full px-1.5 text-[12px] font-medium tabular-nums transition-colors", open ? "text-muted-foreground hover:bg-muted" : "bg-foreground text-background hover:bg-foreground/85")}>
          {open ? <Chevron open /> : kids}
        </span>
      )}
    </div>
  );
});

/** A card on its way back into the manager who was folded. Decoration only. */
function Folding({ from, to, person, onDone }: { from: Spot; to: Spot; person: OrgPerson; onDone: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useLayoutEffect(() => {
    const run = el.current?.animate([{ transform: `translate(${from.x}px, ${from.y}px)`, opacity: 1 }, { transform: `translate(${to.x}px, ${to.y}px) scale(.9)`, opacity: 0 }], { duration: MOTION.slow, easing: EASE.out, fill: "forwards" });
    if (!run) return;
    run.onfinish = () => done.current();
    return () => run.cancel();
  }, [from.x, from.y, to.x, to.y]);
  return (
    <div ref={el} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 flex items-center gap-2.5 rounded-xl border bg-card px-3" style={{ width: NODE_W, height: NODE_H, transform: `translate(${from.x}px, ${from.y}px)` }}>
      <Avatar label={person.vacant ? "" : person.name} src={person.avatar} size="md" shape="circle" decorative className="size-9" />
      <span className="truncate text-[13.5px] font-medium">{person.name}</span>
    </div>
  );
}

const Edges = memo(function Edges({ edges, spots }: { edges: { from: string; to: string; stacked: boolean }[]; spots: ReadonlyMap<string, Spot> }) {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute top-0 left-0 size-px overflow-visible">
      {edges.map((e) => {
        const d = edgePath(spots.get(e.from)!, spots.get(e.to)!, e.stacked);
        // Where CSS can animate `d` the line stretches with its cards; elsewhere it is simply redrawn.
        return <path key={e.to} d={d} fill="none" stroke="color-mix(in oklab, var(--foreground) 26%, var(--card))" strokeWidth="1.5" strokeLinejoin="round" className="animate-in fade-in motion-reduce:!transition-none" style={{ d: `path("${d}")`, transition: `d ${glideCss}` } as CSSProperties} />;
      })}
    </svg>
  );
});

/** The whole chart in small, with the part on screen marked. A shortcut for the pointer; the keyboard moves the view by moving focus. */
function Overview({ spots, bounds, cam, size, onMove }: { spots: ReadonlyMap<string, Spot>; bounds: { w: number; h: number }; cam: View; size: { w: number; h: number }; onMove: (x: number, y: number) => void }) {
  const k = Math.min(150 / bounds.w, 84 / bounds.h);
  const at = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onMove((e.clientX - r.left) / k, (e.clientY - r.top) / k);
  };
  return (
    <div aria-hidden="true" className="pointer-events-auto ml-auto hidden shrink-0 overflow-hidden rounded-[min(10px,calc(var(--radius,1rem)*99))] border bg-card/95 p-2 shadow-sm md:block">
      <svg
        width={bounds.w * k}
        height={bounds.h * k}
        className="block cursor-pointer touch-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          at(e);
        }}
        onPointerMove={(e) => e.buttons > 0 && at(e)}
      >
        <rect width="100%" height="100%" fill="transparent" />
        {[...spots].map(([id, s]) => (
          <rect key={id} x={s.x * k} y={s.y * k} width={NODE_W * k} height={NODE_H * k} rx="1" className="fill-foreground/25" />
        ))}
        <rect x={(-cam.x / cam.k) * k} y={(-cam.y / cam.k) * k} width={(size.w / cam.k) * k} height={(size.h / cam.k) * k} rx="2" className="fill-foreground/5 stroke-foreground/50" />
      </svg>
    </div>
  );
}

/* ── Profile ── */

function Profile({ entry, index, hue, locale, list, onGo, onClose, children }: { entry: OrgEntry; index: ReadonlyMap<string, OrgEntry>; hue?: string; locale: string; list: boolean; onGo: (id: string) => void; onClose: () => void; children?: ReactNode }) {
  const p = entry.person;
  const manager = entry.parent ? index.get(entry.parent)?.person : undefined;
  const reports = p.reports ?? [];
  // The clock is the reader's: read after mount, then kept to the minute.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const read = () => setNow(new Date());
    read();
    const t = setInterval(read, 15_000);
    return () => clearInterval(t);
  }, []);
  const local = p.timeZone && now ? new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", weekday: "short", timeZone: p.timeZone }).format(now) : null;
  const rows: [string, ReactNode][] = [];
  if (p.team) rows.push(["Team", <span key="t" className="inline-flex items-center gap-1.5">{hue && <span aria-hidden="true" className="size-2 rounded-full" style={{ background: hue }} />}{p.team}</span>]);
  if (p.location) rows.push(["Where", <>{p.location}{local && <span className="block text-muted-foreground tabular-nums">{local} there</span>}</>]);
  else if (local) rows.push(["Local time", local]);
  if (p.email) rows.push(["Email", <a key="e" href={`mailto:${p.email}`} className={cn("rounded underline decoration-foreground/25 underline-offset-2 [overflow-wrap:anywhere] hover:decoration-foreground", focusRing)}>{p.email}</a>]);
  if (p.phone) rows.push(["Phone", <a key="p" href={`tel:${p.phone.replace(/[^+\d]/g, "")}`} className={cn("rounded underline decoration-foreground/25 underline-offset-2 tabular-nums hover:decoration-foreground", focusRing)}>{p.phone}</a>]);
  return (
    <aside
      aria-label={`Profile of ${p.name}`}
      data-canvas-ui=""
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onClose();
      }}
      className={cn("absolute flex flex-col overflow-y-auto overscroll-contain rounded-xl border bg-card p-4 shadow-lg", list ? "inset-x-2 bottom-2" : "top-3 right-3 max-h-[calc(100%-24px)]")}
      style={list ? { maxHeight: LIST_PROFILE_H } : { width: PROFILE_W }}
    >
      <div className="flex items-start gap-3">
        <Avatar label={p.vacant ? "" : p.name} src={p.avatar} size="lg" shape="circle" decorative />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[15px] leading-snug font-semibold [overflow-wrap:anywhere]">{p.name}</p>
          <p className="text-[13px] leading-snug text-muted-foreground">{p.title}</p>
        </div>
        <Button variant="ghost" size="sm" className="-mt-1 -mr-1.5" aria-label="Close profile" icon={<Cross />} onClick={onClose} />
      </div>
      {rows.length > 0 && (
        <dl className="mt-3.5 grid grid-cols-[4rem_minmax(0,1fr)] gap-y-1.5 text-[13px] leading-snug">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {manager && <Link title="Reports to" people={[manager]} onGo={onGo} />}
      {reports.length > 0 && <Link title={entry.below > reports.filter((r) => !r.vacant).length ? `Direct reports (${entry.below} people in all)` : "Direct reports"} people={reports} onGo={onGo} />}
      {children && <div className="mt-4">{children}</div>}
    </aside>
  );
}

function Link({ title, people, onGo }: { title: string; people: readonly OrgPerson[]; onGo: (id: string) => void }) {
  return (
    <div className="mt-4">
      <p className="text-[12px] text-muted-foreground">{title}</p>
      <ul className="-mx-1.5 mt-1">
        {people.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onGo(r.id)} className={cn("flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-left hover:bg-muted", focusRing)}>
              <Avatar label={r.vacant ? "" : r.name} src={r.avatar} size="sm" shape="circle" decorative />
              <span className="min-w-0 truncate text-[13px]">
                {r.name} <span className="text-muted-foreground">{r.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default OrgChart;
