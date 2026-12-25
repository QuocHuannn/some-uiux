/* The endpoint as plain data: default values, checks, the request that is sent, and the same request as code. No React. */

export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD";

interface ApiFieldBase {
  name: string;
  /** One line under the field. */
  description?: string;
  required?: boolean;
  /** Filled in at first, and again by Start over. */
  default?: unknown;
  /** Shown in the empty field. It is never sent. */
  placeholder?: string;
}

export type ApiField = ApiFieldBase &
  (
    | { type: "string"; /** Several lines. */ multiline?: boolean }
    | { type: "number" | "integer"; min?: number; max?: number }
    | { type: "boolean" }
    | { type: "enum"; options: readonly (string | number)[] }
    | { type: "array"; /** What each entry is. Its `name` labels one entry, such as "tag". */ items: ApiField; max?: number }
    | { type: "object"; fields: readonly ApiField[] }
  );

export interface ApiAuth {
  /** "bearer" sends Authorization: Bearer <token>; "header" sends the token alone in `header`. */
  kind: "bearer" | "header";
  /** For kind "header". Default "X-Api-Key". */
  header?: string;
  /** Label of the field. Default "API token". */
  label?: string;
  description?: string;
  /** The environment variable copied code reads the token from. Default "API_TOKEN". */
  variable?: string;
  /** The request can be sent without a token. */
  optional?: boolean;
}

export interface ApiEndpoint {
  method: ApiMethod;
  /** Such as "https://api.example.com/v1", with no slash at the end. */
  baseUrl: string;
  /** With names in braces: "/parcels/{parcel_id}". */
  path: string;
  title?: string;
  description?: string;
  auth?: ApiAuth;
  pathParams?: readonly ApiField[];
  query?: readonly ApiField[];
  headers?: readonly ApiField[];
  /** Fields of the JSON body. Leave it out when there is none. */
  body?: readonly ApiField[];
}

export type ApiGroup = "path" | "query" | "headers" | "body";
export type ApiValues = Record<ApiGroup, Record<string, unknown>>;

/** What `onSend` gets: a plain HTTP request with the real token in its headers. */
export interface ApiRequest {
  method: ApiMethod;
  url: string;
  headers: Record<string, string>;
  /** JSON text. */
  body?: string;
}

export interface ApiResponse {
  /** HTTP status, such as 201. */
  status: number;
  statusText?: string;
  /** Milliseconds. Measured around `onSend` when left out. */
  ms?: number;
  /** Bytes of the body. Counted from the body when left out. */
  size?: number;
  headers?: Record<string, string>;
  /** Text as it came, or an already parsed value. */
  body?: unknown;
}

const GROUPS: readonly ApiGroup[] = ["path", "query", "headers", "body"];
export const groupFields = (e: ApiEndpoint, g: ApiGroup): readonly ApiField[] => (g === "path" ? e.pathParams : g === "query" ? e.query : g === "headers" ? e.headers : e.body) ?? [];

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** What a field starts with. Undefined means it is not sent. */
export function startValue(field: ApiField): unknown {
  if (field.default !== undefined) return field.default;
  if (field.type !== "object") return undefined;
  const own = startValues(field.fields);
  return Object.keys(own).length || field.required ? own : undefined;
}

export function startValues(fields: readonly ApiField[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = startValue(f);
    if (v !== undefined) out[f.name] = v;
  }
  return out;
}

export const endpointValues = (e: ApiEndpoint): ApiValues => Object.fromEntries(GROUPS.map((g) => [g, startValues(groupFields(e, g))])) as ApiValues;

/** A new entry of a list: something to fill in, not an empty hole in the JSON. */
export function newEntry(field: ApiField): unknown {
  const v = startValue(field);
  if (v !== undefined) return v;
  if (field.type === "object") return {};
  if (field.type === "array") return [];
  if (field.type === "boolean") return false;
  if (field.type === "enum") return field.options[0] ?? "";
  if (field.type === "string") return "";
  return field.min ?? 0;
}

/** Sets one key and keeps the rest, in the schema's order. `undefined` removes it. */
export function setKey(obj: Record<string, unknown>, fields: readonly ApiField[], key: string, value: unknown): Record<string, unknown> {
  const next = { ...obj };
  if (value === undefined) delete next[key];
  else next[key] = value;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (Object.hasOwn(next, f.name)) out[f.name] = next[f.name];
  for (const k of Object.keys(next)) if (!Object.hasOwn(out, k)) out[k] = next[k];
  return out;
}

