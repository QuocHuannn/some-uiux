import type { EncodingId, LegacyFont } from "./types";

/**
 * import-core / encoding: bytes to text. UTF-8 (with or without a BOM), UTF-16, Windows-1258 and 1252, and the two
 * old Vietnamese fonts, TCVN3 (ABC) and VNI, which store Vietnamese in a Latin-1 range and show as "NguyÔn V¨n An".
 */

export const ENCODING_LABELS: Record<EncodingId, string> = {
  "utf-8": "UTF-8",
  "utf-16le": "UTF-16 (little endian)",
  "utf-16be": "UTF-16 (big endian)",
  "windows-1258": "Windows-1258 (Vietnamese)",
  "windows-1252": "Windows-1252 (Western)",
  tcvn3: "TCVN3 (old Vietnamese font)",
  vni: "VNI (old Vietnamese font)",
};

/* ── TCVN3 ── */

// Unicode letter -> TCVN3 byte. Capitals with a tone have no place in TCVN3-ABC; they read as their lowercase letter.
const TCVN3_PAIRS: [string, number][] = [
  ..."àáảãạ".split("").map((c, i): [string, number] => [c, [0xb5, 0xb8, 0xb6, 0xb7, 0xb9][i]]),
  ["ă", 0xa8], ..."ằắẳẵặ".split("").map((c, i): [string, number] => [c, [0xbb, 0xbe, 0xbc, 0xbd, 0xc6][i]]),
  ["â", 0xa9], ..."ầấẩẫậ".split("").map((c, i): [string, number] => [c, [0xc7, 0xca, 0xc8, 0xc9, 0xcb][i]]),
  ["đ", 0xae],
  ..."èéẻẽẹ".split("").map((c, i): [string, number] => [c, [0xcc, 0xd0, 0xce, 0xcf, 0xd1][i]]),
  ["ê", 0xaa], ..."ềếểễệ".split("").map((c, i): [string, number] => [c, [0xd2, 0xd5, 0xd3, 0xd4, 0xd6][i]]),
  ..."ìíỉĩị".split("").map((c, i): [string, number] => [c, [0xd7, 0xdd, 0xd8, 0xdc, 0xde][i]]),
  ..."òóỏõọ".split("").map((c, i): [string, number] => [c, [0xdf, 0xe3, 0xe1, 0xe2, 0xe4][i]]),
  ["ô", 0xab], ..."ồốổỗộ".split("").map((c, i): [string, number] => [c, [0xe5, 0xe8, 0xe6, 0xe7, 0xe9][i]]),
  ["ơ", 0xac], ..."ờớởỡợ".split("").map((c, i): [string, number] => [c, [0xea, 0xed, 0xeb, 0xec, 0xee][i]]),
  ..."ùúủũụ".split("").map((c, i): [string, number] => [c, [0xef, 0xf3, 0xf1, 0xf2, 0xf4][i]]),
  ["ư", 0xad], ..."ừứửữự".split("").map((c, i): [string, number] => [c, [0xf5, 0xf8, 0xf6, 0xf7, 0xf9][i]]),
  ..."ỳýỷỹỵ".split("").map((c, i): [string, number] => [c, [0xfa, 0xfd, 0xfb, 0xfc, 0xfe][i]]),
  ["Ă", 0xa1], ["Â", 0xa2], ["Ê", 0xa3], ["Ô", 0xa4], ["Ơ", 0xa5], ["Ư", 0xa6], ["Đ", 0xa7],
];

const TCVN3_DECODE = new Map<number, string>(TCVN3_PAIRS.map(([c, b]) => [b, c]));
const TCVN3_ENCODE = new Map<string, number>(TCVN3_PAIRS);
/** Bytes that are symbols in Western text and letters in TCVN3: seeing a few of them is the tell. */
const TCVN3_STRONG = new Set<number>([0xa1, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xab, 0xac, 0xad, 0xae, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xbb, 0xbc, 0xbd, 0xbe]);

/* ── VNI ── */

const PLAIN_MARKS = ["ø", "ù", "û", "õ", "ï"]; // grave, acute, hook, tilde, dot below on a plain vowel or on ô, ö
const HAT_MARKS = ["à", "á", "å", "ã", "ä"]; // the same five on â, ê, ô
const BREVE_MARKS = ["è", "é", "ú", "ü", "ë"]; // on ă

