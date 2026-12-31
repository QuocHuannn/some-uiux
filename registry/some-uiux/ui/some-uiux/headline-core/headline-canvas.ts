/** @registry part-of="headline-core" */

/**
 * Reads a real headline from the page, word by word as the browser laid it out, and paints it on a canvas in its own
 * colours. Shaders draw from that picture while the HTML text stays in place for selection, search and screen readers.
 */

/** One word, or a stretch of a script that has no spaces, on one line. */
export interface HeadlineRun {
  text: string;
  /** Left edge, baseline and width, in the host's own CSS px. */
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
  caps: string;
  kerning: string;
  stretch: number;
  color: string;
  lang: string;
}

/**
 * Classes for the heading: `HEADLINE` always, `HEADLINE_DRAWN` while the canvas draws the letters. The HTML ones are
 * hidden by their fill, not their colour, so inline tags with a colour of their own are hidden too and can still be read.
 */
export const HEADLINE = "selection:bg-primary selection:text-primary-foreground selection:[-webkit-text-fill-color:var(--primary-foreground)] print:![-webkit-text-fill-color:currentcolor]";
export const HEADLINE_DRAWN = "[-webkit-text-fill-color:transparent]";

/** Screen px per CSS px of `el`: CSS zoom or a scale transform on a parent. */
export function headlineScale(el: HTMLElement): number {
  const k = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
  return k > 0 && Number.isFinite(k) ? k : 1;
}

/** One letter as `text-transform` shows it. `starts` is true for the first letter of a word. */
function shown(letter: string, starts: boolean, transform: string, lang: string | undefined): string {
  if (transform === "uppercase" || (transform === "capitalize" && starts)) return letter.toLocaleUpperCase(lang);
  return transform === "lowercase" ? letter.toLocaleLowerCase(lang) : letter;
}

/** Letters as a reader counts them: marks stay with their letter and joined emoji stay whole. */
function lettersOf(text: string): string[] {
  return typeof Intl !== "undefined" && "Segmenter" in Intl ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment) : Array.from(text);
}

let measurer: CanvasRenderingContext2D | null | undefined;

/** Distance from the top of a run's box to its baseline: the font's ascent, the same number the browser's box uses. */
function ascentOf(font: string, height: number): number {
  if (measurer === undefined) measurer = document.createElement("canvas").getContext("2d");
  if (!measurer) return height * 0.8;
  measurer.font = font;
  const m = measurer.measureText("x");
  const total = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
  return total > 0 ? (m.fontBoundingBoxAscent / total) * height : height * 0.8;
}

/** Scripts that are hyphenated. */
const LETTER = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u;

/** Every word on every line of `el`, measured against `host`, in the order it is read. */
export function measureHeadline(host: HTMLElement, el: HTMLElement): HeadlineRun[] {
  const box = host.getBoundingClientRect();
  const k = headlineScale(host);
  // A heading with a zoom of its own is measured on screen, but its font size is not.
  const own = headlineScale(el) / k;
  const lang = el.closest("[lang]")?.getAttribute("lang") || document.documentElement.lang;
  const runs: HeadlineRun[] = [];
  const range = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let before = " ";
  for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
    const parent = node.parentElement;
    if (!parent || !node.data) continue;
    const cs = getComputedStyle(parent);
    const size = (parseFloat(cs.fontSize) || 16) * own;
    const style: RunStyle = {
      font: `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`,
      size,
      spacing: (parseFloat(cs.letterSpacing) || 0) * own,
      caps: cs.fontVariantCaps,
      kerning: cs.fontKerning,
      stretch: parseFloat(cs.fontStretch) || 100,
      color: cs.color,
      lang,
    };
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
        run = { text: "", x: 0, baseline: (r.top - box.top) / k + ascentOf(style.font, r.height / k), width: 0, lead: 0, letters: [], rtl: cs.direction === "rtl", style };
        runs.push(run);
      }
      run.lead = run.width;
      // The whole word at once: single letters come rounded to whole pixels in some browsers.
      let left = Math.min(r.left, run.letters.length ? run.x * k + box.left : Infinity);
      let right = r.right;
      if (end > start && start > from) {
        range.setStart(node as Text, from);
        range.setEnd(node as Text, end);
        const line = Array.from(range.getClientRects()).filter((q) => Math.abs(q.top - top) <= r.height / 2);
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
      run.letters.push({ text, x, width: r.width / k });
    };
    let i = 0;
    for (const letter of lettersOf(node.data)) {
      const at = i;
      i += letter.length;
      range.setStart(node, at);
      range.setEnd(node, i);
      const rects = range.getClientRects();
      let r = rects[rects.length - 1];
      const starts = !/[\p{L}\p{N}'\u2019]/u.test(before);
      before = letter;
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
      if (r.width) add(shown(letter, starts, cs.textTransform, lang), r, at, i);
      if (tail) add("-", tail, i, i);
      hyphened = !!tail;
    }
  }
  return runs;
}

