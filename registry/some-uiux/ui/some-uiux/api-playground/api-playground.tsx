"use client";
/** @registry name="api-playground" type="ui" title="API Playground" description="Try an endpoint inside its docs: fields built from a small typed schema, a body as form or JSON kept in step, a masked token, the request as code in several languages while you type, and the answer with its status, time, size, headers and JSON tree." */

/**
 * ApiPlayground: one endpoint, ready to try. The schema draws the fields; what is typed goes into the request, into the
 * code and, when Send is pressed, to `onSend`, which does the real call (usually through your own server). The body can be
 * filled in as a form or written as JSON: both edit the same value. The token stays in this component: the code reads it
 * from an environment variable unless the reader asks for the real one.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useAbortable } from "@/lib/some-uiux/use-abortable";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { fieldClass, Input } from "@/components/ui/some-uiux/input";
import { JsonInspector } from "@/components/ui/some-uiux/json-inspector/json-inspector";
import { parseJson } from "@/components/ui/some-uiux/json-inspector/json-inspector-utils";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import {
  API_LANGUAGES,
  buildRequest,
  bytesOf,
  checkValues,
  codeRequest,
  endpointValues,
  fillPath,
  groupFields,
  isObject,
  newEntry,
  queryString,
  readBody,
  setKey,
  sizeText,
  statusName,
  timeText,
  unknownKeys,
  type ApiEndpoint,
  type ApiField,
  type ApiGroup,
  type ApiLanguage,
  type ApiMethod,
  type ApiRequest,
  type ApiResponse,
  type ApiValues,
} from "./api-playground-utils";

export * from "./api-playground-utils";

export interface ApiPlaygroundProps {
  /** The endpoint to try. Leave it out while it loads. */
  endpoint?: ApiEndpoint;
  /**
   * Does the call. Resolve with the answer whatever its status is; reject when there was none (no network, blocked by the
   * browser). `signal` is aborted by Cancel and when the playground goes away. Without it there is no Send button.
   */
  onSend?: (request: ApiRequest, signal: AbortSignal) => Promise<ApiResponse>;
  /** The languages of the code, in order. Default cURL, JavaScript, Python and Go. */
  languages?: readonly ApiLanguage[];
  /** The token, when your page already has one (a test key of the person who is signed in). */
  token?: string;
  defaultToken?: string;
  onTokenChange?: (token: string) => void;
  /** Height of the code and of the answer before they scroll, in px. Default 320. */
  height?: number;
  className?: string;
}