function vniTable(): [string, string][] {
  const out: [string, string][] = [];
  const set = (letters: string, base: string, marks: string[]) => letters.split("").forEach((c, i) => out.push([c, base + marks[i]]));
  const lower: [string, string, string[]][] = [
    ["àáảãạ", "a", PLAIN_MARKS], ["ầấẩẫậ", "a", HAT_MARKS], ["ằắẳẵặ", "a", BREVE_MARKS],
    ["èéẻẽẹ", "e", PLAIN_MARKS], ["ềếểễệ", "e", HAT_MARKS],
    ["òóỏõọ", "o", PLAIN_MARKS], ["ồốổỗộ", "o", HAT_MARKS], ["ờớởỡợ", "ô", PLAIN_MARKS],
    ["ùúủũụ", "u", PLAIN_MARKS], ["ừứửữự", "ö", PLAIN_MARKS],
    ["ỳýỷỹ", "y", PLAIN_MARKS.slice(0, 4)],
  ];
  for (const [letters, base, marks] of lower) set(letters, base, marks);
  out.push(["â", "aâ"], ["ă", "aê"], ["ê", "eâ"], ["ô", "oâ"], ["ơ", "ô"], ["ư", "ö"], ["đ", "ñ"]);
  out.push(["ì", "ì"], ["í", "í"], ["ỉ", "æ"], ["ĩ", "ó"], ["ị", "ò"], ["ỵ", "î"]);
  // Capitals: the same letters and marks in capitals.
  const upper: [string, string][] = [];
  for (const [c, v] of out) {
    const up = c.toUpperCase();
    if (up !== c) upper.push([up, v.toUpperCase()]);
  }
  return [...out, ...upper];
}

const VNI_PAIRS = vniTable();
const VNI_DECODE = new Map<string, string>(VNI_PAIRS.map(([c, v]) => [v, c]));
const VNI_ENCODE = new Map<string, string>(VNI_PAIRS);
// Letters that a VNI mark can follow, and the marks themselves.
const VNI_BASES = new Set("aeouyAEOUYôöÔÖ".split(""));
const VNI_MARKS = new Set([...PLAIN_MARKS, ...HAT_MARKS, ...BREVE_MARKS, "â", "ê"].flatMap((c) => [c, c.toUpperCase()]));

/** Latin-1 text for the bytes: one character per byte. */
function latin1(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return out;
}

/** TCVN3 text (one char per byte, as latin1) to Unicode. */
export function tcvn3ToUnicode(latin: string): string {
  let out = "";
  for (const ch of latin) {
    const code = ch.charCodeAt(0);
    out += TCVN3_DECODE.get(code) ?? ch;
  }
  return out;
}

/** VNI text (one char per byte, as latin1) to Unicode. */
export function vniToUnicode(latin: string): string {
  let out = "";
  for (let i = 0; i < latin.length; i++) {
    const c = latin[i];
    const pair = VNI_BASES.has(c) && i + 1 < latin.length ? VNI_DECODE.get(c + latin[i + 1]) : undefined;
    if (pair) {
      out += pair;
      i++;
      continue;
    }
    out += VNI_DECODE.get(c) ?? c;
  }
  return out;
}

/** Unicode text to the bytes an old font file holds. For samples and tests. */
export function encodeLegacy(text: string, font: LegacyFont): Uint8Array {
  const bytes: number[] = [];
  for (const ch of text.normalize("NFC")) {
    if (font === "tcvn3") {
      const b = TCVN3_ENCODE.get(ch) ?? TCVN3_ENCODE.get(ch.toLowerCase());
      bytes.push(b ?? (ch.charCodeAt(0) < 0x100 ? ch.charCodeAt(0) : 0x3f));
    } else {
      for (const c of VNI_ENCODE.get(ch) ?? ch) bytes.push(c.charCodeAt(0) < 0x100 ? c.charCodeAt(0) : 0x3f);
    }
  }
  return Uint8Array.from(bytes);
}

/** How a byte run reads in an old font: how many of its high bytes the font explains, and how many are telling. */
function legacyScore(bytes: Uint8Array, font: LegacyFont): { high: number; hits: number; strong: number } {
  let high = 0;
  let hits = 0;
  let strong = 0;
  if (font === "tcvn3") {
    for (const b of bytes) {
      if (b < 0x80) continue;
      high++;
      if (TCVN3_DECODE.has(b)) hits++;
      if (TCVN3_STRONG.has(b)) strong++;
    }
    return { high, hits, strong };
  }
  const text = latin1(bytes);
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c.charCodeAt(0) < 0x80) continue;
    high++;
    if (VNI_MARKS.has(c) && i > 0 && VNI_BASES.has(text[i - 1]) && VNI_DECODE.has(text[i - 1] + c)) {
      hits++;
      strong++;
    } else if (VNI_DECODE.has(c)) hits++;
  }
  return { high, hits, strong };
}

