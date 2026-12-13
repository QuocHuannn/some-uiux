/**
 * The pivot engine: records + layout -> nested row groups, column groups, subtotals, totals, heat.
 * Pure functions, no React. The block, the keyword reader and the CSV export all read from here.
 */

export type PivotAgg = "sum" | "avg" | "min" | "max" | "count" | "p95" | "pct";
export type PivotFormat = "number" | "compact" | "currency" | "percent" | "ms";
export type PivotRecord = Record<string, string | number>;
export type PivotWell = "filters" | "columns" | "rows" | "values";

export interface PivotDimension {
  id: string;
  label: string;
  kind: "dimension";
  /** Display order of its values; values not listed follow in natural order. */
  order?: string[];
  /** Words that mean this field in a question ("tools" for Tool). */
  aliases?: string[];
  /** Words that mean one of its values in a question: { error: ["failed", "failure"] }. */
  valueAliases?: Record<string, string[]>;
}

export interface PivotMeasure {
  id: string;
  label: string;
  kind: "measure";
  /** The record key it reads. Default: the field id. */
  source?: string;
  /** The aggregations it offers, the first is the default. A measure that can be summed also gets "pct". Default ["sum"]. */
  aggs?: Exclude<PivotAgg, "pct">[];
  format?: PivotFormat;
  /** Words that mean this field in a question. */
  aliases?: string[];
}

export type PivotField = PivotDimension | PivotMeasure;
/** What `interpret` receives: each dimension also carries the values found in the records. */
export type PivotFieldWithOptions = PivotField & { options?: string[] };

export interface PivotFilter {
  field: string;
  include: string[];
}
export interface PivotValue {
  field: string;
  agg: PivotAgg;
  heat?: boolean;
}
export interface PivotLayout {
  filters: PivotFilter[];
  columns: string[];
  rows: string[];
  values: PivotValue[];
}

export const EMPTY_LAYOUT: PivotLayout = { filters: [], columns: [], rows: [], values: [] };

export interface CellAction {
  type: "filter" | "open-runs";
  /** The records behind the cell. */
  records: PivotRecord[];
  /** The row and column path of the cell: one { field, value } per level. */
  rowPath: { field: string; value: string }[];
  columnPath: { field: string; value: string }[];
  /** The filters in effect (for "filter", after the cell's own were applied). */
  filters: PivotFilter[];
}

/* ── Fields ── */

export const AGG_LABEL: Record<PivotAgg, string> = { sum: "Sum", avg: "Average", min: "Min", max: "Max", count: "Count", p95: "P95", pct: "% of total" };

export const isDimension = (f: PivotField | undefined): f is PivotDimension => f?.kind === "dimension";
export const isMeasure = (f: PivotField | undefined): f is PivotMeasure => f?.kind === "measure";

/** The aggregations a measure offers, in the order of its menu; "pct" is added when it can be summed. */
export function aggsOf(f: PivotMeasure): PivotAgg[] {
  const base: PivotAgg[] = f.aggs?.length ? [...f.aggs] : ["sum"];
  return base.includes("sum") ? [...base, "pct"] : base;
}
export const defaultAgg = (f: PivotMeasure): PivotAgg => aggsOf(f)[0];
export const sourceOf = (f: PivotMeasure) => f.source ?? f.id;

/** "Sum cost", "P95 latency"; a measure with a single aggregation keeps its own name ("Runs"). */
export function valueLabel(f: PivotMeasure, agg: PivotAgg): string {
  const aggs = aggsOf(f);
  if (aggs.length === 1) return f.label;
  return `${AGG_LABEL[agg]} ${f.label.charAt(0).toLowerCase()}${f.label.slice(1)}`;
}

/** The aggregations offered in the chip menu, in order (a single one means there is nothing to choose). */
export const aggMenu = (f: PivotMeasure): PivotAgg[] => {
  const a = aggsOf(f);
  return a.length > 1 ? a : [];
};

