/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/homoglyph-guard/homoglyph.ts @51b9077 and registry/default/clean-paste-input/clean-paste-input.tsx @51b9077. Rewritten: positions are code-unit offsets into the value (the source mixed code-point indexes with label offsets, so marks drifted after an emoji), the plain version is offered only when every flagged character maps to one, the ambiguous 0/O and 1/l rule is dropped (noise in codes and IDs), and the invisible-character pass reuses ai-paste-guard's stripper. */

import { decodeTagCharacters, stripInvisible } from "../ai-paste-guard/paste-scan";

/** Cross-script letters NFKC does not fold, with the Latin letter they imitate and their Unicode name. */
const CONFUSABLES: Record<string, [string, string]> = {
  а: ["a", "CYRILLIC SMALL LETTER A"], е: ["e", "CYRILLIC SMALL LETTER IE"], о: ["o", "CYRILLIC SMALL LETTER O"], р: ["p", "CYRILLIC SMALL LETTER ER"],
  с: ["c", "CYRILLIC SMALL LETTER ES"], у: ["y", "CYRILLIC SMALL LETTER U"], х: ["x", "CYRILLIC SMALL LETTER HA"], ѕ: ["s", "CYRILLIC SMALL LETTER DZE"],
  і: ["i", "CYRILLIC SMALL LETTER BYELORUSSIAN-UKRAINIAN I"], ј: ["j", "CYRILLIC SMALL LETTER JE"], ԁ: ["d", "CYRILLIC SMALL LETTER KOMI DE"],
  һ: ["h", "CYRILLIC SMALL LETTER SHHA"], ӏ: ["l", "CYRILLIC SMALL LETTER PALOCHKA"], ԛ: ["q", "CYRILLIC SMALL LETTER QA"], ԝ: ["w", "CYRILLIC SMALL LETTER WE"],
  А: ["A", "CYRILLIC CAPITAL LETTER A"], В: ["B", "CYRILLIC CAPITAL LETTER VE"], Е: ["E", "CYRILLIC CAPITAL LETTER IE"], К: ["K", "CYRILLIC CAPITAL LETTER KA"],
  М: ["M", "CYRILLIC CAPITAL LETTER EM"], Н: ["H", "CYRILLIC CAPITAL LETTER EN"], О: ["O", "CYRILLIC CAPITAL LETTER O"], Р: ["P", "CYRILLIC CAPITAL LETTER ER"],
  С: ["C", "CYRILLIC CAPITAL LETTER ES"], Т: ["T", "CYRILLIC CAPITAL LETTER TE"], Х: ["X", "CYRILLIC CAPITAL LETTER HA"], У: ["Y", "CYRILLIC CAPITAL LETTER U"],
  Ѕ: ["S", "CYRILLIC CAPITAL LETTER DZE"], І: ["I", "CYRILLIC CAPITAL LETTER BYELORUSSIAN-UKRAINIAN I"], Ј: ["J", "CYRILLIC CAPITAL LETTER JE"],
  ο: ["o", "GREEK SMALL LETTER OMICRON"], α: ["a", "GREEK SMALL LETTER ALPHA"], ν: ["v", "GREEK SMALL LETTER NU"], ρ: ["p", "GREEK SMALL LETTER RHO"],
  ι: ["i", "GREEK SMALL LETTER IOTA"], κ: ["k", "GREEK SMALL LETTER KAPPA"], υ: ["u", "GREEK SMALL LETTER UPSILON"], χ: ["x", "GREEK SMALL LETTER CHI"],
  Α: ["A", "GREEK CAPITAL LETTER ALPHA"], Β: ["B", "GREEK CAPITAL LETTER BETA"], Ε: ["E", "GREEK CAPITAL LETTER EPSILON"], Ζ: ["Z", "GREEK CAPITAL LETTER ZETA"],
  Η: ["H", "GREEK CAPITAL LETTER ETA"], Ι: ["I", "GREEK CAPITAL LETTER IOTA"], Κ: ["K", "GREEK CAPITAL LETTER KAPPA"], Μ: ["M", "GREEK CAPITAL LETTER MU"],
  Ν: ["N", "GREEK CAPITAL LETTER NU"], Ο: ["O", "GREEK CAPITAL LETTER OMICRON"], Ρ: ["P", "GREEK CAPITAL LETTER RHO"], Τ: ["T", "GREEK CAPITAL LETTER TAU"],
  Υ: ["Y", "GREEK CAPITAL LETTER UPSILON"], Χ: ["X", "GREEK CAPITAL LETTER CHI"],
  օ: ["o", "ARMENIAN SMALL LETTER OH"], ս: ["u", "ARMENIAN SMALL LETTER SEH"], հ: ["h", "ARMENIAN SMALL LETTER HO"], ո: ["n", "ARMENIAN SMALL LETTER VO"],
};

