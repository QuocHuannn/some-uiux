/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/char-budget/char-budget.tsx @51b9077 (the counting half). Rewritten: the GSM 03.38 tables are complete, invisible characters and decomposed accents are named as SMS culprits with a fix, the weighted count normalises to NFC and drops trailing punctuation from links, and segment splits never break an escape pair or a surrogate pair. */

/** Where text is going. `weighted` counts like the large microblog does (links 23, emoji and CJK 2); `sms` counts encoding and segments; `graphemes` counts what people see. */
export type CharTarget =
  | { kind: "weighted"; label?: string; limit?: number }
  | { kind: "sms"; label?: string; /** Most segments you are willing to pay for. Default 1. */ maxSegments?: number }
  | { kind: "graphemes"; label: string; limit: number; /** Cut off around, not exactly at, the limit (search snippets). */ soft?: boolean };

export const CHAR_TARGETS = {
  post: { kind: "weighted", label: "Short post" },
  sms: { kind: "sms", maxSegments: 1 },
  longPost: { kind: "graphemes", label: "Long post", limit: 3000 },
  snippet: { kind: "graphemes", label: "Search snippet", limit: 160, soft: true },
} satisfies Record<string, CharTarget>;

/** GSM 03.38 default alphabet (one septet each). */
const GSM_BASIC = "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞ\u001BÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
/** The extension table: an escape plus one septet, so two each. */
const GSM_EXTENDED = "\f^{}\\[~]|€";
const BASIC = new Set(GSM_BASIC.replace("\u001B", ""));
const EXTENDED = new Set(GSM_EXTENDED);

/** Look-alikes that keep an SMS in GSM-7. */
const PLAIN: Record<string, string> = { "‘": "'", "’": "'", "‚": "'", "‛": "'", "“": '"', "”": '"', "„": '"', "‟": '"', "–": "-", "—": "-", "‐": "-", "‑": "-", "−": "-", "…": "...", "\u00a0": " ", "\u2009": " ", "\u202f": " ", "′": "'", "″": '"', "«": '"', "»": '"', "•": "-", "·": "-", "\t": " " };
const NAMES: Record<string, string> = { "‘": "curly quote", "’": "curly apostrophe", "‚": "low quote", "“": "curly quote", "”": "curly quote", "„": "low quote", "–": "en dash", "—": "em dash", "−": "minus sign", "…": "ellipsis", "\u00a0": "non-breaking space", "\u202f": "narrow space", "\u2009": "thin space", "«": "angle quote", "»": "angle quote", "•": "bullet", "\t": "tab" };
const INVISIBLE = /^[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0]$|^[\u{E0000}-\u{E0FFF}]$/u;

let segmenter: Intl.Segmenter | null | undefined;

/** User-perceived characters: 👍🏽, 🇻🇳 and e + combining accent count once. Falls back to code points without Intl.Segmenter. */
export function graphemes(text: string): string[] {
  if (segmenter === undefined) segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
  return segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);
}

// Links with a scheme or www., and bare domains the way the microblog links them: a generic top-level domain, or a
// country one (or .co, .tv) followed by a path. Counting a bare domain as 23 errs long, never short.
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"]+|(?<![\w@.-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:(?:com|net|org|info|biz|edu|gov|mil|int|app|dev|page|blog|shop|store|site|online|tech|xyz|news|cloud|co|tv)\b(?:\/[^\s<>"]*)?|[a-z]{2}\/[^\s<>"]*)/gi;
/** Weight 1 code points (twitter-text v3 ranges); everything else weighs 2. */
const light = (cp: number) => cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) || (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037);

/** The microblog count: NFC first, each link 23, each emoji sequence 2, CJK and most non-Latin 2 per code point. */
export function weightedLength(text: string): number {
  const nfc = text.normalize("NFC");
  let links = 0;
  const rest = nfc.replace(URL_RE, (m) => {
    const trail = /[.,:;!?'")\]]+$/.exec(m)?.[0] ?? "";
    links++;
    return trail;
  });
  let sum = links * 23;
  for (const g of graphemes(rest)) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g)) sum += 2;
    else for (const ch of g) sum += light(ch.codePointAt(0) ?? 0) ? 1 : 2;
  }
  return sum;
}

export interface SmsCulprit {
  /** The character as it appears (one grapheme). */
  char: string;
  /** "curly apostrophe", "emoji", "invisible U+200B", "accent written as two characters", "U+0103". */
  name: string;
  count: number;
  /** What replaces it to stay in GSM-7: a look-alike, "" for an invisible, the composed letter. Undefined when no plain form exists. */
  plain?: string;
}

