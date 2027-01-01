/** @registry part-of="some-uiux-core" */
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Join class names and resolve Tailwind conflicts, so the last class wins: a `className` you pass beats the
 * component's own `bg-*`, `text-*`, `rounded-*` or `p-*`. Falsy values (false, null, undefined, 0, "") are skipped.
 */
export function cn(...classes: unknown[]) {
  return twMerge(clsx(classes as Parameters<typeof clsx>));
}

/**
 * The two custom properties the `su-scroll-fade-x` edge fade animates. They are registered here, not with an `@property`
 * rule in the installed CSS: the shadcn CSS merge appends a bare `@property` on every install and never removes it.
 * Registering twice throws, which is caught, so this is safe to run from any number of imports and next to an
 * `@property` rule a page already has. The server has no `CSS`, so it does nothing there.
 */
export const FADE_PROPS = ["--su-fade-l", "--su-fade-r"] as const;
export function registerFadeProps(css: { registerProperty?: (d: { name: string; syntax: string; inherits: boolean; initialValue: string }) => void } | undefined = typeof CSS === "undefined" ? undefined : CSS): void {
  if (!css?.registerProperty) return;
  for (const name of FADE_PROPS) {
    try {
      css.registerProperty({ name, syntax: "<length>", inherits: false, initialValue: "0px" });
    } catch {
      // Already registered (an @property rule, or an earlier call).
    }
  }
}
registerFadeProps();

/** No rows: the value of a list prop left out. One array for every render, so memos and effects that read it hold still. */
export const NONE: never[] = [];

/**
 * The props of a component that shows sample data when it gets none. `sample` fills them in only while every prop it
 * names is missing. One of them given means real data, and nothing made up may stand beside it, so the props come back
 * untouched: `orSample(props, sample) !== props` tells whether the sample shows. Use that as the `key` of what is drawn
 * with them, so real data that comes later starts afresh: no pick, timer or scripted run of the sample is left.
 */
export function orSample<P extends object>(props: P, sample: Partial<P>): P {
  return (Object.keys(sample) as (keyof P)[]).some((k) => props[k] !== undefined) ? props : { ...props, ...sample };
}

/**
 * The rows of a list prop that changed, with what was done here since still in them. `mine` are the rows on screen,
 * `before` and `next` the prop before and after. A row the prop left as it was keeps its edits here, and rows added or
 * removed here stay so. A row changed on both sides goes to `clash`; left out, the new one wins.
 */
export function mergeRows<T extends { id: string }>(mine: readonly T[], before: readonly T[], next: readonly T[], clash: (mine: T, next: T, before: T) => T = (_, n) => n): T[] {
  const same = (a: T, b: T) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const was = new Map(before.map((r) => [r.id, r]));
  const here = new Map(mine.map((r) => [r.id, r]));
  const ids = new Set(next.map((r) => r.id));
  const kept = next.flatMap((n) => {
    const b = was.get(n.id);
    const m = here.get(n.id);
    if (!b) return [n];
    if (!m) return same(b, n) ? [] : [n];
    return [same(b, n) ? m : same(b, m) ? n : clash(m, n, b)];
  });
  const added = (rows: readonly T[]) => rows.filter((r) => !was.has(r.id) && !ids.has(r.id));
  const lead = Math.max(0, mine.findIndex((r) => was.has(r.id)));
  return [...added(mine.slice(0, lead)), ...kept, ...added(mine.slice(lead))];
}

/**
 * `f.format(at)` in words that the server and every browser agree on, so the HTML from the server is what React finds in
 * the browser. With the same locale and zone the engines still differ: Safari writes "Nov 19 at 9:10 AM", "3 Sep" and
 * "ngày 7 thg 1, 2026" where Node and Chrome write "Nov 19, 9:10 AM", "3 Sept" and "7 thg 1, 2026", and some put narrow
 * or no-break spaces around the time. Use it for a short date with a time, for a short month outside "en-US", and
 * wherever the caller picks the locale. With `to` it writes the range, as `f.formatRange(at, to)` does. The formatter
 * still needs a fixed locale and time zone.
 */
export function dateText(f: Intl.DateTimeFormat, at: Date | number, to?: Date | number): string {
  if (Number.isNaN(Number(at)) || Number.isNaN(Number(to ?? at))) return "Invalid Date";
  const { locale, month, dateStyle } = f.resolvedOptions();
  const short = month === "short" || dateStyle === "medium";
  return (to === undefined ? f.formatToParts(at) : f.formatRangeToParts(at, to))
    .map(({ type, value }) => {
      if (type === "month") return value === "Sep" && /^en-(?!US|CA|PH)/.test(locale) ? "Sept" : value;
      // Not only between the parts: Spanish writes "a. m." with one inside.
      const text = value.replace(/[\u00a0\u2009\u202f]/g, " ");
      if (type !== "literal") return text;
      return short ? text.replace("ngày ", "").replace(/^ (at|à) $/, ", ") : text.replace("ngày ", "");
    })
    .join("");
}

/** Shared focus ring for interactive elements. */
export const focusRing = "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * How much `el` is drawn bigger or smaller than its layout size: CSS `zoom` on an ancestor, or a scale
 * transform. getBoundingClientRect is in screen px; offsetWidth and SVG drawing coordinates are not.
 */