export const fieldMap = (fields: PivotField[]) => new Map(fields.map((f) => [f.id, f]));

/* ── Values of a dimension ── */

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
export function compareValues(field: PivotDimension | undefined, a: string, b: string): number {
  const order = field?.order;
  if (order) {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 1e9 : ia) - (ib === -1 ? 1e9 : ib);
  }
  return collator.compare(a, b);
}

/** The distinct values of every dimension, in display order. */
export function dimensionValues(records: PivotRecord[], fields: PivotField[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const f of fields) {
    if (!isDimension(f)) continue;
    const set = new Set<string>();
    for (const r of records) set.add(String(r[f.id] ?? ""));
    out[f.id] = [...set].sort((a, b) => compareValues(f, a, b));
  }
  return out;
}

/* ── Layout rules ── */

/** Drops unknown fields and misplaced ones; a dimension is in Rows or Columns, not both; a measure is in Values once. */
export function normalizeLayout(layout: Partial<PivotLayout> | null | undefined, fields: PivotField[]): PivotLayout {
  const map = fieldMap(fields);
  const dim = (id: string) => isDimension(map.get(id));
  const seen = new Set<string>();
  const once = (ids: string[] | undefined) => (ids ?? []).filter((id) => dim(id) && !seen.has(id) && seen.add(id));
  const rows = once(layout?.rows);
  const columns = once(layout?.columns);
  const fseen = new Set<string>();
  const filters = (layout?.filters ?? []).filter((f) => dim(f.field) && !fseen.has(f.field) && fseen.add(f.field)).map((f) => ({ field: f.field, include: [...(f.include ?? [])] }));
  const vseen = new Set<string>();
  const values: PivotValue[] = [];
  for (const v of layout?.values ?? []) {
    const f = map.get(v.field);
    if (!isMeasure(f) || vseen.has(v.field)) continue;
    vseen.add(v.field);
    values.push({ field: v.field, agg: aggsOf(f).includes(v.agg) ? v.agg : defaultAgg(f), ...(v.heat === undefined ? {} : { heat: v.heat }) });
  }
  return { filters, columns, rows, values };
}

export const isEmptyLayout = (l: PivotLayout) => !l.filters.length && !l.columns.length && !l.rows.length && !l.values.length;

export function wellsOf(layout: PivotLayout, fieldId: string): PivotWell[] {
  const out: PivotWell[] = [];
  if (layout.filters.some((f) => f.field === fieldId)) out.push("filters");
  if (layout.columns.includes(fieldId)) out.push("columns");
  if (layout.rows.includes(fieldId)) out.push("rows");
  if (layout.values.some((v) => v.field === fieldId)) out.push("values");
  return out;
}

export const WELL_LABEL: Record<PivotWell, string> = { filters: "Filters", columns: "Columns", rows: "Rows", values: "Values" };
export const canDrop = (field: PivotField | undefined, well: PivotWell) => (well === "values" ? isMeasure(field) : isDimension(field));

function insertAt<T>(list: T[], item: T, index: number | undefined): T[] {
  const at = index === undefined ? list.length : Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, at), item, ...list.slice(at)];
}

/**
 * Put a field in a well. `index` is the position among the well's other chips (the field itself taken out first),
 * default the end. A dimension moves between Rows and Columns, and may also stay a filter.
 */
export function placeField(layout: PivotLayout, fields: PivotField[], fieldId: string, well: PivotWell, index?: number, dimValues?: Record<string, string[]>): PivotLayout {
  const f = fieldMap(fields).get(fieldId);
  if (!f || !canDrop(f, well)) return layout;
  if (well === "values") {
    const existing = layout.values.find((v) => v.field === fieldId);
    const rest = layout.values.filter((v) => v.field !== fieldId);
    return { ...layout, values: insertAt(rest, existing ?? { field: fieldId, agg: defaultAgg(f as PivotMeasure) }, index) };
  }
  if (well === "filters") {
    const existing = layout.filters.find((x) => x.field === fieldId);
    const rest = layout.filters.filter((x) => x.field !== fieldId);
    return { ...layout, filters: insertAt(rest, existing ?? { field: fieldId, include: [...(dimValues?.[fieldId] ?? [])] }, index) };
  }
  const other = well === "rows" ? "columns" : "rows";
  const own = layout[well].filter((id) => id !== fieldId);
  return { ...layout, [other]: layout[other].filter((id) => id !== fieldId), [well]: insertAt(own, fieldId, index) } as PivotLayout;
}