/** Scripts whose letters stand apart, so a word can be drawn letter by letter. */
const APART = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}\p{P}\p{S}\p{M}]+$/u;
const STRETCH = [[62.5, "extra-condensed"], [75, "condensed"], [87.5, "semi-condensed"], [100, "normal"], [112.5, "semi-expanded"], [125, "expanded"], [150, "extra-expanded"]] as const;

/** Paints the runs on `cv`, sized `w` by `h` CSS px at `scale` canvas px each, moved by `dx`, `dy`. */
export function paintHeadline(cv: HTMLCanvasElement, runs: readonly HeadlineRun[], w: number, h: number, scale: number, dx = 0, dy = 0): void {
  cv.width = Math.max(1, Math.round(w * scale));
  cv.height = Math.max(1, Math.round(h * scale));
  // Han characters look different in Japanese and Chinese: the canvas has to know the language too.
  cv.lang = runs[0]?.style.lang ?? "";
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, dx * scale, dy * scale);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  for (const r of runs) {
    const s = r.style;
    ctx.font = s.font;
    ctx.fillStyle = s.color;
    ctx.direction = r.rtl ? "rtl" : "ltr";
    if ("lang" in ctx) (ctx as { lang: string }).lang = s.lang;
    if ("fontVariantCaps" in ctx) ctx.fontVariantCaps = s.caps as CanvasFontVariantCaps;
    if ("fontKerning" in ctx) ctx.fontKerning = s.kerning as CanvasFontKerning;
    if ("fontStretch" in ctx) ctx.fontStretch = STRETCH.reduce((a, b) => (Math.abs(b[0] - s.stretch) < Math.abs(a[0] - s.stretch) ? b : a))[1];
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${s.spacing}px`;
    if (APART.test(r.text)) {
      const last = r.letters[r.letters.length - 1]?.text.length ?? 0;
      const lead = ctx.measureText(r.text.slice(0, -last || undefined)).width;
      if (r.lead > 0 && Math.abs(lead - r.lead) > s.size * 0.02) {
        // Set with something a canvas has no word for, such as tabular figures: each letter goes to the middle of its place.
        for (const l of r.letters) ctx.fillText(l.text, l.x + Math.max(0, l.width - ctx.measureText(l.text).width) / 2, r.baseline);
      } else ctx.fillText(r.text, r.x, r.baseline);
      continue;
    }
    const drawn = ctx.measureText(r.text).width;
    const fit = drawn > 0 ? r.width / drawn : 1;
    ctx.save();
    ctx.translate(r.x, r.baseline);
    if (Math.abs(fit - 1) > 0.002 && fit > 0.7 && fit < 1.4) ctx.scale(fit, 1);
    ctx.fillText(r.text, 0, 0);
    ctx.restore();
  }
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
    scheme.removeEventListener("change", later);
    el.removeEventListener("transitionend", later);
    fonts?.removeEventListener("loadingdone", later);
  };
}
