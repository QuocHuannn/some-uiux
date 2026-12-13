/** @registry part-of="agent-build" */
/**
 * Agent Build model: the build plan (what gets drawn, typed and placed), how it is read from a laid-out
 * element, and how it is scheduled onto the agents' clock. Pure data and DOM reads, no React.
 */

/* ── Plan ── */

interface Placed {
  /** Position and size in px inside the target. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BuildTask = { id?: string } & (
  | ({ type: "box"; radius?: number } & Placed)
  | ({ type: "text"; text: string; size?: number; weight?: number | string; color?: string; family?: string; spacing?: string; lineHeight?: number; heading?: boolean; snap?: boolean; srcText?: string } & Placed)
  /** `html` is injected unsanitised: it must be markup this library captured itself (see `buildPlanFromDom`), never user or model input. */
  | ({ type: "image"; src?: string; html?: string; radius?: number } & Placed)
  | ({ type: "icon"; html?: string; color?: string } & Placed)
  | { type: "guide"; at: number }
  /** A copy of another task's region: dragged out with Alt held, then its texts retyped. */
  | ({ type: "duplicate"; from?: string; items: BuildTask[]; source: Placed } & Placed)
);

export interface BuildAgent {
  id: string;
  label: string;
  /** Picks the mark (a model name such as "Atlas", "Nova"). */
  model?: string;
  color?: string;
}

export const DEFAULT_AGENTS: BuildAgent[] = [
  { id: "atlas", label: "Atlas", model: "Atlas", color: "#6366f1" },
  { id: "nova", label: "Nova", model: "Nova", color: "#0ea5e9" },
  { id: "lumen", label: "Lumen", model: "Lumen", color: "#14b8a6" },
];

/* ── Schedule ── */

export interface Step {
  task: BuildTask;
  index: number;
  agent: number;
  /** Cursor leaves its last spot at `from`, lands at `at`, works until `end`. */
  from: number;
  at: number;
  end: number;
  /** Where the cursor lands. */
  px: number;
  py: number;
  /** What the action line says. */
  label: string;
  /** For a duplicate: when (after landing) the drag starts and ends. */
  drag?: [number, number];
}

export interface Schedule {
  steps: Step[];
  /** When each agent arrives. */
  joins: number[];
  /** When the canvas starts handing over to the live section. */
  liveAt: number;
  /** When the section is fully live. */
  doneAt: number;
  /** When each agent has left. */
  leaves: number[];
  total: number;
  size: { w: number; h: number };
}

export const MAX_LAYERS = 56;
const LIVE_MS = 760;
const LEAVE_GAP = 55;
const LEAVE_MS = 420;
const JOIN_GAP = 260;
const TYPE_MS = 26;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round = Math.round;

/** ms per character: 26, faster once a text is long. */
export const typeMs = (len: number) => (len > 54 ? Math.max(7, 1400 / len) : TYPE_MS);

/** A cursor flight: 280 to 600ms by distance. */
const flight = (dist: number) => clamp(280 + dist * 0.8, 280, 600);

/** Duration of a task's own work, the action line, and where its cursor lands. */
function work(t: BuildTask): { ms: number; label: string; px: number; py: number; drag?: [number, number] } {
  switch (t.type) {
    case "box":
      return { ms: 420, label: `draw ${round(t.w)} × ${round(t.h)}`, px: t.x + t.w, py: t.y + t.h };
    case "text":
      return { ms: t.text.length * typeMs(t.text.length) + 120 + (t.snap ? 340 : 0), label: t.heading ? "type heading" : "type text", px: t.x + 4, py: t.y + t.h * 0.7 };
    case "image":
      return { ms: 560, label: "place image", px: t.x + t.w * 0.5, py: t.y + t.h * 0.5 };
    case "icon":
      return { ms: 260, label: "add icon", px: t.x + t.w, py: t.y + t.h };
    case "guide":
      return { ms: 420, label: `guide x ${round(t.at)}`, px: t.at, py: 6 };
    case "duplicate": {
      const typed = t.items.reduce((n, i) => n + (i.type === "text" ? i.text.length * typeMs(i.text.length) : 0), 0);
      return { ms: 320 + 520 + typed + 80, label: "select", px: t.source.x + t.source.w * 0.5, py: t.source.y + t.source.h * 0.5, drag: [320, 840] };
    }
  }
}

/** The cursor's action line at time `t`. */
export function actionLabel(s: Step, t: number) {
  if (t < s.at) return "move";
  if (s.task.type === "duplicate") {
    const [a, b] = s.drag ?? [0, 0];
    const el = t - s.at;
    return el < a ? "select" : el < b ? "alt-drag copy" : "retype";
  }
  if (s.task.type === "text" && s.task.snap && t - s.at > s.end - s.at - 340) return "snap to guide";
  return s.label;
}