export function removeField(layout: PivotLayout, fieldId: string, well: PivotWell): PivotLayout {
  switch (well) {
    case "filters":
      return { ...layout, filters: layout.filters.filter((f) => f.field !== fieldId) };
    case "values":
      return { ...layout, values: layout.values.filter((v) => v.field !== fieldId) };
    default:
      return { ...layout, [well]: layout[well].filter((id) => id !== fieldId) } as PivotLayout;
  }
}

/** Ids of the chips in a well, in order. */
export const wellIds = (layout: PivotLayout, well: PivotWell): string[] => (well === "filters" ? layout.filters.map((f) => f.field) : well === "values" ? layout.values.map((v) => v.field) : layout[well]);

/** Move the chip at `from` to `to` inside its well (arrow keys). */
export function reorder(layout: PivotLayout, well: PivotWell, from: number, to: number): PivotLayout {
  const list = [...(well === "filters" ? layout.filters : well === "values" ? layout.values : layout[well])] as unknown[];
  if (from < 0 || from >= list.length || to < 0 || to >= list.length || from === to) return layout;
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
  return { ...layout, [well]: list } as PivotLayout;
}

export const swapAxes = (layout: PivotLayout): PivotLayout => ({ ...layout, rows: layout.columns, columns: layout.rows });
export const setAgg = (layout: PivotLayout, fieldId: string, agg: PivotAgg): PivotLayout => ({ ...layout, values: layout.values.map((v) => (v.field === fieldId ? { ...v, agg } : v)) });
export const setHeat = (layout: PivotLayout, fieldId: string, heat: boolean): PivotLayout => ({ ...layout, values: layout.values.map((v) => (v.field === fieldId ? { ...v, heat } : v)) });
export const setInclude = (layout: PivotLayout, fieldId: string, include: string[]): PivotLayout => ({ ...layout, filters: layout.filters.map((f) => (f.field === fieldId ? { ...f, include } : f)) });

/* ── Formats ── */

const nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const nfCompact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const nfMoney = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfFixed1 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function formatValue(v: number | null, format: PivotFormat = "number", agg?: PivotAgg): string {
  if (v === null || !Number.isFinite(v)) return "";
  if (agg === "pct") return `${nfFixed1.format(v * 100)}%`;
  if (agg === "count") return nf0.format(v);
  switch (format) {
    case "compact":
      return nfCompact.format(v);
    case "currency":
      return `${v < 0 ? "-" : ""}$${nfMoney.format(Math.abs(v))}`;
    case "percent":
      return `${nfFixed1.format(v * 100)}%`;
    case "ms":
      return Math.abs(v) >= 1000 ? `${nfFixed1.format(v / 1000)} s` : `${nf0.format(v)} ms`;
    default:
      return Number.isInteger(v) ? nf0.format(v) : nf1.format(v);
  }
}

/* ── Aggregation ── */

function percentile(sorted: number[], p: number): number {
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[i];
}

export function aggregate(nums: number[], agg: PivotAgg, grandSum = 0): number | null {
  const n = nums.length;
  if (agg === "count") return n;
  if (!n) return null;
  switch (agg) {
    case "sum":
    case "pct": {
      let s = 0;
      for (const x of nums) s += x;
      return agg === "pct" ? (grandSum ? s / grandSum : 0) : s;
    }
    case "avg": {
      let s = 0;
      for (const x of nums) s += x;
      return s / n;
    }
    case "min":
      return nums.reduce((a, b) => (b < a ? b : a), Infinity);
    case "max":
      return nums.reduce((a, b) => (b > a ? b : a), -Infinity);
    case "p95":
      return percentile([...nums].sort((a, b) => a - b), 0.95);
  }
}

