/** @registry part-of="request-logs" */

export interface RequestLog {
  id: string;
  /** Epoch ms. */
  at: number;
  method: string;
  path: string;
  status: number;
  latencyMs: number;
  bytes?: number;
  /** The release that served it, e.g. "api v2.14.1". */
  release?: string;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  /** A parsed value (shown in the JSON inspector) or a string (shown as code). */
  requestBody?: unknown;
  responseBody?: unknown;
}

export interface ReleaseMarker {
  id: string;
  /** Epoch ms. */
  at: number;
  label: string;
}

/** A zoomed time range in epoch ms. */
export interface TimeRange {
  from: number;
  to: number;
}

export const FILTER_FIELDS = ["method", "status", "path", "latency"] as const;
export type LogField = (typeof FILTER_FIELDS)[number];
/** Field id to values. Values inside a field are OR. */
export type LogFilter = Partial<Record<LogField, string[]>>;
/** How fields combine: all is AND, any is OR. */
export type LogMode = "all" | "any";

export const LATENCY_LABELS: Record<string, string> = {
  "<100": "Under 100 ms",
  "100-500": "100 to 500 ms",
  ">500": "Over 500 ms",
};

const LATENCY_RE = /^(?:[<>]\d+|\d+-\d+)$/;
const FIELD_ALIAS: Record<string, LogField> = { method: "method", m: "method", status: "status", s: "status", path: "path", p: "path", latency: "latency", l: "latency" };

/* ── Time ── */

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** "13:59" in UTC. */
export function hhmm(ms: number): string {
  const d = new Date(ms);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** "13:59:57" in UTC. */
export function hhmmss(ms: number): string {
  const d = new Date(ms);
  return `${hhmm(ms)}:${pad(d.getUTCSeconds())}`;
}

/** "13:59:48.720 UTC". */
export function fullTime(ms: number): string {
  return `${hhmmss(ms)}.${pad(new Date(ms).getUTCMilliseconds(), 3)} UTC`;
}

/** "11:41 to 12:26 UTC (45 min)". */
export function formatRange(range: TimeRange): string {
  return `${hhmm(range.from)} to ${hhmm(range.to)} UTC (${Math.max(1, Math.round((range.to - range.from) / 60_000))} min)`;
}

export const formatCount = (n: number) => n.toLocaleString("en-US");

/** "70 ms", "1.8 s". */
export function formatLatency(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/* ── Filters ── */

export type StatusTone = "success" | "warning" | "danger" | "neutral";

export const statusTone = (status: number): StatusTone => (status >= 500 ? "danger" : status >= 400 ? "warning" : status >= 200 && status < 400 ? "success" : "neutral");

const wildcard = (pattern: string) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);

function matchValue(field: LogField, value: string, log: RequestLog): boolean {
  switch (field) {
    case "method":
      return log.method.toUpperCase() === value.toUpperCase();
    case "status": {
      const v = value.toLowerCase();
      return /^\dxx$/.test(v) ? Math.floor(log.status / 100) === Number(v[0]) : String(log.status) === v;
    }
    case "path":
      return value.includes("*") ? wildcard(value).test(log.path) : log.path === value;
    case "latency": {
      if (value.startsWith("<")) return log.latencyMs < Number(value.slice(1));
      if (value.startsWith(">")) return log.latencyMs > Number(value.slice(1));
      const [lo, hi] = value.split("-").map(Number);
      return log.latencyMs >= (lo ?? 0) && log.latencyMs <= (hi ?? Infinity);
    }
  }
}

/** The fields of a filter that have a value, in field order. */
export function activeFields(filter: LogFilter): LogField[] {
  return FILTER_FIELDS.filter((f) => (filter[f]?.length ?? 0) > 0);
}

/** Does a log pass the filter? Values inside a field are OR; fields combine with `mode`. */
export function matchesLog(log: RequestLog, filter: LogFilter, mode: LogMode): boolean {
  const fields = activeFields(filter);
  if (fields.length === 0) return true;
  const test = (f: LogField) => (filter[f] ?? []).some((v) => matchValue(f, v, log));
  return mode === "any" ? fields.some(test) : fields.every(test);
}

/** The query line for a filter: "method:GET,POST status:5xx", or with " or " between fields in any mode. */
export function formatQuery(filter: LogFilter, mode: LogMode): string {
  return activeFields(filter)
    .map((f) => `${f}:${(filter[f] ?? []).join(",")}`)
    .join(mode === "any" ? " or " : " ");
}

export type ParsedQuery = { ok: true; filter: LogFilter; mode: LogMode | undefined } | { ok: false; error: string };

/**
 * Reads a query line: `method:GET,POST status:5xx latency:>500 path:/v1/orders/*`. One-letter names work and a
 * bare `or` makes the fields combine with any. A term it does not understand is named and nothing is returned.
 */
export function parseQuery(text: string): ParsedQuery {
  const filter: LogFilter = {};
  let mode: LogMode | undefined;
  const fail = (term: string): ParsedQuery => ({ ok: false, error: `Not understood: ${term}. Fields are method, status, path and latency.` });
  for (const term of text.trim().split(/\s+/).filter(Boolean)) {
    if (term.toLowerCase() === "or") {
      mode = "any";
      continue;
    }
    if (term.toLowerCase() === "and") {
      mode = "all";
      continue;
    }
    const i = term.indexOf(":");
    const field = i > 0 ? FIELD_ALIAS[term.slice(0, i).toLowerCase()] : undefined;
    const values = i > 0 ? term.slice(i + 1).split(",").filter(Boolean) : [];
    if (!field || values.length === 0) return fail(term);
    if (field === "latency" && !values.every((v) => LATENCY_RE.test(v))) return fail(term);
    const clean = values.map((v) => (field === "method" ? v.toUpperCase() : field === "status" ? v.toLowerCase() : v));
    filter[field] = [...(filter[field] ?? []), ...clean.filter((v) => !(filter[field] ?? []).includes(v))];
  }
  return { ok: true, filter, mode };
}

/* ── Range, buckets and stats ── */

/** The first and last request, or zero for none. */
export function extent(logs: RequestLog[]): TimeRange {
  if (logs.length === 0) return { from: 0, to: 0 };
  let from = Infinity;
  let to = -Infinity;
  for (const l of logs) {
    if (l.at < from) from = l.at;
    if (l.at > to) to = l.at;
  }
  return { from, to };
}

export interface Bucket {
  from: number;
  to: number;
  /** 2xx and 3xx (and anything below 400). */
  ok: number;
  client: number;
  server: number;
  total: number;
}

/** `n` equal slices of [from, to]; a request on the end goes in the last one. */
export function bucketize(logs: RequestLog[], range: TimeRange, n: number): Bucket[] {
  const width = Math.max(range.to - range.from, 1) / n;
  const out: Bucket[] = Array.from({ length: n }, (_, i) => ({ from: range.from + i * width, to: range.from + (i + 1) * width, ok: 0, client: 0, server: 0, total: 0 }));
  for (const l of logs) {
    if (l.at < range.from || l.at > range.to) continue;
    const b = out[Math.min(n - 1, Math.floor((l.at - range.from) / width))]!;
    if (l.status >= 500) b.server++;
    else if (l.status >= 400) b.client++;
    else b.ok++;
    b.total++;
  }
  return out;
}

/** The slices a pointer drag or a key selection covers, ends included, as a range. */
export function bucketRange(buckets: Bucket[], a: number, b: number): TimeRange {
  const lo = Math.max(0, Math.min(a, b));
  const hi = Math.min(buckets.length - 1, Math.max(a, b));
  return { from: Math.round(buckets[lo]!.from), to: Math.round(buckets[hi]!.to) };
}

/** Zoom out one step: twice as wide, centred. Back to null once it covers everything. */
export function zoomOut(range: TimeRange, all: TimeRange): TimeRange | null {
  const half = (range.to - range.from) / 2;
  const next = { from: Math.round(range.from - half), to: Math.round(range.to + half) };
  return next.from <= all.from && next.to >= all.to ? null : { from: Math.max(next.from, all.from), to: Math.min(next.to, all.to) };
}

export interface LogStats {
  count: number;
  /** 0..100. */
  serverShare: number;
  p95: number;
}

export function logStats(logs: RequestLog[]): LogStats {
  if (logs.length === 0) return { count: 0, serverShare: 0, p95: 0 };
  const sorted = logs.map((l) => l.latencyMs).sort((a, b) => a - b);
  const server = logs.filter((l) => l.status >= 500).length;
  return { count: logs.length, serverShare: (server / logs.length) * 100, p95: sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)]! };
}

