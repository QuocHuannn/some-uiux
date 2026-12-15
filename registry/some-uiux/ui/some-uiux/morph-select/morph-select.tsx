"use client";
/** @registry name="morph-select" type="ui" title="Morph Select" description="A single-choice select whose trigger grows into the list in place: no floating layer, a highlight that glides between options, the chosen label flying back into the trigger, type-ahead, groups, search for long lists and a hidden input for forms." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/morph-select/morph-select.tsx via https://uiarc.dev/r/morph-select.json (fetched 2026-12-15).

/**
 * MorphSelect: the closed trigger and the open list are one surface. Opening springs that surface from the pill to the
 * list (width, height and corners, critically damped so it never overshoots), the list fades in under the trigger row,
 * and a highlight glides between options for the pointer and lands at once for the keyboard. Picking lifts the chosen
 * label out of its row and settles it into the trigger while the trigger springs to its new width. The surface grows
 * over the content after it, so the list is never clipped by a floating layer's portal and never leaves its card,
 * which also means a parent with `overflow: hidden` clips it: use Combobox there.
 * Keyboard: the listbox model with aria-activedescendant (arrows, Home, End, PageUp, PageDown, type-ahead, Enter and
 * Space pick, Alt+Up picks, Escape closes, Tab leaves). Lists longer than eight options swap the trigger row for a
 * search field while open.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, createSpring, isSettled, prefersReducedMotion, springEasing, stepSpring, type SpringConfig, type SpringHandle } from "@/lib/some-uiux/motion";

export interface MorphSelectOption {
  value: string;
  label: string;
  /** A 16px glyph or a 20px avatar before the label, in the list and in the trigger. */
  icon?: ReactNode;
  /** Short trailing detail such as an offset or a count, in tabular figures. Also searched. */
  meta?: string;
  /** Extra words that match this option when searching or typing ahead. */
  keywords?: string;
  disabled?: boolean;
}

/** A labelled run of options. */
export interface MorphSelectGroup {
  label: string;
  options: MorphSelectOption[];
}

export type MorphSelectItem = MorphSelectOption | MorphSelectGroup;

export interface MorphSelectProps {
  /** Visible label; also the accessible name of the trigger and the list. */
  label: string;
  /** Keeps the label for screen readers only (an inspector row that already shows the name). */
  hideLabel?: boolean;
  items: MorphSelectItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string, option: MorphSelectOption) => void;
  /** Trigger text while nothing is chosen. Default "Select". */
  placeholder?: string;
  /** A search field takes the trigger row's place while open. "auto" (default) turns it on above eight options. */
  searchable?: boolean | "auto";
  /** Search placeholder. Default: the chosen label, else "Search". */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing. Default: No matches for "<query>". */
  emptyText?: ReactNode;
  /** Width of the open surface in px; never narrower than the trigger nor wider than the screen. Default 272. */
  panelWidth?: number;
  /** Tallest the option list gets before it scrolls, in px. Default 296. */
  maxListHeight?: number;
  /** Which edge stays put while the surface grows. It swaps on its own when the other edge has room and this one does not. Default "start". */
  align?: "start" | "end";
  /** 32 or 36px tall (40 / 44 on touch). Default "md". */
  size?: "sm" | "md";
  /** Submits the value with a form through a hidden input. */
  name?: string;
  disabled?: boolean;
  /** Red ring and aria-invalid. */
  invalid?: boolean;
  /** Id of the trigger, so a <label htmlFor> or a Form Field can point at it. */
  id?: string;
  "aria-describedby"?: string;
  className?: string;
}

type Section = { key: string; label?: string; options: MorphSelectOption[] };
type Fly = { x: number; y: number };
type Change = { value: string | null; dir: number; fly: Fly | null };
type Layer = { key: number; value: string | null; enter: Change | null; exiting: boolean };

/** A critically damped spring that reads like a CSS transition of `visual` seconds: it never overshoots, so a width that narrows never dips under its target and ellipsizes the label. */
const critical = (visual: number): SpringConfig => {
  const root = (2 * Math.PI) / (visual * 1.2);
  return { stiffness: root * root, damping: 2 * root, rest: 0.05 };
};
/* Opening lands in under 300ms, folding back a little quicker; the highlight answers fastest. None overshoot. */
const GROW = critical(0.28);
const SHRINK = critical(0.24);
const WIDTH = critical(0.26);
const GLIDE = critical(0.18);
/** The lifted label travels a touch faster than the surface folds, so the closing edge never catches it. */
const FLY = critical(0.22);
const OPEN_RADIUS = 14;
const TYPEAHEAD_RESET = 600;
const PAGE = 8;

