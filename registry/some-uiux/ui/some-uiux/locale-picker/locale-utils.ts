/**
 * Pure helpers behind LocalePicker. Everything comes from the runtime's own Intl data, so nothing is shipped:
 * a runtime that lacks a language still lists it, under its tag and its name in the display language.
 */

export interface LocaleInfo {
  /** Canonical BCP 47 tag: "pt-BR", "zh-Hant-TW", "sr-Latn". */
  tag: string;
  /** Language subtag: "pt". */
  language: string;
  /** Region subtag when the tag has one: "BR". */
  region?: string;
  /** The locale's name in its own language, first letter raised where the script has case: "Português (Brasil)". */
  nativeName: string;
  /** False when the runtime has no names in that language, so nativeName fell back to the display language. */
  hasNativeName: boolean;
  /** The name in the display language: "Brazilian Portuguese". */
  name: string;
  /** Writing direction of the locale's likely script. */
  dir: "ltr" | "rtl";
}

/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/locale-picker-utils.ts @e12e427: canonical tags, native and translated names via Intl.DisplayNames, accent-blind search terms. Rewritten: names fall back honestly when the runtime has no data for a language, text direction from the likely script, browser-language matching, no flags. */

/** A spread of widely used locales, a few regional variants each where they really differ (dates, spelling, currency). */
export const DEFAULT_LOCALES: readonly string[] = [
  "am-ET", "ar-EG", "ar-SA", "bn-BD", "ca-ES", "cs-CZ", "da-DK", "de-AT", "de-CH", "de-DE", "el-GR", "en-AU", "en-CA",
  "en-GB", "en-IN", "en-US", "es-419", "es-ES", "es-MX", "fa-IR", "fi-FI", "fil-PH", "fr-CA", "fr-CH", "fr-FR", "he-IL",
  "hi-IN", "hu-HU", "id-ID", "it-IT", "ja-JP", "ko-KR", "ms-MY", "nb-NO", "nl-BE", "nl-NL", "pl-PL", "pt-BR", "pt-PT",
  "ro-RO", "ru-RU", "sk-SK", "sr-Latn-RS", "sv-SE", "sw-KE", "ta-IN", "th-TH", "tr-TR", "uk-UA", "ur-PK", "vi-VN",
  "zh-Hans-CN", "zh-Hant-HK", "zh-Hant-TW",
];

/** Scripts written right to left (ISO 15924). */
const RTL_SCRIPTS: Record<string, true> = { Arab: true, Hebr: true, Thaa: true, Syrc: true, Nkoo: true, Adlm: true, Rohg: true, Mand: true, Samr: true, Mend: true, Yezi: true };

/** The canonical tag ("en_us" → "en-US"), or null when it is not a well-formed BCP 47 tag. */
export function canonicalLocale(tag: string): string | null {
  const cleaned = tag.trim().replace(/_/g, "-");
  if (!cleaned) return null;
  try {
    return Intl.getCanonicalLocales(cleaned)[0] ?? null;
  } catch {
    return null;
  }
}

/** "rtl" for locales whose likely script runs right to left (ar, he, fa, ur, ps, dv, yi…), else "ltr". */
export function localeDirection(tag: string): "ltr" | "rtl" {
  try {
    const script = new Intl.Locale(tag).maximize().script;
    return script && RTL_SCRIPTS[script] ? "rtl" : "ltr";
  } catch {
    return "ltr";
  }
}

const namers = new Map<string, { names: Intl.DisplayNames; language: string } | null>();
/** A DisplayNames for `locale`, and the language the runtime actually resolved it to. */
function namer(locale: string) {
  let n = namers.get(locale);
  if (n === undefined) {
    try {
      // "standard" reads "English (United Kingdom)" rather than "British English", so variants sort together.
      const names = new Intl.DisplayNames([locale], { type: "language", languageDisplay: "standard", fallback: "none" });
      n = { names, language: new Intl.Locale(names.resolvedOptions().locale).language };
    } catch {
      n = null;
    }
    namers.set(locale, n);
  }
  return n;
}

/** First letter raised with the locale's own rules (Turkish i → İ); scripts without case are unchanged. */
function raiseFirst(text: string, locale: string): string {
  if (!text) return text;
  const first = String.fromCodePoint(text.codePointAt(0)!);
  try {
    return first.toLocaleUpperCase(locale) + text.slice(first.length);
  } catch {
    return first.toUpperCase() + text.slice(first.length);
  }
}

