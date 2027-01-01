/** @registry part-of="headline-core" */

/**
 * Reads a real headline from the page, word by word as the browser laid it out, and paints it on a canvas in its own
 * colours. Shaders draw from that picture while the HTML text stays in place for selection, search and screen readers.
 */

/** One word, or a stretch of a script that has no spaces, on one line. */
export interface HeadlineRun {
  text: string;
  /** Left edge, baseline and width, in the host's own CSS px. The baseline is on the whole screen px where the browser paints it. */
  x: number;
  baseline: number;
  width: number;
  /** The width without the last letter, which the space after it can pull closer. */
  lead: number;
  /** Each letter with its left edge and width, for what a canvas cannot set the way the page does. */
  letters: { text: string; x: number; width: number }[];
  /** The run reads from right to left. */
  rtl: boolean;
  style: RunStyle;
}

interface RunStyle {
  font: string;
  size: number;
  spacing: number;
  /**
   * The canvas is set this much larger. A system font is set tighter the larger it is: under CSS zoom Safari goes by the
   * size on screen, Chrome by that in the styles. Firefox only knows whole sizes.
   */
  zoom: number;
  caps: string;
  kerning: string;
  stretch: number;
  color: string;
  lang: string;
  smoothing: string;
}

/**
 * Classes for the heading: `HEADLINE` always, `HEADLINE_DRAWN` while the canvas draws the letters. The HTML ones are
 * hidden by their fill, not their colour, so inline tags with a colour of their own are hidden too and can still be read.
 */
export const HEADLINE = "selection:bg-primary selection:text-primary-foreground selection:[-webkit-text-fill-color:var(--primary-foreground)] print:![-webkit-text-fill-color:currentcolor]";
export const HEADLINE_DRAWN = "[-webkit-text-fill-color:transparent]";

/** Screen px per CSS px of `el`: CSS zoom or a scale transform on a parent. */
export function headlineScale(el: HTMLElement): number {
  const cs = getComputedStyle(el);
  const exact = cs.boxSizing === "border-box" ? parseFloat(cs.width) : NaN;
  // `offsetWidth` is rounded, which would make a narrow box look scaled.
  const own = Math.abs(exact - el.offsetWidth) <= 1 ? exact : el.offsetWidth;
  const k = own ? el.getBoundingClientRect().width / own : 1;
  return k > 0 && Number.isFinite(k) ? k : 1;
}

/** Where a canvas around the headline has to stand, in the host's CSS px. */
export interface HeadlineFrame {
  /** For CSS, seen from the host. */
  inset: string;
  /** The size of the canvas, and from its corner to that of the host. */
  width: number;
  height: number;
  dx: number;
  dy: number;
}

/**
 * A frame around `host` with this much room on each side, whose edges are on whole px. The browser would round them
 * anyway: then the picture would stand beside the letters by part of a px, or be stretched by one. A side that is left
 * out is clipped by the host, and covers it to the end.
 */
export function headlineFrame(host: HTMLElement, room: { left?: number; top?: number; right?: number; bottom?: number } = {}): HeadlineFrame {
  const box = host.getBoundingClientRect();
  const dpr = devicePixelRatio || 1;
  // Safari places a canvas on whole CSS px, Chrome on those of the screen: take what both can do.
  const unit = Number.isInteger(dpr) ? 1 : dpr;
  const s = unit * headlineScale(host);
  const edge = (at: number, space: number | undefined, way: 1 | -1, spare = false) => {
    const to = way * at * unit + (space ?? 0) * s;
    // Rounded inwards where part of a px more could make the page, or a box around it, scroll.
    const px = way * (space === undefined || (spare && space > 0) ? Math.ceil(to - 0.01) : Math.floor(to + 0.01));
    return { px, out: (way * (px - at * unit)) / s };
  };
  const left = edge(box.left + scrollX, room.left, -1);
  const top = edge(box.top + scrollY, room.top, -1, true);
  const right = edge(box.right + scrollX, room.right, 1);
  const bottom = edge(box.bottom + scrollY, room.bottom, 1, true);
  return { inset: [top.out, right.out, bottom.out, left.out].map((n) => `${-n}px`).join(" "), width: (right.px - left.px) / s, height: (bottom.px - top.px) / s, dx: left.out, dy: top.out };
}