/**
 * Lays the plan out in time. The first agent draws the frame (region 0); the others wait for it, then each works
 * through its own regions in order. Cursors fly 280 to 600ms between jobs.
 */
export function schedule(tasks: BuildTask[], regions: number[], agentCount: number, size: { w: number; h: number }): Schedule {
  const n = Math.max(1, agentCount);
  const joins = Array.from({ length: n }, (_, i) => 120 + i * JOIN_GAP);
  const queues: number[][] = Array.from({ length: n }, () => []);
  tasks.forEach((_, i) => {
    const r = regions[i] ?? 0;
    queues[r === 0 ? 0 : r % n]!.push(i);
  });
  const steps: Step[] = [];
  const pos = Array.from({ length: n }, (_, i) => ({ x: -36, y: size.h * 0.42 + i * 26 }));
  const clock = joins.map((j) => j + 520);
  const add = (a: number, i: number, wait = 0) => {
    const task = tasks[i]!;
    const w = work(task);
    const from = Math.max(clock[a]!, wait);
    const at = from + flight(Math.hypot(w.px - pos[a]!.x, w.py - pos[a]!.y));
    const end = at + w.ms;
    steps.push({ task, index: i, agent: a, from, at, end, px: w.px, py: w.py, label: w.label, drag: w.drag });
    pos[a] = { x: w.px, y: w.py };
    clock[a] = end;
    return end;
  };
  let frameEnd = 0;
  for (const i of queues[0]!) frameEnd = Math.max(frameEnd, add(0, i));
  for (let a = 1; a < n; a++) for (const i of queues[a]!) add(a, i, frameEnd * 0.55);
  const liveAt = Math.max(...clock, 0) + 280;
  const doneAt = liveAt + LIVE_MS;
  const leaves = joins.map((_, a) => doneAt - 200 + a * LEAVE_GAP + LEAVE_MS);
  return { steps, joins, liveAt, doneAt, leaves, total: Math.max(...leaves) + 120, size };
}

/* ── Reading a plan from a laid-out element ── */

const alpha = (c: string) => {
  const m = c.match(/\(([^)]+)\)/);
  if (!m) return c === "transparent" ? 0 : 1;
  const p = m[1]!.split(/[ ,/]+/).filter(Boolean);
  return p.length > 3 ? parseFloat(p[3]!) : 1;
};

const SIDES = ["top", "right", "bottom", "left"];
const painted = (cs: CSSStyleDeclaration) =>
  alpha(cs.backgroundColor) > 0.02 ||
  (cs.backgroundImage !== "none" && !cs.backgroundImage.startsWith("url(")) ||
  SIDES.some((s) => parseFloat(cs.getPropertyValue(`border-${s}-width`)) > 0 && alpha(cs.getPropertyValue(`border-${s}-color`)) > 0.02) ||
  (cs.boxShadow !== "none" && cs.boxShadow !== "");

/** One element's own task, if it has one. */
function taskOf(el: Element, root: DOMRect): BuildTask | null {
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden") return null;
  const r = el.getBoundingClientRect();
  const x = r.left - root.left;
  const y = r.top - root.top;
  if (r.width < 2 || r.height < 2) return null;
  if (el.tagName.toLowerCase() === "svg") {
    const html = el.outerHTML;
    return r.width >= 64 && r.height >= 64 ? { type: "image", x, y, w: r.width, h: r.height, html } : { type: "icon", x, y, w: r.width, h: r.height, html, color: cs.color };
  }
  if (el instanceof HTMLImageElement) return { type: "image", x, y, w: r.width, h: r.height, src: el.currentSrc || el.src, radius: parseFloat(cs.borderTopLeftRadius) || 0 };
  const kids = Array.from(el.childNodes);
  const textOnly = kids.length > 0 && kids.every((k) => k.nodeType === 3);
  const text = textOnly ? (el.textContent ?? "").replace(/\s+/g, " ").trim() : "";
  if (text) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const tr = range.getBoundingClientRect();
    const size = parseFloat(cs.fontSize);
    return {
      type: "text",
      text,
      x: tr.left - root.left,
      y: tr.top - root.top,
      w: Math.ceil(tr.width) + 2,
      h: tr.height,
      size,
      weight: cs.fontWeight,
      // White-on-dark text would vanish on the pale canvas: draw it in the foreground colour.
      color: (cs.color.match(/\d+/g) ?? []).slice(0, 3).every((v) => Number(v) > 200) ? "var(--foreground)" : cs.color,
      family: cs.fontFamily,
      spacing: cs.letterSpacing,
      lineHeight: parseFloat(cs.lineHeight) || size * 1.2,
      heading: size >= 22,
    };
  }
  if (painted(cs) && r.width >= 6 && r.height >= 6) return { type: "box", x, y, w: r.width, h: r.height, radius: parseFloat(cs.borderTopLeftRadius) || 0 };
  return null;
}

