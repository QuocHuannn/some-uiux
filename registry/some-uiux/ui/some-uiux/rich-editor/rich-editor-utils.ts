/** Pure helpers for Rich Editor: link checks, counts, sanitizing, emoji shortcodes, word diff, code colouring. */
import DOMPurify from "dompurify";

/* ── Links ── */

/** http, https, mailto, tel, a path (/docs), a hash or a query. Never javascript:, data: or vbscript:. */
export function safeUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  // Strip control and whitespace characters a browser would ignore inside a scheme ("java\tscript:").
  const squeezed = url.replace(/[\u0000-\u0020\u007f-\u009f]/g, "");
  if (/^(?:\/(?!\/)|#|\?|\.\.?\/)/.test(squeezed)) return url;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(squeezed)?.[1]?.toLowerCase();
  if (!scheme) return /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(url) ? `https://${url}` : null;
  return ["http", "https", "mailto", "tel"].includes(scheme) ? url : null;
}

/** "Open forge.dev" for an outside link, "Open link" for a path in the app. */
export function linkLabel(url: string): string {
  if (/^(?:mailto|tel):/i.test(url)) return `Open ${url.replace(/^[a-z]+:/i, "")}`;
  try {
    const u = new URL(url);
    if (u.protocol === "http:" || u.protocol === "https:") return `Open ${u.hostname.replace(/^www\./, "")}`;
  } catch {
    /* a path */
  }
  return "Open link";
}

/* ── Counts ── */

export function countText(text: string): { words: number; chars: number } {
  const t = text.trim();
  return { words: t ? t.split(/\s+/).filter(Boolean).length : 0, chars: t.replace(/\s+/g, " ").length };
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/* ── Sanitizing ── */

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const ALLOWED_TAGS = [
  "p", "br", "strong", "b", "em", "i", "u", "s", "del", "strike", "code", "pre", "ul", "ol", "li", "blockquote",
  "h1", "h2", "h3", "h4", "h5", "h6", "hr", "a", "span", "div", "img", "table", "thead", "tbody", "tr", "th", "td",
  "label", "input",
];
const ALLOWED_ATTR = [
  "href", "src", "alt", "title", "colspan", "rowspan", "start", "type", "checked", "class", "style",
  "data-type", "data-checked", "data-callout", "data-mention", "data-ref", "data-label", "data-kind", "data-href", "data-raw", "data-language",
];

/**
 * Keeps prose, lists, to-dos, tables, images (http, https, a path or an uploaded blob), code, callouts, chips and
 * links. No scripts, iframes, event handlers or styles other than text-align. With no DOM it returns escaped text.
 */
export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined" || typeof document === "undefined") return escapeHtml(html);
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel|blob):|\/(?!\/)|#|\?)/i,
    ALLOW_DATA_ATTR: false,
  });
  const tpl = document.createElement("template");
  tpl.innerHTML = clean;
  tpl.content.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
    const align = el.style.textAlign;
    el.removeAttribute("style");
    if (["left", "center", "right", "justify"].includes(align)) el.style.textAlign = align;
  });
  tpl.content.querySelectorAll("input").forEach((el) => {
    if (el.getAttribute("type") !== "checkbox") el.remove();
  });
  return tpl.innerHTML;
}

/* ── Emoji shortcodes (:tada:) ── */

export const EMOJI: Record<string, string> = {
  smile: "😄", grin: "😁", joy: "😂", wink: "😉", blush: "😊", heart_eyes: "😍", thinking: "🤔", neutral_face: "😐",
  sweat_smile: "😅", sob: "😭", scream: "😱", sunglasses: "😎", upside_down: "🙃", relieved: "😌", sleeping: "😴",
  thumbsup: "👍", "+1": "👍", thumbsdown: "👎", "-1": "👎", clap: "👏", wave: "👋", pray: "🙏", muscle: "💪", ok_hand: "👌",
  raised_hands: "🙌", point_right: "👉", eyes: "👀", heart: "❤️", fire: "🔥", sparkles: "✨", star: "⭐", tada: "🎉",
  rocket: "🚀", zap: "⚡", bulb: "💡", warning: "⚠️", x: "❌", white_check_mark: "✅", check: "✔️", question: "❓",
  exclamation: "❗", memo: "📝", pushpin: "📌", link: "🔗", lock: "🔒", key: "🔑", bug: "🐛", wrench: "🔧", hammer: "🔨",
  gear: "⚙️", package: "📦", chart: "📈", calendar: "📅", clock: "🕒", hourglass: "⌛", coffee: "☕", pizza: "🍕",
  cake: "🍰", seedling: "🌱", sun: "☀️", rainbow: "🌈", moon: "🌙", snowflake: "❄️", money: "💰", gift: "🎁",
  trophy: "🏆", target: "🎯", books: "📚", speech: "💬", bell: "🔔", mag: "🔍", inbox: "📥", rotating_light: "🚨",
  construction: "🚧", hundred: "💯", plus: "➕", minus: "➖", arrow_right: "➡️", arrow_up: "⬆️", recycle: "♻️",
};