type Answer = { ms: number; sent: string } & ({ kind: "done"; response: ApiResponse } | { kind: "failed"; message: string } | { kind: "cancelled" });

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PlusGlyph = () => (
  <svg {...S}>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Cross = () => (
  <svg {...S}>
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);

const METHOD: Record<ApiMethod, string> = {
  GET: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  HEAD: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  POST: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  PUT: "bg-amber-500/14 text-amber-800 dark:text-amber-300",
  PATCH: "bg-amber-500/14 text-amber-800 dark:text-amber-300",
  DELETE: "bg-red-500/12 text-red-700 dark:text-red-300",
};
const statusTone = (s: number) => (s < 300 ? METHOD.POST : s < 400 ? METHOD.GET : s < 500 ? METHOD.PUT : METHOD.DELETE);

const TYPE: Record<ApiField["type"], string> = { string: "string", number: "number", integer: "integer", boolean: "boolean", enum: "one of", array: "list", object: "object" };
const typeText = (f: ApiField): string => (f.type === "enum" ? `one of ${f.options.length}` : f.type === "array" ? `list of ${f.items.type === "enum" ? "options" : `${TYPE[f.items.type]}s`}` : TYPE[f.type]);

const NONE = "";
const GROUP_TITLE: Record<ApiGroup, string> = { path: "Path", query: "Query", headers: "Headers", body: "Body" };
const NO_VALUES: ApiValues = { path: {}, query: {}, headers: {}, body: {} };

export function ApiPlayground({ endpoint, onSend, languages = API_LANGUAGES, token: tokenProp, defaultToken = "", onTokenChange, height = 320, className }: ApiPlaygroundProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);

  /* ── What is filled in ── */
  const shape = useMemo(() => (endpoint ? JSON.stringify([endpoint.method, endpoint.baseUrl, endpoint.path]) : ""), [endpoint]);
  const start = useMemo(() => (endpoint ? endpointValues(endpoint) : NO_VALUES), [endpoint]);
  const startKey = useMemo(() => JSON.stringify(start), [start]);
  const [values, setValues] = useState(start);
  const [touched, setTouched] = useState<ReadonlySet<ApiGroup>>(new Set());
  /** The JSON as it is being typed; null when it is simply the body. */
  const [draft, setDraft] = useState<string | null>(null);
  const [asJson, setAsJson] = useState(false);
  const [tried, setTried] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [sending, setSending] = useState(false);
  const { next, cancel } = useAbortable();
  // An endpoint that arrives late, or another one: its own values. Parts somebody has typed in stay when it is still the same address.
  const [seen, setSeen] = useState({ shape, startKey });
  if (seen.shape !== shape || seen.startKey !== startKey) {
    const same = seen.shape === shape;
    setSeen({ shape, startKey });
    setValues((v) => (same ? (Object.fromEntries((Object.keys(start) as ApiGroup[]).map((g) => [g, touched.has(g) ? v[g] : start[g]])) as ApiValues) : start));
    if (!same) {
      setTouched(new Set());
      setDraft(null);
      setTried(false);
      setAnswer(null);
      setSending(false);
    }
  }
  const lastShape = useRef(shape);
  useEffect(() => {
    if (lastShape.current === shape) return;
    lastShape.current = shape;
    cancel();
  }, [shape, cancel]);

  const [ownToken, setOwnToken] = useState(defaultToken);
  const token = tokenProp ?? ownToken;
  const [shareToken, setShareToken] = useState(false);
  const setToken = (t: string) => {
    if (tokenProp === undefined) setOwnToken(t);
    if (!t) setShareToken(false);
    onTokenChange?.(t);
  };

  const put = (group: ApiGroup, value: Record<string, unknown>) => {
    setValues((v) => ({ ...v, [group]: value }));
    setTouched((t) => (t.has(group) ? t : new Set(t).add(group)));
  };
  const parsed = useMemo(() => (draft === null ? null : parseJson(draft)), [draft]);
  const jsonProblem = !parsed ? null : !parsed.ok ? `Line ${parsed.error.line}, column ${parsed.error.column}: ${parsed.error.message}` : isObject(parsed.value) ? null : "The body has to be an object: { … }";
  const typeJson = (text: string) => {
    setDraft(text);
    const p = parseJson(text);
    if (p.ok && isObject(p.value)) put("body", p.value);
  };

  const problems = useMemo(() => (endpoint ? checkValues(endpoint, values) : []), [endpoint, values]);
  const needsToken = !!endpoint?.auth && !endpoint.auth.optional && !token.trim();
  const shown = tried ? problems : [];

  /* ── Code ── */
  const [language, setLanguage] = useState(languages[0]?.id ?? "");
  const lang = languages.find((l) => l.id === language) ?? languages[0];
  const code = useMemo(() => (endpoint && lang ? lang.write(codeRequest(endpoint, values, shareToken ? token.trim() : undefined)) : ""), [endpoint, lang, values, shareToken, token]);

  /* ── Send ── */
  const [began, setBegan] = useState(0);
  const key = JSON.stringify([shape, values, token]);
  /** Lands with the next render: the field may only just come back. */
  const wanted = useRef<string | null>(null);
  const [, wake] = useState(0);
  const focus = (at: string) => {
    wanted.current = at;
    wake((n) => n + 1);
  };
  useLayoutEffect(() => {
    if (!wanted.current) return;
    document.getElementById(`${uid}-${wanted.current}`)?.focus();
    wanted.current = null;
  });
  const send = async () => {
    if (!endpoint || !onSend || sending) return;
    setTried(true);
    if (needsToken) return focus("token");
    if (jsonProblem) {
      setAsJson(true);
      return focus("json");
    }
    const first = problems[0];
    if (first) return focus(asJson && first.at.startsWith("body.") ? "json" : first.at);
    const signal = next();
    const t0 = performance.now();
    setBegan(t0);
    setSending(true);
    const settle = (a: Answer) => {
      setSending(false);
      setAnswer(a);
    };
    const cancelled = () => settle({ kind: "cancelled", ms: performance.now() - t0, sent: key });
    // Cancel answers at once, also when `onSend` does not listen to the signal.
    let over = false;
    stop.current = () => {
      over = true;
      cancel();
      cancelled();
    };
    try {
      const response = await onSend(buildRequest(endpoint, values, token.trim()), signal);
      if (!over && !signal.aborted) settle({ kind: "done", response, ms: response.ms ?? performance.now() - t0, sent: key });
    } catch (e) {
      if (!over && !signal.aborted) settle({ kind: "failed", message: e instanceof Error && e.message ? e.message : "No answer came back.", ms: performance.now() - t0, sent: key });
    }
  };
  const stop = useRef<() => void>(() => {});
  // The button that was pressed turns into the other one: focus stays on it.
  const action = useRef<HTMLButtonElement>(null);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      // Held down, it would send again as soon as the first answer is in.
      if (!e.repeat) void send();
    }
  };
  const changed = touched.size > 0;
  const startOver = () => {
    setValues(start);
    setTouched(new Set());
    setDraft(null);
    setTried(false);
    root.current?.focus();
  };

  if (!endpoint)
    return (
      <section aria-label="API playground" aria-busy="true" className={cn("@container w-full overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
        <div className="flex items-center gap-3 border-b p-4">
          <span className="h-6 w-14 rounded-[7px] bg-muted" />
          <span className="h-4 w-2/5 rounded bg-muted" />
          <span className="sr-only">Loading the endpoint</span>
        </div>
        <div className="grid gap-4 p-4">
          {[62, 48, 55].map((w) => (
            <span key={w} className="h-8 rounded-[9px] bg-muted/70" style={{ width: `${w}%` }} />
          ))}
        </div>
      </section>
    );

  const problem = new Map(shown.map((p) => [p.at, p.text]));
  const outside = endpoint.body ? unknownKeys(values.body, endpoint.body) : [];
  const jsonText = draft ?? JSON.stringify(values.body, null, 2);
  const bodyProblems = shown.filter((p) => p.at.startsWith("body."));
  const nothing = !endpoint.auth && (["path", "query", "headers", "body"] as const).every((g) => !groupFields(endpoint, g).length);
  const fields = (g: ApiGroup) => (
    <div className="grid gap-4">
      {groupFields(endpoint, g).map((f) => (
        <Field key={f.name} uid={uid} at={`${g}.${f.name}`} field={g === "path" ? { ...f, required: true } : f} value={values[g][f.name]} problem={problem} onChange={(v) => put(g, setKey(values[g], groupFields(endpoint, g), f.name, v))} />
      ))}
    </div>
  );

  return (
    <section ref={root} tabIndex={-1} data-slot="api-playground" aria-label={endpoint.title ?? `${endpoint.method} ${endpoint.path}`} onKeyDown={onKey} className={cn("@container w-full min-w-0 overflow-clip rounded-2xl border bg-card text-card-foreground shadow-xs outline-none", className)}>
      <header className="flex flex-col gap-3 border-b p-4 @xl:flex-row @xl:items-center @xl:px-5">
        <div className="min-w-0 flex-1">
          {endpoint.title && <h3 className="text-[15px] leading-snug font-semibold tracking-[-0.01em]">{endpoint.title}</h3>}
          {endpoint.description && <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{endpoint.description}</p>}
          <div className={cn("flex min-w-0 items-start gap-2", (endpoint.title || endpoint.description) && "mt-2.5")}>
            <span className={cn("flex-none rounded-[6px] px-1.5 py-0.5 font-mono text-[11.5px] leading-4 font-semibold", METHOD[endpoint.method])}>{endpoint.method}</span>
            <p dir="ltr" className="min-w-0 font-mono text-[12.5px] leading-5 break-all" data-slot="api-url">
              <span className="text-muted-foreground">{endpoint.baseUrl}</span>
              {fillPath(endpoint.path, values.path)
                .split(/(\{[^}]+\})/)
                .map((part, i) => (part.startsWith("{") ? <span key={i} className="rounded-[4px] bg-amber-500/14 px-0.5 text-amber-800 dark:text-amber-300">{part}</span> : part))}
              <span className="text-muted-foreground">{queryString(values.query)}</span>
            </p>
          </div>
        </div>
        {onSend && (
          <div className="flex flex-none items-center gap-3 @max-xl:justify-between">
            <span aria-hidden="true" className="flex items-center gap-1 @max-xl:hidden pointer-coarse:hidden">
              <Kbd>Ctrl</Kbd>
              <Kbd>Enter</Kbd>
            </span>
            <Button ref={action} size="lg" variant={sending ? "secondary" : "primary"} className="min-w-24 @max-xl:flex-1" onClick={(e) => {
                // The second click of a double click must not cancel what the first one sent.
                if (e.detail > 1) return;
                if (sending) stop.current();
                else void send();
              }}>
              {sending ? "Cancel" : "Send"}
            </Button>
          </div>
        )}
      </header>

      <div className="grid @4xl:grid-cols-2">
        <div className="@container/fields flex min-w-0 flex-col @4xl:border-e">
          {endpoint.auth && (
            <Group title="Authorization">
              <Row id={`${uid}-token`} name={endpoint.auth.label ?? "API token"} mono={false} type={endpoint.auth.kind === "bearer" ? "Bearer" : (endpoint.auth.header ?? "X-Api-Key")} required={!endpoint.auth.optional} description={endpoint.auth.description} error={tried && needsToken ? "Required" : undefined}>
                {(aria) => <Input {...aria} type="password" autoComplete="off" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)} className="font-mono" />}
              </Row>
            </Group>
          )}
          {(["path", "query", "headers"] as const).map((g) => groupFields(endpoint, g).length > 0 && <Group key={g} title={GROUP_TITLE[g]}>{fields(g)}</Group>)}
          {!!endpoint.body && (
            <Group
              title="Body"
              side={
                <SegmentedControl
                  size="sm"
                  aria-label="Edit the body as"
                  value={asJson ? "json" : "form"}
                  onValueChange={(v) => {
                    setAsJson(v === "json");
                    if (!jsonProblem) setDraft(null);
                  }}
                  options={[
                    { value: "form", label: "Form" },
                    { value: "json", label: "JSON" },
                  ]}
                />
              }
            >
              {asJson ? (
                <div>
                  <textarea
                    id={`${uid}-json`}
                    dir="ltr"
                    aria-label="Body as JSON"
                    aria-invalid={jsonProblem || bodyProblems.length ? true : undefined}
                    aria-describedby={`${uid}-json-note`}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    rows={Math.min(18, Math.max(6, jsonText.split("\n").length))}
                    value={jsonText}
                    onChange={(e) => typeJson(e.target.value)}
                    className={cn(fieldClass, "block resize-y px-3 py-2.5 font-mono text-[12.5px]! leading-5 pointer-coarse:text-[16px]!")}
                  />
                  <div id={`${uid}-json-note`} className="mt-2 flex min-h-6 items-start justify-between gap-3 text-[12.5px] leading-5">
                    {jsonProblem ? (
                      <p className="min-w-0 text-red-700 dark:text-red-300">{jsonProblem}</p>
                    ) : bodyProblems.length ? (
                      <ul className="min-w-0 text-red-700 dark:text-red-300">
                        {bodyProblems.map((p) => (
                          <li key={p.at}>
                            <span className="font-mono">{p.at.slice(5)}</span>: {p.text}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted-foreground">{outside.length ? `Not in the form, sent all the same: ${outside.join(", ")}` : "Same body as the form."}</p>
                    )}
                    <Button variant="quiet" size="sm" disabled={!!jsonProblem || draft === null || draft === JSON.stringify(values.body, null, 2)} onClick={() => setDraft(null)}>
                      Tidy up
                    </Button>
                  </div>
                </div>
              ) : jsonProblem ? (
                <div className="rounded-xl border border-dashed p-4 text-[13px] leading-relaxed">
                  <p className="font-medium">The JSON can’t be read yet</p>
                  <p className="mt-0.5 text-muted-foreground">{jsonProblem}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setAsJson(true);
                        focus("json");
                      }}
                    >
                      Fix the JSON
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDraft(null);
                        focus(`body.${endpoint.body?.[0]?.name}`);
                      }}
                    >
                      Go back to the last good one
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {fields("body")}
                  {outside.length > 0 && <p className="mt-4 text-[12.5px] leading-5 text-muted-foreground">Only in the JSON, sent all the same: <span className="font-mono text-foreground">{outside.join(", ")}</span></p>}
                </>
              )}
            </Group>
          )}
          {nothing && <p className="p-5 text-[13px] text-muted-foreground">Nothing to fill in for this one.</p>}
          {changed && (
            <div className="px-4 pb-4 @md/fields:px-5">
              <Button variant="quiet" size="sm" onClick={startOver}>
                Start over
              </Button>
            </div>
          )}
        </div>

        <div className="min-w-0 border-t @4xl:border-t-0">
        {/* A long form scrolls past while the code and the answer stay in sight. */}
        <div className="flex min-w-0 flex-col @4xl:sticky @4xl:top-0">
          {lang && (
            <div className="min-w-0 border-b">
              <div className="flex min-h-12 items-center gap-2 px-3 py-2">
                {languages.length > 5 ? (
                  <Select aria-label="Language of the code" size="sm" className="w-40!" value={lang.id} onChange={(e) => setLanguage(e.target.value)} options={languages.map((l) => ({ value: l.id, label: l.label }))} />
                ) : (
                  <div className="-m-1 min-w-0 overflow-x-auto p-1 [scrollbar-width:none]">
                    <SegmentedControl size="sm" aria-label="Language of the code" value={lang.id} onValueChange={setLanguage} options={languages.map((l) => ({ value: l.id, label: l.label }))} />
                  </div>
                )}
                <span className="ms-auto">
                  <CopyButton value={code} label="Copy code" iconOnly variant="ghost" />
                </span>
              </div>
              {/* Code reads from left to right on every page. */}
              <div dir="ltr">
                <CodeBlock code={code} language={lang.highlight} label="" copy={false} wrapToggle={false} flush maxHeight={height} aria-label={`Request in ${lang.label}`} className="border-t bg-muted/40" />
              </div>
              {endpoint.auth && (
                <div className="border-t px-4 py-2.5">
                  <Checkbox size="sm" checked={shareToken} disabled={!token} onChange={(e) => setShareToken(e.target.checked)} label="Put my token in the code" />
                  {shareToken && <p className="mt-1 text-[12px] leading-relaxed text-amber-800 dark:text-amber-300">Whoever gets this code can use your token.</p>}
                </div>
              )}
            </div>
          )}
          {onSend && <Reply answer={answer} sending={sending} began={began} stale={!!answer && answer.sent !== key} height={height} />}
        </div>
        </div>
      </div>
    </section>
  );
}