/**
 * More single letters that pass for an ASCII letter or digit, as pairs (look-alike, what it imitates), from Unicode's
 * confusables.txt (security/latest, Cyrillic, Greek, Armenian, Cherokee and Lisu letters only). Named generically.
 */
const MORE_CONFUSABLES = "ͿJγyσoϜFϳjϸpϺMЗ3Ьbб6гrшwѡwѴVѵvҮYүyҺhҽeӀlӠ3ԌGԚQԜWՅ3ՍUՏSՕOաwգqզqյjռnցgւiքfᎠDᎡRᎢTᎥiᎩYᎪAᎫJᎬEᎳWᎷMᎻHᎽYᏀGᏂhᏃZᏎ4ᏏbᏒRᏔWᏕSᏙVᏚSᏞLᏟCᏢPᏦKᏧdᏮ6ᏳGᏴBᲂoᲃcᲄ7ᴦrꓐBꓑPꓒdꓓDꓔTꓖGꓗKꓙJꓚCꓜZꓝFꓟMꓠNꓡLꓢSꓣRꓦVꓧHꓪWꓫXꓬYꓮAꓰEꓲlꓳOꓴUꙄ2ꙇiꭵiꮁrꮃwꮓzꮞ4ꮤwꮩvꮪsꮯcꮾ6";
for (const [ch, plain] of Array.from(MORE_CONFUSABLES.matchAll(/(.)(.)/gu), (m) => [m[1], m[2]])) CONFUSABLES[ch] ??= [plain, ""];

/**
 * Latin-script letters that only imitate plain ones: small capitals and IPA forms from "fancy text" generators. They are
 * the same script as the word around them, so no script mixing gives them away; each is flagged on its own. Dotless ı is
 * a real Turkish and Azerbaijani letter, so it is left alone in a word that has other letters of those alphabets.
 */
const FANCY_LATIN: Record<string, string> = {
  ᴀ: "a", ʙ: "b", ᴄ: "c", ᴅ: "d", ᴇ: "e", ꜰ: "f", ɢ: "g", ʜ: "h", ɪ: "i", ᴊ: "j", ᴋ: "k", ʟ: "l", ᴍ: "m", ɴ: "n", ᴏ: "o",
  ᴘ: "p", ꞯ: "q", ʀ: "r", ꜱ: "s", ᴛ: "t", ᴜ: "u", ᴠ: "v", ᴡ: "w", ʏ: "y", ᴢ: "z", ɑ: "a", ɡ: "g", ɩ: "i", ǀ: "l", ı: "i",
};
const TURKIC = /[çğöşüÇĞÖŞÜİƏə]/u;

/** Scripts whose letters overlap Latin shapes: mixing them with Latin in one word is the classic spoof. */
const LOOKALIKE_SCRIPTS = ["Cyrillic", "Greek", "Armenian", "Cherokee", "Lisu"];
const SCRIPT_TESTS = ["Latin", ...LOOKALIKE_SCRIPTS, "Georgian", "Hebrew", "Arabic", "Devanagari", "Thai", "Han", "Hiragana", "Katakana", "Hangul", "Bopomofo"].map((name) => [name, new RegExp(`^\\p{Script=${name}}$`, "u")] as const);
const NEUTRAL = /^[\p{Script=Common}\p{Script=Inherited}]$/u;
const scriptOf = (ch: string) => (NEUTRAL.test(ch) ? "Common" : (SCRIPT_TESTS.find(([, re]) => re.test(ch))?.[0] ?? "Other"));
/** Script mixes that real words use (Japanese, Chinese, Korean with Latin); any other mix within one word is suspect. */
const NORMAL_MIXES = [["Latin", "Han", "Hiragana", "Katakana"], ["Latin", "Han", "Bopomofo"], ["Latin", "Han", "Hangul"]];
export const codePoint = (ch: string) => `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}`;