/** Two elements that look alike: same tag, class and size, and something inside. */
const alike = (a: Element, b: Element) => {
  if (a.tagName !== b.tagName || a.className !== b.className || !a.children.length) return false;
  const ra = a.getBoundingClientRect();
  const rb = b.getBoundingClientRect();
  return Math.abs(ra.width - rb.width) < 3 && Math.abs(ra.height - rb.height) < 3;
};

const placed = (r: DOMRect, root: DOMRect): Placed => ({ x: r.left - root.left, y: r.top - root.top, w: r.width, h: r.height });

function walk(el: Element, root: DOMRect, out: BuildTask[], regions: number[], region: number) {
  const t = taskOf(el, root);
  if (t) {
    out.push(t);
    regions.push(region);
    if (t.type === "text" || t.type === "image" || t.type === "icon") return;
  }
  const kids = Array.from(el.children);
  const started = new Map<Element, number>();
  kids.forEach((k, i) => {
    const first = kids.slice(0, i).find((p) => started.has(p) && alike(p, k));
    if (!first) {
      started.set(k, out.length);
      walk(k, root, out, regions, region);
      return;
    }
    // A copy of `first`: its own tasks, with the source's texts as what the retype starts from.
    const own: BuildTask[] = [];
    walk(k, root, own, [], region);
    const src: BuildTask[] = [];
    walk(first, root, src, [], region);
    const same = src.length === own.length;
    const at = started.get(first)!;
    const source = out[at];
    if (source && !source.id) source.id = `t${at}`;
    out.push({
      type: "duplicate",
      from: source?.id,
      ...placed(k.getBoundingClientRect(), root),
      source: placed(first.getBoundingClientRect(), root),
      items: own.map((o, j) => {
        const s = src[j];
        return o.type === "text" && same && s?.type === "text" ? { ...o, srcText: s.text } : o;
      }),
    });
    regions.push(region);
  });
}

/** A left edge that texts share in two places becomes a guide they snap to. */
export function addGuides(tasks: BuildTask[], regions: number[]): { tasks: BuildTask[]; regions: number[] } {
  const edges = new Map<number, number>();
  for (const t of tasks) if (t.type === "text") edges.set(round(t.x), (edges.get(round(t.x)) ?? 0) + 1);
  const shared = [...edges].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0];
  if (!shared) return { tasks, regions };
  const at = shared[0];
  return {
    tasks: [{ type: "guide", at }, ...tasks.map((t): BuildTask => (t.type === "text" && round(t.x) === at ? { ...t, snap: true } : t))],
    regions: [1, ...regions],
  };
}

/**
 * Reads a plan from a laid-out element: painted elements become boxes, elements holding only text become typed text,
 * images and large svgs are placed, small svgs pop in as icons, alike siblings after the first are copied and
 * retyped, and a shared left edge becomes a ruler guide. Each top-level region goes to one agent; at most 56 layers.
 */
export function derivePlan(target: HTMLElement): { tasks: BuildTask[]; regions: number[] } {
  const root = target.getBoundingClientRect();
  // Single-child wrappers form the frame, drawn first; the children of the first wrapper with several are the regions.
  let host: Element = target;
  let tasks: BuildTask[] = [];
  let regions: number[] = [];
  while (host.children.length === 1) {
    host = host.children[0]!;
    const t = taskOf(host, root);
    if (t?.type === "box") {
      tasks.push(t);
      regions.push(0);
    } else if (t) {
      tasks.push(t);
      regions.push(1);
      host = document.createElement("div");
    }
  }
  const kids = Array.from(host.children);
  kids.forEach((k, i) => walk(k, root, tasks, regions, i + 1));
  if (tasks.length > MAX_LAYERS) {
    const rank = tasks.map((t, i) => ({ i, a: t.type === "box" ? t.w * t.h : 1e9 })).sort((p, q) => q.a - p.a);
    const keep = new Set(rank.slice(0, MAX_LAYERS).map((p) => p.i));
    regions = regions.filter((_, i) => keep.has(i));
    tasks = tasks.filter((_, i) => keep.has(i));
  }
  return addGuides(tasks, regions);
}