/* ── Fields ── */

function Group({ title, side, children }: { title: string; side?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="border-b p-4 last:border-b-0 @md/fields:px-5">
      <div className="mb-3.5 flex min-h-7 items-center justify-between gap-3">
        <h4 id={id} className="text-[13px] font-semibold">
          {title}
        </h4>
        {side}
      </div>
      {children}
    </div>
  );
}

interface FieldAria {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
}

function Row({ id, name, type, mono = true, required, description, error, children }: { id: string; name: string; type: string; mono?: boolean; required?: boolean; description?: string; error?: string; children: (aria: FieldAria) => ReactNode }) {
  return (
    <div className="grid gap-x-4 gap-y-1.5 @md/fields:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <label htmlFor={id} className="flex min-w-0 flex-wrap items-baseline gap-x-2 @md/fields:pt-1.5 @md/fields:flex-col">
        <span className={cn("max-w-full text-[13px] leading-5 font-medium break-words", mono && "font-mono text-[12.5px]")}>
          {name}
          {required && (
            <span aria-hidden="true" title="Required" className="ms-0.5 text-red-700 dark:text-red-300">
              *
            </span>
          )}
        </span>
        <span className="text-[12px] leading-4 text-muted-foreground">{type}</span>
      </label>
      <div className="min-w-0">
        {children({ id, "aria-describedby": [error && `${id}-error`, description && `${id}-about`].filter(Boolean).join(" ") || undefined, "aria-invalid": error ? true : undefined, "aria-required": required ? true : undefined })}
        {error && (
          <p id={`${id}-error`} className="mt-1.5 text-[12.5px] leading-snug text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        {description && (
          <p id={`${id}-about`} className="mt-1.5 text-[12.5px] leading-snug text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

interface FieldProps {
  uid: string;
  at: string;
  field: ApiField;
  value: unknown;
  problem: ReadonlyMap<string, string>;
  onChange: (value: unknown) => void;
}

function Field({ uid, at, field, value, problem, onChange }: FieldProps) {
  const id = `${uid}-${at}`;
  const error = problem.get(at);
  if (field.type === "object") {
    const own = isObject(value) ? value : {};
    return (
      <fieldset id={id} tabIndex={error ? -1 : undefined} className="min-w-0 outline-none">
        <Legend field={field} />
        {error && <p className="mt-1.5 text-[12.5px] leading-snug text-red-700 dark:text-red-300">{error}</p>}
        <div className="mt-3 grid gap-4 border-s-2 ps-3.5">
          {field.fields.map((f) => (
            <Field
              key={f.name}
              uid={uid}
              at={`${at}.${f.name}`}
              field={f}
              value={own[f.name]}
              problem={problem}
              onChange={(v) => {
                const nextValue = setKey(own, field.fields, f.name, v);
                onChange(Object.keys(nextValue).length || field.required ? nextValue : undefined);
              }}
            />
          ))}
        </div>
      </fieldset>
    );
  }
  if (field.type === "array") return <ListField uid={uid} at={at} field={field} value={value} problem={problem} onChange={onChange} />;
  return (
    <Row id={id} name={field.name} type={typeText(field)} required={field.required} description={field.description} error={error}>
      {(aria) => <Control aria={aria} field={field} value={value} onChange={onChange} />}
    </Row>
  );
}

function Legend({ field }: { field: ApiField }) {
  return (
    <>
      <legend className="flex flex-wrap items-baseline gap-x-2 p-0">
        <span className="font-mono text-[12.5px] leading-5 font-medium">
          {field.name}
          {field.required && (
            <span aria-hidden="true" title="Required" className="ms-0.5 text-red-700 dark:text-red-300">
              *
            </span>
          )}
        </span>
        <span className="text-[12px] text-muted-foreground">{typeText(field)}</span>
      </legend>
      {field.description && <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{field.description}</p>}
    </>
  );
}

/** One plain value. Empty means it is not sent. */
function Control({ aria, field, value, onChange }: { aria: FieldAria & { "aria-label"?: string }; field: ApiField; value: unknown; onChange: (value: unknown) => void }) {
  if (field.type === "boolean" || field.type === "enum") {
    const options = field.type === "boolean" ? [true, false] : field.options;
    const at = options.findIndex((o) => o === value);
    // Something else that came from the JSON is shown as it is, not swapped for an option.
    const odd = at < 0 && value !== undefined && value !== null;
    return (
      <Select
        {...aria}
        value={odd ? "odd" : at < 0 ? NONE : String(at)}
        onChange={(e) => onChange(e.target.value === NONE ? undefined : options[Number(e.target.value)])}
        options={[...(field.required && at >= 0 ? [] : [{ value: NONE, label: field.required ? "Choose" : "Not sent" }]), ...(odd ? [{ value: "odd", label: JSON.stringify(value), disabled: true }] : []), ...options.map((o, i) => ({ value: String(i), label: String(o) }))]}
      />
    );
  }
  if (field.type === "number" || field.type === "integer") return <NumberControl aria={aria} value={value} placeholder={field.placeholder} onChange={onChange} />;
  const shown = value === undefined || value === null ? "" : typeof value === "string" ? value : JSON.stringify(value);
  const change = (text: string) => onChange(text === "" ? undefined : text);
  if (field.type === "string" && field.multiline) return <textarea {...aria} rows={3} value={shown} placeholder={field.placeholder} onChange={(e) => change(e.target.value)} className={cn(fieldClass, "block resize-y px-3 py-2 leading-5 pointer-coarse:text-[16px]!")} />;
  return <Input {...aria} value={shown} placeholder={field.placeholder} spellCheck={false} autoComplete="off" onChange={(e) => change(e.target.value)} />;
}

/** Keeps "1." and "-" on screen while they are typed; anything that is not a number stays as text, and the check says so. */
function NumberControl({ aria, value, placeholder, onChange }: { aria: FieldAria; value: unknown; placeholder?: string; onChange: (value: unknown) => void }) {
  const read = (t: string): unknown => (t.trim() === "" ? undefined : /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t.trim()) ? Number(t) : t);
  const [typed, setTyped] = useState("");
  const shown = read(typed) === value ? typed : value === undefined || value === null ? "" : typeof value === "string" ? value : String(value);
  return (
    <Input
      {...aria}
      inputMode="decimal"
      autoComplete="off"
      value={shown}
      placeholder={placeholder}
      className="tabular-nums"
      onChange={(e) => {
        setTyped(e.target.value);
        onChange(read(e.target.value));
      }}
    />
  );
}

function ListField({ uid, at, field, value, problem, onChange }: FieldProps & { field: Extract<ApiField, { type: "array" }> }) {
  const list = Array.isArray(value) ? value : [];
  const box = useRef<HTMLFieldSetElement>(null);
  const error = problem.get(at);
  const one = field.items.name || "entry";
  // Adding and removing always come back as a new value, and focus lands with it. Lists sit inside lists, so the marks carry the whole path.
  const wanted = useRef<string | null>(null);
  const focusLater = (selector: string) => void (wanted.current = selector);
  useLayoutEffect(() => {
    if (!wanted.current) return;
    box.current?.querySelector<HTMLElement>(wanted.current)?.focus();
    wanted.current = null;
  }, [value]);
  const set = (next: unknown[]) => onChange(next.length || field.required ? next : undefined);
  const full = field.max !== undefined && list.length >= field.max;
  const remove = (i: number) => {
    set(list.filter((_, k) => k !== i));
    focusLater(list.length > 1 ? `[data-remove="${CSS.escape(`${at}.${Math.min(i, list.length - 2)}`)}"]` : `[data-add="${CSS.escape(at)}"]`);
  };
  return (
    <fieldset ref={box} className="min-w-0">
      <Legend field={field} />
      <div className="mt-2.5 grid gap-2">
        {list.map((entry, i) => {
          const itemAt = `${at}.${i}`;
          const change = (v: unknown) => set(list.map((x, k) => (k === i ? (v === undefined ? (field.items.type === "string" ? "" : field.items.type === "object" ? {} : null) : v) : x)));
          const away = (
            <Button data-remove={itemAt} variant="ghost" size="sm" icon={<Cross />} aria-label={`Remove ${one} ${i + 1}`} onClick={() => remove(i)} />
          );
          const wrong = problem.get(itemAt);
          if (field.items.type === "object") {
            const own = isObject(entry) ? entry : {};
            const inner = field.items.fields;
            return (
              <div key={i} id={`${uid}-${itemAt}`} tabIndex={wrong ? -1 : undefined} data-entry={itemAt} role="group" aria-label={`${one} ${i + 1}`} className="rounded-xl border p-3 outline-none">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[12.5px] font-medium">
                    {one} {i + 1}
                  </span>
                  {away}
                </div>
                {wrong && <p className="mb-3 text-[12.5px] leading-snug text-red-700 dark:text-red-300">{wrong}</p>}
                <div className="grid gap-4">
                  {inner.map((f) => (
                    <Field key={f.name} uid={uid} at={`${itemAt}.${f.name}`} field={f} value={own[f.name]} problem={problem} onChange={(v) => change(setKey(own, inner, f.name, v))} />
                  ))}
                </div>
              </div>
            );
          }
          if (field.items.type === "array")
            return (
              <div key={i} data-entry={itemAt} className="flex items-start gap-2 rounded-xl border p-3">
                <div className="min-w-0 flex-1">
                  <Field uid={uid} at={itemAt} field={{ ...field.items, name: `${one} ${i + 1}` } as ApiField} value={entry} problem={problem} onChange={change} />
                </div>
                {away}
              </div>
            );
          return (
            <div key={i} data-entry={itemAt}>
              <div className="flex items-center gap-1.5">
                <Control aria={{ id: `${uid}-${itemAt}`, "aria-label": `${one} ${i + 1}`, "aria-invalid": wrong ? true : undefined, "aria-describedby": wrong ? `${uid}-${itemAt}-error` : undefined }} field={{ ...field.items, required: true } as ApiField} value={entry} onChange={change} />
                {away}
              </div>
              {wrong && (
                <p id={`${uid}-${itemAt}-error`} className="mt-1.5 text-[12.5px] leading-snug text-red-700 dark:text-red-300">
                  {wrong}
                </p>
              )}
            </div>
          );
        })}
        {error && <p className="text-[12.5px] leading-snug text-red-700 dark:text-red-300">{error}</p>}
        <Button
          id={`${uid}-${at}`}
          data-add={at}
          variant="secondary"
          size="sm"
          icon={<PlusGlyph />}
          disabled={full}
          className="justify-self-start"
          onClick={() => {
            set([...list, newEntry(field.items)]);
            focusLater(`[data-entry="${CSS.escape(`${at}.${list.length}`)}"] :is(input, select, textarea)`);
          }}
        >
          Add {one}
        </Button>
      </div>
    </fieldset>
  );
}

/* ── The answer ── */

function Waiting({ began }: { began: number }) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMs(performance.now() - began), 100);
    return () => clearInterval(t);
  }, [began]);
  return <span className="text-[12.5px] text-muted-foreground tabular-nums">{timeText(ms)}</span>;
}