/** Letters as a reader counts them: marks stay with their letter and joined emoji stay whole. */
function lettersOf(text: string): string[] {
  return typeof Intl !== "undefined" && "Segmenter" in Intl ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment) : Array.from(text);
}

/** One text of the headline, with what the page says about it. */
interface Piece {
  node: Text;
  /** The text as it is shown, after `text-transform`. */
  text: string;
  cs: CSSStyleDeclaration;
  style: RunStyle;
  /** From the top of its box to its baseline, and the height of the box, in screen px: of its font, and of its words. */
  boxes: { ascent: number; height: number }[];
}

/** How much larger type is set to read its ascent exactly. */
const FINE = 16;

/** Reads every text of `el`, and asks the browser for what only the browser knows: a few hidden words are set and removed at once. */
function piecesOf(host: HTMLElement, el: HTMLElement, own: number): Piece[] {
  const pieces: Piece[] = [];
  const bench = document.createElement("div");
  // `innerText` is the text as shown, but only of what is rendered: so transparent, not hidden, and not without a size.
  // Clipped, or the large type could give the page a scroll bar while the rest is measured.
  bench.style.cssText = "position:absolute;top:0;left:0;width:1px;height:1px;overflow:hidden;opacity:0;white-space:pre;letter-spacing:normal";
  const shown = new Map<Piece, { span: HTMLElement; skip: number }>();
  const lines = new Map<string, HTMLElement[]>();
  const filled = new Map<Piece, HTMLElement>();
  const near = (roundsLetters(host) && (host as { currentCSSZoom?: number }).currentCSSZoom) || 1;
  /** A hidden line, with a foot on its baseline. */
  const line = (style: RunStyle, px: number, text: string) => {
    const span = document.createElement("span");
    span.style.cssText = `position:absolute;font:${style.font};font-size:${px}px;line-height:normal`;
    span.lang = style.lang;
    const foot = document.createElement("i");
    foot.style.cssText = "display:inline-block;width:0;height:0";
    span.append(text, foot);
    bench.append(span);
    return span;
  };
  let before = " ";
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (node.nodeName === "BR") before = " ";
    if (!(node instanceof Text) || !node.parentElement || !node.data) continue;
    const cs = getComputedStyle(node.parentElement);
    const size = (parseFloat(cs.fontSize) || 16) * own;
    const style: RunStyle = {
      font: `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`,
      size,
      spacing: (parseFloat(cs.letterSpacing) || 0) * own,
      zoom: wholeSizes() ? Math.ceil(size) / size : near,
      caps: cs.fontVariantCaps,
      kerning: cs.fontKerning,
      stretch: parseFloat(cs.fontStretch) || 100,
      color: cs.color,
      lang: node.parentElement.closest("[lang]")?.getAttribute("lang") || document.documentElement.lang,
      smoothing: cs.getPropertyValue("-webkit-font-smoothing"),
    };
    const piece: Piece = { node, text: node.data, cs, style, boxes: [] };
    filled.set(piece, line(style, size, node.data.replace(/\s+/g, " ")));
    pieces.push(piece);
    if (cs.textTransform !== "none") {
      const span = document.createElement("span");
      span.style.textTransform = cs.textTransform;
      span.lang = style.lang;
      // Whether a word starts here depends on the letter before it, which can be in another tag.
      const lead = cs.textTransform.includes("capitalize") ? (/[\p{L}\p{N}]/u.test(before) ? "x" : before) : "";
      span.textContent = lead + node.data;
      shown.set(piece, { span, skip: lead.length });
      bench.append(span);
    }
    before = Array.from(node.data).pop() ?? " ";
    if (!lines.has(style.font)) lines.set(style.font, [line(style, size, "x"), line(style, size * FINE, "x")]);
  }
  beside(el, bench);
  const range = document.createRange();
  for (const p of pieces) {
    const word = shown.get(p);
    if (word) p.text = word.span.innerText.slice(word.skip) || p.text;
    const [as = [0, 0], fine = [0, 0], full = [0, 0]] = [...(lines.get(p.style.font) ?? []), filled.get(p) as HTMLElement].map((span) => {
      range.selectNodeContents(span.firstChild as Text);
      const r = range.getBoundingClientRect();
      return [(span.lastChild as HTMLElement).getBoundingClientRect().bottom - r.top, r.height] as const;
    });
    // Chrome rounds the ascent to the screen, which shows at the size itself. Safari does not, and there a 64th of a px can
    // tip the baseline to the next px: the large one says it more exactly.
    p.boxes.push({ ascent: Math.abs(as[0] - fine[0] / FINE) < 0.02 ? fine[0] / FINE : as[0], height: as[1] }, { ascent: full[0], height: full[1] });
  }
  bench.remove();
  return pieces;
}