/** Keys in the JSON that the form has no field for. They are sent all the same. */
export function unknownKeys(value: unknown, fields: readonly ApiField[], at = ""): string[] {
  if (!isObject(value)) return [];
  const out: string[] = [];
  for (const [k, v] of Object.entries(value)) {
    const f = fields.find((x) => x.name === k);
    if (!f) out.push(at + k);
    else if (f.type === "object") out.push(...unknownKeys(v, f.fields, `${at}${k}.`));
    else if (f.type === "array" && f.items.type === "object" && Array.isArray(v)) {
      const inner = f.items.fields;
      v.forEach((entry, i) => out.push(...unknownKeys(entry, inner, `${at}${k}[${i}].`)));
    }
  }
  return out;
}

/* ── Checks ── */

export interface ApiProblem {
  /** "body.address.city", "query.limit", "body.tags.0" */
  at: string;
  text: string;
}

function checkOne(f: ApiField, value: unknown, at: string, out: ApiProblem[]) {
  const say = (text: string) => void out.push({ at, text });
  // Nothing marks an object that is missing: the fields inside it do.
  if (value === undefined && f.type === "object" && f.required) value = {};
  if (value === undefined || value === null || (value === "" && f.type !== "array" && f.type !== "object")) {
    if (f.required) say(value === null ? "Can’t be null" : "Required");
    return;
  }
  switch (f.type) {
    case "string":
      if (typeof value !== "string") say("Has to be text");
      return;
    case "number":
    case "integer":
      if (typeof value !== "number") say("Has to be a number");
      // JSON has no infinity, and a longer whole number would go out as another one.
      else if (!Number.isFinite(value) || (f.type === "integer" && Math.abs(value) > Number.MAX_SAFE_INTEGER)) say("Too large to send exactly");
      else if (f.type === "integer" && !Number.isInteger(value)) say("Has to be a whole number");
      else if (f.min !== undefined && value < f.min) say(`At least ${f.min}`);
      else if (f.max !== undefined && value > f.max) say(`At most ${f.max}`);
      return;
    case "boolean":
      if (typeof value !== "boolean") say("Has to be true or false");
      return;
    case "enum":
      if (!f.options.includes(value as string)) say(`One of ${f.options.join(", ")}`);
      return;
    case "array":
      if (!Array.isArray(value)) return say("Has to be a list");
      if (f.required && !value.length) say("Add at least one");
      if (f.max !== undefined && value.length > f.max) say(`At most ${f.max}`);
      value.forEach((v, i) => checkOne({ ...f.items, required: true }, v, `${at}.${i}`, out));
      return;
    case "object":
      if (!isObject(value)) return say("Has to be an object");
      for (const c of f.fields) checkOne(c, value[c.name], `${at}.${c.name}`, out);
  }
}

/** Everything that is missing or of the wrong kind, in the order of the form. */
export function checkValues(e: ApiEndpoint, values: ApiValues): ApiProblem[] {
  const out: ApiProblem[] = [];
  for (const g of GROUPS)
    for (const f of groupFields(e, g)) {
      // A name in the path has to have a value, or there is no such address.
      checkOne(g === "path" ? { ...f, required: true } : f, values[g][f.name], `${g}.${f.name}`, out);
    }
  return out;
}

/* ── The request ── */

const text = (v: unknown) => (typeof v === "string" ? v : typeof v === "object" ? JSON.stringify(v) : String(v));
const given = (v: unknown) => v !== undefined && v !== null && v !== "";

/** The path with its values in. A name without one stays in braces. */
export const fillPath = (path: string, values: Record<string, unknown>) => path.replace(/\{([^}]+)\}/g, (all, name: string) => (given(values[name]) ? encodeURIComponent(text(values[name])) : all));

/** "?a=1&tag=x&tag=y&filter[city]=Porto", or nothing. Lists repeat their name. */
export function queryString(values: Record<string, unknown>): string {
  const out: string[] = [];
  const put = (name: string, v: unknown) => {
    if (!given(v)) return;
    if (Array.isArray(v)) v.forEach((x) => put(name, x));
    else if (isObject(v)) for (const [k, x] of Object.entries(v)) put(`${name}[${k}]`, x);
    else out.push(`${encodeURIComponent(name).replace(/%5B/g, "[").replace(/%5D/g, "]")}=${encodeURIComponent(text(v))}`);
  };
  for (const [k, v] of Object.entries(values)) put(k, v);
  return out.length ? `?${out.join("&")}` : "";
}