export interface SmsInfo {
  encoding: "GSM-7" | "UCS-2";
  /** Septets for GSM-7, UTF-16 units for UCS-2. */
  units: number;
  segments: number;
  /** Units in a single-segment message, and per segment once it splits. */
  single: number;
  multi: number;
  culprits: SmsCulprit[];
}

const hex = (ch: string) => `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}`;

function describe(g: string): { name: string; plain?: string } {
  if (Object.prototype.hasOwnProperty.call(PLAIN, g)) return { name: NAMES[g] ?? hex(g), plain: PLAIN[g] };
  if ([...g].every((c) => INVISIBLE.test(c))) return { name: `invisible ${[...g].map(hex).join(" ")}`, plain: "" };
  const nfc = g.normalize("NFC");
  if (nfc !== g && [...nfc].every((c) => BASIC.has(c) || EXTENDED.has(c))) return { name: "accent typed as two characters", plain: nfc };
  // A GSM letter followed by invisibles (a joiner glued to a letter is one grapheme): keep the letter, drop the rest.
  const kept = [...g].filter((c) => !INVISIBLE.test(c)).join("");
  if (kept !== g && [...kept].every((c) => BASIC.has(c) || EXTENDED.has(c))) return { name: `invisible ${[...g].filter((c) => INVISIBLE.test(c)).map(hex).join(" ")}`, plain: kept };
  if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g)) return { name: "emoji" };
  return { name: [...g].length === 1 ? hex(g) : `${hex(g)} with marks` };
}

/** GSM-7 or UCS-2, segments, and the exact characters that forced UCS-2. */
export function smsInfo(text: string): SmsInfo {
  const found = new Map<string, number>();
  for (const g of graphemes(text)) if ([...g].some((c) => !BASIC.has(c) && !EXTENDED.has(c))) found.set(g, (found.get(g) ?? 0) + 1);
  const ucs2 = found.size > 0;
  const units = ucs2 ? Array.from(text, (c) => c.length) : Array.from(text, (c) => (EXTENDED.has(c) ? 2 : 1));
  const total = units.reduce((a, b) => a + b, 0);
  const [single, multi] = ucs2 ? [70, 67] : [160, 153];
  let segments = total === 0 ? 0 : 1;
  if (total > single) {
    segments = 1;
    let used = 0;
    // An escape pair or a surrogate pair never straddles two segments.
    for (const unit of units) {
      if (used + unit > multi) {
        segments++;
        used = 0;
      }
      used += unit;
    }
  }
  const culprits = [...found].map(([char, count]) => ({ char, count, ...describe(char) }));
  return { encoding: ucs2 ? "UCS-2" : "GSM-7", units: total, segments, single, multi, culprits };
}

/** Text with every culprit that has a plain form swapped for it. Culprits without one (emoji, other scripts) stay. */
export function toPlainSms(text: string): string {
  return graphemes(text)
    .map((g) => {
      if ([...g].every((c) => BASIC.has(c) || EXTENDED.has(c))) return g;
      const { plain } = describe(g);
      return plain ?? g;
    })
    .join("");
}

export interface TargetMeasure {
  label: string;
  used: number;
  limit: number;
  soft: boolean;
  over: boolean;
  /** At 90% or more of the limit and not over. */
  near: boolean;
  /** SMS only: encoding and segment count. */
  sms?: { encoding: SmsInfo["encoding"]; segments: number; maxSegments: number };
}

/** Measures text against each target. SMS limits are expressed in units: one segment's worth times `maxSegments`. */
export function measureTargets(text: string, targets: readonly CharTarget[], labels: { weighted: string; sms: string } = { weighted: "Short post", sms: "SMS" }): TargetMeasure[] {
  const count = graphemes(text).length;
  let sms: SmsInfo | undefined;
  return targets.map((target) => {
    if (target.kind === "weighted") {
      const used = weightedLength(text);
      const limit = target.limit ?? 280;
      return { label: target.label ?? labels.weighted, used, limit, soft: false, over: used > limit, near: used <= limit && used >= limit * 0.9 };
    }
    if (target.kind === "sms") {
      sms ??= smsInfo(text);
      const max = Math.max(1, Math.floor(target.maxSegments ?? 1));
      const limit = max === 1 ? sms.single : sms.multi * max;
      const over = sms.segments > max;
      return { label: target.label ?? labels.sms, used: sms.units, limit, soft: false, over, near: !over && sms.units >= limit * 0.9, sms: { encoding: sms.encoding, segments: sms.segments, maxSegments: max } };
    }
    return { label: target.label, used: count, limit: target.limit, soft: !!target.soft, over: count > target.limit, near: count <= target.limit && count >= target.limit * 0.9 };
  });
}
