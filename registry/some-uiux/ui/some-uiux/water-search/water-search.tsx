"use client";
/** @registry name="water-search" type="ui" title="Water Search" description="A search field on a pool of words. Typing stirs the water: matches come up in clear drops, the best one the largest, and the other words go down out of focus. Underneath it is a combobox with a result list: arrow keys, Enter, Escape, accents, async results and a no-results state." */

/**
 * WaterSearch. The words and the text on the drops are ordinary HTML; one shader draws the water, the waves and the
 * drops around them (water-shader.ts), and small springs move the drops (water-drops.ts). The search itself is a
 * combobox with a listbox of all results: visible on narrow screens, over the water when asked for, and otherwise
 * there for screen readers. After a few quiet seconds the water comes to rest and nothing is drawn any more.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { atPaper, cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame, type ShaderPixels, type ShaderStatus } from "../shader-canvas/shader-canvas";
import { Drops, find, foldAll, mark, place, type Found, type WaterSearchItem, type Wish } from "./water-drops";
import { WATER_FRAGMENT, WORDS } from "./water-shader";

export type { WaterSearchItem } from "./water-drops";

export interface WaterSearchProps {
  /** Everything that can be found, or with `onSearch` the words that float on the water. Any number: the first ones that fit are shown (up to 64). */
  items: readonly WaterSearchItem[];
  /** Names the search, such as "Search cities". */
  label: string;
  placeholder?: string;
  /** The text in the field, controlled. */
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** A result was chosen: a press on a drop, a word or a row, or Enter. */
  onSelect?: (item: WaterSearchItem) => void;
  /** Finds the results somewhere else. Called after a short pause in typing; `signal` aborts when the text changes. Results keep your order. */
  onSearch?: (query: string, signal: AbortSignal) => Promise<readonly WaterSearchItem[]>;
  /** The visible result list. "auto": on narrow screens, and on wide ones behind a button when there are more results than drops. "always": while there are results. "never": for screen readers only. Default "auto". */
  list?: "auto" | "always" | "never";
  /** The most rows in the list. Default 50. */
  maxResults?: number;
  /** The water: a theme token such as "chart-3", a CSS variable or any CSS colour. Default the theme's accent. */
  color?: string;
  /** Holds the water still. It also rests by itself after a few quiet seconds, off screen and in hidden tabs. */
  paused?: boolean;
  /** Words of the interface, for other languages. */
  text?: Partial<WaterSearchText>;
  /** On the box. Set a height here; the default is 30rem. */
  className?: string;
  style?: CSSProperties;
}

export interface WaterSearchText {
  clear: string;
  searching: string;
  none: (query: string) => string;
  noneHint: string;
  failed: string;
  retry: string;
  /** For screen readers, after each search. */
  found: (count: number, best: string) => string;
  /** The button in the bar that opens the list over the water. */
  showAll: (count: number) => string;
  hideList: string;
}

const TEXT: WaterSearchText = {
  clear: "Clear the search",
  searching: "Searching…",
  none: (q) => `Nothing for “${q}”`,
  noneHint: "Try a shorter word or check the spelling.",
  failed: "The search did not work.",
  retry: "Try again",
  found: (n, best) => `${n} ${n === 1 ? "result" : "results"}, first ${best}`,
  showAll: (n) => `All ${n} results`,
  hideList: "Hide the list",
};

/** Text size of a label on a drop at scale 1. */
const BIG = 40;
const SMALL = 19;
/** Below this width the list shows on the water, and one drop carries the match that is picked. */
const NARROW = 640;
/** The water comes to rest after this many quiet ms. */
const QUIET = 5000;
const PAUSE = 180;
const token = (c: string) => (/^[a-z]+(-\w+)+$/i.test(c) ? `var(--${c})` : c.startsWith("--") ? `var(${c})` : c);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Forced colours paint every text themselves, so there the words stay HTML and the water flat. */
const FORCED = "(forced-colors: active)";
const onForced = (tell: () => void) => {
  const mq = matchMedia(FORCED);
  mq.addEventListener("change", tell);
  return () => mq.removeEventListener("change", tell);
};
const alike = (a: readonly WaterSearchItem[], b: readonly WaterSearchItem[]) =>
  a.length === b.length && a.every((x, i) => x === b[i] || (x.id === b[i]!.id && x.label === b[i]!.label && x.hint === b[i]!.hint && x.keywords === b[i]!.keywords));