export const requestUrl = (e: ApiEndpoint, values: ApiValues) => `${e.baseUrl.replace(/\/+$/, "")}${fillPath(e.path, values.path)}${queryString(values.query)}`;

export interface CodeHeader {
  name: string;
  /** What to send. For a secret this is the part before the token ("Bearer "). */
  value: string;
  /** The name of the environment variable the token is read from. */
  variable?: string;
}

/** What a language gets to write: the token is a variable name, or already inside `value` when the reader asked for that. */
export interface CodeRequest {
  method: ApiMethod;
  url: string;
  headers: CodeHeader[];
  /** The parsed body, or undefined. */
  body?: unknown;
}

const authHeader = (auth: ApiAuth) => (auth.kind === "bearer" ? { name: "Authorization", prefix: "Bearer " } : { name: auth.header ?? "X-Api-Key", prefix: "" });

/** The request without its token: what the code samples show. `token` puts the real one in. */
export function codeRequest(e: ApiEndpoint, values: ApiValues, token?: string): CodeRequest {
  const headers: CodeHeader[] = [];
  if (e.auth && (!e.auth.optional || token)) {
    const { name, prefix } = authHeader(e.auth);
    headers.push(token ? { name, value: prefix + token } : { name, value: prefix, variable: e.auth.variable ?? "API_TOKEN" });
  }
  if (e.body) headers.push({ name: "Content-Type", value: "application/json" });
  for (const [k, v] of Object.entries(values.headers)) if (given(v)) headers.push({ name: k, value: text(v).replace(/[\r\n]+/g, " ") });
  return { method: e.method, url: requestUrl(e, values), headers, body: e.body ? values.body : undefined };
}

/** The request to send, with the token in it. */
export function buildRequest(e: ApiEndpoint, values: ApiValues, token: string): ApiRequest {
  const { headers, ...rest } = codeRequest(e, values, token);
  return { method: rest.method, url: rest.url, headers: Object.fromEntries(headers.filter((h) => !h.variable).map((h) => [h.name, h.value])), ...(rest.body === undefined ? {} : { body: JSON.stringify(rest.body) }) };
}

/* ── Code ── */

export interface ApiLanguage {
  id: string;
  label: string;
  /** Colours: a language Code Block knows, or anything for plain text. */
  highlight?: string;
  write: (request: CodeRequest) => string;
}