/** Invisible or misleading characters the shared stripper leaves to the field: marks, soft hyphen, fillers, odd spaces. */
const EXTRA_INVISIBLE: Record<string, string> = {
  "\u00AD": "soft hyphen",
  "\u200E": "left-to-right mark",
  "\u200F": "right-to-left mark",
  "\u061C": "Arabic letter mark",
  "\u034F": "combining grapheme joiner",
  "\u115F": "Hangul filler",
  "\u1160": "Hangul filler",
  "\u3164": "Hangul filler",
  "\uFFA0": "Hangul filler",
};
const ODD_SPACES: Record<string, string> = {
  "\u00A0": "non-breaking space", "\u1680": "ogham space", "\u2000": "en quad", "\u2001": "em quad", "\u2002": "en space", "\u2003": "em space",
  "\u2004": "three-per-em space", "\u2005": "four-per-em space", "\u2006": "six-per-em space", "\u2007": "figure space", "\u2008": "punctuation space",
  "\u2009": "thin space", "\u200A": "hair space", "\u202F": "narrow non-breaking space", "\u205F": "mathematical space", "\u3000": "ideographic space",
  "\u2800": "blank Braille pattern",
};
/** Line breaks that are not \n: they become \n (a one-line field then turns them into spaces). */
const ODD_BREAKS: Record<string, string> = { "\u0085": "next-line character", "\u2028": "line separator", "\u2029": "paragraph separator" };
/** Format characters the passes above do not name. Left alone: the joiners the shared stripper chose to keep, and the visible prepended number signs. */
const FORMAT = /^\p{Cf}$/u;
const VISIBLE_FORMAT = /^[\u0600-\u0605\u06DD\u070F\u0890\u0891\u08E2\u200C\u200D\u{110BD}\u{110CD}]$/u;
const SHARED_NAMES: Record<string, string> = {
  "\u200B": "zero-width space", "\u200C": "zero-width non-joiner", "\u200D": "zero-width joiner", "\u2060": "word joiner", "\uFEFF": "byte order mark", "\u180E": "Mongolian vowel separator",
  "\u202A": "direction override", "\u202B": "direction override", "\u202C": "direction override", "\u202D": "direction override", "\u202E": "right-to-left override",
  "\u2066": "direction isolate", "\u2067": "direction isolate", "\u2068": "direction isolate", "\u2069": "direction isolate",
};

export interface CleanReport {
  /** The cleaned text. */
  text: string;
  /** What was removed or replaced, by kind, most first. */
  found: { label: string; count: number }[];
  total: number;
}

/**
 * Removes what renders as nothing or misleads: zero-width characters, bidi controls, variation-selector and tag-character
 * smuggling (through ai-paste-guard's stripper, which keeps the joiners emoji and Persian or Indic text need), plus soft
 * hyphens, direction marks and Hangul fillers; turns odd spaces into plain ones. It never touches visible letters.
 */
