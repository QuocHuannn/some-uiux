/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/regex-input-utils.ts @e12e427. Rewritten: the worker runs a self-contained source string (the source rebuilt it from Function.toString, which breaks once a bundler renames the helpers), a run that hits the time limit says so instead of reading as no match, error messages lose the engine's prefix, and nested repetition that can backtrack for ever is flagged before it runs. */

export const REGEX_FLAGS = {
  i: { label: "Ignore case", description: "A matches a" },
  m: { label: "Multiline", description: "^ and $ match at every line" },
  s: { label: "Dot matches newline", description: ". also matches line breaks" },
  u: { label: "Unicode", description: "Code points, \\p{…} classes and stricter syntax" },
  v: { label: "Unicode sets", description: "Like u, plus set operations in classes" },
  y: { label: "Sticky", description: "Matches only where the last match ended" },
  d: { label: "Indices", description: "Records where each group starts and ends" },
  g: { label: "Global", description: "Finds every match" },
} as const;
export type RegexFlag = keyof typeof REGEX_FLAGS;

const VALID = "dgimsuvy";

/** Keeps valid flags once each, sorted. */
export function normalizeFlags(flags: string): string {
  return [...new Set(String(flags ?? ""))].filter((f) => VALID.includes(f)).sort().join("");
}

/** Toggles one flag. Turning on u turns off v and the other way round (they cannot be combined). */
export function toggleFlag(flags: string, flag: string): string {
  const set = new Set(normalizeFlags(flags));
  if (!VALID.includes(flag) || flag.length !== 1) return [...set].sort().join("");
  if (set.has(flag)) set.delete(flag);
  else {
    set.add(flag);
    if (flag === "u") set.delete("v");
    if (flag === "v") set.delete("u");
  }
  return [...set].sort().join("");
}

export interface RegexValidation {
  valid: boolean;
  /** The engine's message without its "Invalid regular expression: /…/: " prefix. */
  error: string | null;
  regex: RegExp | null;
}

/** Compiles the pattern. An empty pattern is valid and compiles to nothing. */
export function validateRegex(pattern: string, flags = ""): RegexValidation {
  if (!pattern) return { valid: true, error: null, regex: null };
  try {
    return { valid: true, error: null, regex: new RegExp(pattern, normalizeFlags(flags)) };
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    // V8: "Invalid regular expression: /(/: Unterminated group"; others vary. Keep the part after the last ": ".
    const error = raw.replace(/^Invalid regular expression: \/[\s\S]*\/[a-z]*: /, "").replace(/^SyntaxError: /, "") || "This is not a valid regular expression.";
    return { valid: false, error, regex: null };
  }
}

/**
 * Nested repetition that can backtrack exponentially on a near miss: `(a+)+`, `(\w*)*`, `(a|a)+`, `(.*a){20}`. A static
 * hint, not a proof: it looks for a quantified group whose body is itself quantified or has overlapping branches.
 */
