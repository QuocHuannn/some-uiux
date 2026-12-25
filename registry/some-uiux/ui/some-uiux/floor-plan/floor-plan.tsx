"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { useElementSize, usePanZoom, ZoomControls } from "@/components/ui/some-uiux/canvas-kit/use-canvas";
import { zoomAt, type View } from "@/components/ui/some-uiux/canvas-kit/viewport";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { Dropdown, DropdownButton } from "@/components/ui/some-uiux/dropdown";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { boxOf, centreOf, findSpaces, fitFloor, floorBounds, hasShape, holdView, labelFor, nextSpace, pathOf, readingOrder, type PlanFloor, type PlanMark, type PlanSpace, type SpaceState, type WalkKey } from "./floor-plan-utils";

export * from "./floor-plan-utils";

export interface FloorPlanProps {
  floors: readonly PlanFloor[];
  /** Names the plan for screen readers, such as "The Mill, offices". */
  label: string;
  /** Id of the floor on show. Pass it with onFloorChange, or leave it out. */
  floor?: string;
  defaultFloor?: string;
  onFloorChange?: (id: string) => void;
  /** Id of the space that is open. Pass it with onSelect, or leave it out. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (space: PlanSpace | null) => void;
  /** Takes a space that is free, or free soon. Change its `state` in your data; the button waits for a promise and says when it failed. */
  onBook?: (space: PlanSpace, floor: PlanFloor) => void | Promise<unknown>;
  /** Gives back a space that is `yours`. */
  onRelease?: (space: PlanSpace, floor: PlanFloor) => void | Promise<unknown>;
  /** The words for the states, and what the buttons say. */
  words?: Partial<FloorPlanWords>;
  /** More in the details of a space: opening hours, a photo, a link. */
  renderExtra?: (space: PlanSpace, floor: PlanFloor) => ReactNode;
  className?: string;
}

export const FLOOR_PLAN_WORDS = {
  free: "Free",
  soon: "Free soon",
  taken: "Taken",
  yours: "Yours",
  closed: "Closed",
  book: "Book",
  release: "Give back",
  search: "Find a room or a desk",
};
export type FloorPlanWords = typeof FLOOR_PLAN_WORDS;

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const STATES: SpaceState[] = ["free", "soon", "yours", "taken", "closed"];
/** How far the plan zooms in, as a multiple of the whole floor in view. */
const MOST = 8;
/** Fill and edge of each state. Taken and closed also carry stripes, yours a check, so colour is never the only sign. */
const LOOK: Record<SpaceState | "none", { fill: string; stroke: string; text: string }> = {
  free: { fill: "fill-[color-mix(in_srgb,var(--color-emerald-500)_16%,var(--card))]", stroke: "stroke-emerald-600/70 dark:stroke-emerald-400/60", text: "fill-foreground" },
  soon: { fill: "fill-[color-mix(in_srgb,var(--color-amber-500)_16%,var(--card))]", stroke: "stroke-amber-600/70 dark:stroke-amber-400/60", text: "fill-foreground" },
  yours: { fill: "fill-[color:var(--su-accent,var(--primary))]", stroke: "stroke-[color:var(--su-accent,var(--primary))]", text: "fill-[color:var(--su-accent-foreground,var(--primary-foreground))]" },
  taken: { fill: "fill-[color-mix(in_srgb,var(--muted)_80%,var(--card))]", stroke: "stroke-[color-mix(in_srgb,var(--foreground)_22%,transparent)]", text: "fill-muted-foreground" },
  closed: { fill: "fill-[color-mix(in_srgb,var(--muted)_80%,var(--card))]", stroke: "stroke-[color-mix(in_srgb,var(--foreground)_22%,transparent)]", text: "fill-muted-foreground" },
  none: { fill: "fill-card", stroke: "stroke-[color-mix(in_srgb,var(--foreground)_16%,transparent)]", text: "fill-muted-foreground" },
};
const MARKS: Record<PlanMark["icon"], string> = {
  stairs: "M2.5 13.5h3v-3h3v-3h3v-3h2.5",
  lift: "M3 2.5h10v11H3zM6 6.75 8 4.5l2 2.25M6 9.25l2 2.25 2-2.25",
  toilet: "M5 6.25a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M5 8v5M3 8h4M11 6.25a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M9.5 11 11 7.75 12.5 11zM11 11v2",
  entrance: "M8 2.75v8.5M4.5 7.75 8 11.25l3.5-3.5M3 13.5h10",
};