const infoCache = new Map<string, LocaleInfo | null>();
/** Names, subtags and direction of one locale, named in `displayLocale` too. Null for a malformed tag. */
export function localeInfo(tag: string, displayLocale = "en"): LocaleInfo | null {
  const canonical = canonicalLocale(tag);
  if (!canonical) return null;
  const key = `${canonical}|${displayLocale}`;
  const cached = infoCache.get(key);
  if (cached !== undefined) return cached;
  const loc = new Intl.Locale(canonical);
  const own = namer(canonical);
  const shown = namer(displayLocale) ?? namer("en");
  // The runtime silently answers in its default language when it has no data for the asked one: only trust
  // a native name when the resolved language is the locale's own.
  const hasNativeName = !!own && own.language === loc.language && !!own.names.of(canonical);
  const translated = shown?.names.of(canonical) ?? canonical;
  const name = raiseFirst(translated, displayLocale);
  const info: LocaleInfo = {
    tag: canonical,
    language: loc.language,
    region: loc.region,
    nativeName: hasNativeName ? raiseFirst(own!.names.of(canonical)!, canonical) : name,
    hasNativeName,
    name,
    dir: localeDirection(canonical),
  };
  infoCache.set(key, info);
  return info;
}

/**
 * Info for each tag, malformed ones dropped and duplicates ("en_US", "en-us") kept once, in the given order or sorted
 * by native name.
 */
export function listLocales(tags: readonly string[] = DEFAULT_LOCALES, displayLocale = "en", sort: "native" | "given" = "native"): LocaleInfo[] {
  const seen = new Set<string>();
  const out: LocaleInfo[] = [];
  for (const raw of tags) {
    const info = localeInfo(raw, displayLocale);
    if (!info || seen.has(info.tag)) continue;
    seen.add(info.tag);
    out.push(info);
  }
  if (sort === "native") {
    const collator = new Intl.Collator(displayLocale, { sensitivity: "base" });
    out.sort((a, b) => collator.compare(a.nativeName, b.nativeName) || collator.compare(a.tag, b.tag));
  }
  return out;
}

const regionNamers = new Map<string, Intl.DisplayNames | null>();
/** Region names in `locale`, built once per locale (search keywords are rebuilt for every option). */
function regionNamer(locale: string) {
  let n = regionNamers.get(locale);
  if (n === undefined) {
    try {
      n = new Intl.DisplayNames([locale], { type: "region", fallback: "none" });
    } catch {
      n = null; // no region names for that language
    }
    regionNamers.set(locale, n);
  }
  return n;
}

/** Words a search should match besides the shown names: the tag written with - and _, its subtags and the region's names. */
export function localeKeywords(info: LocaleInfo, displayLocale = "en"): string {
  const words = [info.tag, info.tag.replace(/-/g, "_"), info.language];
  if (info.region) {
    words.push(info.region);
    for (const lang of [displayLocale, info.tag]) {
      const region = regionNamer(lang)?.of(info.region);
      if (region) words.push(region);
    }
  }
  if (!info.hasNativeName) words.push(info.nativeName);
  return [...new Set(words)].join(" ");
}

/**
 * The offered tags that match the browser's languages, best first, at most `limit`. An exact tag wins, and so does
 * one that is the same once the likely script and region are filled in (zh-TW is zh-Hant-TW, zh-HK zh-Hant-HK). A
 * bare language ("fr") or a region not offered ("en-NZ") takes the language's likely region in the same script
 * (fr-FR, en-US) when offered, else its first offered locale in that script, else in any script, unless that
 * language already has a pick.
 */
export function matchPreferred(offered: readonly string[], preferred: readonly string[], limit = 3): string[] {
  const out: string[] = [];
  const full = new Map<string, Intl.Locale>();
  for (const o of offered) {
    try {
      full.set(o, new Intl.Locale(o).maximize());
    } catch {
      /* a malformed offered tag never matches */
    }
  }
  const tags = [...full.keys()];
  for (const raw of preferred) {
    if (out.length >= limit) break;
    const tag = canonicalLocale(raw);
    if (!tag) continue;
    const loc = new Intl.Locale(tag);
    const want = loc.maximize();
    const bare = !loc.script && !loc.region;
    let pick = tags.find((o) => o.toLowerCase() === tag.toLowerCase()) ?? (bare ? undefined : tags.find((o) => full.get(o)!.baseName === want.baseName));
    if (!pick) {
      const same = tags.filter((o) => full.get(o)!.language === want.language);
      if (same.some((o) => out.includes(o))) continue;
      const scripted = same.filter((o) => full.get(o)!.script === want.script);
      const pool = scripted.length ? scripted : same;
      const likely = new Intl.Locale(want.language, { script: want.script }).maximize().region;
      pick = pool.find((o) => full.get(o)!.region === likely) ?? pool[0];
    }
    if (pick && !out.includes(pick)) out.push(pick);
  }
  return out;
}