/* ── The model ── */

export interface PivotCell {
  value: number | null;
  text: string;
  /** 0..1 among the deepest rows' cells of the same value, or null (no shading). */
  heat: number | null;
  count: number;
}
export interface PivotRow {
  key: string;
  path: string[];
  depth: number;
  /** A group row (subtotal) when false it is one of the deepest rows. */
  leaf: boolean;
  label: string;
  /** Keys of the rows above it. */
  ancestors: string[];
  cells: PivotCell[];
}
export interface PivotHeaderCell {
  key: string;
  label: string;
  span: number;
  rowSpan?: number;
  total?: boolean;
}
export interface PivotModel {
  rowFields: PivotDimension[];
  columnFields: PivotDimension[];
  values: { field: PivotMeasure; agg: PivotAgg; label: string; heat: boolean; format: PivotFormat }[];
  /** The column groups (leaf level), without the total. */
  columns: { key: string; path: string[] }[];
  hasTotal: boolean;
  /** Header rows above the measure row (one per column field). */
  headerRows: PivotHeaderCell[][];
  showMeasureRow: boolean;
  rows: PivotRow[];
  grand: PivotRow;
  recordCount: number;
  rowCount: number;
  /** Cells in a data row: (columns + total) * values. */
  cellsPerRow: number;
  /** Measure shown in the Low-High legend, when shading is on. */
  legend: string | null;
  /** The filtered records. */
  records: PivotRecord[];
}

const SEP = "\u0001";
const key = (path: string[]) => path.join(SEP);

export function filterRecords(records: PivotRecord[], layout: PivotLayout): PivotRecord[] {
  const active = layout.filters.filter((f) => f.include.length);
  if (!active.length) return records;
  const sets = active.map((f) => [f.field, new Set(f.include)] as const);
  return records.filter((r) => sets.every(([field, set]) => set.has(String(r[field] ?? ""))));
}

export const HEAT_MIN = 0.06;
export const HEAT_MAX = 0.4;