const isGroup = (item: MorphSelectItem): item is MorphSelectGroup => "options" in item;

/** Loose options between groups gather into unlabelled sections, so the list keeps the order it was given. */
export function sectionsOf(items: MorphSelectItem[]): Section[] {
  const out: Section[] = [];
  items.forEach((item, index) => {
    if (isGroup(item)) {
      out.push({ key: `group-${index}`, label: item.label, options: item.options });
      return;
    }
    const last = out[out.length - 1];
    if (last && !last.label) last.options.push(item);
    else out.push({ key: `loose-${index}`, options: [item] });
  });
  return out;
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Whether `option` matches a search: label, meta or keywords, ignoring case and accents. */
export function matchesOption(option: MorphSelectOption, needle: string) {
  return fold(`${option.label} ${option.meta ?? ""} ${option.keywords ?? ""}`).includes(fold(needle));
}

/**
 * The option type-ahead lands on. Repeating one letter cycles through the options that start with it; a longer run
 * matches the start of a label from the current option on.
 */
export function typeaheadMatch(pool: MorphSelectOption[], from: string | null, buffer: string): MorphSelectOption | undefined {
  const text = fold(buffer);
  if (!text) return undefined;
  const repeated = [...text].every((c) => c === text[0]);
  const search = repeated ? text[0]! : text;
  const at = pool.findIndex((o) => o.value === from);
  const offset = repeated || text.length === 1 ? 1 : 0;
  const ordered = [...pool.slice(at + offset), ...pool.slice(0, at + offset)];
  return ordered.find((o) => fold(o.label).startsWith(search));
}

/** The closed trigger's width, rounded up: half a pixel short is enough to ellipsize the label. */
const triggerWidth = (node: HTMLElement) => {
  const exact = node.getBoundingClientRect().width;
  const rounded = node.offsetWidth;
  // Under a scaled ancestor the rect is scaled too: fall back to the layout width with a pixel of slack.
  return Math.abs(exact - rounded) <= 0.5 ? Math.ceil(exact - 0.01) : rounded + 1;
};

const Chevron = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4">
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const SearchGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className="size-4 flex-none text-muted-foreground">
    <circle cx="7.25" cy="7.25" r="4.25" />
    <path d="m10.5 10.5 3 3" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden className="size-3.5">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);

/**
 * The surface's moving parts (anchor width, surface width, height and corner radius), each its own spring that can
 * switch curve mid-flight and keep its speed: a pick that changes the label and closes in the same frame retargets
 * the width from wherever it is.
 */