/** Puts a hidden node next to the heading, on a side where it has a neighbour: as `:last-child` it may have a transition or an animation, which would start again. */
function beside(el: HTMLElement, node: HTMLElement): void {
  if (el.nextElementSibling) el.after(node);
  else el.before(node);
}

let coarse: boolean | undefined;

/** Firefox sets large type on a canvas in whole px, so 64.5px comes out at 64. Asked once. */
function wholeSizes(): boolean {
  if (coarse !== undefined) return coarse;
  const ctx = document.createElement("canvas").getContext("2d");
  const [a, b] = [64, 64.4].map((px) => {
    if (ctx) ctx.font = `${px}px sans-serif`;
    return ctx?.measureText("mmmmmmmm").width ?? 0;
  });
  return (coarse = a === b);
}

/** True where a letter became longer or shorter, as ß does in capitals. */
function regrouped(p: Piece): boolean {
  if (p.text === p.node.data) return false;
  const now = lettersOf(p.text);
  const was = lettersOf(p.node.data);
  return now.length !== was.length || now.some((l, i) => l.length !== was[i]?.length);
}

/** A twin of the heading in the same place that has the words as they are shown, so that every letter on screen can be measured. */
function twinOf(el: HTMLElement, pieces: readonly Piece[]): { twin: HTMLElement; nodes: Map<Text, Text> } {
  const twin = el.cloneNode(true) as HTMLElement;
  const nodes = new Map<Text, Text>();
  const here = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const there = document.createTreeWalker(twin, NodeFilter.SHOW_TEXT);
  for (let a = here.nextNode(), b = there.nextNode(); a && b; a = here.nextNode(), b = there.nextNode()) nodes.set(a as Text, b as Text);
  const set = (e: HTMLElement, css: Record<string, string>) => Object.entries(css).forEach(([k, v]) => e.style.setProperty(k, v, "important"));
  for (const e of [twin, ...twin.querySelectorAll<HTMLElement>("*")]) if (e.style) set(e, { "text-transform": "none", animation: "none", transition: "none" });
  for (const p of pieces) {
    const node = nodes.get(p.node);
    if (!node) continue;
    node.data = p.text;
    // Firefox only hyphenates small letters. The capitals come from the browser again, now one for one.
    if (p.cs.hyphens !== "auto" || !p.cs.textTransform.includes("uppercase") || !node.parentElement) continue;
    const small = (l: string) => l.toLocaleLowerCase(p.style.lang || undefined);
    node.data = lettersOf(p.text).map((l) => (small(l).toLocaleUpperCase(p.style.lang || undefined) === l && small(l).length === l.length ? small(l) : l)).join("");
    set(node.parentElement, { "text-transform": "uppercase" });
  }
  set(twin, { position: "absolute", top: "0", left: "0", right: "auto", bottom: "auto", margin: "0", width: getComputedStyle(el).width, "max-width": "none", "min-width": "0" });
  return { twin, nodes };
}