interface Word {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Water {
  w: number;
  h: number;
  words: Word[];
  /** Width of a text at a size of 1px, in the page's font. */
  wide: (text: string) => number;
  print: HTMLCanvasElement;
  ids: ShaderPixels;
  texel: number;
}

function Label({ found: { item, hit } }: { found: Found }) {
  if (!hit) return <>{item.label}</>;
  return (
    <>
      {item.label.slice(0, hit[0])}
      <mark className="bg-transparent text-(--su-water-hit)">{item.label.slice(hit[0], hit[1])}</mark>
      {item.label.slice(hit[1])}
    </>
  );
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function WaterSearch({
  items: given,
  label,
  placeholder,
  query,
  defaultQuery = "",
  onQueryChange,
  onSelect,
  onSearch,
  list = "auto",
  maxResults = 50,
  color = "var(--su-brand, var(--chart-1))",
  paused = false,
  text,
  className,
  style,
}: WaterSearchProps) {
  const t = { ...TEXT, ...text };
  const id = useId();
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(defaultQuery);
  const value = query ?? typed;
  const term = value.trim();

  /* ── What is found ── */
  // The same items in a new array, as an inline list gives them, are not new: the water stays as it is.
  const [items, setItems] = useState(given);
  if (items !== given && !alike(items, given)) setItems(given);
  const folded = useMemo(() => foldAll(items), [items]);
  /** The last answer of `onSearch`: which text it is for, and what came back. */
  const [answer, setAnswer] = useState<{ term: string; items: readonly WaterSearchItem[]; failed?: boolean } | null>(null);
  const [tries, setTries] = useState(0);
  /** The result that was chosen, until the text changes. */
  const [chosen, setChosen] = useState<WaterSearchItem | null>(null);
  const picked = chosen && chosen.label.trim() === term ? chosen : null;
  const remote = !!onSearch;
  const ask = useRef(onSearch);
  useLayoutEffect(() => {
    ask.current = onSearch;
  });
  useEffect(() => {
    if (!remote || !term || picked) return;
    const stop = new AbortController();
    const timer = window.setTimeout(() => {
      Promise.resolve()
        .then(() => ask.current?.(term, stop.signal) ?? [])
        .then(
          (found) => !stop.signal.aborted && setAnswer({ term, items: found }),
          () => !stop.signal.aborted && setAnswer({ term, items: [], failed: true }),
        );
    }, PAUSE);
    return () => {
      window.clearTimeout(timer);
      stop.abort();
    };
  }, [remote, term, picked, tries]);
  const waiting = remote && !!term && !picked && answer?.term !== term;
  const failed = remote && !waiting && !!term && !picked && !!answer?.failed;
  const all = useMemo<Found[]>(() => {
    if (!term) return [];
    if (picked) return [{ item: picked, hit: null }];
    if (!remote) return find(folded, term);
    return answer?.term === term ? mark(answer.items, term) : [];
  }, [term, picked, remote, folded, answer]);
  const results = useMemo(() => all.slice(0, Math.max(1, maxResults)), [all, maxResults]);
  const none = !!term && !waiting && !failed && !results.length;
  const message = none || failed;

  /** The match the keys are at, by id: it stays when results are added around it. */
  const [cursor, setCursor] = useState<{ term: string; id: string } | null>(null);
  const at = Math.max(0, cursor?.term === term ? results.findIndex((r) => r.item.id === cursor.id) : 0);
  const active = results[at];

  /* ── The water ── */
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const float = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLUListElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const labels = useRef(new Map<string, HTMLDivElement>());
  const [drops] = useState(() => new Drops());
  const [water, setWater] = useState<Water | null>(null);
  const [status, setStatus] = useState<ShaderStatus>("idle");
  const [near, setNear] = useState(false);
  const [awake, setAwake] = useState(true);
  /** Without a search, one drop rests on a word: this one, or one near the middle. */
  const [rest, setRest] = useState<string | null>(null);
  const [wantsList, setWantsList] = useState(false);
  const flow = useRef({ time: 20, ease: 1, quiet: 0, moods: Array.from({ length: WORDS }, () => [0.9, 0]), goals: Array.from({ length: WORDS }, () => [0.9, 0]), x: -99, y: -99 });
  const forced = useSyncExternalStore(onForced, () => matchMedia(FORCED).matches, () => false);
  const flat = forced || status === "unsupported" || status === "error";
  const drawn = near && !forced && !!water && status === "ready";
  const afloat = items.slice(0, WORDS);
  const narrow = !!water && water.w < NARROW;
  // Off screen the canvas goes; when it is back, the words in HTML stand in until its first frame.
  useEffect(() => (near && !forced ? () => setStatus((s) => (s === "ready" || s === "lost" ? "idle" : s)) : undefined), [near, forced]);
  // The shader reads its colours once: a new colour has to be read again.
  useEffect(() => shader.current?.refreshColors(), [color]);
  const wake = useCallback(() => {
    flow.current.quiet = 0;
    setAwake(true);
  }, []);

  const capacity = list === "never" && narrow ? 4 : narrow ? 1 : 8;
  const open = !!term && !picked && results.length > 0;
  const more = list === "auto" && !narrow && !flat && results.length > capacity;
  const showList = open && list !== "never" && (list === "always" || narrow || flat || (more && wantsList));

  const words = water?.words;
  const middle = useMemo(() => {
    if (!water?.words.length) return null;
    const score = (w: Word) => Math.hypot((w.x - water.w * 0.46) * 0.5, w.y - water.h * 0.56);
    return water.words.reduce((a, b) => (score(b) < score(a) ? b : a)).id;
  }, [water]);
  const lone = !term ? (words?.some((w) => w.id === rest) ? rest : middle) : null;
  /** What the drops carry: the picked match first, then the best others. */
  const shown = useMemo<Found[]>(() => {
    if (!water) return [];
    if (!term) {
      const item = items.find((i) => i.id === lone);
      return item ? [{ item, hit: null }] : [];
    }
    if (!active) return [];
    return [active, ...results.filter((r) => r !== active)].slice(0, showList ? Math.min(capacity, 3) : capacity);
  }, [water, term, items, lone, active, results, capacity, showList]);

  /** How large a label is on its drop, in px, and how wide it may get. */
  const fit = (item: WaterSearchItem, main: boolean) => {
    const room = (water?.w ?? 0) - 20;
    const most = main ? Math.min(room - 72, 460) : Math.min(room * 0.6, 260);
    const size = Math.min(main ? (narrow ? 32 : BIG) : SMALL, Math.max(16, most / Math.max(water?.wide(item.label) ?? 1, 0.1)));
    return { most, size };
  };
  const fits = shown.map(({ item }, n) => fit(item, n === 0));
  const fitsRef = useRef(fits);
  useLayoutEffect(() => {
    fitsRef.current = fits;
  });

  /** Moves the text to its drops. */
  const carry = useCallback(() => {
    for (const [key, el] of labels.current) {
      const s = drops.shape(key);
      if (!s) continue;
      el.style.transform = `translate(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px)`;
      el.style.setProperty("--su-water-size", s.s.toFixed(4));
      el.style.setProperty("--su-water-w", `${(2 * (s.a + s.r)).toFixed(1)}px`);
      el.style.setProperty("--su-water-h", `${(2 * s.r).toFixed(1)}px`);
    }
  }, [drops]);

  // Where the words are: laid out by the browser, printed once for the shader.
  useEffect(() => {
    const el = root.current;
    const box = float.current;
    if (!el || !box) return;
    let gone = false;
    const measure = () => {
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (gone || !w || !h) return;
      const cs = getComputedStyle(box);
      const texel = Math.min(2, window.devicePixelRatio || 1);
      const print = document.createElement("canvas");
      print.width = Math.round(w * texel);
      print.height = Math.round(h * texel);
      const pen = print.getContext("2d");
      if (!pen) return;
      const list: Word[] = [];
      const iw = Math.ceil(w / 4) + 1;
      const ih = Math.ceil(h / 4) + 1;
      const ids = new Uint8Array(iw * ih * 4);
      pen.scale(texel, texel);
      pen.fillStyle = "#fff";
      pen.textAlign = "center";
      pen.direction = cs.direction === "rtl" ? "rtl" : "ltr";
      const floor = box.offsetTop + box.offsetHeight;
      const spans = box.querySelectorAll<HTMLElement>("[data-word]");
      spans.forEach((span, i) => {
        const [sw, sh] = [span.offsetWidth, span.offsetHeight];
        const x = box.offsetLeft + span.offsetLeft + sw / 2;
        const y = box.offsetTop + span.offsetTop + sh / 2;
        const fits = y + sh / 2 <= floor + 1 && y - sh / 2 >= box.offsetTop - 1 && i < WORDS;
        span.style.visibility = fits ? "" : "hidden";
        // Out of sight, but its place in the list stays: the shader finds a word by its number.
        list.push({ id: span.dataset.word ?? "", x, y: fits ? y : -999, w: sw, h: sh });
        if (!fits) return;
        const font = getComputedStyle(span);
        pen.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
        const m = pen.measureText(span.textContent ?? "");
        pen.fillText(span.textContent ?? "", x, y + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
        // Its part of the water: never as far as the letters of the next word.
        for (let q = Math.max(0, Math.floor((y - sh / 2 - 5) / 4)); q <= Math.min(ih - 1, (y + sh / 2 + 5) / 4); q++)
          for (let p = Math.max(0, Math.floor((x - sw / 2 - 6) / 4)); p <= Math.min(iw - 1, (x + sw / 2 + 6) / 4); p++) ids.set([i + 1, 0, 0, 255], (q * iw + p) * 4);
      });
      const b = bar.current;
      if (b) drops.bar = { x: b.offsetLeft + b.offsetWidth / 2, y: b.offsetTop + b.offsetHeight / 2, a: b.offsetWidth / 2 - b.offsetHeight / 2, r: b.offsetHeight / 2, s: 1 };
      const ruler = document.createElement("canvas").getContext("2d");
      if (ruler) ruler.font = `600 100px ${cs.fontFamily}`;
      const wide = (s: string) => (ruler ? ruler.measureText(s).width / 100 : s.length * 0.55);
      setWater({ w, h, words: list, wide, print, ids: { data: ids, width: iw, height: ih }, texel });
    };
    let timer = 0;
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 60);
    };
    measure();
    const offPaper = onPaper(() => flushSync(measure));
    const ro = new ResizeObserver(later);
    ro.observe(el);
    ro.observe(box);
    void document.fonts?.ready.then(later);
    document.fonts?.addEventListener?.("loadingdone", later);
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "240px" });
    io.observe(el);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      ro.disconnect();
      offPaper();
      io.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", later);
    };
  }, [items, drops]);

  // Where the drops should be, and which words sink.
  const still = reduced || !drawn || paused;
  useLayoutEffect(() => {
    if (!water) return;
    const f = flow.current;
    const area = { left: 10, right: water.w - 10, top: drops.bar.y + drops.bar.r + 16, bottom: showList ? water.h * 0.46 : water.h - 14 };
    const room = area.right - area.left;
    const wishes = shown.map(({ item }, n): Wish => {
      const word = water.words.find((w) => w.id === item.id && w.y > 0);
      const main = n === 0;
      const { most, size } = fitsRef.current[n] ?? { most: 100, size: SMALL };
      const wide = Math.max(Math.min(most, water.wide(item.label) * size), main && item.hint ? Math.min(most, water.wide(item.hint) * 14) : 0);
      const r = main ? size * 0.55 + (item.hint ? 10 : 0) + 20 : 21;
      return { id: item.id, at: word ? { x: word.x, y: word.y } : null, a: clamp(wide / 2 + (main ? 26 : 14) - r * 0.7, 0, Math.max(0, room / 2 - r)), r, s: size / BIG };
    });
    const places = place(wishes, area);
    drops.aim(places, still || atPaper());
    const found = new Set(all.map((r) => r.item.id));
    const under = new Set(shown.map((s) => s.item.id));
    // A word that a drop half covers dives under it, and none lie behind a message in the middle.
    const spans = float.current?.children;
    const covers = [...places.values()].map((d) => ({ x: d.x, y: d.y, w: d.a + d.r, h: d.r }));
    f.goals = Array.from({ length: WORDS }, (_, i) => {
      const w = water.words[i];
      if (!w) return [0, 0];
      const touches = (c: { x: number; y: number; w: number; h: number }) => Math.abs(w.x - c.x) < c.w + w.w / 2 - 4 && Math.abs(w.y - c.y) < c.h + w.h / 2 - 6;
      const gone = under.has(w.id) || (message && touches({ x: water.w / 2, y: water.h / 2, w: 190, h: 56 }));
      const deep = !gone && covers.some(touches);
      spans?.[i]?.toggleAttribute("data-su-under", gone || deep);
      if (gone) return [0, 0];
      if (deep) return [0.12, 1];
      return !term ? [0.9, 0] : found.has(w.id) ? [0.95, 0] : [waiting ? 0.4 : all.length ? 0.2 : 0.1, 1];
    });
    if (still || atPaper()) {
      f.moods = f.goals.map((g) => [...g]);
      shader.current?.render();
    }
    carry();
    wake();
  }, [water, shown, all, term, waiting, message, showList, still, drops, carry, wake]);

  const onFrame = (frame: ShaderFrame) => {
    const f = flow.current;
    const dt = Math.min(48, frame.dt);
    if (dt > 0) {
      f.quiet += dt;
      f.ease += ((f.quiet > QUIET ? 0 : 1) - f.ease) * (1 - Math.exp(-dt / 500));
      f.time += (dt / 1000) * f.ease;
      const busy = drops.step(dt);
      let turning = false;
      f.moods.forEach((m, i) => {
        const g = f.goals[i] ?? [0, 0];
        // One after the other, not all at once.
        const k = 1 - Math.exp(-dt / (150 + ((i * 7) % 5) * 45));
        m[0]! += (g[0]! - m[0]!) * k;
        m[1]! += (g[1]! - m[1]!) * k;
        if (Math.abs(g[0]! - m[0]!) > 0.01) turning = true;
      });
      carry();
      if (!busy && !turning && f.ease < 0.01) setAwake(false);
    }
    frame.setUniforms({ ...drops.uniforms(), u_moods: f.moods.map((m) => [m[0]!, m[1]!]), u_flow: f.time });
  };

  const uniforms = useMemo(
    () =>
      water && {
        u_print: water.print,
        u_ids: water.ids,
        u_words: Array.from({ length: WORDS }, (_, i) => {
          const w = water.words[i];
          return w ? [w.x, w.y, w.w / 2, w.h / 2] : [0, -999, 0, 0];
        }),
        u_texel: water.texel,
        u_goo: 9,
        u_pale: "var(--su-water-pale)",
        u_deep: "var(--su-water-deep)",
        u_ink: "var(--su-water-ink)",
        u_shade: "var(--su-water-shade)",
      },
    [water],
  );
  // Light water takes more of the light net and milkier drops than dark water: read from the theme, as numbers.
  const [tone, setTone] = useState({ u_web: 0.5, u_milk: 1 });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => {
      const cs = getComputedStyle(el);
      const next = { u_web: parseFloat(cs.getPropertyValue("--su-water-web")) || 0.4, u_milk: parseFloat(cs.getPropertyValue("--su-water-milk")) || 0 };
      setTone((old) => (old.u_web === next.u_web && old.u_milk === next.u_milk ? old : next));
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", read);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", read);
    };
  }, []);
  const look = useMemo(() => uniforms && { ...uniforms, ...tone }, [uniforms, tone]);

  /* ── The search ── */
  const write = (next: string) => {
    if (query === undefined) setTyped(next);
    onQueryChange?.(next);
    if (!next.trim()) setWantsList(false);
  };
  const splash = (x: number, y: number, size: number) => {
    if (still) return;
    drops.wave(x, y, size);
    wake();
  };
  const choose = (found: WaterSearchItem) => {
    // The caller's own object, also when it came in a later array.
    const item = (!remote && given.find((i) => i.id === found.id)) || found;
    const s = drops.shape(item.id);
    setChosen(item);
    setWantsList(false);
    write(item.label);
    if (s) splash(s.x, s.y, 1.5);
    onSelect?.(item);
  };
  const step = (to: number) => {
    const next = results[(to + results.length) % results.length];
    if (!next) return;
    setCursor({ term, id: next.item.id });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // While an input method composes, its keys are not ours. (Safari sends the last one after it has ended, as 229.)
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape") {
      if (!value) return;
      e.preventDefault();
      e.stopPropagation();
      write("");
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && open && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      step(at + (e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Enter" && open && active) {
      e.preventDefault();
      choose(active.item);
    }
  };
  const onInput = (next: string) => {
    if (next.trim() !== term) setChosen(null);
    if (!still && drops.bar.r) {
      drops.kick();
      const rtl = root.current && getComputedStyle(root.current).direction === "rtl" ? -1 : 1;
      splash(drops.bar.x + rtl * clamp(next.length * 11 - drops.bar.a, -drops.bar.a, drops.bar.a), drops.bar.y, 1.2);
    }
    write(next);
  };

  // The picked row stays in view, without moving the page.
  useLayoutEffect(() => {
    const ul = rows.current;
    if (!ul || !showList) return;
    const row = ul.children[at] as HTMLElement | undefined;
    if (!row) return;
    if (row.offsetTop < ul.scrollTop) ul.scrollTop = row.offsetTop - 6;
    else if (row.offsetTop + row.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = row.offsetTop + row.offsetHeight - ul.clientHeight + 6;
  }, [at, showList, results]);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (still || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const k = r.width / (e.currentTarget.offsetWidth || 1) || 1;
    const [x, y] = [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    const f = flow.current;
    f.quiet = 0;
    if (Math.hypot(x - f.x, y - f.y) < 64) return;
    [f.x, f.y] = [x, y];
    if (y > drops.bar.y + drops.bar.r) splash(x, y, 0.3);
  };
  // A button that goes while it has the focus hands it to the field.
  const inside = useRef(false);
  useEffect(() => {
    if (inside.current && document.activeElement === document.body) field.current?.focus({ preventScroll: true });
  });
  /** A press on the water does not take the focus from the field. */
  const hold = (e: { preventDefault: () => void }) => e.preventDefault();

  const said = waiting ? t.searching : failed ? t.failed : none ? t.none(term) : open && active ? t.found(all.length, results[0]?.item.label ?? "") : "";
  const matches = useMemo(() => new Set(all.map((r) => r.item.id)), [all]);

  return (
    <section
      ref={root}
      role="search"
      aria-label={label}
      data-su-water=""
      data-state={drawn ? "water" : flat ? "flat" : "still"}
      onPointerMove={onMove}
      onFocus={() => {
        inside.current = true;
      }}
      onBlur={() => {
        inside.current = false;
      }}
      style={{ "--su-water-color": token(color), ...style } as CSSProperties}
      className={cn(
        "relative isolate block h-[30rem] w-full overflow-hidden rounded-2xl border bg-linear-to-b from-(--su-water-pale) to-(--su-water-deep) text-(--su-water-ink)",
        "[--su-water-deep:color-mix(in_oklab,var(--su-water-color)_38%,white)] [--su-water-hit:color-mix(in_oklab,var(--su-water-color)_82%,black)] [--su-water-ink:color-mix(in_oklab,var(--su-water-color)_22%,black)] [--su-water-milk:1] [--su-water-pale:color-mix(in_oklab,var(--su-water-color)_12%,white)] [--su-water-shade:color-mix(in_oklab,var(--su-water-color)_62%,black)] [--su-water-web:.5]",
        "dark:[--su-water-deep:color-mix(in_oklab,var(--su-water-color)_58%,var(--card))] dark:[--su-water-hit:color-mix(in_oklab,var(--su-water-color)_38%,white)] dark:[--su-water-ink:white] dark:[--su-water-milk:0] dark:[--su-water-pale:color-mix(in_oklab,var(--su-water-color)_30%,var(--background))] dark:[--su-water-shade:color-mix(in_oklab,var(--su-water-color)_22%,black)] dark:[--su-water-web:.16]",
        className,
      )}
    >
      {look && near && !forced && (
        <ShaderCanvas
          ref={shader}
          fragment={WATER_FRAGMENT}
          uniforms={look}
          mipmaps={["u_print"]}
          maxPixelCount={1_600_000}
          paused={paused || !awake}
          onFrame={onFrame}
          onStatus={setStatus}
          className="pointer-events-none !absolute inset-0 -z-10 [&>div]:!duration-200"
        />
      )}

      {/* The words that float. The list below is the one for screen readers. */}
      <div ref={float} aria-hidden="true" className="absolute inset-x-4 top-[92px] bottom-4 flex flex-wrap place-content-evenly items-center justify-center gap-x-[clamp(14px,2.6vw,30px)] gap-y-2.5 overflow-clip text-[clamp(18px,2.6vw,25px)] font-semibold select-none sm:inset-x-8">
        {afloat.map((item) => {
          const dim = !!term && !matches.has(item.id);
          return (
            <span
              key={item.id}
              data-word={item.id}
              onMouseDown={hold}
              onPointerEnter={(e) => {
                if (e.pointerType !== "touch" && !term) setRest(item.id);
              }}
              onClick={() => choose(item)}
              className={cn(
                "max-w-full cursor-pointer truncate py-0.5 leading-[1.2] whitespace-nowrap transition-[opacity,color] duration-200 [font-kerning:none] motion-reduce:transition-none",
                drawn && "text-transparent",
                dim && "pointer-events-none",
                !drawn && cn("data-su-under:opacity-0", dim && "opacity-25"),
              )}
            >
              {item.label}
            </span>
          );
        })}
      </div>

      {/* The words on the drops. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
        {shown.map((found, n) => (
          <div
            key={found.item.id}
            ref={(el) => {
              if (el) labels.current.set(found.item.id, el);
              else labels.current.delete(found.item.id);
            }}
            className={cn("absolute top-0 left-0 size-0 motion-safe:animate-[su-water-label_240ms_var(--su-ease-out)_backwards] print:opacity-100!", !drawn && "motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-(--su-ease-out)")}
          >
            <div
              onMouseDown={hold}
              onClick={() => choose(found.item)}
              className={cn(
                "pointer-events-auto absolute top-0 left-0 h-(--su-water-h) w-(--su-water-w) -translate-1/2 cursor-pointer rounded-full",
                !drawn && "bg-(--su-water-pale) shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--su-water-shade)_30%,transparent),0_8px_20px_-8px_var(--su-water-shade)] forced-colors:border",
              )}
            />
            <div style={{ fontSize: BIG }} className="absolute top-0 left-0 grid w-max -translate-1/2 scale-(--su-water-size) justify-items-center">
              <div className={cn("grid justify-items-center transition-[translate] duration-300 ease-(--su-ease-out) motion-reduce:transition-none", n === 0 && found.item.hint && "-translate-y-2")}>
                <span style={{ maxWidth: ((fits[n]?.most ?? 200) / (fits[n]?.size ?? BIG)) * BIG + 2 }} className="truncate py-1 leading-[1.05] font-semibold [font-kerning:none]">
                  <Label found={found} />
                </span>
                {found.item.hint && <span className={cn("absolute top-full -mt-1 max-w-[20rem] truncate text-[14px] leading-5 font-medium transition-opacity duration-200 motion-reduce:transition-none", n === 0 ? "opacity-85" : "opacity-0")}>{found.item.hint}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div
        ref={bar}
        className={cn(
          "absolute inset-x-3 top-4 mx-auto flex h-13 max-w-xl items-center gap-2.5 rounded-full pr-2 pl-5 outline-(--su-water-ink) has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 rtl:pr-5 rtl:pl-2",
          !drawn && "bg-(--su-water-pale) shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--su-water-shade)_30%,transparent),0_8px_20px_-8px_var(--su-water-shade)] forced-colors:border",
        )}
      >
        <svg {...S} className="size-5 flex-none opacity-75">
          <circle cx="7" cy="7" r="4.25" />
          <path d="m10.25 10.25 3.25 3.25" />
        </svg>
        <input
          ref={field}
          type="text"
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          aria-activedescendant={open && active ? `${id}-${at}` : undefined}
          value={value}
          placeholder={placeholder ?? label}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          onChange={(e) => onInput(e.target.value)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-[18px] font-medium outline-none placeholder:text-(--su-water-ink) placeholder:opacity-75"
        />
        {open && more ? (
          <button
            type="button"
            aria-expanded={showList}
            aria-controls={`${id}-list`}
            onMouseDown={hold}
            onClick={() => setWantsList((v) => !v)}
            className={cn("min-h-9 flex-none cursor-pointer rounded-full px-3 text-[13px] font-medium tabular-nums transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_oklab,var(--su-water-ink)_12%,transparent)] motion-reduce:transition-none pointer-coarse:min-h-11", focusRing, "focus-visible:outline-(--su-water-ink)")}
          >
            {showList ? t.hideList : t.showAll(all.length)}
          </button>
        ) : (
          (waiting || open) && <span className="flex-none text-[13px] font-medium tabular-nums opacity-80">{waiting ? t.searching : all.length}</span>
        )}
        {value && (
          <button
            type="button"
            aria-label={t.clear}
            onMouseDown={hold}
            onClick={() => {
              write("");
              field.current?.focus({ preventScroll: true });
            }}
            className={cn("grid size-9 flex-none cursor-pointer place-items-center rounded-full transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_oklab,var(--su-water-ink)_12%,transparent)] motion-reduce:transition-none pointer-coarse:size-11", focusRing, "focus-visible:outline-(--su-water-ink)")}
          >
            <svg {...S} className="size-4">
              <path d="m4 4 8 8m0-8-8 8" />
            </svg>
          </button>
        )}
      </div>

      {message && (
        <div className="absolute inset-x-6 top-1/2 grid -translate-y-1/2 justify-items-center gap-1 text-center motion-safe:animate-[su-water-label_260ms_var(--su-ease-out)_backwards]">
          <p className="m-0 max-w-full text-[22px] font-semibold text-balance [overflow-wrap:anywhere]">{failed ? t.failed : t.none(term)}</p>
          {failed ? (
            <button
              type="button"
              onClick={() => {
                setAnswer(null);
                setTries((n) => n + 1);
                field.current?.focus({ preventScroll: true });
              }}
              className={cn("mt-2 min-h-11 cursor-pointer rounded-full bg-(--su-water-ink) px-5 text-[14px] font-medium text-(--su-water-pale)", focusRing, "focus-visible:outline-(--su-water-ink)")}
            >
              {t.retry}
            </button>
          ) : (
            <p className="m-0 text-[14px] opacity-80">{t.noneHint}</p>
          )}
        </div>
      )}

      {open && (
        <ul
          ref={rows}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className={cn(
            showList
              ? "absolute inset-x-0 bottom-0 m-0 max-h-1/2 list-none overflow-y-auto overscroll-contain rounded-t-xl border-t bg-background p-1.5 text-foreground [--su-water-hit:var(--foreground)] motion-safe:animate-[su-water-list_260ms_var(--su-ease-out)_backwards]"
              : "sr-only",
          )}
        >
          {results.map((found, i) => (
            <li
              key={found.item.id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === at}
              onMouseDown={hold}
              onClick={() => choose(found.item)}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" && i !== at) setCursor({ term, id: found.item.id });
              }}
              className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg px-3.5 text-[15px] text-muted-foreground select-none [&_mark]:font-semibold", i === at && "bg-muted text-foreground forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[CanvasText]")}
            >
              <span className="min-w-0 truncate text-foreground">
                <Label found={found} />
              </span>{" "}
              {found.item.hint && <span className="max-w-[50%] flex-none truncate text-[13px]">{found.item.hint}</span>}
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="sr-only">
        {said}
      </p>
    </section>
  );
}

export default WaterSearch;