type Channel = { x: number; v: number; to: number; cfg: SpringConfig };
type Paint = (values: Record<string, number | undefined>) => void;
function createMotor() {
  const channels: Record<string, Channel> = {};
  let raf = 0;
  let last = 0;
  let paint: Paint = () => {};
  let rest = () => {};
  const values = () => Object.fromEntries(Object.entries(channels).map(([k, c]) => [k, c.x]));
  const tick = (now: number) => {
    const dt = Math.min(64, now - last);
    last = now;
    let moving = false;
    for (const c of Object.values(channels)) {
      if (c.x === c.to && c.v === 0) continue;
      const s = stepSpring(c, c.to, dt, c.cfg);
      if (isSettled(s, c.to, c.cfg)) Object.assign(c, { x: c.to, v: 0 });
      else {
        Object.assign(c, s);
        moving = true;
      }
    }
    paint(values());
    raf = moving ? requestAnimationFrame(tick) : 0;
    if (!moving) rest();
  };
  return {
    /** `onRest` runs once every channel has landed. */
    setPaint(next: Paint, onRest: () => void) {
      paint = next;
      rest = onRest;
    },
    get: (key: string) => channels[key]?.x,
    jump(next: Record<string, number>) {
      for (const [k, x] of Object.entries(next)) channels[k] = { x, v: 0, to: x, cfg: GROW };
      paint(values());
      if (!raf) rest();
    },
    set(next: Record<string, [number, SpringConfig]>) {
      for (const [k, [to, cfg]] of Object.entries(next)) {
        const c = channels[k];
        if (!c) channels[k] = { x: to, v: 0, to, cfg };
        else Object.assign(c, { to, cfg });
      }
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

/** The highlight's springs and element, outside React state: a list is a high-frequency surface and the highlight needs no render of its own. */
function createHighlight() {
  const ref: RefObject<HTMLSpanElement | null> = { current: null };
  const paint = () => {
    if (ref.current) Object.assign(ref.current.style, { transform: `translateY(${y.value}px)`, height: `${h.value}px` });
  };
  const y = createSpring(0, { config: GLIDE, onUpdate: paint });
  const h = createSpring(0, { config: GLIDE, onUpdate: paint });
  let shown = false;
  return {
    ref,
    /** Puts the highlight on a row: a glide from where it is, or at once (first show, keyboard, a filtered list). */
    place(topPx: number, height: number, instant: boolean) {
      const springs: [SpringHandle, number][] = [
        [y, topPx],
        [h, height],
      ];
      for (const [s, to] of springs) {
        if (instant || !shown) s.jump(to);
        else s.set(to);
      }
      if (ref.current) ref.current.style.opacity = "1";
      shown = true;
    },
    hide() {
      if (ref.current) ref.current.style.opacity = "0";
      shown = false;
    },
    stop() {
      y.stop();
      h.stop();
    },
  };
}

function useHighlight() {
  const [api] = useState(createHighlight);
  useEffect(() => () => api.stop(), [api]);
  return { ref: api.ref, place: api.place, hide: api.hide };
}

/** One face of the trigger's value. A new face flies in from the picked row or rolls with the list; the old one lifts away. */
function ValueLayer({ layer, render }: { layer: Layer; render: (value: string | null) => ReactNode }) {
  const el = useRef<HTMLSpanElement>(null);
  const { enter, exiting } = layer;
  useLayoutEffect(() => {
    const node = el.current;
    if (!node || !enter || typeof node.animate !== "function") return;
    if (prefersReducedMotion()) {
      node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.fast, easing: EASE.out });
      return;
    }
    let run: Animation;
    if (enter.fly) {
      const { ms, css } = springEasing(FLY);
      run = node.animate([{ transform: `translate(${enter.fly.x}px, ${enter.fly.y}px)` }, { transform: "none" }], { duration: ms, easing: css });
    } else {
      run = node.animate(
        [
          { transform: `translateY(${enter.dir * 0.4}em)`, opacity: 0, filter: "blur(2px)" },
          { transform: "none", opacity: 1, filter: "blur(0px)" },
        ],
        { duration: MOTION.base, easing: EASE.out },
      );
    }
    run.finished?.catch(() => {});
    return () => run.cancel();
  }, [enter]);
  useLayoutEffect(() => {
    const node = el.current;
    if (!node || !exiting || typeof node.animate !== "function") return;
    const lift = prefersReducedMotion() ? "none" : `translateY(${enter?.fly ? -0.3 : -0.45 * (enter?.dir ?? 1)}em)`;
    const run = node.animate([{ opacity: 1 }, { opacity: 0, transform: lift }], { duration: 90, easing: EASE.out, fill: "forwards" });
    run.finished?.catch(() => {});
  }, [exiting, enter]);
  return (
    <span ref={el} aria-hidden={exiting || undefined} className="absolute inset-0 flex min-w-0 items-center gap-2">
      {render(layer.value)}
    </span>
  );
}

/**
 * A single-choice select whose trigger grows into the list in place. Controlled (`value`) or not (`defaultValue`);
 * `name` submits the value through a hidden input.
 */
export function MorphSelect({
  label,
  hideLabel = false,
  items,
  value,
  defaultValue = null,
  onValueChange,
  placeholder = "Select",
  searchable = "auto",
  searchPlaceholder,
  emptyText,
  panelWidth = 272,
  maxListHeight = 296,
  align = "start",
  size = "md",
  name,
  disabled = false,
  invalid = false,
  id,
  "aria-describedby": describedBy,
  className,
}: MorphSelectProps) {
  const uid = useId();
  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;
  const optionId = (index: number) => `${uid}-option-${index}`;

  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const optionRefs = useRef(new Map<string, HTMLElement>());

  const sections = useMemo(() => sectionsOf(items), [items]);
  const all = useMemo(() => sections.flatMap((s) => s.options), [sections]);
  const indexOf = useMemo(() => new Map(all.map((o, i) => [o.value, i])), [all]);
  const canSearch = searchable === "auto" ? all.length > 8 : searchable;

  const [inner, setInner] = useState<string | null>(defaultValue);
  const selected = value !== undefined ? value : inner;
  const selectedOption = selected === null ? undefined : all.find((o) => o.value === selected);

  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<"start" | "end">(align);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [change, setChange] = useState<Change>({ value: null, dir: 1, fly: null });
  const [announcement, setAnnouncement] = useState("");

  const needle = query.trim();
  const visibleSections = useMemo(
    () => (needle ? sections.map((s) => ({ ...s, options: s.options.filter((o) => matchesOption(o, needle)) })).filter((s) => s.options.length) : sections),
    [needle, sections],
  );
  const enabled = useMemo(() => visibleSections.flatMap((s) => s.options).filter((o) => !o.disabled), [visibleSections]);
  const current = active !== null && enabled.some((o) => o.value === active) ? active : (enabled[0]?.value ?? null);
  const resultCount = visibleSections.reduce((n, s) => n + s.options.length, 0);

  /* ── The trigger's faces: the current value plus any face still lifting away ── */
  const [layers, setLayers] = useState<Layer[]>(() => [{ key: 0, value: selected, enter: null, exiting: false }]);
  const top = layers[layers.length - 1]!;
  if (top.value !== selected) {
    const from = top.value === null ? -1 : (indexOf.get(top.value) ?? -1);
    const to = selected === null ? -1 : (indexOf.get(selected) ?? 0);
    const enter: Change = change.value === selected && change.fly ? change : { value: selected, dir: from < 0 ? 1 : Math.sign(to - from) || 1, fly: null };
    setLayers([...layers.filter((l) => !l.exiting).map((l) => ({ ...l, exiting: true })), { key: top.key + 1, value: selected, enter, exiting: false }]);
  }
  const exitingCount = layers.filter((l) => l.exiting).length;
  useEffect(() => {
    if (!exitingCount) return;
    const t = setTimeout(() => setLayers((ls) => ls.filter((l) => !l.exiting)), 120);
    return () => clearTimeout(t);
  }, [exitingCount]);

  /* ── The surface ── */
  const sizes = useRef({ trigger: 0, lid: 0, listW: 0, listH: 0 });
  const live = useRef({ open: false, measured: false });
  const [motor] = useState(createMotor);
  useLayoutEffect(() => {
    motor.setPaint(({ anchor, w, h, r }) => {
      if (anchorRef.current && anchor !== undefined) anchorRef.current.style.width = `${anchor}px`;
      const shape = shapeRef.current;
      if (!shape) return;
      if (w !== undefined) shape.style.width = `${w}px`;
      if (h !== undefined) shape.style.height = `${h}px`;
      if (r !== undefined) shape.style.borderRadius = `${r}px`;
    }, () => {
      // The surface stays above its neighbours until it has folded all the way back.
      if (!live.current.open && rootRef.current) rootRef.current.style.zIndex = "";
    });
    return () => motor.stop();
  }, [motor]);

  const place = useCallback(
    (animated: boolean) => {
      const { trigger, lid, listW, listH } = sizes.current;
      if (!trigger || !lid) return;
      const next = live.current.open ? { w: Math.max(trigger, listW), h: lid + listH, r: OPEN_RADIUS } : { w: trigger, h: lid, r: lid / 2 };
      if (!animated || !live.current.measured || prefersReducedMotion()) {
        motor.jump({ anchor: trigger, w: next.w, h: next.h, r: next.r });
        live.current.measured = true;
        return;
      }
      const lastW = motor.get("w") ?? next.w;
      const lastH = motor.get("h") ?? next.h;
      const curve = next.w * next.h >= lastW * lastH ? GROW : SHRINK;
      motor.set({ anchor: [trigger, WIDTH], w: [next.w, live.current.open ? curve : WIDTH], h: [next.h, curve], r: [next.r, curve] });
    },
    [motor],
  );

  const read = useCallback(() => {
    const measure = measureRef.current;
    const face = faceRef.current;
    const root = rootRef.current;
    if (!measure || !face || !root) return null;
    const trigger = triggerWidth(measure);
    // The list is never narrower than the trigger; the width goes to CSS at once, so a new label never waits on a render.
    root.style.setProperty("--su-ms-trigger-w", `${trigger}px`);
    return { trigger, lid: measure.offsetHeight, listW: face.offsetWidth, listH: face.offsetHeight };
  }, []);

  useLayoutEffect(() => {
    const measure = measureRef.current;
    const face = faceRef.current;
    const root = rootRef.current;
    if (!measure || !face || !root) return;
    const sync = () => {
      const next = read();
      if (!next) return;
      const prev = sizes.current;
      const changed = next.trigger !== prev.trigger || next.lid !== prev.lid || (live.current.open && (next.listW !== prev.listW || next.listH !== prev.listH));
      sizes.current = next;
      if (changed) place(live.current.measured);
    };
    sync();
    root.dataset.ready = "";
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(sync);
    ro.observe(measure);
    ro.observe(face);
    return () => ro.disconnect();
  }, [place, read]);

  useLayoutEffect(() => {
    if (live.current.open === open) return;
    live.current.open = open;
    if (open && rootRef.current) rootRef.current.style.zIndex = "30";
    // A pick changes the label and closes in the same commit, so both faces are read fresh before the surface moves.
    const next = read();
    if (next) sizes.current = next;
    place(true);
  }, [open, place, read]);

  /* ── The highlight: glides for the pointer, lands at once for the keyboard, fades when nothing is active ── */
  const { ref: highlightRef, place: placeHighlight, hide: hideHighlight } = useHighlight();
  const scrollIntent = useRef(false);
  const jumpHighlight = useRef(false);
  useLayoutEffect(() => {
    const node = open && current !== null ? optionRefs.current.get(current) : undefined;
    if (!node) return hideHighlight();
    const topPx = node.offsetTop;
    const height = node.offsetHeight;
    placeHighlight(topPx, height, jumpHighlight.current);
    jumpHighlight.current = false;
    const scroller = scrollRef.current;
    if (scroller && scrollIntent.current) {
      scrollIntent.current = false;
      const pad = 4;
      if (topPx < scroller.scrollTop + pad) scroller.scrollTop = topPx - pad;
      else if (topPx + height > scroller.scrollTop + scroller.clientHeight - pad) scroller.scrollTop = topPx + height - scroller.clientHeight + pad;
    }
  }, [current, open, visibleSections, placeHighlight, hideHighlight]);

  /* ── Focus lands in the trigger row: the search field when there is one, otherwise the trigger ── */
  const pendingFocus = useRef<"trigger" | "input" | null>(null);
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === "input") inputRef.current?.focus({ preventScroll: true });
    if (target === "trigger") triggerRef.current?.focus({ preventScroll: true });
  }, [open]);

  const typeahead = useRef({ buffer: "", at: 0 });
  /** Space opens and picks on keydown; the click the button fires on keyup must not undo it. */
  const suppressClick = useRef(false);

  const openList = (focus?: string | null, seed = "") => {
    if (disabled || open) return;
    // Grow toward the side with room: a trigger near the right edge of a phone grows leftward.
    const root = rootRef.current;
    if (root) {
      const r = root.getBoundingClientRect();
      const w = Math.max(sizes.current.trigger, Math.min(panelWidth, window.innerWidth - 32));
      const fitsStart = r.left + w <= window.innerWidth - 8;
      const fitsEnd = r.right - w >= 8;
      setSide(align === "start" ? (fitsStart || !fitsEnd ? "start" : "end") : fitsEnd || !fitsStart ? "end" : "start");
    }
    setQuery(seed);
    setActive(focus !== undefined ? focus : selected);
    scrollIntent.current = true;
    jumpHighlight.current = true;
    pendingFocus.current = canSearch ? "input" : "trigger";
    setAnnouncement("");
    setOpen(true);
  };

  const close = useCallback((restoreFocus: boolean) => {
    typeahead.current.buffer = "";
    if (restoreFocus) pendingFocus.current = "trigger";
    setOpen(false);
  }, []);

  const commit = (option: MorphSelectOption | undefined, source?: HTMLElement | null) => {
    if (!option || option.disabled) return;
    if (option.value !== selected) {
      let fly: Fly | null = null;
      const slot = slotRef.current;
      const part = source?.querySelector<HTMLElement>("[data-part='value']");
      if (part && slot && !prefersReducedMotion()) {
        const a = part.getBoundingClientRect();
        const b = slot.getBoundingClientRect();
        fly = { x: a.left - b.left, y: a.top + a.height / 2 - (b.top + b.height / 2) };
      }
      setChange({ value: option.value, dir: 1, fly });
      if (value === undefined) setInner(option.value);
      onValueChange?.(option.value, option);
    }
    close(true);
  };

  const typeTo = (char: string) => {
    const now = performance.now();
    const state = typeahead.current;
    state.buffer = now - state.at > TYPEAHEAD_RESET ? char : state.buffer + char;
    state.at = now;
    return typeaheadMatch(
      all.filter((o) => !o.disabled),
      open ? current : selected,
      state.buffer,
    );
  };

  const move = (to: string | null | undefined) => {
    if (to === undefined || to === null) return;
    scrollIntent.current = true;
    if (to !== current) jumpHighlight.current = true;
    setActive(to);
  };

  const onKey = (event: ReactKeyboardEvent<HTMLElement>, fromInput: boolean) => {
    const { key } = event;
    if (key === " " && !fromInput) suppressClick.current = true;
    const printable = key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey;
    const typing = performance.now() - typeahead.current.at < TYPEAHEAD_RESET && typeahead.current.buffer.length > 0;

    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || (key === " " && !typing)) {
        event.preventDefault();
        openList();
        return;
      }
      if (key === "Home" || key === "End") {
        event.preventDefault();
        const pool = all.filter((o) => !o.disabled);
        openList((key === "Home" ? pool[0] : pool[pool.length - 1])?.value ?? null);
        return;
      }
      if (printable) {
        event.preventDefault();
        if (canSearch) openList(undefined, key);
        else openList(typeTo(key)?.value ?? selected);
      }
      return;
    }

    const at = enabled.findIndex((o) => o.value === current);
    const caretKeys = fromInput && query.length > 0;
    switch (key) {
      case "ArrowDown":
        event.preventDefault();
        move(enabled[Math.min(enabled.length - 1, at + 1)]?.value);
        return;
      case "ArrowUp":
        event.preventDefault();
        if (event.altKey) return commit(enabled[at], optionRefs.current.get(current ?? ""));
        move(enabled[Math.max(0, at - 1)]?.value);
        return;
      case "PageDown":
        event.preventDefault();
        move(enabled[Math.min(enabled.length - 1, at + PAGE)]?.value);
        return;
      case "PageUp":
        event.preventDefault();
        move(enabled[Math.max(0, at - PAGE)]?.value);
        return;
      case "Home":
        if (caretKeys) return;
        event.preventDefault();
        move(enabled[0]?.value);
        return;
      case "End":
        if (caretKeys) return;
        event.preventDefault();
        move(enabled[enabled.length - 1]?.value);
        return;
      case "Enter":
        event.preventDefault();
        commit(enabled[at], optionRefs.current.get(current ?? ""));
        return;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close(true);
        return;
      case "Tab":
        close(false);
        return;
    }
    if (fromInput) return;
    if (key === " " && !typing) {
      event.preventDefault();
      commit(enabled[at], optionRefs.current.get(current ?? ""));
      return;
    }
    if (printable) {
      event.preventDefault();
      move(typeTo(key)?.value);
    }
  };

  // A press outside, or focus leaving the control, folds the list back into the trigger.
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [close, open]);
  const onBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (open && next && !e.currentTarget.contains(next)) close(false);
  };

  const onQuery = (next: string) => {
    setQuery(next);
    // Filtering reshuffles the rows, so the highlight lands on the first match instead of travelling there.
    jumpHighlight.current = true;
    setActive(null);
    scrollIntent.current = true;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    const text = next.trim();
    const count = text ? all.filter((o) => matchesOption(o, text)).length : all.length;
    setAnnouncement(text ? (count ? `${count} ${count === 1 ? "option" : "options"}` : "No matches") : "");
  };

  const renderValue = (v: string | null) => {
    const option = v === null ? undefined : all.find((o) => o.value === v);
    return option ? (
      <>
        {option.icon && (
          <span aria-hidden className="grid h-5 min-w-4 flex-none place-items-center text-muted-foreground">
            {option.icon}
          </span>
        )}
        <span className="min-w-0 truncate">{option.label}</span>
      </>
    ) : (
      <span className="min-w-0 truncate font-normal text-muted-foreground">{placeholder}</span>
    );
  };

  const showSearch = open && canSearch;
  const rootStyle = {
    "--su-ms-panel-w": `${panelWidth}px`,
    "--su-ms-list-max": `${maxListHeight}px`,
  } as CSSProperties;
  const H = size === "sm" ? "[--su-ms-h:32px] pointer-coarse:[--su-ms-h:40px]" : "[--su-ms-h:36px] pointer-coarse:[--su-ms-h:44px]";
  const TRIGGER = cn("box-border flex h-(--su-ms-h) items-center gap-2 pr-9 font-medium whitespace-nowrap", size === "sm" ? "pl-3 text-[12.5px]" : "pl-3.5 text-[13px]");

  return (
    <div
      ref={rootRef}
      className={cn("group/ms relative inline-grid min-w-0 justify-items-start gap-1.5 text-[13px] text-foreground data-[align=end]:justify-items-end", H, className)}
      style={rootStyle}
      data-open={open || undefined}
      data-align={side}
      data-disabled={disabled || undefined}
      onBlur={onBlur}
    >
      <span id={labelId} className={hideLabel ? "sr-only" : "text-[13px] font-medium"}>
        {label}
      </span>

      <div ref={anchorRef} className="relative h-(--su-ms-h) max-w-full">
        {/* Sizes the closed trigger: it holds the chosen label with the trigger's own padding, so the width spring has a target before anything moves. In flow until the first measure, so the server render already has the right size. */}
        <span ref={measureRef} aria-hidden className={cn(TRIGGER, "pointer-events-none invisible w-max max-w-[min(20rem,calc(100vw-2rem))] group-data-ready/ms:absolute group-data-ready/ms:top-0 group-data-ready/ms:left-0")}>
          {renderValue(selected)}
        </span>

        <div
          ref={shapeRef}
          style={{ width: "100%", height: "100%", borderRadius: 9999 }}
          className={cn(
            "absolute top-0 left-0 overflow-clip bg-card group-data-[align=end]/ms:right-0 group-data-[align=end]/ms:left-auto dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]",
            "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow,background-color] duration-(--su-dur) ease-(--su-ease-out)",
            "group-data-open/ms:bg-popover group-data-open/ms:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)]",
            "not-group-data-open/ms:not-group-data-disabled/ms:hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]",
            "has-[[data-ms-trigger]:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
            "has-[input:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
            invalid && "shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
            disabled && "opacity-50",
            "motion-reduce:transition-none",
          )}
        >
          {/* The trigger row stays at the top of the surface in both states. */}
          <div className="absolute inset-x-0 top-0 z-[1] h-(--su-ms-h)">
            <button
              ref={triggerRef}
              id={id}
              type="button"
              data-ms-trigger=""
              role="combobox"
              aria-labelledby={labelId}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={open && !canSearch && current !== null ? optionId(indexOf.get(current) ?? 0) : undefined}
              disabled={disabled}
              inert={showSearch || undefined}
              tabIndex={showSearch ? -1 : 0}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                if (open) close(true);
                else openList();
              }}
              onKeyDown={(e) => onKey(e, false)}
              onKeyUp={(e) => {
                if (e.key === " ") setTimeout(() => (suppressClick.current = false));
              }}
              className={cn(TRIGGER, "absolute inset-0 m-0 w-full cursor-pointer border-0 bg-transparent text-left text-inherit outline-none [-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed")}
            >
              <span
                ref={slotRef}
                className={cn("relative block h-full min-w-0 flex-1 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", showSearch && "opacity-0")}
              >
                {layers.map((l) => (
                  <ValueLayer key={l.key} layer={l} render={renderValue} />
                ))}
              </span>
            </button>

            {canSearch && (
              <div
                inert={!showSearch || undefined}
                className={cn(
                  "absolute inset-0 flex items-center gap-2 pl-3.5 transition-[opacity,filter] ease-(--su-ease-out) motion-reduce:transition-none",
                  showSearch ? "opacity-100 blur-none delay-[20ms] duration-(--su-dur-fast)" : "pointer-events-none opacity-0 blur-[2px] duration-[80ms]",
                )}
              >
                <SearchGlyph />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-label={`Search ${label.toLowerCase()}`}
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={open && current !== null ? optionId(indexOf.get(current) ?? 0) : undefined}
                  placeholder={searchPlaceholder ?? selectedOption?.label ?? "Search"}
                  value={query}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => onQuery(e.target.value)}
                  onKeyDown={(e) => onKey(e, true)}
                  className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[16px] text-foreground outline-none placeholder:text-muted-foreground sm:text-[13px]"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onQuery("");
                      inputRef.current?.focus();
                    }}
                    className="grid size-6 flex-none cursor-pointer place-items-center rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid"
                  >
                    <Cross />
                  </button>
                )}
                {/* Sits exactly over the chevron, so the chevron closes the list in both trigger states. */}
                <button
                  type="button"
                  aria-label={`Close ${label.toLowerCase()}`}
                  onClick={() => close(true)}
                  className="size-(--su-ms-h) flex-none cursor-pointer rounded-full border-0 bg-transparent transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring focus-visible:outline-solid"
                />
              </div>
            )}

            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute top-1/2 right-3 grid size-4 -translate-y-1/2 place-items-center text-muted-foreground transition-[rotate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                open && "rotate-180",
              )}
            >
              <Chevron />
            </span>
          </div>

          {/* The list hangs under the trigger row at its own width, so it measures the same whatever size the surface is mid-spring. */}
          <div
            ref={faceRef}
            inert={!open || undefined}
            aria-hidden={!open || undefined}
            className={cn(
              "absolute top-(--su-ms-h) left-0 box-border w-[max(var(--su-ms-trigger-w,0px),min(var(--su-ms-panel-w),calc(100vw-2rem)))] px-1 pb-1 group-data-[align=end]/ms:right-0 group-data-[align=end]/ms:left-auto",
              "before:absolute before:inset-x-3 before:top-0 before:h-px before:bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)]",
              "transition-[opacity,translate,filter] ease-(--su-ease-out) motion-reduce:translate-y-0 motion-reduce:blur-none motion-reduce:transition-none",
              open ? "translate-y-0 opacity-100 blur-none delay-[30ms] duration-(--su-dur-fast)" : "pointer-events-none -translate-y-1 opacity-0 blur-[2px] duration-[80ms]",
            )}
          >
            <div ref={scrollRef} className="max-h-(--su-ms-list-max) overflow-y-auto overscroll-contain pt-1 [scrollbar-width:thin]">
              <div id={listId} role="listbox" aria-labelledby={labelId} className="relative grid gap-px">
                <span ref={highlightRef} aria-hidden style={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 top-0 rounded-[10px] bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)" />
                {visibleSections.map((section) => {
                  const rows = section.options.map((option) => {
                    const index = indexOf.get(option.value) ?? 0;
                    const isSelected = option.value === selected;
                    const isActive = option.value === current;
                    return (
                      <div
                        key={option.value}
                        id={optionId(index)}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        data-active={isActive || undefined}
                        ref={(node) => {
                          if (node) optionRefs.current.set(option.value, node);
                          else optionRefs.current.delete(option.value);
                        }}
                        onPointerMove={(e) => {
                          if (e.pointerType === "mouse" && !option.disabled && option.value !== current) setActive(option.value);
                        }}
                        onPointerDown={(e) => e.preventDefault()}
                        onClick={(e) => commit(option, e.currentTarget)}
                        className={cn(
                          "relative flex min-h-8 cursor-pointer items-center gap-2 rounded-[10px] py-1.5 pr-2 pl-2.5 text-[13px] select-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:min-h-10",
                          isActive || isSelected ? "text-foreground" : "text-muted-foreground",
                          option.disabled && "cursor-not-allowed opacity-50",
                        )}
                      >
                        <span data-part="value" className="flex min-w-0 flex-1 items-center gap-2 font-medium">
                          {option.icon && (
                            <span aria-hidden className="grid h-5 min-w-4 flex-none place-items-center text-muted-foreground">
                              {option.icon}
                            </span>
                          )}
                          <span className="min-w-0 truncate">{option.label}</span>
                        </span>
                        {option.meta && <span className="flex-none text-[12px] text-muted-foreground tabular-nums">{option.meta}</span>}
                        <span
                          aria-hidden
                          className={cn(
                            "grid size-4 flex-none place-items-center text-foreground transition-[opacity,scale] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                            isSelected ? "scale-100 opacity-100" : "scale-75 opacity-0",
                          )}
                        >
                          <Check />
                        </span>
                      </div>
                    );
                  });
                  return section.label ? (
                    <div key={section.key} role="group" aria-labelledby={`${uid}-${section.key}`} className="grid gap-px [&+&]:mt-1">
                      <div id={`${uid}-${section.key}`} role="presentation" className="px-2.5 pt-2 pb-1 text-[11.5px] text-muted-foreground">
                        {section.label}
                      </div>
                      {rows}
                    </div>
                  ) : (
                    <div key={section.key} role="presentation" className="grid gap-px [&+&]:mt-1">
                      {rows}
                    </div>
                  );
                })}
                {resultCount === 0 && <p className="m-0 px-2.5 pt-2.5 pb-3 text-[13px] break-words text-muted-foreground">{emptyText ?? `No matches for “${needle}”`}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>

      {name && <input type="hidden" name={name} value={selected ?? ""} disabled={disabled} />}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}

export default MorphSelect;
