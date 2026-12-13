/** Parser and validator for the Gen UI frame. A spec is data: nothing here evaluates anything. */

export interface ParseResult {
  /** What has arrived, as far as it parses. undefined before the first value starts. */
  value: unknown;
  /** The document is whole and valid. */
  complete: boolean;
  error?: string;
}

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const NONE = Symbol("none");
const MAX_DEPTH = 64;
const ESC: Record<string, string> = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };

class Bad extends Error {}

/**
 * Parse any prefix of a JSON document. A string, number, array or object that is still arriving is
 * returned as far as it goes; a key without its value, or a half-written literal, is left out.
 */
export function parsePartial(text: string): ParseResult {
  const n = text.length;
  let i = 0;
  let eof = false;
  let root: unknown;
  const ws = () => {
    while (i < n && /\s/.test(text[i])) i++;
  };
  const fail = (m: string): never => {
    throw new Bad(m);
  };

  function str(): string {
    i++; // opening quote
    let out = "";
    while (true) {
      if (i >= n) {
        eof = true;
        return out;
      }
      const c = text[i];
      if (c === '"') {
        i++;
        return out;
      }
      if (c === "\\") {
        if (i + 1 >= n) {
          eof = true;
          i = n;
          return out;
        }
        const e = text[i + 1];
        if (e === "u") {
          const hex = text.slice(i + 2, i + 6);
          if (hex.length < 4) {
            if (!/^[0-9a-fA-F]*$/.test(hex)) fail("bad escape");
            eof = true;
            i = n;
            return out;
          }
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail("bad escape");
          out += String.fromCharCode(parseInt(hex, 16));
          i += 6;
        } else if (e in ESC) {
          out += ESC[e];
          i += 2;
        } else fail("bad escape");
      } else {
        out += c;
        i++;
      }
    }
  }

  function value(depth: number): unknown {
    ws();
    if (i >= n) {
      eof = true;
      return NONE;
    }
    const c = text[i];
    if (c === "{") return obj(depth + 1);
    if (c === "[") return arr(depth + 1);
    if (c === '"') return str();
    if (c === "-" || (c >= "0" && c <= "9")) {
      const m = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i));
      if (!m) {
        if (text.slice(i) === "-") {
          i = n;
          eof = true;
          return NONE;
        }
        return fail("bad number");
      }
      i += m[0].length;
      if (i >= n && /[.eE+-]$/.test(text.slice(i - 1, i))) return NONE;
      return Number(m[0]);
    }
    const word = /^[a-z]+/.exec(text.slice(i))?.[0] ?? "";
    if (!word) return fail(`unexpected "${c}"`);
    for (const [lit, v] of [["true", true], ["false", false], ["null", null]] as const) {
      if (word === lit) {
        i += word.length;
        return v;
      }
      if (i + word.length >= n && lit.startsWith(word)) {
        i = n;
        eof = true;
        return NONE;
      }
    }
    return fail(`unexpected "${word}"`);
  }

  function obj(depth: number): unknown {
    if (depth > MAX_DEPTH) fail("too deeply nested");
    i++;
    const o: Record<string, unknown> = {};
    if (root === undefined) root = o;
    let needComma = false;
    while (true) {
      ws();
      if (i >= n) {
        eof = true;
        return o;
      }
      const c = text[i];
      if (c === "}") {
        i++;
        return o;
      }
      if (needComma) {
        if (c !== ",") fail('expected "," or "}"');
        i++;
        needComma = false;
        continue;
      }
      if (c !== '"') fail("expected a key");
      const k = str();
      if (eof) return o;
      ws();
      if (i >= n) {
        eof = true;
        return o;
      }
      if (text[i] !== ":") fail('expected ":"');
      i++;
      const v = value(depth);
      if (v === NONE) return o;
      if (!UNSAFE_KEYS.has(k)) o[k] = v;
      if (eof) return o;
      needComma = true;
    }
  }

  function arr(depth: number): unknown {
    if (depth > MAX_DEPTH) fail("too deeply nested");
    i++;
    const a: unknown[] = [];
    if (root === undefined) root = a;
    let needComma = false;
    while (true) {
      ws();
      if (i >= n) {
        eof = true;
        return a;
      }
      const c = text[i];
      if (c === "]") {
        i++;
        return a;
      }
      if (needComma) {
        if (c !== ",") fail('expected "," or "]"');
        i++;
        needComma = false;
        continue;
      }
      const v = value(depth);
      if (v === NONE) return a;
      a.push(v);
      if (eof) return a;
      needComma = true;
    }
  }

  try {
    const v = value(0);
    if (v === NONE) return { value: root, complete: false };
    if (eof) return { value: v, complete: false };
    ws();
    if (i < n) return { value: v, complete: false, error: `unexpected "${text[i]}" after the document` };
    return { value: v, complete: true };
  } catch (e) {
    if (e instanceof Bad) return { value: root, complete: false, error: e.message };
    throw e;
  }
}