export function layoutScale(el: HTMLElement): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  const x = el.offsetWidth ? r.width / el.offsetWidth : 1;
  const y = el.offsetHeight ? r.height / el.offsetHeight : 1;
  return { x: x || 1, y: y || 1 };
}

/**
 * `el`'s box relative to `root`, in root's own layout px (what an absolutely placed child or an SVG inside
 * root draws in), so it stays right under CSS zoom and scale transforms. Rotation and skew are not handled.
 */
export function localRect(el: Element, root: HTMLElement) {
  const R = root.getBoundingClientRect();
  const s = layoutScale(root);
  const r = el.getBoundingClientRect();
  const left = (r.left - R.left) / s.x;
  const top = (r.top - R.top) / s.y;
  const width = r.width / s.x;
  const height = r.height / s.y;
  return { left, top, width, height, right: left + width, bottom: top + height };
}

interface PaperCopy {
  /** Copies the picture again. */
  draw: () => void;
  /** Takes the copy away and shows the canvas. */
  remove: () => void;
}
const paperCopies = new WeakMap<HTMLCanvasElement, PaperCopy>();

/** A plain copy of a canvas to print in its place, with the canvas hidden. One that has a copy already gets it drawn again. */
export function paperCopy(canvas: HTMLCanvasElement): PaperCopy {
  const made = paperCopies.get(canvas);
  if (made) {
    made.draw();
    return made;
  }
  const was = canvas.style.display;
  const take = () => {
    const copy = canvas.cloneNode() as HTMLCanvasElement;
    copy.dataset.suPaper = "";
    copy.getContext("2d")?.drawImage(canvas, 0, 0);
    return copy;
  };
  let copy = take();
  canvas.after(copy);
  canvas.style.display = "none";
  const entry: PaperCopy = {
    // A new canvas each time: clearing the old one would print as a white box.
    draw: () => {
      const next = take();
      next.style.display = was;
      copy.replaceWith(next);
      copy = next;
    },
    remove: () => {
      if (!paperCopies.delete(canvas)) return;
      copy.remove();
      canvas.style.display = was;
    },
  };
  paperCopies.set(canvas, entry);
  return entry;
}

let turning = false;
/** True while `onPaper` fits a page to the paper or back to the screen: what changes then lands at once, without a transition. */
export const atPaper = (): boolean => turning;

/**
 * Calls `fit` when the page has been laid out on paper, just before it is printed, and again when it is back on screen.
 * Neither a resize event nor a ResizeObserver tells of it, so without this a canvas prints as it was sized for the
 * screen. What `fit` does has to be done when it returns: no frame follows, and React state needs `flushSync`.
 * Pass the canvas or canvases that `fit` draws, and plain copies are printed. Chrome prints a 2D canvas that was just drawn
 * step by step, where clearing it leaves a white box over what lies behind, and a WebGL canvas as it was before, or blank.
 */
export function onPaper(fit: (paper: boolean) => void, canvas?: () => HTMLCanvasElement | Iterable<HTMLCanvasElement> | null | undefined): () => void {
  const media = window.matchMedia("print");
  let copies: PaperCopy[] = [];
  const clear = () => {
    for (const c of copies) c.remove();
    copies = [];
  };
  const turn = () => {
    clear();
    turning = true;
    try {
      fit(media.matches);
    } finally {
      turning = false;
    }
    const drawn = (media.matches && canvas?.()) || [];
    copies = ("getContext" in drawn ? [drawn] : [...drawn])
      .filter((c) => c.width && c.height && c.dataset.suPaper === undefined && (c.offsetWidth || paperCopies.has(c)))
      .map(paperCopy);
  };
  media.addEventListener("change", turn);
  return () => {
    media.removeEventListener("change", turn);
    clear();
  };
}

/**
 * Put text on the clipboard. Uses the async Clipboard API where the page allows it (HTTPS or localhost), and
 * falls back to a hidden textarea + execCommand("copy") on plain-HTTP pages and older browsers, where
 * navigator.clipboard is missing. Rejects when both fail, so callers keep their "blocked" branch.
 */
export async function writeClipboard(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      /* permission denied or not focused: try the fallback */
    }
  }
  if (typeof document === "undefined") throw new Error("clipboard unavailable");
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none";
  const active = document.activeElement as HTMLElement | null;
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } finally {
    area.remove();
    active?.focus?.({ preventScroll: true });
  }
  if (!ok) throw new Error("clipboard unavailable");
}

/** Theme variables for a palette: names like "--background" mapped to CSS colours. */
export type PaletteVars = Record<`--${string}`, string>;

/**
 * Scoped CSS for a page with its own palette (a landing template): `light` on `[data-palette="<id>"]`, `dark` under a
 * dark host (`.dark` on an ancestor) or with `data-theme="dark"` on the root; `data-theme="light"` keeps it light inside
 * a dark host. Render it in a <style> next to the root, give the root `data-palette`, and add the `dark` class to the
 * root for an explicit dark theme so Tailwind's `dark:` variants inside follow.
 */
export function paletteCss(id: string, light: PaletteVars, dark: PaletteVars): string {
  const decl = (v: PaletteVars, scheme: "light" | "dark") => `${Object.entries(v).map(([k, val]) => `${k}:${val}`).join(";")};color-scheme:${scheme}`;
  const at = `[data-palette="${id}"]`;
  return `${at}{${decl(light, "light")}}:where(.dark) ${at}:not([data-theme="light"]),${at}[data-theme="dark"]{${decl(dark, "dark")}}`;
}