function Swatch({ state }: { state: SpaceState }) {
  return (
    <svg viewBox="0 0 14 14" aria-hidden="true" className="size-3.5 flex-none">
      <rect x="0.75" y="0.75" width="12.5" height="12.5" rx="3" strokeWidth="1.25" className={cn(LOOK[state].fill, LOOK[state].stroke)} />
      {(state === "taken" || state === "closed") && <path d="M4 11 11 4M2.5 7.5 7.5 2.5M6.5 12 12 6.5" className="stroke-[color-mix(in_srgb,var(--foreground)_30%,transparent)]" strokeWidth="1" />}
      {state === "yours" && <path d="m4 7.25 2.2 2L10 5" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-[color:var(--su-accent-foreground,var(--primary-foreground))]" />}
    </svg>
  );
}

export function FloorPlan({ floors, label, floor: floorProp, defaultFloor, onFloorChange, selected: selectedProp, defaultSelected = null, onSelect, onBook, onRelease, words, renderExtra, className }: FloorPlanProps) {
  const uid = useId();
  const t = { ...FLOOR_PLAN_WORDS, ...words };
  const root = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);

  /* ── What is open ── */
  const [ownPick, setOwnPick] = useState<string | null>(defaultSelected);
  const [failed, setFailed] = useState<string | null>(null);
  const picked = selectedProp !== undefined ? selectedProp : ownPick;
  const [ownFloor, setOwnFloor] = useState<string | null>(defaultFloor ?? null);
  const matches = floors.flatMap((f) => f.spaces.filter((s) => s.id === picked).map((space) => ({ floor: f, space })));
  // Two floors may both have a "D1": the one on show counts.
  const at = matches.find((m) => m.floor.id === (floorProp ?? ownFloor)) ?? matches[0] ?? null;
  // The floor somebody chose, else the one of the space that is open, else the first.
  const floor = floors.find((f) => f.id === (floorProp ?? ownFloor)) ?? at?.floor ?? floors[0];
  // A space opened from outside brings its floor along.
  const [seen, setSeen] = useState(picked);
  if (seen !== picked) {
    setSeen(picked);
    if (at && at.floor.id !== floor?.id && floorProp === undefined) setOwnFloor(at.floor.id);
  }
  const goFloor = (id: string) => {
    if (id === floor?.id) return;
    if (floorProp === undefined) setOwnFloor(id);
    onFloorChange?.(id);
  };
  const select = (space: PlanSpace | null, on?: PlanFloor) => {
    if (on) goFloor(on.id);
    setFailed(null);
    if (selectedProp === undefined) setOwnPick(space?.id ?? null);
    onSelect?.(space);
  };

  /* ── What is listed ── */
  const [text, setText] = useState("");
  const [states, setStates] = useState<string[]>([]);
  const [tab, setTab] = useState("plan");
  const searching = text.trim() !== "";
  const has = useMemo(() => STATES.filter((s) => floors.some((f) => f.spaces.some((x) => x.state === s))), [floors]);
  const fits = (s: PlanSpace) => !states.length || (!!s.state && states.includes(s.state));
  const found = useMemo(() => findSpaces(floors, text), [floors, text]);
  // Without a search the list is the floor on show.
  const hits = found.filter((r) => fits(r.space) && (searching || r.floor.id === floor?.id));
  const lit = searching || states.length ? new Set(hits.map((r) => r.space.id)) : null;
  // What is open stays in the list, also when it is not what was asked for: opened on the plan, or booked under "Free".
  const listed = found.filter((r) => hits.includes(r) || (r.space === at?.space && r.floor.id === floor?.id));
  const kept = hits.length > 0 && at?.floor.id === floor?.id && !listed.some((r) => r.space === at?.space);
  const rows = at && kept ? [...listed, at] : listed;
  const elsewhere = hits.length ? 0 : found.filter((r) => fits(r.space)).length;

  const stateText = (s: PlanSpace) => (s.state ? [t[s.state], s.note].filter(Boolean).join(" ") : (s.note ?? ""));
  const spoken = (s: PlanSpace) => [s.name, s.kind, s.seats && `${s.seats} ${s.seats === 1 ? "seat" : "seats"}`, stateText(s)].filter(Boolean).join(", ");

  /* ── Booking ── */
  const [busy, setBusy] = useState<string | null>(null);
  // The button that has the focus. It goes when the space is booked, or taken by somebody else; the focus goes to the space then.
  const button = useRef<{ el: HTMLElement; id: string } | null>(null);
  useEffect(() => {
    const was = button.current;
    if (!was || was.el.isConnected) return;
    button.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    const id = CSS.escape(was.id);
    [...(root.current?.querySelectorAll<HTMLElement>(`[data-row="${id}"] > button, [data-space="${id}"]`) ?? [])].find((el) => el.getClientRects().length)?.focus({ preventScroll: true });
  });
  const act = async (s: PlanSpace, f: PlanFloor, run: (space: PlanSpace, floor: PlanFloor) => void | Promise<unknown>) => {
    if (busy) return;
    setBusy(s.id);
    setFailed(null);
    try {
      await run(s, f);
    } catch {
      setFailed(s.id);
    } finally {
      setBusy(null);
    }
  };

  // The open row comes into sight in the list's own scroller; the page stays where it is.
  useEffect(() => {
    const list = listRef.current;
    const row = picked ? list?.querySelector<HTMLElement>(`[data-row="${CSS.escape(picked)}"]`) : null;
    if (!list || !row || list.scrollHeight <= list.clientHeight) return;
    const l = list.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    const by = r.top < l.top || r.height > l.height ? r.top - l.top : r.bottom > l.bottom ? r.bottom - l.bottom : 0;
    if (by) list.scrollBy({ top: by, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [picked]);

  if (!floors.length || !floor)
    return (
      <section data-slot="floor-plan" aria-label={label} className={cn("w-full min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}>
        <Empty size="md" title="No plan yet" description="The floors show here as soon as they are drawn." />
      </section>
    );

  const details = (s: PlanSpace, f: PlanFloor) => {
    const book = onBook && (s.state === "free" || s.state === "soon");
    const release = onRelease && s.state === "yours";
    return (
      <div className="grid gap-3 text-[13px]">
        {s.description && <p className="leading-relaxed text-muted-foreground">{s.description}</p>}
        {!!s.features?.length && <p className="text-[12.5px] leading-relaxed text-muted-foreground">{s.features.join(" · ")}</p>}
        {renderExtra?.(s, f)}
        {(book || release) && (
          <Button variant={book ? "primary" : "secondary"} size="sm" className="justify-self-start" loading={busy === s.id} onFocus={(e) => (button.current = { el: e.currentTarget, id: s.id })} onBlur={() => (button.current = null)} aria-label={`${book ? t.book : t.release} ${s.name}`} onClick={() => void act(s, f, book ? onBook : onRelease!)}>
            {book ? t.book : t.release}
          </Button>
        )}
        {failed === s.id && (
          <p role="alert" className="text-red-700 dark:text-red-300">
            That did not work. Somebody may have been quicker, so look again.
          </p>
        )}
      </div>
    );
  };
  const heading = (s: PlanSpace, f: PlanFloor) => (
    <span className="min-w-0 flex-1">
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-[14px] font-medium [overflow-wrap:anywhere]">{s.name}</span>
        {s.seats !== undefined && (
          <span className="flex flex-none items-center gap-1 text-[12.5px] text-muted-foreground tabular-nums">
            <svg {...S} className="size-3.5">
              <path d="M8 7.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5M3.75 13.25c.4-2.3 2-3.5 4.25-3.5s3.85 1.2 4.25 3.5" />
            </svg>
            <span className="sr-only">Seats: </span>
            {s.seats}
          </span>
        )}
      </span>
      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
        {s.state && (
          <span className="flex items-center gap-1.5">
            <Swatch state={s.state} />
            <span className={s.state === "free" || s.state === "yours" ? "text-foreground" : undefined}>{stateText(s)}</span>
          </span>
        )}
        {!s.state && s.note && <span>{s.note}</span>}
        {s.kind && <span>{s.kind}</span>}
        {searching && floors.length > 1 && <span>{f.name}</span>}
      </span>
    </span>
  );

  const count = hits.length === 1 ? "1 place" : `${hits.length} places`;
  return (
    <section ref={root} data-slot="floor-plan" aria-label={label} className={cn("@container w-full min-w-0", className)}>
      <MotionStyle />
      <div className="grid overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs @3xl:h-[600px] @3xl:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]">
        <div className="flex min-h-0 min-w-0 flex-col @3xl:border-e @3xl:border-border">
          <div className="grid gap-3 border-b border-border p-4">
            <Input
              type="search"
              size="lg"
              enterKeyHint="search"
              autoComplete="off"
              aria-label={t.search}
              placeholder={t.search}
              className="[&_input::-webkit-search-cancel-button]:hidden"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Enter goes to the first hit, but not the Enter that settles a word in an input method.
                if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229 || !searching || !hits[0]) return;
                e.preventDefault();
                select(hits[0].space, hits[0].floor);
              }}
              icon={
                <svg {...S}>
                  <path d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM14 14l-3.5-3.5" />
                </svg>
              }
            />
            {has.length > 1 && <ChipGroup size="sm" label="Show" value={states} onValueChange={setStates} options={has.map((s) => ({ value: s, label: t[s] }))} />}
            <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
              {floors.length > 1 &&
                (floors.length <= 4 ? (
                  <SegmentedControl size="sm" aria-label="Floor" value={floor.id} onValueChange={goFloor} options={floors.map((f) => ({ value: f.id, label: f.name }))} />
                ) : (
                  <Dropdown aria-label="Floors" trigger={<DropdownButton size="sm" label={floor.name} aria-label={`Floor: ${floor.name}`} />} items={floors.map((f) => ({ id: f.id, label: f.name, kind: "radio" as const, checked: f.id === floor.id }))} onSelect={(i) => goFloor(i.id)} />
                ))}
              <p role="status" className={cn("text-[13px] text-muted-foreground", floors.length > 1 && !lit && "sr-only")}>
                {count}
                {searching && floors.length > 1 ? " on all floors" : ""}
              </p>
              <SegmentedControl
                size="sm"
                aria-label="View"
                className="ms-auto @3xl:hidden"
                value={tab}
                onValueChange={setTab}
                options={[
                  { value: "plan", label: "Plan" },
                  { value: "list", label: "List" },
                ]}
              />
            </div>
          </div>
          {rows.length ? (
            <ol ref={listRef} aria-label={searching ? "Found" : `${label}, ${floor.name}`} className={cn("su-scroll relative min-h-0 flex-1 divide-y divide-border overflow-y-auto", tab === "plan" && "@max-3xl:hidden")}>
              {rows.map(({ space: s, floor: f }) => {
                const on = at?.space === s;
                return (
                  <li key={`${f.id}-${s.id}`} data-row={s.id}>
                    <button type="button" aria-expanded={on} aria-controls={`${uid}-${s.id}`} onClick={() => select(on ? null : s, f)} className={cn("flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-start", !on && "hover:bg-[color-mix(in_srgb,var(--muted)_45%,transparent)]", focusRing, "focus-visible:-outline-offset-2")}>
                      {heading(s, f)}
                    </button>
                    <div id={`${uid}-${s.id}`} hidden={!on} className="px-4 pb-4 empty:hidden">
                      {on && details(s, f)}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className={cn("grid flex-1 place-items-center px-4 py-8", tab === "plan" && "@max-3xl:hidden")}>
              <Empty
                size="sm"
                title={searching ? `Nothing found for “${text.trim()}”` : "Nothing like that on this floor"}
                description={!searching && elsewhere ? `There ${elsewhere === 1 ? "is 1" : `are ${elsewhere}`} on other floors.` : undefined}
                actions={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setText("");
                      setStates([]);
                      root.current?.querySelector("input")?.focus();
                    }}
                  >
                    Show everything
                  </Button>
                }
              />
            </div>
          )}
        </div>
        <div className={cn("flex min-h-0 min-w-0 flex-col", tab === "list" && "@max-3xl:hidden")}>
          <Plan key={floor.id} label={`${label}, ${floor.name}`} floor={floor} selected={at?.floor.id === floor.id ? at.space.id : null} lit={lit} spoken={spoken} stateText={stateText} onSelect={(s) => select(s, floor)} />
          {has.length > 0 && (
            <ul aria-label="What the colours mean" className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-4 py-2.5 text-[12.5px] text-muted-foreground">
              {has.map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <Swatch state={s} />
                  {t[s]}
                </li>
              ))}
            </ul>
          )}
          {/* Beside the list the open row says it all. On its own the plan needs the space under it. */}
          <div className="border-t border-border p-4 @3xl:hidden">
            {at && at.floor.id === floor.id ? (
              <div className="grid gap-3">
                <div className="flex">{heading(at.space, at.floor)}</div>
                {details(at.space, at.floor)}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">Tap a place on the plan to see more.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── The drawing of one floor ── */

function Plan({ label, floor, selected, lit, spoken, stateText, onSelect }: { label: string; floor: PlanFloor; selected: string | null; lit: ReadonlySet<string> | null; spoken: (s: PlanSpace) => string; stateText: (s: PlanSpace) => string; onSelect: (s: PlanSpace | null) => void }) {
  const uid = useId();
  const surface = useRef<HTMLDivElement>(null);
  const size = useElementSize(surface);
  const spaces = useMemo(() => floor.spaces.filter(hasShape), [floor]);
  const bounds = useMemo(() => floorBounds(floor), [floor]);
  const fit = useMemo(() => fitFloor(bounds, size.w ? size : { w: 600, h: 400 }), [bounds, size]);
  // Null: the whole floor, also after the window changes its size. Anything else is where somebody moved it to.
  const [moved, setMoved] = useState<View | null>(null);
  const view = moved ?? fit;
  const latest = useRef({ fit, bounds, size, view });
  useLayoutEffect(() => {
    latest.current = { fit, bounds, size, view };
  });
  const glide = useRef(0);
  const setView = useCallback((update: (v: View) => View) => {
    cancelAnimationFrame(glide.current);
    setMoved((m) => holdView(update(m ?? latest.current.fit), latest.current.bounds, latest.current.size));
  }, []);
  useEffect(() => () => cancelAnimationFrame(glide.current), []);
  const [minK, maxK] = [fit.k, fit.k * MOST];
  const { handlers, panning } = usePanZoom(surface, { view, setView, minK, maxK, ignore: "[data-canvas-ui]" });

  /** Moves the view there in a short glide. Null goes back to the whole floor. */
  const glideTo = useCallback((to: View | null) => {
    cancelAnimationFrame(glide.current);
    const from = latest.current.view;
    const end = to ?? latest.current.fit;
    if (prefersReducedMotion()) return setMoved(to);
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 280);
      const e = 1 - (1 - p) ** 3;
      if (p === 1) return setMoved(to);
      setMoved({ k: from.k + (end.k - from.k) * e, x: from.x + (end.x - from.x) * e, y: from.y + (end.y - from.y) * e });
      glide.current = requestAnimationFrame(step);
    };
    glide.current = requestAnimationFrame(step);
  }, []);
  const zoomTo = (k: number) => glideTo(k <= minK * 1.001 ? null : holdView(zoomAt(view, k, size.w / 2, size.h / 2, minK, maxK), bounds, size));

  /** Brings a space into sight: nearer when it is too small to see, over when it is off the edge. */
  const show = useCallback(
    (s: PlanSpace, near: boolean) => {
      const { view: v, size: z, bounds: all, fit: whole } = latest.current;
      if (!z.w) return;
      const b = boxOf(s);
      const small = Math.min(b.w, b.h) * v.k < 26;
      const inside = b.x * v.k + v.x >= 8 && b.y * v.k + v.y >= 8 && (b.x + b.w) * v.k + v.x <= z.w - 8 && (b.y + b.h) * v.k + v.y <= z.h - 8;
      if (inside && !(small && near)) return;
      const k = small && near ? Math.min(whole.k * MOST, 44 / Math.min(b.w, b.h)) : v.k;
      glideTo(holdView({ k, x: z.w / 2 - (b.x + b.w / 2) * k, y: z.h / 2 - (b.y + b.h / 2) * k }, all, z));
    },
    [glideTo],
  );
  const open = spaces.find((s) => s.id === selected);
  const ready = size.w > 0;
  useEffect(() => {
    if (open && ready) show(open, true);
    // Only when another space is opened, not when its data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, ready, show]);

  /* ── Pointer: a press that does not travel is a click. The surface has the pointer, so it is told apart here. ── */
  const press = useRef<{ id: string | null; x: number; y: number; far: boolean } | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const spaceAt = (e: PointerEvent) => (e.target as Element).closest<SVGElement>("[data-space]")?.dataset.space ?? null;
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("[data-canvas-ui]")) return;
    // A second finger makes it a pinch.
    press.current = press.current && !e.isPrimary ? { ...press.current, far: true } : { id: spaceAt(e), x: e.clientX, y: e.clientY, far: false };
    handlers.onPointerDown(e);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (p && !p.far && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) return;
    if (p) p.far = true;
    handlers.onPointerMove(e);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    handlers.onPointerUp(e);
    press.current = null;
    if (!p || p.far || e.type === "pointercancel" || e.button > 0) return;
    const s = spaces.find((x) => x.id === p.id);
    if (s) {
      onSelect(s.id === selected ? null : s);
      surface.current?.querySelector<SVGElement>(`[data-space="${CSS.escape(s.id)}"]`)?.focus({ preventScroll: true });
    }
  };

  /* ── Keys: one tab stop, arrows from room to room ── */
  const order = useMemo(() => readingOrder(spaces), [spaces]);
  const [stop, setStop] = useState<string | null>(null);
  const tabStop = order.find((s) => s.id === stop)?.id ?? order.find((s) => s.id === selected)?.id ?? order[0]?.id;
  const focusSpace = (s: PlanSpace | null | undefined) => {
    if (!s) return;
    surface.current?.querySelector<SVGElement>(`[data-space="${CSS.escape(s.id)}"]`)?.focus({ preventScroll: true });
    show(s, false);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const id = (e.target as Element).closest<SVGElement>("[data-space]")?.dataset.space;
    const s = spaces.find((x) => x.id === id);
    if (!s || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      focusSpace(nextSpace(spaces, s, e.key as WalkKey));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      focusSpace(e.key === "Home" ? order[0] : order.at(-1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(s.id === selected ? null : s);
    } else if (e.key === "Escape" && selected) {
      e.preventDefault();
      onSelect(null);
    } else if (e.key === "+" || e.key === "=" || e.key === "-") {
      e.preventDefault();
      zoomTo(view.k * (e.key === "-" ? 1 / 1.3 : 1.3));
    } else if (e.key === "0") {
      e.preventDefault();
      glideTo(null);
    }
  };

  const tipped = spaces.find((s) => s.id === (focused ?? hovered));
  const tip = tipped && boxOf(tipped);
  const tipX = tip ? Math.min(size.w - 90, Math.max(90, (tip.x + tip.w / 2) * view.k + view.x)) : 0;
  const tipAbove = tip ? tip.y * view.k + view.y > 56 : true;
  const tipY = tip ? Math.min(size.h - 8, Math.max(8, (tipAbove ? tip.y : tip.y + tip.h) * view.k + view.y)) : 0;
  const zoomed = moved !== null && moved.k > fit.k * 1.01;

  return (
    <div
      ref={surface}
      role="group"
      aria-label={label}
      dir="ltr"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      // The whole floor lets a finger scroll the page past it. Once it is nearer, the finger moves the plan.
      className={cn("relative h-[360px] min-h-0 flex-none overflow-hidden bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))] select-none @3xl:h-auto @3xl:flex-1", zoomed ? "touch-none" : "touch-pan-y", zoomed && (panning ? "cursor-grabbing" : "cursor-grab"), !size.w && "invisible")}
    >
      {/* CSS brings a new floor in: the plan is mounted anew for each. */}
      <svg width={size.w} height={size.h} className="absolute inset-0 overflow-visible transition-opacity duration-(--su-dur-slow) motion-reduce:transition-none starting:opacity-0">
        <defs>
          <pattern id={`${uid}-stripes`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform={`scale(${1 / view.k}) rotate(45)`}>
            <path d="M0 0v7" className="stroke-[color-mix(in_srgb,var(--foreground)_12%,transparent)]" strokeWidth="2" />
          </pattern>
        </defs>
        {floor.walls && <path d={floor.walls} transform={`translate(${view.x} ${view.y}) scale(${view.k})`} vectorEffect="non-scaling-stroke" className="fill-card stroke-[color-mix(in_srgb,var(--foreground)_45%,var(--card))]" strokeWidth="3" strokeLinejoin="round" />}
        {spaces.map((s) => {
          const look = LOOK[s.state ?? "none"];
          const off = !!lit && !lit.has(s.id);
          const on = selected === s.id;
          const c = centreOf(s);
          const lines = labelFor(s, view.k);
          const b = boxOf(s);
          const check = s.state === "yours" && Math.min(b.w, b.h) * view.k > 18;
          // A check over the words, or alone where there is no room for them.
          const tall = check && lines.length > 0 && b.h * view.k > 20 + lines.length * 15;
          const place = { transform: `translate(${view.x} ${view.y}) scale(${view.k})`, vectorEffect: "non-scaling-stroke" } as const;
          const x = c.x * view.k + view.x;
          const y = c.y * view.k + view.y + (tall ? 8 : 0);
          return (
            <g
              key={s.id}
              data-space={s.id}
              role="button"
              tabIndex={s.id === tabStop ? 0 : -1}
              aria-pressed={on}
              aria-label={spoken(s)}
              // A click without a pointer: a screen reader, or a script.
              onClick={(e) => e.detail === 0 && onSelect(on ? null : s)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(s.id)}
              onPointerLeave={() => setHovered(null)}
              onFocus={(e) => {
                setStop(s.id);
                if (e.currentTarget.matches(":focus-visible")) setFocused(s.id);
              }}
              onBlur={() => setFocused(null)}
              className={cn("cursor-pointer outline-none transition-opacity duration-(--su-dur) motion-reduce:transition-none", off && "opacity-35")}
            >
              <path d={pathOf(s)} {...place} strokeWidth="1.25" strokeLinejoin="round" className={cn("transition-[fill,stroke] duration-(--su-dur) motion-reduce:transition-none", look.fill, look.stroke, hovered === s.id && "brightness-95 dark:brightness-125")} />
              {(s.state === "taken" || s.state === "closed") && <path d={pathOf(s)} transform={place.transform} fill={`url(#${uid}-stripes)`} style={{ pointerEvents: "none" }} />}
              {check && (tall || !lines.length) && <path d="m-4.5 .5 3 2.75L5-3.5" transform={`translate(${x} ${tall ? y - lines.length * 7.5 - 8 : y})`} fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="stroke-[color:var(--su-accent-foreground,var(--primary-foreground))]" />}
              {lines.length > 0 && (
                <text x={x} y={y - (lines.length - 1) * 7.5} textAnchor="middle" dominantBaseline="central" className={cn("pointer-events-none text-[12px] font-medium", look.text)}>
                  {lines.map((l, i) => (
                    <tspan key={i} x={x} dy={i ? 15 : 0}>
                      {l}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}
        {/* Edges of what is open and what has the focus, over the neighbours. */}
        {[open, spaces.find((s) => s.id === focused)].map(
          (s, i) =>
            s && (
              <g key={i} fill="none" strokeLinejoin="round" className="pointer-events-none">
                {i === 1 && <path d={pathOf(s)} transform={`translate(${view.x} ${view.y}) scale(${view.k})`} vectorEffect="non-scaling-stroke" strokeWidth="6" className="stroke-card" />}
                <path d={pathOf(s)} transform={`translate(${view.x} ${view.y}) scale(${view.k})`} vectorEffect="non-scaling-stroke" strokeWidth={i ? 3 : 2.5} className={i ? "stroke-ring" : "stroke-foreground"} />
              </g>
            ),
        )}
        {floor.marks?.map((m, i) => (
          <g key={i} role="img" aria-label={m.label} transform={`translate(${m.x * view.k + view.x - 8} ${m.y * view.k + view.y - 8})`} className="pointer-events-none">
            <path d={MARKS[m.icon]} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-muted-foreground" />
          </g>
        ))}
      </svg>
      {tipped && (
        <div aria-hidden="true" className={cn("pointer-events-none absolute z-10 max-w-[180px] rounded-[min(8px,calc(var(--radius,1rem)*99))] border border-border bg-popover px-2.5 py-1.5 text-[12px] leading-snug text-popover-foreground shadow-md", tipAbove ? "-translate-x-1/2 -translate-y-[calc(100%+6px)]" : "-translate-x-1/2 translate-y-1.5")} style={{ left: tipX, top: tipY }}>
          <p className="font-medium">{tipped.name}</p>
          {stateText(tipped) && <p className="text-muted-foreground">{stateText(tipped)}</p>}
        </div>
      )}
      <ZoomControls className="absolute end-3 bottom-3" view={{ ...view, k: view.k / fit.k }} minK={1} maxK={MOST} onZoom={(k) => zoomTo(k * fit.k)} onFit={() => glideTo(null)} />
    </div>
  );
}

export default FloorPlan;