/* ---- validation ---- */

export interface SpecNode {
  type: string;
  id: string;
  /** Position from the root, e.g. "0.2" (root, third child). */
  path: string;
  props: Record<string, unknown>;
  children: SpecNode[];
  /** The type is not registered: it draws its name and none of its props. */
  unknown?: boolean;
}

export interface SpecIssue {
  path: string;
  message: string;
}

export type CheckResult = { ok: true; value: unknown } | { ok: false; message: string };
export type Check = (v: unknown) => CheckResult;

export interface NodeSpec {
  props: Record<string, Check>;
  /** May hold children. */
  container?: boolean;
}

export const LIMITS = { nodes: 200, depth: 8, rows: 200, text: 2000 } as const;

const ok = (value: unknown): CheckResult => ({ ok: true, value });
const no = (message: string): CheckResult => ({ ok: false, message });

const isPlain = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Is `v` plain JSON (no cycles to worry about: it came from the parser or JSON). */
function plain(v: unknown, depth = 0): boolean {
  if (depth > 12) return false;
  if (v === null || typeof v === "string" || typeof v === "boolean") return true;
  if (typeof v === "number") return Number.isFinite(v);
  if (Array.isArray(v)) return v.every((x) => plain(x, depth + 1));
  if (isPlain(v)) return Object.keys(v).every((k) => !UNSAFE_KEYS.has(k) && plain(v[k], depth + 1));
  return false;
}

function clean(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(clean);
  if (isPlain(v)) {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(v)) if (!UNSAFE_KEYS.has(k)) o[k] = clean(v[k]);
    return o;
  }
  return v;
}

/** Small checks to build a spec for your own type. */
export const t = {
  string: (max: number = LIMITS.text): Check => (v) => (typeof v === "string" ? ok(v.slice(0, max)) : no("expected text")),
  number: (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? ok(v) : no("expected a number")),
  boolean: (v: unknown) => (typeof v === "boolean" ? ok(v) : no("expected true or false")),
  stringOrNumber: (v: unknown) => (typeof v === "string" ? ok(v.slice(0, 200)) : typeof v === "number" && Number.isFinite(v) ? ok(v) : no("expected text or a number")),
  oneOf: (...options: string[]): Check => (v) => (typeof v === "string" && options.includes(v) ? ok(v) : no(`expected ${options.join(", ")}`)),
  /** Any plain JSON value. */
  json: (v: unknown) => (plain(v) ? ok(clean(v)) : no("expected plain JSON")),
  /** An array of plain records, capped at 200. */
  records: (v: unknown) => (Array.isArray(v) && v.every((r) => isPlain(r) && plain(r)) ? ok(clean(v.slice(0, LIMITS.rows))) : no("expected a list of objects")),
  /** A list of strings or { value, label } options. */
  options: (v: unknown) => {
    if (!Array.isArray(v)) return no("expected a list of options");
    const out: ({ value: string; label: string })[] = [];
    for (const o of v.slice(0, 100)) {
      if (typeof o === "string") out.push({ value: o, label: o });
      else if (isPlain(o) && typeof o.value === "string") out.push({ value: o.value, label: typeof o.label === "string" ? o.label : o.value });
      else return no("expected strings or { value, label }");
    }
    return ok(out);
  },
};

const columns: Check = (v) => {
  if (!Array.isArray(v)) return no("expected a list of columns");
  const out: { key: string; label: string; align?: string }[] = [];
  for (const c of v.slice(0, 50)) {
    if (!isPlain(c) || typeof c.key !== "string") return no("a column needs a key");
    out.push({ key: c.key, label: typeof c.label === "string" ? c.label : c.key, align: c.align === "end" || c.align === "center" ? c.align : undefined });
  }
  return ok(out);
};

const series: Check = (v) => {
  if (!Array.isArray(v)) return no("expected a list of series");
  const out: { key: string; label: string }[] = [];
  for (const s of v.slice(0, 8)) {
    if (!isPlain(s) || typeof s.key !== "string") return no("a series needs a key");
    out.push({ key: s.key, label: typeof s.label === "string" ? s.label : s.key });
  }
  return ok(out);
};

const payload: Check = (v) => (isPlain(v) && plain(v) ? ok(clean(v)) : no("expected an object"));
const str = t.string();

