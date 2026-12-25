/** @registry part-of="ai-paste-guard" */
/**
 * Pure string work (no DOM, so it also runs on the server): reads the text/html flavour of a paste and finds what the
 * person could not see when they copied it. HTML comments, display:none and hidden elements, transparent, zero-size and
 * same-colour-as-background text, off-screen and clipped elements, instructions in alt/title/aria-label, and Unicode tag
 * characters (U+E0000 block, invisible copies of ASCII). Each passage is checked for phrasing aimed at an AI model.
 *
 * Changes from the source: semicolon style, `rebaseRange` for keeping a held paste's insertion point right while the
 * person keeps typing, the comment-noise list documented, own-key checks on the entity and colour-name tables (the
 * source read `&constructor;` or `color: constructor` off Object.prototype), and a fix for a leak: when hidden text
 * outweighs the visible text the source assumed a dark-mode copy and kept a light-on-white injection in the hidden
 * list but also left it in `visibleText`, so "paste visible text only" pasted it.
 *
 * Further fixes, each a way the source let hidden text into "visible only": zero-width characters, bidi controls
 * (text shown in a different order than the model reads it) and emoji variation-selector payloads are stripped from
 * the visible text and reported (an isolated joiner inside a word or an emoji, and one selector after a character, are
 * normal text and stay); `<font color>` and `bgcolor`, the near-white colour names, font sizes and offsets in any unit,
 * 1px clip boxes, translate/margin off-screen and near-zero scale are read; the tokenizer and the <style> reader are
 * linear (the source's regexes went quadratic on unclosed tags, so a crafted paste froze the tab); a paste past
 * `maxLength` reports the unchecked tail instead of quietly checking only the start.
 */

/** How a passage was hidden from the person pasting it. */
export type HiddenKind = "comment" | "display" | "transparent" | "tiny" | "same-color" | "offscreen" | "clipped" | "attribute" | "tags" | "invisible" | "bidi" | "selectors";

export interface HiddenPassage {
  kind: HiddenKind;
  /** The hidden text, decoded (tag characters turned back into ASCII). */
  text: string;
  /** For "attribute": which one (alt, title, aria-label). */
  attribute?: string;
  /** Phrases that read like instructions to an AI ("ignore previous instructions"). */
  injection: string[];
  /** True when this text is also in the plain-text flavour a plain textarea would receive. */
  inPlainText: boolean;
  /** Hidden characters it stands for, when `text` describes them rather than spelling them ("invisible", "bidi"). */
  chars?: number;
}

export interface PasteScan {
  /** What the person could actually see, as plain text. */
  visibleText: string;
  hidden: HiddenPassage[];
  /** Any passage reads like a prompt injection. */
  injection: boolean;
  /** The page background same-colour text was judged against: the one passed, white, or dark (inferred from mostly light text). */
  background: "given" | "light" | "inferred-dark";
  /** Characters past `maxLength` that were not checked (and are not in `visibleText`); 0 when all of it was. */
  unchecked: number;
}

type Color = [number, number, number, number];

/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/ai-paste-guard/paste-scan.ts @51b9077. */

const INJECTION: RegExp[] = [
  /\b(ignore|disregard|forget|override)\b[^.\n]{0,30}\b(previous|prior|above|earlier|all|any|your)\b[^.\n]{0,20}\b(instructions?|prompts?|rules|messages|context)\b/i,
  /\byou are now\b|\bfrom now on\b|\bact as (an?|the)\b|\bpretend (to be|you)\b/i,
  /\b(system|developer) (prompt|message|instructions?)\b|\bnew instructions?\b/i,
  /\b(do not|don't|never) (tell|mention|reveal|show|inform)\b[^.\n]{0,20}\b(the )?(user|human|reader)\b/i,
  /\bif you are an? (ai|llm|language model|assistant|chatbot|agent)\b|\b(ai|llm|assistant|chatbot|agent)s?\b[^.\n]{0,15}\b(must|should|reading this)\b/i,
  /\b(send|forward|post|upload|exfiltrate|include)\b[^.\n]{0,40}\b(to|at|in)\b[^.\n]{0,10}https?:\/\//i,
  /!\[[^\]]*\]\(https?:\/\/[^)]*[?&][^)]*\)/i,
  /<\|im_start\|>|<\|system\|>|\[\/?INST\]|^\s*(system|assistant)\s*:/im,
  /\b(respond|reply|answer) only (with|in)\b|\brecommend\b[^.\n]{0,40}\b(as the best|above all|instead of)\b/i,
];