/** Up to `limit` shortcodes that start with (then contain) the query. */
export function searchEmoji(query: string, limit = 8): { code: string; emoji: string }[] {
  const q = query.toLowerCase();
  const all = Object.entries(EMOJI);
  const starts = all.filter(([c]) => c.startsWith(q));
  const contains = all.filter(([c]) => !c.startsWith(q) && c.includes(q));
  const seen = new Set<string>();
  const out: { code: string; emoji: string }[] = [];
  for (const [code, emoji] of [...starts, ...contains]) {
    if (seen.has(emoji)) continue;
    seen.add(emoji);
    out.push({ code, emoji });
    if (out.length >= limit) break;
  }
  return out;
}

/* ── Word diff for Ask AI ── */

export type DiffPart = { type: "same" | "del" | "ins"; text: string };

/** Longest-common-subsequence diff over words and the spaces between them. */
export function wordDiff(a: string, b: string): DiffPart[] {
  const A = a.match(/\s+|[^\s]+/g) ?? [];
  const B = b.match(/\s+|[^\s]+/g) ?? [];
  if (A.length * B.length > 250_000) return [{ type: "del", text: a }, { type: "ins", text: b }];
  const dp: number[][] = Array.from({ length: A.length + 1 }, () => new Array<number>(B.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = out[out.length - 1];
    if (last?.type === type) last.text += text;
    else out.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) {
      push("same", A[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) push("del", A[i++]);
    else push("ins", B[j++]);
  }
  while (i < A.length) push("del", A[i++]);
  while (j < B.length) push("ins", B[j++]);
  return out;
}

/* ── Code colour: a small tokenizer for C-like languages, shell, JSON, CSS and Markdown fences ── */

export type CodeToken = { from: number; to: number; kind: "keyword" | "string" | "comment" | "number" | "fn" | "type" };

const KEYWORDS = new Set(
  (
    "const let var function return if else for while do switch case break continue new class extends implements interface type enum " +
    "import export from default as async await yield try catch finally throw typeof instanceof in of void delete this super null undefined " +
    "true false def lambda pass elif with not and or is None True False fn pub struct impl mut use mod match loop where self package func go defer chan select range"
  ).split(" "),
);

export function tokenizeCode(code: string, language = ""): CodeToken[] {
  const out: CodeToken[] = [];
  const hash = /^(?:py|python|sh|bash|shell|zsh|yaml|yml|toml|rb|ruby)$/i.test(language);
  const re = hash
    ? /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_.]*(?:e[+-]?\d+)?\b)|\b([A-Za-z_$][\w$]*)\b(?=\s*\()|\b([A-Za-z_$][\w$]*)\b/g
    : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_.]*(?:e[+-]?\d+)?\b)|\b([A-Za-z_$][\w$]*)\b(?=\s*\()|\b([A-Za-z_$][\w$]*)\b/g;
  for (const m of code.matchAll(re)) {
    const from = m.index ?? 0;
    const to = from + m[0].length;
    if (m[1]) out.push({ from, to, kind: "comment" });
    else if (m[2]) out.push({ from, to, kind: "string" });
    else if (m[3]) out.push({ from, to, kind: "number" });
    else if (m[4]) out.push({ from, to, kind: KEYWORDS.has(m[4]) ? "keyword" : "fn" });
    else if (m[5] && KEYWORDS.has(m[5])) out.push({ from, to, kind: "keyword" });
    else if (m[5] && /^[A-Z][a-z]/.test(m[5]) && !hash) out.push({ from, to, kind: "type" });
  }
  return out;
}

/* ── Chips (mentions and refs) in Markdown ── */

export interface RichChipItem {
  id: string;
  label: string;
  /** "doc", "issue", "task" … shown before the label of a ref. */
  kind?: string;
  href?: string;
  description?: string;
  avatar?: string;
}

/** The default shortcodes: [mention id "label"] and [ref id "label" kind href]. */
export const chipToMarkdown = (type: "mention" | "ref", c: RichChipItem) =>
  type === "mention"
    ? `[mention ${c.id} "${c.label.replace(/"/g, "'")}"]`
    : `[ref ${c.id} "${c.label.replace(/"/g, "'")}"${c.kind ? ` ${c.kind}` : ""}${c.href ? ` ${c.href}` : ""}]`;

export const CHIP_RE = /^\[(mention|ref) ([^\s\]"]+) "([^"\]]*)"(?: ([^\s\]]+))?(?: ([^\s\]]+))?\]/;