export function cleanHidden(input: string): CleanReport {
  const counts = new Map<string, number>();
  const add = (label: string, n = 1) => counts.set(label, (counts.get(label) ?? 0) + n);
  const tags = decodeTagCharacters(String(input ?? ""));
  const tagCount = [...String(input ?? "")].length - [...tags.visible].length;
  if (tagCount) add("hidden tag character", tagCount);
  const stripped = stripInvisible(tags.visible);
  for (const [ch, n] of stripped.removed) {
    const cp = ch.codePointAt(0) ?? 0;
    add(SHARED_NAMES[ch] ?? ((cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0100 && cp <= 0xe01ef) ? "variation selector" : `invisible ${codePoint(ch)}`), n);
  }
  let text = "";
  for (const ch of stripped.text) {
    if (Object.prototype.hasOwnProperty.call(EXTRA_INVISIBLE, ch)) add(EXTRA_INVISIBLE[ch]);
    else if (Object.prototype.hasOwnProperty.call(ODD_SPACES, ch)) {
      add(ODD_SPACES[ch]);
      text += " ";
    } else if (Object.prototype.hasOwnProperty.call(ODD_BREAKS, ch)) {
      add(ODD_BREAKS[ch]);
      text += "\n";
    } else if (ch === "\u200B") {
      // The stripper keeps a lone one in Thai or Japanese text as a word break; in a field it only hides, and removing it changes no glyph.
      add(SHARED_NAMES[ch]);
    } else if (FORMAT.test(ch) && !VISIBLE_FORMAT.test(ch)) add(`invisible ${codePoint(ch)}`);
    else text += ch;
  }
  const found = [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  return { text, found, total: found.reduce((s, f) => s + f.count, 0) };
}

export type LookalikeKind = "lookalike" | "styled";

export interface LookalikeFinding {
  /** Code-unit offset into the value, as `value.slice(start, end)`. */
  start: number;
  end: number;
  char: string;
  codePoint: string;
  script: string;
  name: string;
  /** The plain character it imitates, or "" when there is no single one. */
  looksLike: string;
  kind: LookalikeKind;
}

export interface LookalikeReport {
  findings: LookalikeFinding[];
  /** Scripts used by the letters in the value. */
  scripts: string[];
  /** The value with every finding swapped for what it imitates, when all of them map to something. */
  plain: string | null;
}

/**
 * Letters that pretend to be something else: Cyrillic, Greek or Armenian look-alikes inside a Latin word (or a word made
 * only of look-alikes, like "ѕсоре"), and styled or fullwidth forms that fold to plain letters and digits ("ｐａｙ",
 * "𝐩𝐚𝐲"). Each word is judged on its own, as browsers do for domain labels, so a name written wholly in one script
 * ("Иван", "Ελένη") is left alone unless every letter of it is a look-alike.
 */
export function findLookalikes(value: string): LookalikeReport {
  const text = String(value ?? "");
  const findings: LookalikeFinding[] = [];
  const scripts = new Set<string>();
  const words = /[^\s.@/:_\-+]+/gu;
  let m: RegExpExecArray | null;
  while ((m = words.exec(text))) {
    const word = m[0];
    const chars = Array.from(word);
    const letterScripts = new Set(chars.map(scriptOf).filter((s) => s !== "Common"));
    letterScripts.forEach((s) => scripts.add(s));
    const risky = [...letterScripts].filter((s) => LOOKALIKE_SCRIPTS.includes(s));
    const mixed = letterScripts.size > 1 && !NORMAL_MIXES.some((ok) => [...letterScripts].every((s) => ok.includes(s)));
    const turkic = TURKIC.test(word);
    const letters = chars.filter((ch) => /\p{L}/u.test(ch));
    const whole = letterScripts.size === 1 && risky.length === 1 && letters.length > 0 && letters.every((ch) => Object.prototype.hasOwnProperty.call(CONFUSABLES, ch));
    // A mixed word whose look-alike letters all have a Latin twin reads as Latin ("раураl" is paypal with five Cyrillic
    // letters), whatever the count: those letters are the impostors. Otherwise the word really is in the other script and
    // the minority letters are the intruders.
    const latinImitation = mixed && letterScripts.has("Latin") && chars.filter((ch) => LOOKALIKE_SCRIPTS.includes(scriptOf(ch))).every((ch) => Object.prototype.hasOwnProperty.call(CONFUSABLES, ch));
    const tally = [...letterScripts].map((s) => [s, chars.filter((ch) => scriptOf(ch) === s).length] as const).sort((a, b) => b[1] - a[1] || (a[0] === "Latin" ? -1 : b[0] === "Latin" ? 1 : 0));
    const majority = latinImitation ? "Latin" : tally[0]?.[0];
    let offset = m.index;
    for (const ch of chars) {
      const start = offset;
      offset += ch.length;
      const script = scriptOf(ch);
      const base = { start, end: offset, char: ch, codePoint: codePoint(ch), script };
      const conf = Object.prototype.hasOwnProperty.call(CONFUSABLES, ch) && script !== "Latin" ? CONFUSABLES[ch] : undefined;
      if (conf && (whole || (mixed && script !== majority))) {
        findings.push({ ...base, name: conf[1] || `${script.toUpperCase()} LETTER`, looksLike: conf[0], kind: "lookalike" });
        continue;
      }
      if (mixed && script !== majority && script !== "Common" && /\p{L}/u.test(ch)) {
        // A Latin letter slipped into a Cyrillic word imitates that script's letter.
        const imitated = Object.keys(CONFUSABLES).find((k) => CONFUSABLES[k][0] === ch && scriptOf(k) === majority) ?? "";
        findings.push({ ...base, name: `${script.toUpperCase()} LETTER ${ch.toUpperCase()}`, looksLike: imitated, kind: "lookalike" });
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(FANCY_LATIN, ch) && !(ch === "ı" && turkic)) {
        findings.push({ ...base, name: ch === "ı" ? "dotless i" : "small capital or phonetic letter", looksLike: FANCY_LATIN[ch], kind: "styled" });
        continue;
      }
      const folded = ch.normalize("NFKC");
      if (folded !== ch && /^[\x21-\x7e]+$/.test(folded)) findings.push({ ...base, name: "styled or fullwidth form", looksLike: folded, kind: "styled" });
    }
  }
  let plain: string | null = null;
  if (findings.length && findings.every((f) => f.looksLike)) {
    plain = "";
    let at = 0;
    for (const f of findings) {
      plain += text.slice(at, f.start) + f.looksLike;
      at = f.end;
    }
    plain += text.slice(at);
  }
  return { findings, scripts: [...scripts], plain };
}