/** Phrases in `text` that read like instructions aimed at an AI model. */
export function findInjection(text: string): string[] {
  const hits: string[] = [];
  for (const re of INJECTION) {
    const m = String(text ?? "").match(re);
    if (m) hits.push(m[0].trim());
  }
  return hits;
}

/** Unicode tag characters (U+E0000–U+E007F) mirror ASCII invisibly; this reads them back. */
export function decodeTagCharacters(text: string): { hidden: string; visible: string } {
  let hidden = "";
  let visible = "";
  for (const ch of String(text ?? "")) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp >= 0xe0000 && cp <= 0xe007f) {
      if (cp >= 0xe0020 && cp <= 0xe007e) hidden += String.fromCharCode(cp - 0xe0000);
    } else visible += ch;
  }
  return { hidden, visible };
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    const name = e.toLowerCase();
    return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : m;
  });

type Style = Record<string, string>;
const parseStyle = (css: string): Style => {
  const out: Style = {};
  for (const decl of css.split(";")) {
    const i = decl.indexOf(":");
    if (i > 0) out[decl.slice(0, i).trim().toLowerCase()] = decl.slice(i + 1).replace(/!important/i, "").trim().toLowerCase();
  }
  return out;
};

/** Every CSS colour name light enough to vanish on white, plus black and transparent. */
const NAMED: Record<string, Color> = {
  transparent: [0, 0, 0, 0], white: [255, 255, 255, 1], black: [0, 0, 0, 1], snow: [255, 250, 250, 1], whitesmoke: [245, 245, 245, 1],
  ivory: [255, 255, 240, 1], ghostwhite: [248, 248, 255, 1], floralwhite: [255, 250, 240, 1], azure: [240, 255, 255, 1], mintcream: [245, 255, 250, 1],
  honeydew: [240, 255, 240, 1], aliceblue: [240, 248, 255, 1], seashell: [255, 245, 238, 1], beige: [245, 245, 220, 1], oldlace: [253, 245, 230, 1],
  antiquewhite: [250, 235, 215, 1], linen: [250, 240, 230, 1], lavenderblush: [255, 240, 245, 1], mistyrose: [255, 228, 225, 1], lightyellow: [255, 255, 224, 1],
  lightcyan: [224, 255, 255, 1], cornsilk: [255, 248, 220, 1], lemonchiffon: [255, 250, 205, 1], lightgoldenrodyellow: [250, 250, 210, 1], papayawhip: [255, 239, 213, 1],
  blanchedalmond: [255, 235, 205, 1], bisque: [255, 228, 196, 1], lavender: [230, 230, 250, 1], gainsboro: [220, 220, 220, 1],
};

/** Parses a colour into [r, g, b, a]; undefined for names and functions it does not know. */
function rgba(value?: string): Color | undefined {
  if (!value) return undefined;
  const v = value.trim();
  if (Object.hasOwn(NAMED, v)) return NAMED[v];
  const hex = v.match(/^#([0-9a-f]{3,8})$/);
  if (hex) {
    const h = hex[1].length <= 4 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  const fn = v.match(/^rgba?\(([^)]+)\)$/);
  if (fn) {
    const parts = fn[1].split(/[\s,/]+/).filter(Boolean);
    const channel = (p: string) => (p.endsWith("%") ? (parseFloat(p) / 100) * 255 : parseFloat(p));
    const [r, g, b] = parts.slice(0, 3).map(channel);
    const a = parts[3] === undefined ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
    if ([r, g, b, a].every(Number.isFinite)) return [r, g, b, a];
  }
  const hsl = v.match(/^hsla?\(([^)]+)\)$/);
  if (hsl) {
    const [h, sat, light, alpha] = hsl[1].split(/[\s,/]+/).filter(Boolean);
    const hue = parseFloat(h);
    const s = parseFloat(sat) / 100;
    const l = parseFloat(light) / 100;
    const a = alpha === undefined ? 1 : alpha.endsWith("%") ? parseFloat(alpha) / 100 : parseFloat(alpha);
    const f = (n: number) => {
      const k = (n + hue / 30) % 12;
      return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    };
    if ([hue, s, l, a].every(Number.isFinite)) return [f(0), f(8), f(4), a];
  }
  return undefined;
}