function Reply({ answer, sending, began, stale, height }: { answer: Answer | null; sending: boolean; began: number; stale: boolean; height: number }) {
  const [tab, setTab] = useState("body");
  const id = useId();
  const response = answer?.kind === "done" ? answer.response : undefined;
  const raw = response?.body;
  const body = useMemo(() => readBody(raw), [raw]);
  const size = useMemo(() => bytesOf(raw), [raw]);
  const headers = Object.entries(response?.headers ?? {});
  const name = response ? statusName(response.status, response.statusText) : "";
  const said = sending ? "Sending" : !answer ? "" : answer.kind === "done" ? `${answer.response.status} ${name}, ${timeText(answer.ms)}` : answer.kind === "cancelled" ? "Cancelled" : answer.message;
  return (
    <div role="group" aria-label="Response" className="min-w-0">
      <p role="status" className="sr-only">
        {said}
      </p>
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2">
        <h4 className="text-[13px] font-semibold">Response</h4>
        {sending ? (
          <Waiting began={began} />
        ) : response ? (
          <>
            <span className={cn("rounded-[6px] px-1.5 py-0.5 text-[12px] leading-4 font-semibold tabular-nums", statusTone(response.status))}>
              {response.status} {name}
            </span>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">
              {timeText(answer!.ms)}
              {body.kind !== "none" && ` · ${sizeText(response.size ?? size)}`}
            </span>
          </>
        ) : null}
        {!sending && response && headers.length > 0 && (
          <SegmentedControl
            size="sm"
            role="tablist"
            aria-label="Part of the response"
            className="ms-auto"
            value={tab}
            onValueChange={setTab}
            options={[
              { value: "body", label: "Body", id: `${id}-t-body`, controls: `${id}-panel` },
              { value: "headers", label: `Headers ${headers.length}`, id: `${id}-t-headers`, controls: `${id}-panel` },
            ]}
          />
        )}
      </div>
      {stale && !sending && response && <p className="border-t px-4 py-2 text-[12.5px] text-muted-foreground">You have changed the request since this answer.</p>}
      {sending ? (
        <div aria-hidden="true" className="grid gap-2.5 border-t p-4">
          {[46, 70, 58, 32].map((w) => (
            <span key={w} className="h-3 rounded bg-muted motion-safe:animate-pulse" style={{ width: `${w}%` }} />
          ))}
        </div>
      ) : !answer ? (
        <p className="border-t px-6 py-12 text-center text-[13px] text-muted-foreground">Press Send to see the answer here.</p>
      ) : answer.kind === "cancelled" ? (
        <p className="border-t px-6 py-12 text-center text-[13px] text-muted-foreground">Cancelled after {timeText(answer.ms)}. The server may still have done the work.</p>
      ) : answer.kind === "failed" ? (
        <div className="border-t p-4">
          <div className="rounded-xl bg-red-500/[0.07] p-3.5 text-[13px] leading-relaxed text-red-800 dark:text-red-200">
            <p className="font-medium">No answer</p>
            <p className="mt-0.5 break-words">{answer.message}</p>
          </div>
        </div>
      ) : (
        <div id={`${id}-panel`} dir="ltr" {...(headers.length ? { role: "tabpanel", "aria-labelledby": `${id}-t-${tab}` } : {})} className="min-w-0 border-t">
          {tab === "headers" && headers.length ? (
            <dl tabIndex={0} aria-label="Response headers" className={cn("grid overflow-y-auto px-4 py-1 text-[12.5px]", focusRing, "focus-visible:-outline-offset-2")} style={{ maxHeight: height }}>
              {headers.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 border-b py-2 leading-5 last:border-b-0">
                  <dt className="font-mono break-words text-muted-foreground">{k}</dt>
                  <dd className="font-mono break-all">{v}</dd>
                </div>
              ))}
            </dl>
          ) : body.kind === "none" ? (
            <p className="p-6 text-center text-[13px] text-muted-foreground">No body in this answer.</p>
          ) : body.kind === "json" ? (
            <JsonInspector value={body.value} bare height={height} />
          ) : (
            <CodeBlock code={body.text} label="Text" defaultWrap flush maxHeight={height} aria-label="Response body" />
          )}
        </div>
      )}
    </div>
  );
}

export default ApiPlayground;