export function computePivot(allRecords: PivotRecord[], fields: PivotField[], layoutIn: PivotLayout, opts: { heat?: boolean } = {}): PivotModel {
  const layout = normalizeLayout(layoutIn, fields);
  const map = fieldMap(fields);
  const rowFields = layout.rows.map((id) => map.get(id) as PivotDimension);
  const columnFields = layout.columns.map((id) => map.get(id) as PivotDimension);
  const values = layout.values.map((v) => {
    const field = map.get(v.field) as PivotMeasure;
    return { field, agg: v.agg, label: valueLabel(field, v.agg), heat: (opts.heat ?? true) && v.heat !== false, format: field.format ?? "number" };
  });
  const records = filterRecords(allRecords, layout);

  // Bucket record indices by (row prefix, column) and (row prefix, total).
  const rowNodes = new Map<string, string[]>();
  const colNodes = new Map<string, string[]>();
  const buckets = new Map<string, number[]>();
  const push = (k: string, i: number) => {
    const b = buckets.get(k);
    if (b) b.push(i);
    else buckets.set(k, [i]);
  };
  const TOTAL = "\u0002total";
  records.forEach((r, i) => {
    const rp = rowFields.map((f) => String(r[f.id] ?? ""));
    const cp = columnFields.map((f) => String(r[f.id] ?? ""));
    const ck = key(cp);
    if (!colNodes.has(ck)) colNodes.set(ck, cp);
    for (let d = 0; d <= rp.length; d++) {
      const prefix = rp.slice(0, d);
      const rk = key(prefix);
      if (d > 0 && !rowNodes.has(rk)) rowNodes.set(rk, prefix);
      push(`${rk}\u0003${ck}`, i);
      push(`${rk}\u0003${TOTAL}`, i);
    }
  });

  const cmpPath = (fs: PivotDimension[]) => (a: string[], b: string[]) => {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const c = compareValues(fs[i], a[i], b[i]);
      if (c) return c;
    }
    return a.length - b.length;
  };
  const columns = [...colNodes.entries()].map(([k, path]) => ({ key: k, path })).sort((a, b) => cmpPath(columnFields)(a.path, b.path));
  if (!columns.length) columns.push({ key: "", path: [] });
  const hasTotal = columnFields.length > 0 && columns.length > 1;
  const nv = values.length;
  const cellsPerRow = (columns.length + (hasTotal ? 1 : 0)) * nv;

  // % of total reads the grand sum of the filtered records.
  const grandSums = values.map((v) => (v.agg === "pct" ? aggregate(records.map((r) => Number(r[sourceOf(v.field)]) || 0), "sum") ?? 0 : 0));

  const cellsFor = (rk: string): PivotCell[] => {
    const cells: PivotCell[] = [];
    const colKeys = [...columns.map((c) => c.key), ...(hasTotal ? [TOTAL] : [])];
    for (const ck of colKeys) {
      const idx = buckets.get(`${rk}\u0003${ck}`);
      for (let vi = 0; vi < nv; vi++) {
        const v = values[vi];
        if (!idx) {
          cells.push({ value: null, text: "", heat: null, count: 0 });
          continue;
        }
        const nums = v.agg === "count" ? idx : idx.map((i) => Number(records[i][sourceOf(v.field)]) || 0);
        const value = aggregate(nums as number[], v.agg, grandSums[vi]);
        cells.push({ value, text: formatValue(value, v.format, v.agg), heat: null, count: idx.length });
      }
    }
    return cells;
  };

  const paths = [...rowNodes.values()].sort(cmpPath(rowFields));
  const depthMax = rowFields.length;
  const rows: PivotRow[] = paths.map((path) => {
    const rk = key(path);
    const ancestors = path.slice(0, -1).map((_, i) => key(path.slice(0, i + 1)));
    return { key: rk, path, depth: path.length - 1, leaf: path.length === depthMax, label: path[path.length - 1], ancestors, cells: cellsFor(rk) };
  });
  const grand: PivotRow = { key: "", path: [], depth: 0, leaf: false, label: "Grand total", ancestors: [], cells: cellsFor("") };

  // Heat: per value, min..max over the deepest rows' cells (not the total columns).
  const stepCols = columns.length * nv;
  for (let vi = 0; vi < nv; vi++) {
    if (!values[vi].heat) continue;
    let lo = Infinity;
    let hi = -Infinity;
    const leaves = rows.filter((r) => r.leaf);
    for (const r of leaves) for (let c = vi; c < stepCols; c += nv) {
      const v = r.cells[c].value;
      if (v === null) continue;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    if (!Number.isFinite(lo)) continue;
    for (const r of leaves) for (let c = vi; c < stepCols; c += nv) {
      const cell = r.cells[c];
      if (cell.value !== null) cell.heat = hi === lo ? 0.5 : (cell.value - lo) / (hi - lo);
    }
  }

  // Header rows: one per column field, then the measures when there is more than one (or no column field).
  const showMeasureRow = nv > 1 || columnFields.length === 0;
  const headerRows: PivotHeaderCell[][] = columnFields.map((_, level) => {
    const cells: PivotHeaderCell[] = [];
    for (const c of columns) {
      const gk = key(c.path.slice(0, level + 1));
      const last = cells[cells.length - 1];
      if (last && last.key === gk) last.span += nv;
      else cells.push({ key: gk, label: c.path[level], span: nv });
    }
    if (hasTotal && level === 0) cells.push({ key: TOTAL, label: "Total", span: nv, rowSpan: columnFields.length, total: true });
    return cells;
  });

  return {
    rowFields,
    columnFields,
    values,
    columns,
    hasTotal,
    headerRows,
    showMeasureRow,
    rows,
    grand,
    recordCount: records.length,
    rowCount: Math.max(1, rows.length),
    cellsPerRow,
    legend: values.find((v) => v.heat)?.label ?? null,
    records,
  };
}