/** One letter of a text, where the browser says it is, in screen px. */
interface Spot {
  run: HeadlineRun;
  letter: HeadlineRun["letters"][number];
  from: number;
  to: number;
  rect: DOMRect;
}

let measurer: CanvasRenderingContext2D | null | undefined;
let rounds: boolean | undefined;

/** Does this browser give the place of a letter within a word in whole px? Asked once. */
function roundsLetters(host: HTMLElement): boolean {
  if (rounds !== undefined) return rounds;
  rounds = false;
  const range = document.createRange();
  // With the second spacing the second letter stands half a px further: at least one of the two is between whole px.
  for (const spacing of [0, 0.5]) {
    const probe = document.createElement("span");
    probe.textContent = "xx";
    probe.style.cssText = `position:absolute;white-space:pre;letter-spacing:${spacing}px`;
    host.append(probe);
    range.setStart(probe.firstChild as Text, 1);
    range.setEnd(probe.firstChild as Text, 2);
    const box = probe.getBoundingClientRect();
    if (Math.abs(range.getBoundingClientRect().left - box.left - box.width / 2) > 0.1) rounds = true;
    probe.remove();
  }
  return rounds;
}

/**
 * Safari gives the place of a letter in whole px, but that of a whole line to the fraction. The widths in between come
 * from a canvas, and count where they agree with what the browser said.
 */
function sharpen(spots: readonly Spot[], lines: readonly DOMRect[], words: string, style: RunStyle, left: number, k: number): void {
  if (measurer === undefined) measurer = document.createElement("canvas").getContext("2d");
  const ctx = measurer;
  if (!ctx) return;
  for (const line of lines) {
    const here = spots.filter(({ rect: r }) => r.top + r.height / 2 > line.top && r.top + r.height / 2 < line.bottom && r.left > line.left - 1.1 && r.right < line.right + 1.1);
    const first = here[0];
    const last = here[here.length - 1];
    if (!first || !last) continue;
    const rtl = last.rect.left < first.rect.left;
    setPen(ctx, style, rtl);
    const gap = rtl ? line.right - first.rect.right : first.rect.left - line.left;
    const lead = gap > 1.1 ? " " : "";
    const upTo = (i: number) => lead + words.slice(first.from, i).replace(/[ \t\n\r]+/g, " ");
    const wide = (s: string) => (ctx.measureText(s).width * k) / style.zoom;
    const runs = new Map<HeadlineRun, Spot[]>();
    for (const s of here) runs.set(s.run, [...(runs.get(s.run) ?? []), s]);
    const found: { s: Spot; x: number; width: number }[] = [];
    for (const all of runs.values()) {
      // Letters that stand apart are placed one by one. Kerning belongs to the pair, so a letter begins where it ends, less its own width.
      const apart = all.every((s) => APART.test(s.letter.text));
      const starts = all.map((s) => (apart ? wide(upTo(s.to)) - wide(s.letter.text) : wide(upTo(s.from))));
      const end = wide(upTo((all[all.length - 1] as Spot).to));
      if (apart) all.forEach((s, i) => found.push({ s, x: starts[i] as number, width: (starts[i + 1] ?? end) - (starts[i] as number) }));
      else found.push({ s: all[0] as Spot, x: starts[0] as number, width: end - (starts[0] as number) });
    }
    // Set with something a canvas has no word for, such as tabular figures: then what the browser said is better.
    const fits = ({ s, x }: (typeof found)[number]) => (rtl ? Math.abs(line.right - x - s.rect.right + 0.5) : Math.abs(line.left + x - s.rect.left - 0.5)) < 0.65;
    if (!found.every(fits)) continue;
    for (const { s, x, width } of found) {
      const { run, letter } = s;
      const place = { x: ((rtl ? line.right - x - width : line.left + x) - left) / k, width: width / k };
      const all = runs.get(run) as Spot[];
      const whole = all.length === run.letters.length;
      if (APART.test(run.text)) Object.assign(letter, place);
      if (s !== all[0]) continue;
      const tail = found.findLast((f) => f.s.run === run) as (typeof found)[number];
      const size = (tail.x + tail.width - x) / k;
      const start = rtl ? place.x + place.width - size : place.x;
      // The other letters of the word run the other way and stand before these, such as the bracket after a Latin word in Hebrew.
      if (!whole && Math.abs(start - run.x) * k > 1.1) continue;
      // A hyphen the browser has added is not among the letters.
      const right = run.x + run.width;
      run.x = start;
      run.width = whole ? size : right - run.x;
      if (whole && tail.s !== s) run.lead = size - tail.width / k;
    }
  }
}