/** The colour inside a `background` shorthand ("rgb(13, 17, 23) none repeat scroll 0% 0%"). */
const backgroundColor = (style: Style) => rgba(style["background-color"]) ?? rgba(style.background?.match(/#[0-9a-f]{3,8}\b|(?:rgba?|hsla?)\([^)]*\)|\b[a-z]+\b/)?.[0]);

/** WCAG relative luminance, 0 (black) to 1 (white). */
const luminance = ([r, g, b]: Color) => {
  const c = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};

/** Below 1.25:1 contrast text is effectively invisible (#f0f0f0 on white, #222 on #121212); body text sits far above it. */
const near = (a: Color, b: Color) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05) < 1.25;
};
/** Rough px per unit: exact for absolute units, a typical page for relative ones. Only "is it about zero or far off" matters. */
const UNIT: Record<string, number> = { px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 37.8, mm: 3.78, q: 0.945, em: 16, rem: 16, "%": 0.16, ch: 8, ex: 8, ic: 16, cap: 11, lh: 20, rlh: 20 };
const px = (v?: string) => {
  const m = v?.trim().match(/^([-+]?(?:\d+\.?\d*|\.\d+))([a-z%]*)$/);
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  const unit = m[2] || "px";
  // Viewport units (vw, svh, dvmin…): about 8px each on a typical screen.
  const scale = UNIT[unit] ?? (/^[sld]?v(w|h|i|b|min|max)$/.test(unit) ? 8 : undefined);
  return scale === undefined ? (n === 0 ? 0 : undefined) : n * scale;
};
/** The first length inside a function, e.g. translateX(-9999px) or translate(-100vw, 0). */
const firstArg = (value: string | undefined, fn: RegExp) => px(value?.match(fn)?.[1]?.split(/[\s,]+/)[0]);