/** The old font a byte run is saved in, if it clearly is one. */
export function detectLegacyFont(bytes: Uint8Array): LegacyFont | null {
  const candidates = (["tcvn3", "vni"] as const)
    .map((font) => ({ font, ...legacyScore(bytes, font) }))
    .filter((s) => s.high >= 4 && s.strong >= 3 && s.hits / s.high >= 0.95);
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.hits / b.high - a.hits / a.high || b.strong - a.strong);
  return candidates[0].font;
}

/* ── The rest ── */

const isUtf8 = (bytes: Uint8Array) => {
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
};

const nfc = (s: string) => s.normalize("NFC");

/** How many letters of a decoded text are Vietnamese letters, minus the ones that look like decoding noise. */
const VIET = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/giu;
const NOISE = /[\u00c0-\u00ff\u0100-\u017f\ufffd]/gu;
const vietnameseScore = (text: string) => (text.match(VIET)?.length ?? 0) - (text.match(NOISE)?.length ?? 0) / 2;

/** What the bytes start with, so a UTF-16 or UTF-8 file with a BOM is read as it says. */
function bom(bytes: Uint8Array): { encoding: EncodingId; skip: number } | null {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return { encoding: "utf-8", skip: 3 };
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return { encoding: "utf-16le", skip: 2 };
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return { encoding: "utf-16be", skip: 2 };
  return null;
}

/** UTF-16 without a BOM shows as a NUL in every other byte. */
function looksUtf16(bytes: Uint8Array): EncodingId | null {
  const n = Math.min(bytes.length, 400);
  if (n < 4) return null;
  let even = 0;
  let odd = 0;
  for (let i = 0; i < n; i++) {
    if (bytes[i] !== 0) continue;
    if (i % 2) odd++;
    else even++;
  }
  if (odd > n / 4 && even === 0) return "utf-16le";
  if (even > n / 4 && odd === 0) return "utf-16be";
  return null;
}

export interface Detected {
  encoding: EncodingId;
  /** An old Vietnamese font: the text needs converting. */
  legacy?: LegacyFont;
}

/**
 * Pick the encoding of a file. A BOM wins, then valid UTF-8, then (for "vi") an old Vietnamese font,
 * then Windows-1258 or 1252: whichever gives more Vietnamese letters, 1258 on a tie for "vi", 1252 otherwise.
 */
export function detectEncoding(bytes: Uint8Array, locale?: string): Detected {
  const marked = bom(bytes);
  if (marked) return { encoding: marked.encoding };
  const wide = looksUtf16(bytes);
  if (wide) return { encoding: wide };
  if (isUtf8(bytes)) return { encoding: "utf-8" };
  const vi = (locale ?? "").toLowerCase().startsWith("vi");
  if (vi) {
    const font = detectLegacyFont(bytes);
    if (font) return { encoding: font, legacy: font };
  }
  const a = vietnameseScore(nfc(decodeBytes(bytes, "windows-1258")));
  const b = vietnameseScore(nfc(decodeBytes(bytes, "windows-1252")));
  return { encoding: vi ? (b > a ? "windows-1252" : "windows-1258") : a > b ? "windows-1258" : "windows-1252" };
}

/** The text of the bytes in an encoding, in Unicode NFC. A BOM of the same encoding is dropped. */
export function decodeBytes(bytes: Uint8Array, encoding: EncodingId): string {
  const marked = bom(bytes);
  const body = marked && marked.encoding === encoding ? bytes.subarray(marked.skip) : bytes;
  if (encoding === "tcvn3") return nfc(tcvn3ToUnicode(latin1(body)));
  if (encoding === "vni") return nfc(vniToUnicode(latin1(body)));
  return nfc(new TextDecoder(encoding).decode(body));
}

/** The bytes as Windows-1252 text, which is how a file in an old font shows before it is converted. */
export function decodeAsWestern(bytes: Uint8Array): string {
  return new TextDecoder("windows-1252").decode(bytes);
}