/** Scripts that are hyphenated. */
const LETTER = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u;

/** Every word on every line of `el`, measured against `host`, in the order it is read. */
export function measureHeadline(host: HTMLElement, el: HTMLElement): HeadlineRun[] {
  const box = host.getBoundingClientRect();
  const dpr = devicePixelRatio || 1;
  const k = headlineScale(host);
  // A heading with a zoom of its own is measured on screen, but its font size is not.
  const pieces = piecesOf(host, el, headlineScale(el) / k);
  const runs: HeadlineRun[] = [];
  const range = document.createRange();
  // Safari counts the letters on screen but takes the places of those in the page, so after a ß every rect is one off.
  const double = pieces.some(regrouped) ? twinOf(el, pieces) : null;
  let rectsOf = () => Array.from(range.getClientRects());
  if (double) {
    const at = el.getBoundingClientRect();
    beside(el, double.twin);
    const now = double.twin.getBoundingClientRect();
    rectsOf = () => Array.from(range.getClientRects(), (r) => new DOMRect(r.x + at.x - now.x, r.y + at.y - now.y, r.width, r.height));
  }
  for (const piece of pieces) {
    const { text: words, cs, style } = piece;
    const node = double?.nodes.get(piece.node) ?? piece.node;
    const spots: Spot[] = [];
    let run: HeadlineRun | null = null;
    let top = 0;
    let from = 0;
    let hyphened = false;
    const add = (text: string, r: DOMRect, start: number, end: number) => {
      if (run && Math.abs(r.top - top) > r.height / 2) {
        // Safari counts the hyphen it adds as part of the last letter.
        if (cs.hyphens === "auto" && LETTER.test(run.text.slice(-1)) && LETTER.test(text)) {
          run.text += "-";
          run.lead = 0;
        }
        run = null;
      }
      // Where two directions meet, the letters of one word can stand apart, such as a bracket before a Latin word in Arabic.
      if (run) {
        const start = run.x * k + box.left;
        const gap = Math.max(start - r.right, r.left - start - run.width * k);
        if (gap > r.height * 0.3) run = null;
      }
      if (!run) {
        top = r.top;
        from = start;
        // Browsers paint a baseline on whole screen px, half a px going down.
        // In Firefox the box grows with a letter from another font, such as an emoji.
        const like = piece.boxes.reduce((a, b) => (Math.abs(b.height - r.height) < Math.abs(a.height - r.height) - 0.5 ? b : a));
        const base = r.top + (like.height ? (like.ascent / like.height) * r.height : r.height * 0.8);
        run = { text: "", x: 0, baseline: (Math.floor((base + scrollY) * dpr + 0.502) / dpr - scrollY - box.top) / k, width: 0, lead: 0, letters: [], rtl: cs.direction === "rtl", style };
        runs.push(run);
      }
      run.lead = run.width;
      // The whole word at once: single letters come rounded to whole pixels in some browsers.
      let left = Math.min(r.left, run.letters.length ? run.x * k + box.left : Infinity);
      let right = r.right;
      if (end > start && start > from) {
        range.setStart(node, from);
        range.setEnd(node, end);
        const line = rectsOf().filter((q) => Math.abs(q.top - top) <= r.height / 2);
        if (line.length) {
          left = Math.min(...line.map((q) => q.left));
          right = Math.max(...line.map((q) => q.right));
        }
      }
      const x = (r.left - box.left) / k;
      const first = run.letters[0];
      // Where the letters stand tells which way the word runs, also for a Latin word in an Arabic line.
      if (first && first.x !== x) run.rtl = x < first.x;
      run.text += text;
      run.x = (left - box.left) / k;
      run.width = (right - left) / k;
      const place = { text, x, width: r.width / k };
      run.letters.push(place);
      if (end > start) spots.push({ run, letter: place, from: start, to: end, rect: r });
    };
    let i = 0;
    for (const letter of lettersOf(words)) {
      const at = i;
      i += letter.length;
      range.setStart(node, at);
      range.setEnd(node, i);
      const rects = rectsOf();
      let r = rects[rects.length - 1];
      if (!r || !r.height || !/\S/.test(letter)) {
        run = null;
        continue;
      }
      // Where a word is broken, the hyphen the browser shows is not in the text. It is a box of its own, reported with the
      // letter before it, the letter after it, or the soft hyphen.
      const upper = hyphened ? undefined : rects[rects.length - 2];
      const split = !!upper && Math.abs(upper.top - r.top) > r.height / 2;
      hyphened = false;
      if (letter === "\u00ad") {
        hyphened = r.width > 0;
        if (hyphened) add("-", r, at, at);
        continue;
      }
      if (split && upper.width) add("-", upper, at, at);
      const tail = upper && !split && upper.width ? r : null;
      if (tail) r = upper as DOMRect;
      if (r.width) add(letter, r, at, i);
      if (tail) add("-", tail, i, i);
      hyphened = !!tail;
    }
    if (!roundsLetters(host)) continue;
    range.selectNodeContents(node);
    sharpen(spots, rectsOf(), words, style, box.left, k);
  }
  double?.twin.remove();
  return runs;
}

