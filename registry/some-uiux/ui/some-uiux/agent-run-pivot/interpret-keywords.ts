/**
 * The small deterministic reader behind "Ask to pivot". It needs no model:
 *  - a measure it names becomes a value ("cost", "p95 latency"), with an aggregation word in front ("average cost");
 *  - "by" starts the rows, "per" / "across" / "each" the columns, "and" / "then" / commas keep going;
 *  - "only" / "where" / "for" start the filters: values and their aliases ("failed" means status error).
 * Use it as a fallback for your own `interpret`, or as the whole thing.
 */
import { aggsOf, defaultAgg, isDimension, isMeasure, normalizeLayout, type PivotAgg, type PivotDimension, type PivotField, type PivotFieldWithOptions, type PivotLayout, type PivotMeasure } from "./pivot-engine";

export interface InterpretKeywordsOptions {
  /** The values of each dimension (a filter can only keep a value that exists). Default: `options` on the field, then its valueAliases keys. */
  values?: Record<string, string[]>;
}

const tokenize = (s: string) => s.toLowerCase().match(/[a-z0-9%][a-z0-9%-]*/g) ?? [];

const AGG_WORDS: [string[], PivotAgg][] = [
  [["%", "of", "total"], "pct"],
  [["percent", "of", "total"], "pct"],
  [["percentage", "of", "total"], "pct"],
  [["share", "of"], "pct"],
  [["p95"], "p95"],
  [["95th"], "p95"],
  [["average"], "avg"],
  [["avg"], "avg"],
  [["mean"], "avg"],
  [["maximum"], "max"],
  [["max"], "max"],
  [["highest"], "max"],
  [["peak"], "max"],
  [["minimum"], "min"],
  [["min"], "min"],
  [["lowest"], "min"],
  [["total"], "sum"],
  [["sum"], "sum"],
  [["count"], "count"],
];
const ROWS = new Set(["by"]);
const COLUMNS = new Set(["per", "across", "each", "every", "vs", "versus"]);
const FILTER = new Set(["only", "where", "just", "but"]);

interface Term {
  phrase: string[];
  field: PivotField;
}

/** Singular and plural of a word ("tools" and "tool"). */
const variants = (w: string) => (w.endsWith("s") && w.length > 3 ? [w, w.slice(0, -1)] : [w, `${w}s`]);

function termsOf(fields: PivotField[]): Term[] {
  const out: Term[] = [];
  for (const field of fields) {
    const raw = [field.id, field.label, ...(field.aliases ?? [])];
    for (const r of raw) {
      const tokens = tokenize(r.replace(/([a-z])([A-Z])/g, "$1 $2"));
      if (!tokens.length) continue;
      const last = tokens[tokens.length - 1];
      for (const v of variants(last)) out.push({ phrase: [...tokens.slice(0, -1), v], field });
    }
  }
  return out.sort((a, b) => b.phrase.length - a.phrase.length);
}

const matchAt = (tokens: string[], i: number, phrase: string[]) => phrase.every((w, k) => tokens[i + k] === w);

export function interpretKeywords(text: string, fields: PivotFieldWithOptions[], options: InterpretKeywordsOptions = {}): PivotLayout | null {
  const commaTokens = text.toLowerCase().replace(/,/g, " , ").match(/[a-z0-9%][a-z0-9%-]*|,/g) ?? [];
  if (!commaTokens.length) return null;

  // Where the filter clause starts: "only" / "where" / "just", or "for" not followed by each / every.
  let split = commaTokens.findIndex((t, i) => FILTER.has(t) || (t === "for" && !["each", "every"].includes(commaTokens[i + 1])));
  if (split === -1) split = commaTokens.length;
  const main = commaTokens.slice(0, split);
  const filt = commaTokens.slice(split + 1);

  const terms = termsOf(fields);
  const measures: { field: PivotMeasure; agg?: PivotAgg }[] = [];
  const rows: string[] = [];
  const columns: string[] = [];
  let mode: "rows" | "columns" | null = null;
  let pending: PivotAgg | undefined;
  let loose: PivotAgg | undefined;

  for (let i = 0; i < main.length; ) {
    const t = main[i];
    if (ROWS.has(t)) {
      mode = "rows";
      i++;
      continue;
    }
    if (COLUMNS.has(t)) {
      mode = "columns";
      i++;
      continue;
    }
    const agg = AGG_WORDS.find(([phrase]) => matchAt(main, i, phrase));
    const term = terms.find((x) => matchAt(main, i, x.phrase));
    // An aggregation word that is also a field word ("total" in "total cost") stays an aggregation.
    if (agg && !(term && term.phrase.length > agg[0].length)) {
      pending = agg[1];
      loose ??= agg[1];
      i += agg[0].length;
      continue;
    }
    if (term) {
      const f = term.field;
      if (isMeasure(f)) {
        const existing = measures.find((m) => m.field.id === f.id);
        if (!existing) measures.push({ field: f, agg: pending });
        pending = undefined;
      } else if (isDimension(f) && !rows.includes(f.id) && !columns.includes(f.id)) {
        (mode === "columns" ? columns : rows).push(f.id);
      }
      i += term.phrase.length;
      continue;
    }
    i++; // "and", "then", a comma or an unknown word: keep the current mode
  }

  // Filters: dimension values and their aliases, found in the filter clause (and literal values elsewhere).
  const dims = fields.filter(isDimension) as PivotDimension[] & PivotFieldWithOptions[];
  const filters: { field: string; include: string[] }[] = [];
  const valuesOf = (d: PivotDimension) => options.values?.[d.id] ?? (d as PivotFieldWithOptions).options ?? Object.keys(d.valueAliases ?? {});
  const scan = (tokens: string[], aliasesToo: boolean) => {
    for (let i = 0; i < tokens.length; ) {
      let best: { d: PivotDimension; v: string; len: number } | null = null;
      for (const d of dims) {
        for (const v of valuesOf(d)) {
          const words = [tokenize(v), ...(aliasesToo ? (d.valueAliases?.[v] ?? []).map((a) => tokenize(a)) : [])];
          for (const phrase of words) {
            if (phrase.length && matchAt(tokens, i, phrase) && (!best || phrase.length > best.len)) best = { d, v, len: phrase.length };
          }
        }
      }
      if (best) {
        const f = filters.find((x) => x.field === best.d.id);
        if (f) {
          if (!f.include.includes(best.v)) f.include.push(best.v);
        } else filters.push({ field: best.d.id, include: [best.v] });
        i += best.len;
      } else i++;
    }
  };
  scan(filt, true);
  if (split === commaTokens.length) scan(main, false);

  if (!measures.length && !rows.length && !columns.length) return null;
  if (!measures.length) {
    const m = (fields.filter(isMeasure).find((f) => aggsOf(f).includes("count")) ?? fields.find(isMeasure)) as PivotMeasure | undefined;
    if (m) measures.push({ field: m, agg: loose === "count" ? "count" : undefined });
  }
  const values = measures.map(({ field, agg }) => {
    const a = agg ?? (measures.length === 1 ? loose : undefined);
    return { field: field.id, agg: a && aggsOf(field).includes(a) ? a : defaultAgg(field) };
  });
  return normalizeLayout({ filters, rows, columns, values }, fields);
}