const js = (v: unknown) => JSON.stringify(v);
const indent = (code: string, by: string) => code.replace(/\n/g, `\n${by}`);
/** For a POSIX shell: nothing inside single quotes means anything. */
const sh = (v: string) => `'${v.replace(/'/g, "'\\''")}'`;
/** Inside double quotes, where a $VARIABLE has to keep working. */
const shDouble = (v: string) => v.replace(/[\\"$`]/g, "\\$&");

function python(v: unknown, at = ""): string {
  if (v === null || v === undefined) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (Array.isArray(v)) return v.length ? `[\n${v.map((x) => `${at}    ${python(x, `${at}    `)},`).join("\n")}\n${at}]` : "[]";
  if (isObject(v)) {
    const keys = Object.keys(v);
    return keys.length ? `{\n${keys.map((k) => `${at}    ${js(k)}: ${python(v[k], `${at}    `)},`).join("\n")}\n${at}}` : "{}";
  }
  return js(v);
}

export const curl: ApiLanguage = {
  id: "curl",
  label: "cURL",
  highlight: "bash",
  write: (r) => {
    // curl reads [ ] and { } in an address as patterns unless it is told not to.
    const lines = [`curl ${/[[\]{}]/.test(r.url) ? "--globoff " : ""}${r.method === "HEAD" ? "--head" : `-X ${r.method}`} ${sh(r.url)}`];
    for (const h of r.headers) lines.push(h.variable ? `-H "${shDouble(`${h.name}: ${h.value}`)}$${h.variable}"` : `-H ${sh(`${h.name}: ${h.value}`)}`);
    if (r.body !== undefined) lines.push(`-d ${sh(JSON.stringify(r.body, null, 2))}`);
    return lines.join(" \\\n  ");
  },
};

export const javascript: ApiLanguage = {
  id: "javascript",
  label: "JavaScript",
  highlight: "js",
  write: (r) => {
    const out = [`const response = await fetch(${js(r.url)}, {`, `  method: ${js(r.method)},`];
    if (r.headers.length) out.push("  headers: {", ...r.headers.map((h) => `    ${js(h.name)}: ${h.variable ? (h.value ? `\`${h.value}\${process.env.${h.variable}}\`` : `process.env.${h.variable}`) : js(h.value)},`), "  },");
    if (r.body !== undefined) out.push(`  body: JSON.stringify(${indent(JSON.stringify(r.body, null, 2), "  ")}),`);
    out.push("});", "", r.method === "HEAD" ? "console.log(response.status);" : "console.log(response.status, await response.text());");
    return out.join("\n");
  },
};

export const pythonRequests: ApiLanguage = {
  id: "python",
  label: "Python",
  highlight: "python",
  write: (r) => {
    const secret = r.headers.some((h) => h.variable);
    const out = [...(secret ? ["import os"] : []), "import requests", "", "response = requests.request(", `    ${js(r.method)},`, `    ${js(r.url)},`];
    if (r.headers.length) out.push("    headers={", ...r.headers.map((h) => `        ${js(h.name)}: ${h.variable ? `${h.value ? `${js(h.value)} + ` : ""}os.environ[${js(h.variable)}]` : js(h.value)},`), "    },");
    if (r.body !== undefined) out.push(`    json=${python(r.body, "    ")},`);
    out.push(")", "", "print(response.status_code, response.text)");
    return out.join("\n");
  },
};

export const go: ApiLanguage = {
  id: "go",
  label: "Go",
  highlight: "js",
  write: (r) => {
    const secret = r.headers.some((h) => h.variable);
    const json = r.body === undefined ? "" : JSON.stringify(r.body, null, 2);
    const imports = ["fmt", "io", "net/http", ...(secret ? ["os"] : []), ...(json ? ["strings"] : [])];
    const out = ["package main", "", "import (", ...imports.map((i) => `\t"${i}"`), ")", "", "func main() {"];
    // A raw string keeps the JSON readable; one that has a backtick in it cannot be raw.
    if (json) out.push(`\tbody := strings.NewReader(${json.includes("`") ? js(json) : `\`${json}\``})`);
    out.push(`\treq, err := http.NewRequest(${js(r.method)}, ${js(r.url)}, ${json ? "body" : "nil"})`, "\tif err != nil {", "\t\tpanic(err)", "\t}");
    for (const h of r.headers) out.push(`\treq.Header.Set(${js(h.name)}, ${h.variable ? `${h.value ? `${js(h.value)}+` : ""}os.Getenv(${js(h.variable)})` : js(h.value)})`);
    out.push("", "\tres, err := http.DefaultClient.Do(req)", "\tif err != nil {", "\t\tpanic(err)", "\t}", "\tdefer res.Body.Close()", "\ttext, _ := io.ReadAll(res.Body)", "\tfmt.Println(res.StatusCode, string(text))", "}");
    return out.join("\n");
  },
};

export const API_LANGUAGES: readonly ApiLanguage[] = [curl, javascript, pythonRequests, go];

/* ── The answer ── */

const STATUS: Record<number, string> = {
  200: "OK", 201: "Created", 202: "Accepted", 204: "No Content", 206: "Partial Content", 301: "Moved Permanently", 302: "Found", 304: "Not Modified", 307: "Temporary Redirect", 308: "Permanent Redirect",
  400: "Bad Request", 401: "Unauthorized", 402: "Payment Required", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 409: "Conflict", 410: "Gone", 413: "Content Too Large", 415: "Unsupported Media Type", 422: "Unprocessable Content", 429: "Too Many Requests",
  500: "Internal Server Error", 501: "Not Implemented", 502: "Bad Gateway", 503: "Service Unavailable", 504: "Gateway Timeout",
};
export const statusName = (status: number, given?: string) => given || STATUS[status] || "";

export type ReadBody = { kind: "none" } | { kind: "json"; value: unknown } | { kind: "text"; text: string };

/** The body as JSON when it is JSON, whatever its headers claim. */
export function readBody(body: unknown): ReadBody {
  if (body === undefined || body === "") return { kind: "none" };
  if (typeof body !== "string") return { kind: "json", value: body };
  const t = body.trim();
  if (/^[[{"]|^(true|false|null|-?\d)/.test(t))
    try {
      return { kind: "json", value: JSON.parse(t) };
    } catch {
      /* Text that only looks like JSON. */
    }
  return { kind: "text", text: body };
}

export const bytesOf = (body: unknown) => (body === undefined ? 0 : new TextEncoder().encode(typeof body === "string" ? body : JSON.stringify(body)).length);
export const sizeText = (bytes: number) => (bytes < 1000 ? `${bytes} B` : bytes < 1_000_000 ? `${(bytes / 1000).toFixed(1)} kB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
export const timeText = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`);