/** Scripts whose letters stand apart, so a word can be drawn letter by letter. */
const APART = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}\p{P}\p{S}\p{M}]+$/u;
const STRETCH = [[62.5, "extra-condensed"], [75, "condensed"], [87.5, "semi-condensed"], [100, "normal"], [112.5, "semi-expanded"], [125, "expanded"], [150, "extra-expanded"]] as const;

/** Sets everything a canvas knows about type, in the px of the zoomed page. */
function setPen(ctx: CanvasRenderingContext2D, s: RunStyle, rtl: boolean): void {
  // Han characters look different in Japanese and Chinese: the canvas has to know the language too.
  if (ctx.canvas.lang !== s.lang) ctx.canvas.lang = s.lang;
  ctx.canvas.style.setProperty("-webkit-font-smoothing", s.smoothing);
  ctx.font = s.font.replace(`${s.size}px`, `${s.size * s.zoom}px`);
  ctx.direction = rtl ? "rtl" : "ltr";
  if ("lang" in ctx) (ctx as { lang: string }).lang = s.lang;
  if ("fontVariantCaps" in ctx) ctx.fontVariantCaps = s.caps as CanvasFontVariantCaps;
  if ("fontKerning" in ctx) ctx.fontKerning = s.kerning as CanvasFontKerning;
  if ("fontStretch" in ctx) ctx.fontStretch = STRETCH.reduce((a, b) => (Math.abs(b[0] - s.stretch) < Math.abs(a[0] - s.stretch) ? b : a))[1];
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${s.spacing * s.zoom}px`;
}

/** Where the ink of the letters begins and ends, in the host's CSS px. With tight lines, marks and descenders stand out of the box. */
export function headlineInk(runs: readonly HeadlineRun[]): { top: number; bottom: number } {
  if (measurer === undefined) measurer = document.createElement("canvas").getContext("2d");
  let top = Infinity;
  let bottom = -Infinity;
  for (const r of runs) {
    if (!measurer) break;
    setPen(measurer, r.style, r.rtl);
    const m = measurer.measureText(r.text);
    top = Math.min(top, r.baseline - m.actualBoundingBoxAscent / r.style.zoom);
    bottom = Math.max(bottom, r.baseline + m.actualBoundingBoxDescent / r.style.zoom);
  }
  return { top, bottom };
}

/** Paints the runs on `cv`, sized `w` by `h` CSS px at `scale` canvas px each, moved by `dx`, `dy`. */
export function paintHeadline(cv: HTMLCanvasElement, runs: readonly HeadlineRun[], w: number, h: number, scale: number, dx = 0, dy = 0): void {
  cv.width = Math.max(1, Math.round(w * scale));
  cv.height = Math.max(1, Math.round(h * scale));
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  // Only in the page does a canvas know how the page smooths its letters; outside, they come out heavier on a Mac.
  const loose = !cv.isConnected;
  if (loose) {
    cv.style.cssText = "position:absolute;top:0;left:0;width:0;height:0;visibility:hidden";
    document.body.append(cv);
  }
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  for (const r of runs) {
    const s = r.style;
    const z = s.zoom;
    ctx.setTransform(scale / z, 0, 0, scale / z, dx * scale, dy * scale);
    setPen(ctx, s, r.rtl);
    ctx.fillStyle = s.color;
    const wide = (text: string) => ctx.measureText(text).width / z;
    if (APART.test(r.text)) {
      const last = r.letters[r.letters.length - 1]?.text.length ?? 0;
      if (r.lead > 0 && Math.abs(wide(r.text.slice(0, -last || undefined)) - r.lead) > s.size * 0.02) {
        // Set with something a canvas has no word for, such as tabular figures: each letter goes to the middle of its place.
        for (const l of r.letters) ctx.fillText(l.text, (l.x + Math.max(0, l.width - wide(l.text)) / 2) * z, r.baseline * z);
      } else ctx.fillText(r.text, r.x * z, r.baseline * z);
      continue;
    }
    const drawn = wide(r.text);
    const fit = drawn > 0 ? r.width / drawn : 1;
    ctx.save();
    ctx.translate(r.x * z, r.baseline * z);
    if (Math.abs(fit - 1) > 0.002 && fit > 0.7 && fit < 1.4) ctx.scale(fit, 1);
    ctx.fillText(r.text, 0, 0);
    ctx.restore();
  }
  if (loose) cv.remove();
}

/** Calls `cb` when the headline may look different: its box or the host's changes size, its text or colours change, or a web font loads. */
export function watchHeadline(host: HTMLElement, el: HTMLElement, cb: () => void): () => void {
  let raf = 0;
  let live = true;
  const later = () => {
    cancelAnimationFrame(raf);
    if (live) raf = requestAnimationFrame(cb);
  };
  const fonts = document.fonts as FontFaceSet | undefined;
  // Asked for by name: Safari sends no event when a font the page uses has come, and says it is there before it is.
  const awaitFonts = () => {
    if (!fonts) return;
    for (const node of [el, ...el.querySelectorAll("*")]) {
      const cs = getComputedStyle(node);
      const font = `${cs.fontStyle} ${cs.fontWeight} 16px ${cs.fontFamily}`;
      fonts.load(font, node.textContent || "x").then(
        (used) => {
          if (used.length) later();
        },
        () => {},
      );
    }
  };
  const ro = new ResizeObserver(later);
  ro.observe(host);
  ro.observe(el);
  const mo = new MutationObserver(() => {
    awaitFonts();
    later();
  });
  mo.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "lang", "dir"] });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  // Zoomed, or moved to a screen of another density, the headline can keep its size in CSS px.
  let dpr = devicePixelRatio;
  const resize = () => {
    if (dpr !== devicePixelRatio) later();
    dpr = devicePixelRatio;
  };
  window.addEventListener("resize", resize);
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", later);
  // A colour that glides to its new value is read again once it is there.
  el.addEventListener("transitionend", later);
  fonts?.addEventListener("loadingdone", later);
  awaitFonts();
  void fonts?.ready.then(later);
  return () => {
    live = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    mo.disconnect();
    window.removeEventListener("resize", resize);
    scheme.removeEventListener("change", later);
    el.removeEventListener("transitionend", later);
    fonts?.removeEventListener("loadingdone", later);
  };
}