/** The vocabulary: unknown props are dropped, bad values are dropped, and each drop is an issue. */
export const DEFAULT_SPECS: Record<string, NodeSpec> = {
  stack: { container: true, props: { direction: t.oneOf("row", "column"), gap: t.oneOf("sm", "md", "lg") } },
  card: { container: true, props: { title: str, description: str } },
  text: { props: { text: str, tone: t.oneOf("heading", "body", "muted") } },
  badge: { props: { label: t.string(80), tone: t.oneOf("neutral", "success", "warning", "danger", "info") } },
  stat: { props: { label: t.string(120), value: t.stringOrNumber, delta: t.string(120), trend: t.oneOf("up", "down", "flat") } },
  table: { props: { columns, rows: t.records, label: t.string(120) } },
  chart: { props: { kind: t.oneOf("bar", "line", "area"), label: t.string(160), x: t.string(80), series, data: t.records, height: t.number } },
  input: { props: { name: t.string(80), label: t.string(120), placeholder: t.string(200), value: t.string(500), kind: t.oneOf("text", "email", "number") } },
  textarea: { props: { name: t.string(80), label: t.string(120), placeholder: t.string(200), value: t.string(2000) } },
  select: { props: { name: t.string(80), label: t.string(120), options: t.options, value: t.string(200), placeholder: t.string(120) } },
  switch: { props: { name: t.string(80), label: t.string(120), checked: t.boolean } },
  button: { props: { label: t.string(80), action: t.string(80), variant: t.oneOf("primary", "secondary", "destructive"), payload } },
  divider: { props: {} },
};

export interface ValidateOptions {
  /** The document is whole: a node without a type is an issue, not just "not yet". */
  complete?: boolean;
  /** Specs by type. Default DEFAULT_SPECS. A type given with `null` is registered with no checks (every plain prop passes). */
  specs?: Record<string, NodeSpec | null>;
}

export interface ValidateResult {
  tree: SpecNode | null;
  issues: SpecIssue[];
  /** Nodes with a type, including ones that could not be drawn. */
  count: number;
}

/** Check a parsed spec against the specs; build the tree that gets drawn. */
export function validateSpec(value: unknown, { complete = true, specs = DEFAULT_SPECS }: ValidateOptions = {}): ValidateResult {
  const issues: SpecIssue[] = [];
  let count = 0;
  const issue = (path: string, message: string) => issues.push({ path, message });

  function node(v: unknown, path: string, depth: number): SpecNode | null {
    if (!isPlain(v)) {
      if (complete || v !== undefined) issue(path, "a node must be an object");
      return null;
    }
    const type = v.type;
    if (typeof type !== "string" || !type) {
      if (complete) issue(path, type === undefined ? "a node needs a type" : "type must be text");
      return null;
    }
    if (count >= LIMITS.nodes) {
      if (count === LIMITS.nodes) issue(path, `more than ${LIMITS.nodes} nodes: the rest is dropped`);
      count++;
      return null;
    }
    count++;
    const known = Object.prototype.hasOwnProperty.call(specs, type) ? specs[type] : undefined;
    const registered = Object.prototype.hasOwnProperty.call(specs, type);
    const out: SpecNode = { type, id: typeof v.id === "string" ? v.id.slice(0, 80) : path, path, props: {}, children: [] };
    if (!registered) {
      out.unknown = true;
      issue(path, `"${type}" is not a type this frame draws`);
    } else {
      for (const k of Object.keys(v)) {
        if (k === "type" || k === "id" || k === "children" || UNSAFE_KEYS.has(k)) continue;
        if (known === null) {
          if (plain(v[k])) out.props[k] = clean(v[k]);
          else issue(`${path}.${k}`, `"${k}" is not plain JSON`);
          continue;
        }
        const check = known?.props[k];
        if (!check) {
          issue(`${path}.${k}`, `"${k}" is not a prop of ${type}`);
          continue;
        }
        const r = check(v[k]);
        if (r.ok) out.props[k] = r.value;
        else issue(`${path}.${k}`, r.message);
      }
    }
    if (v.children !== undefined) {
      if (!Array.isArray(v.children)) {
        issue(`${path}.children`, "children must be a list");
      } else if (registered && known !== null && !known?.container) {
        issue(`${path}.children`, `${type} does not take children`);
      } else if (depth + 1 >= LIMITS.depth) {
        if (v.children.length) issue(`${path}.children`, `deeper than ${LIMITS.depth} levels: dropped`);
      } else {
        v.children.forEach((c, idx) => {
          const child = node(c, `${path}.${idx}`, depth + 1);
          if (child) out.children.push(child);
        });
      }
    }
    return out;
  }

  const tree = value === undefined ? null : node(value, "0", 0);
  return { tree, issues, count: Math.min(count, LIMITS.nodes + 1) > LIMITS.nodes ? LIMITS.nodes : count };
}