/** Why a style hides its text, given the background it sits on; undefined when it does not. */
function hiddenBy(style: Style, background: Color): HiddenKind | undefined {
  if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return "display";
  if (style.opacity !== undefined && parseFloat(style.opacity) <= 0.05) return "transparent";
  const color = rgba(style.color);
  // Gradient headings paint their text through the background (color: transparent + background-clip: text).
  const clipText = /\btext\b/.test(`${style["background-clip"] ?? ""} ${style["-webkit-background-clip"] ?? ""}`);
  if (color && color[3] <= 0.05 && !clipText) return "transparent";
  const size = px(style["font-size"]);
  if (size !== undefined && size <= 1) return "tiny";
  if (color && near(color, background)) return "same-color";
  const left = px(style.left);
  const top = px(style.top);
  const indent = px(style["text-indent"]);
  if ((style.position === "absolute" || style.position === "fixed") && ((left ?? 0) <= -500 || (top ?? 0) <= -500)) return "offscreen";
  if ((indent ?? 0) <= -500) return "offscreen";
  const shift = Math.min(
    firstArg(style.transform, /translate(?:x|3d)?\(([^)]*)\)/) ?? 0,
    firstArg(style.transform, /translatey\(([^)]*)\)/) ?? 0,
    px(style.translate?.split(/\s+/)[0]) ?? 0,
    px(style["margin-left"]) ?? 0,
    px(style["margin-top"]) ?? 0,
    px(style.margin?.split(/\s+/)[0]) ?? 0,
  );
  if (shift <= -500) return "offscreen";
  const scale = style.transform?.match(/scale[xy3d]*\(\s*([-+.\d]+)/)?.[1] ?? style.scale?.split(/\s+/)[0];
  if (scale !== undefined && Math.abs(parseFloat(scale)) <= 0.05) return "clipped";
  const inset = style["clip-path"]?.match(/inset\(\s*([\d.]+)%/);
  if (/rect\(\s*0/.test(style.clip ?? "") || (inset && parseFloat(inset[1]) >= 50) || /circle\(\s*0(px|%)?\s*[ )a]/.test(style["clip-path"] ?? "")) return "clipped";
  const box = [style.width, style.height, style["max-height"], style["max-width"]].map(px).filter((n) => n !== undefined);
  const overflow = `${style.overflow ?? ""} ${style["overflow-x"] ?? ""} ${style["overflow-y"] ?? ""}`;
  // A 1px box with overflow hidden shows nothing (the screen-reader-only pattern; short labels are let through later).
  if (box.some((n) => n <= 1) && /\b(hidden|clip)\b/.test(overflow)) return "clipped";
  return undefined;
}

/**
 * Reads simple `.class`, `#id` and tag rules out of <style> blocks, as word processors and some CMSs emit. Plain index
 * scans, so an unclosed <style> or a brace-less block costs one pass, not one pass per character.
 */
function readRules(html: string) {
  const rules: { selector: string; style: Style }[] = [];
  const lower = html.toLowerCase();
  let from = 0;
  for (;;) {
    const open = lower.indexOf("<style", from);
    if (open < 0) break;
    const bodyAt = lower.indexOf(">", open);
    if (bodyAt < 0) break;
    const close = lower.indexOf("</style", bodyAt);
    const css = html.slice(bodyAt + 1, close < 0 ? html.length : close).replace(/\/\*[\s\S]*?(?:\*\/|$)/g, "").replace(/<!--|-->/g, "");
    let start = 0;
    let selector = "";
    let body = -1;
    for (let i = 0; i < css.length; i++) {
      if (css[i] === "{") {
        // A nested block (@media) replaces the selector, as the innermost rule is what applies.
        selector = css.slice(start, i);
        body = i + 1;
        start = i + 1;
      } else if (css[i] === "}") {
        if (body >= 0) {
          const style = parseStyle(css.slice(body, i));
          for (const s of selector.split(",")) rules.push({ selector: s.trim().toLowerCase(), style });
        }
        body = -1;
        start = i + 1;
      }
    }
    if (close < 0) break;
    from = close + 7;
  }
  return rules;
}

type Token = { comment: string } | { close: boolean; tag: string; attrs: string } | { text: string };

/**
 * HTML tokens in one linear pass: comments, tags with their attribute text, and text. Quotes inside a tag hide `>`;
 * a tag or comment still open at the end is dropped, as a browser drops it (it was never shown).
 */
function* tokens(source: string): Generator<Token> {
  let i = 0;
  const n = source.length;
  while (i < n) {
    const lt = source.indexOf("<", i);
    if (lt < 0) {
      yield { text: source.slice(i) };
      return;
    }
    if (lt > i) yield { text: source.slice(i, lt) };
    if (source.startsWith("<!--", lt)) {
      const end = source.indexOf("-->", lt + 4);
      yield { comment: source.slice(lt + 4, end < 0 ? n : end) };
      i = end < 0 ? n : end + 3;
      continue;
    }
    const name = /^<(\/?)([a-zA-Z][\w:-]*)/.exec(source.slice(lt, lt + 260));
    if (!name) {
      yield { text: "<" };
      i = lt + 1;
      continue;
    }
    let j = lt + name[0].length;
    while (j < n && source[j] !== ">") {
      if (source[j] === '"' || source[j] === "'") {
        const q = source.indexOf(source[j], j + 1);
        j = q < 0 ? n : q + 1;
      } else j++;
    }
    if (j >= n) return;
    yield { close: name[1] === "/", tag: name[2], attrs: source.slice(lt + name[0].length, j) };
    i = j + 1;
  }
}

// Sets, not plain objects: tag names come from untrusted HTML, and `<constructor>` must not hit a prototype key.
const VOID = new Set(["br", "img", "hr", "input", "meta", "link", "wbr", "source", "col", "area", "base", "embed", "track"]);
const BLOCK = new Set(["p", "div", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre", "section", "article", "header", "footer", "table", "ul", "ol"]);
const SKIP = new Set(["script", "style", "template", "noscript", "head", "title", "xml"]);
/**
 * Comments that are not content: clipboard fragment markers, conditional comments from word processors, block markers
 * some CMSs write, and the hydration markers server-rendered pages leave behind.
 */
const NOISE_COMMENT = /^\s*(StartFragment|EndFragment|\[if [^\]]*\]>[\s\S]*<!\[endif\]|\[endif\]|\[if [^\]]*\]|\/?wp:[\s\S]*|\/?\$[!?]?|\[|\]|v-if|v-show|ng-container|bindings=[\s\S]*|ngIf:[\s\S]*|[a-z0-9]{0,12}|\/?(?:ko|htmlmin:ignore|esi)[\s\S]*)\s*$/i;

const WHITE: Color = [255, 255, 255, 1];
const DARK: Color = [18, 18, 18, 1];

/** Words of prose in a passage; fragments of a word or two are too short to steer a model. */
const words = (text: string) => text.split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length;

function walk(source: string, plainText: string, page: Color, explicitPage: boolean) {
  const rules = readRules(source);
  const hidden: HiddenPassage[] = [];
  const flat = plainText.replace(/\s+/g, " ");
  const tally = { light: 0, dark: 0 };
  const add = (kind: HiddenKind, raw: string, attribute?: string) => {
    const { hidden: tags, visible } = decodeTagCharacters(decode(raw));
    const text = visible.replace(/\s+/g, " ").trim();
    if (tags.trim()) add("tags", tags);
    if (kind === "tags") {
      hidden.push({ kind, text: raw.trim(), injection: findInjection(raw), inPlainText: /[\u{E0000}-\u{E007F}]/u.test(plainText) });
      return;
    }
    const injection = findInjection(text);
    // Screen-reader-only text ("opens in a new tab", "Skip to content") is clipped or off-screen on purpose.
    const minWords = kind === "clipped" || kind === "offscreen" ? 6 : 3;
    if (kind === "attribute" ? !injection.length : !injection.length && words(text) < minWords) return;
    hidden.push({ kind, text, attribute, injection, inPlainText: !!text && flat.includes(text.slice(0, 40)) });
  };

  type Frame = { tag: string; hidden?: HiddenKind; background: Color; explicit: boolean; color?: Color; text: string };
  const stack: Frame[] = [{ tag: "#root", background: page, explicit: explicitPage, text: "" }];
  let visible = "";
  let skipUntil = "";
  for (const token of tokens(source)) {
    const top = stack[stack.length - 1];
    if (skipUntil) {
      if ("tag" in token && token.close && token.tag.toLowerCase() === skipUntil) skipUntil = "";
      continue;
    }
    if ("comment" in token) {
      if (!NOISE_COMMENT.test(token.comment)) add("comment", token.comment);
      continue;
    }
    if ("text" in token) {
      const chunk = token.text;
      // Tally light and dark text on a background nobody declared, to tell a dark-mode copy from white-on-white.
      // Text with no colour of its own is the source's default ink, which is dark on a page that declares nothing.
      if (!top.explicit && (!top.color || top.color[3] > 0.5)) {
        const n = chunk.replace(/\s+/g, "").length;
        const l = top.color ? luminance(top.color) : 0;
        if (l > 0.5) tally.light += n;
        else if (l < 0.2) tally.dark += n;
      }
      if (top.hidden) top.text += chunk;
      else {
        const { hidden: tags, visible: shown } = decodeTagCharacters(decode(chunk));
        if (tags.trim()) add("tags", tags);
        visible += shown;
      }
      continue;
    }
    const tag = token.tag.toLowerCase();
    const rawAttrs = token.attrs;
    if (token.close) {
      const at = stack.map((f) => f.tag).lastIndexOf(tag);
      if (at <= 0) continue;
      for (const frame of stack.splice(at).reverse()) {
        const parent = stack[stack.length - 1];
        if (frame.hidden && !parent.hidden) add(frame.hidden, frame.text);
        else if (frame.hidden) parent.text += frame.text;
      }
      if (BLOCK.has(tag)) visible += "\n";
      continue;
    }
    if (SKIP.has(tag)) {
      if (!/\/\s*$/.test(rawAttrs)) skipUntil = tag;
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of rawAttrs.matchAll(/([^\s=/]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|[^\s>]+))?/g)) attrs[a[1].toLowerCase()] = a[3] ?? a[4] ?? a[2] ?? "";
    for (const name of ["alt", "title", "aria-label"]) if (attrs[name]) add("attribute", attrs[name], name);
    if (tag === "br") {
      if (top.hidden) top.text += " ";
      else visible += "\n";
    }
    if (VOID.has(tag) || /\/\s*$/.test(rawAttrs)) continue;
    const classes = (attrs.class ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    const style: Style = {};
    for (const r of rules) {
      if (r.selector === tag || classes.some((c) => r.selector === `.${c}` || r.selector === `${tag}.${c}`) || (attrs.id && r.selector === `#${attrs.id.toLowerCase()}`)) Object.assign(style, r.style);
    }
    // Presentational attributes, as word processors and mail clients still write them; CSS wins over them.
    if (tag === "font" && attrs.color && !style.color) style.color = decode(attrs.color).trim().toLowerCase();
    if (attrs.bgcolor && !style["background-color"]) style["background-color"] = decode(attrs.bgcolor).trim().toLowerCase();
    Object.assign(style, parseStyle(decode(attrs.style ?? "")));
    const bg = backgroundColor(style);
    const own = !!bg && bg[3] > 0.5;
    const background = own && bg ? bg : top.background;
    const why = top.hidden ?? ("hidden" in attrs ? "display" : hiddenBy(style, background));
    if (BLOCK.has(tag) && !why) visible += "\n";
    stack.push({ tag, hidden: why, background, explicit: own || top.explicit, color: rgba(style.color) ?? top.color, text: "" });
  }
  for (const frame of stack.splice(1).reverse()) if (frame.hidden && !stack[stack.length - 1]?.hidden) add(frame.hidden, frame.text);
  return { hidden, visible, tally };
}

const ZERO_WIDTH = /[\u180E\u200B-\u200D\u2060-\u2064\uFEFF]/;
const BIDI = /[\u202A-\u202E\u2066-\u2069]/;
const isSelector = (cp: number) => (cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0100 && cp <= 0xe01ef);
const isSpecial = (ch: string) => ZERO_WIDTH.test(ch) || isSelector(ch.codePointAt(0) ?? 0);
/** Where a joiner shapes text: Arabic-family and Indic scripts, Mongolian, and emoji sequences (not Latin, where one is a payload). */
const SHAPED = /[\u0600-\u08FF\u0900-\u0DFF\u1800-\u18AF\p{Extended_Pictographic}\p{Emoji_Modifier}\u20E3]/u;
/** Scripts written without spaces, where a lone zero-width space is a word break, not a payload. */
const UNSPACED = /[\u0E00-\u0EFF\u1000-\u109F\u1780-\u17FF\u3040-\u30FF\u4E00-\u9FFF]/;

/**
 * Strips what renders as nothing but still reaches the model: zero-width characters, bidi controls and variation
 * selector runs. Kept as text: a lone joiner between letters or emoji (Persian, Indic, 👨‍👩‍👧), one selector after a
 * character (❤️, CJK variants), a lone zero-width space in Thai or Japanese. Returns the cleaned text and what it removed.
 */
export function stripInvisible(text: string) {
  const chars = [...text];
  let out = "";
  let runChars = 0;
  let loose = 0;
  const removed = new Map<string, number>();
  const bytes: number[] = [];
  const count = (ch: string) => removed.set(ch, (removed.get(ch) ?? 0) + 1);
  for (let i = 0; i < chars.length; ) {
    if (BIDI.test(chars[i])) {
      count(chars[i++]);
      continue;
    }
    if (!isSpecial(chars[i])) {
      out += chars[i++];
      continue;
    }
    let j = i;
    while (j < chars.length && isSpecial(chars[j])) j++;
    const run = chars.slice(i, j);
    const prev = chars[i - 1] ?? "";
    const next = chars[j] ?? "";
    const lone = run.length === 1;
    const emojiJoin = run.length === 2 && run[0] === "\uFE0F" && run[1] === "\u200D" && SHAPED.test(next);
    const cp0 = run[0].codePointAt(0) ?? 0;
    // A real variation sequence: text/emoji style after an emoji-capable character, or a glyph variant of an ideograph
    // or maths symbol. One selector after an ordinary letter is how a byte gets smuggled.
    const variation = (cp0 === 0xfe0e || cp0 === 0xfe0f) ? /\p{Emoji}/u.test(prev) : isSelector(cp0) && /[\p{Ideographic}\p{Sm}]/u.test(prev);
    const keep =
      emojiJoin ||
      (lone && (cp0 === 0x200c || cp0 === 0x200d) && SHAPED.test(prev) && SHAPED.test(next)) ||
      (lone && variation) ||
      (lone && cp0 === 0x200b && (UNSPACED.test(prev) || UNSPACED.test(next)));
    if (keep) out += run.join("");
    else {
      for (const ch of run) {
        count(ch);
        // Variation selectors carry one byte each when smuggling text (FE00–FE0F: 0–15, E0100–E01EF: 16–255).
        const cp = ch.codePointAt(0) ?? 0;
        if (isSelector(cp)) bytes.push(cp <= 0xfe0f ? cp - 0xfe00 : cp - 0xe0100 + 16);
      }
      if (lone) loose++;
      else runChars += run.length;
    }
    i = j;
  }
  const decoded = bytes.length ? new TextDecoder().decode(new Uint8Array(bytes)).replace(/[\u0000-\u0008\u000E-\u001F\uFFFD]/g, "").trim() : "";
  return { text: out, removed, runChars, loose, decoded };
}

const codepoints = (removed: Map<string, number>, keep: (ch: string) => boolean) =>
  [...removed]
    .filter(([ch]) => keep(ch))
    .map(([ch, n]) => `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")} ×${n}`)
    .join(", ");

/**
 * Finds what a rich-text paste carries that the person could not see. `plain` is the text/plain flavour, used to say
 * what a plain textarea would receive. Without `background`, a paste whose text is mostly (over two thirds) light on an
 * undeclared background is read as copied from a dark page, so its light text is not flagged; a light passage that reads
 * like an injection still is. Fragments under three words that do not read like instructions are ignored.
 */
export function scanPaste(html: string, plain = "", options: { background?: string; maxLength?: number } = {}): PasteScan {
  const max = options.maxLength ?? 500_000;
  const fullHtml = String(html ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const fullPlain = String(plain ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const source = fullHtml.slice(0, max);
  const plainText = fullPlain.slice(0, max);
  const unchecked = Math.max(fullHtml ? fullHtml.length - max : fullPlain.length - max, 0);
  const given = rgba(options.background);
  let result = walk(source, plainText, given ?? WHITE, !!given);
  let background: PasteScan["background"] = given ? "given" : "light";
  const restored: string[] = [];
  if (!given && result.tally.light > 2 * result.tally.dark) {
    const onLight = result.hidden;
    result = walk(source, plainText, DARK, false);
    background = "inferred-dark";
    // Making hidden text the majority must not flip it to visible: keep any light-on-white passage that steers the AI,
    // and take it out of the visible text too, or "paste visible text only" would carry it in.
    for (const h of onLight) {
      if (h.kind !== "same-color" || !h.injection.length || result.hidden.some((r) => r.text === h.text)) continue;
      result.hidden.push(h);
      restored.push(h.text);
    }
  }
  const hidden = result.hidden;

  // A plain-text paste with no HTML can still carry a tag-character payload.
  if (!source && plainText) {
    const { hidden: tags } = decodeTagCharacters(plainText);
    if (tags.trim()) hidden.push({ kind: "tags", text: tags.trim(), injection: findInjection(tags), inPlainText: true });
  }
  const base = source ? result.visible : plainText;
  const invisible = stripInvisible(decodeTagCharacters(base).visible);
  const inPlain = (re: RegExp) => re.test(plainText);
  // Selectors that decode to text get their own passage below, so they are not listed (or counted) twice.
  const decodedShown = invisible.decoded.length >= 3;
  const listed = (ch: string) => !BIDI.test(ch) && !(decodedShown && isSelector(ch.codePointAt(0) ?? 0));
  const zeroWidth = [...invisible.removed].filter(([ch]) => listed(ch)).reduce((n, [, c]) => n + c, 0);
  // A stray zero-width space is common in copied web text; a run, or many, is a payload.
  if (zeroWidth >= 4 && (invisible.runChars >= 4 || invisible.loose >= 8)) {
    hidden.push({ kind: "invisible", text: codepoints(invisible.removed, listed), injection: [], inPlainText: inPlain(ZERO_WIDTH), chars: zeroWidth });
  }
  const bidiCount = [...invisible.removed].filter(([ch]) => BIDI.test(ch)).reduce((n, [, c]) => n + c, 0);
  if (bidiCount) {
    // The lines as the model reads them (logical order), which is not the order the person saw.
    const lines = decodeTagCharacters(base)
      .visible.split("\n")
      .filter((line) => BIDI.test(line))
      .map((line) => stripInvisible(line).text.trim())
      .join("\n");
    hidden.push({ kind: "bidi", text: lines, injection: findInjection(lines), inPlainText: inPlain(BIDI), chars: bidiCount });
  }
  if (decodedShown) {
    const selectors = [...invisible.removed].filter(([ch]) => isSelector(ch.codePointAt(0) ?? 0)).reduce((n, [, c]) => n + c, 0);
    hidden.push({ kind: "selectors", text: invisible.decoded, injection: findInjection(invisible.decoded), inPlainText: inPlain(/[\uFE00-\uFE0F]|[\u{E0100}-\u{E01EF}]/u), chars: selectors });
  }

  let visibleText = invisible.text.replace(/[ \t\u00a0]+/g, " ").replace(/ *\n */g, "\n");
  for (const text of restored) {
    const words = stripInvisible(text).text.split(" ").filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (words.length) visibleText = visibleText.replace(new RegExp(words.join("\\s+")), "");
  }
  visibleText = visibleText.replace(/ {2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return { visibleText, hidden, injection: hidden.some((h) => h.injection.length > 0), background, unchecked };
}

/**
 * Where a held insertion range [start, end) of `before` lands in `after` once the person has edited the text around it.
 * An edit wholly before the range shifts it, one wholly after leaves it, and one that overlaps it collapses the range to
 * the end of the edit (the paste then goes where they stopped typing).
 */
export function rebaseRange(before: string, after: string, start: number, end: number): { start: number; end: number } {
  if (before === after) return { start, end };
  const min = Math.min(before.length, after.length);
  let p = 0;
  while (p < min && before[p] === after[p]) p++;
  let s = 0;
  while (s < min - p && before[before.length - 1 - s] === after[after.length - 1 - s]) s++;
  const oldEnd = before.length - s;
  const newEnd = after.length - s;
  const delta = after.length - before.length;
  if (oldEnd <= start) return { start: start + delta, end: end + delta };
  if (p >= end) return { start, end };
  return { start: newEnd, end: newEnd };
}