export const columnGroupCount = (m: PivotModel) => (m.columnFields.length ? m.columns.length : 0);

/** One-line description: "Sum cost by Model per Week only Status error". */
export function describeLayout(layout: PivotLayout, fields: PivotField[]): string {
  const map = fieldMap(fields);
  const name = (id: string) => map.get(id)?.label ?? id;
  const parts: string[] = [];
  const vals = layout.values.map((v) => valueLabel(map.get(v.field) as PivotMeasure, v.agg));
  if (vals.length) parts.push(vals.join(", "));
  if (layout.rows.length) parts.push(`by ${layout.rows.map(name).join(" then ")}`);
  if (layout.columns.length) parts.push(`per ${layout.columns.map(name).join(" then ")}`);
  const filters = layout.filters.filter((f) => f.include.length);
  if (filters.length) parts.push(`only ${filters.map((f) => `${name(f.field)} ${f.include.join(" or ")}`).join(", ")}`);
  return parts.join(" ");
}

/** "tool=values" style summary for a status line: rows model | columns week | values sum(cost). */
export function summarizeLayout(layout: PivotLayout, fields: PivotField[]): string {
  const map = fieldMap(fields);
  const list = (xs: string[]) => (xs.length ? xs.join(", ") : "-");
  const values = layout.values.map((v) => `${v.agg}(${sourceOf(map.get(v.field) as PivotMeasure)})`);
  return `rows ${list(layout.rows)} | columns ${list(layout.columns)} | values ${list(values)}`;
}

/* ── Cells to records ── */

export function recordsAt(model: PivotModel, rowPath: string[], columnPath: string[]): PivotRecord[] {
  return model.records.filter((r) => rowPath.every((v, i) => String(r[model.rowFields[i].id] ?? "") === v) && columnPath.every((v, i) => String(r[model.columnFields[i].id] ?? "") === v));
}

/* ── CSV ── */

const csvCell = (s: string | number | null) => {
  if (s === null) return "";
  const t = String(s);
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** Subtotal rows read "Subtotal" in the next field, the last row "Grand total" in the first. */
export function pivotToCsv(m: PivotModel): string {
  const rowCols = m.rowFields.length ? m.rowFields.map((f) => f.label) : ["Summary"];
  const colGroups = [...m.columns.map((c) => c.path.join(" / ")), ...(m.hasTotal ? ["Total"] : [])];
  const head = [...rowCols];
  for (const g of colGroups) for (const v of m.values) head.push(g ? (m.values.length > 1 || !m.columnFields.length ? `${g} / ${v.label}` : g) : v.label);
  // a single measure under column groups: header is just the group; keep the measure visible when it is the only column
  const out = [head.map(csvCell).join(",")];
  const numeric = (c: PivotCell, v: PivotModel["values"][number]) => (c.value === null ? null : v.agg === "pct" || v.format === "percent" ? round(c.value * 100, 2) : round(c.value, 4));
  const line = (labels: (string | number)[], row: PivotRow) => {
    const cells = row.cells.map((c, i) => csvCell(numeric(c, m.values[i % m.values.length])));
    return [...labels.map(csvCell), ...cells].join(",");
  };
  for (const r of m.rows) {
    const labels: string[] = [...r.path];
    while (labels.length < rowCols.length) labels.push(labels.length === r.path.length && !r.leaf ? "Subtotal" : "");
    out.push(line(labels, r));
  }
  out.push(line(["Grand total", ...rowCols.slice(1).map(() => "")], m.grand));
  return out.join("\n");
}