/** "1,829 requests · 3.4% 5xx · p95 324 ms". */
export function statsLine(stats: LogStats, filteredOf?: number): string {
  if (stats.count === 0) return "No requests";
  const share = `${Number(stats.serverShare.toFixed(1))}%`;
  const base = `${formatCount(stats.count)} ${stats.count === 1 ? "request" : "requests"} · ${share} 5xx · p95 ${formatLatency(stats.p95)}`;
  return filteredOf !== undefined ? `${base} · filtered of ${formatCount(filteredOf)}` : base;
}

/** What the readout says about one bar: "12:22 to 12:26: 33 requests, 3 4xx, 1 5xx". */
export function bucketReadout(b: Bucket): string {
  const parts = [`${formatCount(b.total)} ${b.total === 1 ? "request" : "requests"}`];
  if (b.client) parts.push(`${b.client} 4xx`);
  if (b.server) parts.push(`${b.server} 5xx`);
  return `${hhmm(b.from)} to ${hhmm(b.to)}: ${parts.join(", ")}`;
}

/** The label of the path in a filter menu: a numeric id folds into `*`. */
export function pathPattern(path: string): string {
  return path.replace(/\/\d+$/, "/*");
}

/* ── Copy as cURL ── */

const shellQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

export function toCurl(log: RequestLog, origin = ""): string {
  const lines = [`curl -X ${log.method} ${shellQuote(origin + log.path)}`];
  for (const [k, v] of Object.entries(log.requestHeaders ?? {})) lines.push(`-H ${shellQuote(`${k}: ${v}`)}`);
  const body = log.requestBody;
  if (body !== undefined && body !== null && body !== "") lines.push(`-d ${shellQuote(typeof body === "string" ? body : JSON.stringify(body))}`);
  return lines.join(" \\\n  ");
}