export function backtrackRisk(pattern: string): string | null {
  const src = String(pattern ?? "");
  if (src.length > 5000) return null;
  // Strip escapes and character classes so their brackets and quantifier characters do not count.
  const plain = src.replace(/\\./g, "x").replace(/\[(?:\\.|[^\]\\])*\]/g, "x");
  const stack: { start: number; inner: boolean; alts: string[]; from: number }[] = [];
  for (let i = 0; i < plain.length; i++) {
    const ch = plain[i];
    if (ch === "(") {
      stack.push({ start: i, inner: false, alts: [], from: i + 1 + (plain[i + 1] === "?" ? (plain[i + 2] === "<" && plain[i + 3] !== "=" && plain[i + 3] !== "!" ? plain.indexOf(">", i) - i : 2) : 0) });
    } else if (ch === "|" && stack.length) {
      const top = stack[stack.length - 1];
      top.alts.push(plain.slice(top.from, i));
      top.from = i + 1;
    } else if (/[*+?{]/.test(ch) && stack.length) {
      if (ch !== "?" || /[^(|]/.test(plain[i - 1] ?? "")) stack[stack.length - 1].inner = true;
    } else if (ch === ")" && stack.length) {
      const group = stack.pop()!;
      group.alts.push(plain.slice(group.from, i));
      const next = plain[i + 1] ?? "";
      const quantified = next === "*" || next === "+" || (next === "{" && /^\{\d*,?\d*\}/.test(plain.slice(i + 1)) && !/^\{[01]\}/.test(plain.slice(i + 1)));
      const overlapping = group.alts.length > 1 && new Set(group.alts).size < group.alts.length;
      if (quantified && (group.inner || overlapping)) return plain.slice(group.start, i + 2);
      if (stack.length && (group.inner || quantified)) stack[stack.length - 1].inner = true;
    }
  }
  return null;
}

export interface RegexGroup {
  number: number;
  name?: string;
  value: string;
  start: number;
  end: number;
}
export interface RegexMatch {
  text: string;
  index: number;
  groups: RegexGroup[];
}
export interface RegexMatchResult {
  matches: RegexMatch[];
  /** More matches than `maxMatches`, or the sample was cut to `maxSampleLength`. */
  truncated: boolean;
  /** The run was stopped at the time limit: the matches so far are shown, and the rest is unknown. */
  timedOut: boolean;
  /** Characters of the sample left unsearched because it was longer than `maxSampleLength`. */
  unsearched: number;
  ms: number;
  error: string | null;
}
export interface RegexMatchOptions {
  maxMatches?: number;
  maxSampleLength?: number;
  timeoutMs?: number;
}

const EMPTY: RegexMatchResult = { matches: [], truncated: false, timedOut: false, unsearched: 0, ms: 0, error: null };

/**
 * The matcher. Kept free of outer references so the same text runs inside the worker (see WORKER_SOURCE): it must not
 * call any other function in this module.
 */
export function findRegexMatches(pattern: string, flags: string, sample: string, options: RegexMatchOptions = {}): RegexMatchResult {
  const maxMatches = options.maxMatches ?? 200;
  const maxSample = options.maxSampleLength ?? 20000;
  const timeout = options.timeoutMs ?? 200;
  if (!pattern || !sample || maxMatches <= 0) return { matches: [], truncated: false, timedOut: false, unsearched: 0, ms: 0, error: null };
  const text = sample.length > maxSample ? sample.slice(0, maxSample) : sample;
  const unsearched = sample.length - text.length;
  const base = Array.from(new Set(String(flags).replace(/[^dimsuvy]/g, ""))).join("");
  let re: RegExp;
  try {
    re = new RegExp(pattern, base.replace("d", "") + "gd");
  } catch (err) {
    return { matches: [], truncated: false, timedOut: false, unsearched: 0, ms: 0, error: err instanceof Error ? err.message : String(err) };
  }
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const matches: RegexMatch[] = [];
  let truncated = unsearched > 0;
  let timedOut = false;
  const unicode = base.includes("u") || base.includes("v");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const ind = (m as RegExpExecArray & { indices?: ([number, number] | undefined)[] & { groups?: Record<string, [number, number] | undefined> } }).indices;
    const names: Record<number, string> = {};
    if (ind?.groups) for (const [name, range] of Object.entries(ind.groups)) if (range) for (let g = 1; g < m.length; g++) if (ind[g] && ind[g]![0] === range[0] && ind[g]![1] === range[1] && !(g in names) && m.groups?.[name] === m[g]) { names[g] = name; break; }
    const groups: RegexGroup[] = [];
    for (let g = 1; g < m.length; g++) {
      const r = ind?.[g];
      if (m[g] !== undefined && r) groups.push({ number: g, name: names[g], value: m[g], start: r[0], end: r[1] });
    }
    matches.push({ text: m[0], index: m.index, groups });
    if (matches.length >= maxMatches) {
      truncated = re.exec(text) !== null || truncated;
      break;
    }
    if (m[0] === "") {
      const cp = text.codePointAt(m.index) ?? 0;
      re.lastIndex = m.index + (unicode && cp > 0xffff ? 2 : 1);
      if (re.lastIndex > text.length) break;
    }
    if ((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0 > timeout) {
      timedOut = true;
      break;
    }
  }
  const ms = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
  return { matches, truncated, timedOut, unsearched, ms: Math.round(ms * 10) / 10, error: null };
}

/** Worker body: the matcher above as written here (not via toString), so minifiers cannot break it. Exported so tests can prove both copies agree. */
export const WORKER_SOURCE = `self.onmessage = function (e) { var d = e.data; self.postMessage({ started: true }); self.postMessage(find(d.pattern, d.flags, d.sample, d.options)); };
function find(pattern, flags, sample, options) {
  var maxMatches = options.maxMatches == null ? 200 : options.maxMatches;
  var maxSample = options.maxSampleLength == null ? 20000 : options.maxSampleLength;
  var timeout = options.timeoutMs == null ? 200 : options.timeoutMs;
  if (!pattern || !sample || maxMatches <= 0) return { matches: [], truncated: false, timedOut: false, unsearched: 0, ms: 0, error: null };
  var text = sample.length > maxSample ? sample.slice(0, maxSample) : sample;
  var unsearched = sample.length - text.length;
  var base = Array.from(new Set(String(flags).replace(/[^dimsuvy]/g, ""))).join("");
  var re;
  try { re = new RegExp(pattern, base.replace("d", "") + "gd"); } catch (err) { return { matches: [], truncated: false, timedOut: false, unsearched: 0, ms: 0, error: String(err && err.message || err) }; }
  var t0 = performance.now(), matches = [], truncated = unsearched > 0, timedOut = false, unicode = base.indexOf("u") >= 0 || base.indexOf("v") >= 0, m;
  while ((m = re.exec(text)) !== null) {
    var ind = m.indices, names = {}, groups = [];
    if (ind && ind.groups) Object.keys(ind.groups).forEach(function (name) { var range = ind.groups[name]; if (!range) return; for (var g = 1; g < m.length; g++) if (ind[g] && ind[g][0] === range[0] && ind[g][1] === range[1] && !(g in names) && m.groups && m.groups[name] === m[g]) { names[g] = name; break; } });
    for (var g = 1; g < m.length; g++) if (m[g] !== undefined && ind && ind[g]) groups.push({ number: g, name: names[g], value: m[g], start: ind[g][0], end: ind[g][1] });
    matches.push({ text: m[0], index: m.index, groups: groups });
    if (matches.length >= maxMatches) { truncated = re.exec(text) !== null || truncated; break; }
    if (m[0] === "") { var cp = text.codePointAt(m.index) || 0; re.lastIndex = m.index + (unicode && cp > 0xffff ? 2 : 1); if (re.lastIndex > text.length) break; }
    if (performance.now() - t0 > timeout) { timedOut = true; break; }
  }
  return { matches: matches, truncated: truncated, timedOut: timedOut, unsearched: unsearched, ms: Math.round((performance.now() - t0) * 10) / 10, error: null };
}`;

/** Said instead of running inline when no worker can start and the pattern has nested repetition: one exec could freeze the page. */
export const NO_WORKER_ERROR = "This pattern could hang the page, and no worker is available here to stop it, so it was not run.";

/**
 * Runs the matcher in a worker that is terminated at the time limit, so a pattern that backtracks for ever cannot freeze
 * the page. Without workers (server, tests, a CSP without `worker-src blob:`) it runs inline, where one exec cannot be
 * interrupted, so a pattern with nested repetition is refused there instead.
 */
export function findRegexMatchesAsync(pattern: string, flags: string, sample: string, options: RegexMatchOptions & { signal?: AbortSignal } = {}): Promise<RegexMatchResult> {
  const { signal, ...rest } = options;
  const timeout = rest.timeoutMs ?? 200;
  if (signal?.aborted || !pattern || !sample) return Promise.resolve(EMPTY);
  const inline = () => Promise.resolve(backtrackRisk(pattern) ? { ...EMPTY, error: NO_WORKER_ERROR } : findRegexMatches(pattern, flags, sample, rest));
  if (typeof Worker === "undefined" || typeof Blob === "undefined" || typeof URL.createObjectURL !== "function") return inline();
  const { promise, resolve } = Promise.withResolvers<RegexMatchResult>();
  let url = "";
  let worker: Worker;
  try {
    url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    worker = new Worker(url);
  } catch {
    if (url) URL.revokeObjectURL(url);
    return inline();
  }
  let done = false;
  const finish = (result: RegexMatchResult) => {
    if (done) return;
    done = true;
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
    worker.terminate();
    URL.revokeObjectURL(url);
    resolve(result);
  };
  const onAbort = () => finish(EMPTY);
  signal?.addEventListener("abort", onAbort, { once: true });
  // The worker checks the clock between matches; one exec that never returns is cut here, with a little slack. The limit
  // starts once the worker says it has begun, so a slow worker start on a busy device is not reported as a slow pattern.
  const cut = () => finish({ ...EMPTY, timedOut: true, ms: timeout });
  let timer = window.setTimeout(cut, timeout + 3000);
  worker.onmessage = (e: MessageEvent<RegexMatchResult | { started: true }>) => {
    if ("started" in e.data) {
      window.clearTimeout(timer);
      timer = window.setTimeout(cut, timeout + 150);
    } else finish(e.data);
  };
  worker.onerror = () => finish({ ...EMPTY, error: "The matcher stopped unexpectedly." });
  worker.postMessage({ pattern, flags, sample, options: rest });
  return promise;
}

export interface RegexSegment {
  text: string;
  /** 1-based match number, or 0 for text between matches. */
  match: number;
}

/** Splits the sample into plain and matched runs for highlighting. Empty matches have no run (list them separately). */
export function highlightSegments(sample: string, matches: readonly RegexMatch[]): RegexSegment[] {
  const out: RegexSegment[] = [];
  let at = 0;
  matches.forEach((m, i) => {
    if (m.index > at) out.push({ text: sample.slice(at, m.index), match: 0 });
    if (m.text.length > 0 && m.index >= at) out.push({ text: sample.slice(m.index, m.index + m.text.length), match: i + 1 });
    at = Math.max(at, m.index + m.text.length);
  });
  if (at < sample.length) out.push({ text: sample.slice(at), match: 0 });
  return out;
}
