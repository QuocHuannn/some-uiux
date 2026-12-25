"use client";
/** @registry part-of="webhooks" */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { fieldClass } from "@/components/ui/some-uiux/field-class";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { BUCKETS, clock, stripSummary, type AddInput, type Bucket, type DeliveryDetail, type Health } from "./webhook-utils";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const IconPlus = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
export const IconEye = ({ off, className }: { off?: boolean; className?: string }) => (
  <svg {...svg} className={cn("size-3", className)}>
    <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" />
    <circle cx="8" cy="8" r="1.8" />
    {off && <path d="M3 13L13 3" />}
  </svg>
);
export const IconRotate = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3", className)}>
    <path d="M13 8a5 5 0 1 1-1.6-3.7" />
    <path d="M13 2.5v2.8h-2.8" />
  </svg>
);
export const IconCopy = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
    <path d="M10.5 5.5v-1a1.5 1.5 0 0 0-1.5-1.5H4.5A1.5 1.5 0 0 0 3 4.5V9a1.5 1.5 0 0 0 1.5 1.5h1" />
  </svg>
);

const HEALTH_TONE: Record<Health, string> = { healthy: "text-emerald-600 dark:text-emerald-400", watch: "text-amber-600 dark:text-amber-400", risk: "text-red-600 dark:text-red-400", paused: "text-muted-foreground" };
export function HealthMark({ health }: { health: Health }) {
  return (
    <svg {...svg} className={cn("size-3.5 shrink-0", HEALTH_TONE[health])}>
      <circle cx="8" cy="8" r="6.25" />
      {health === "healthy" ? <path d="M5.3 8.2l1.9 1.9 3.6-4" /> : health === "paused" ? <path d="M6.5 5.8v4.4M9.5 5.8v4.4" /> : health === "watch" ? <path d="M8 4.8v3.6M8 10.9v.1" /> : <path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" />}
    </svg>
  );
}

/** A text button in the quiet style used by Reveal, Rotate, Retry and Show more. */
export function TextButton({ children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} className={cn("inline-flex cursor-pointer items-center gap-1 rounded-[5px] px-0.5 text-[12px] leading-[18px] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-muted-foreground", focusRing, className)} {...{}}>
      {children}
    </button>
  );
}

/* ── Copy ── */

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <TextButton
      className={cn("text-[13px]", className)}
      onClick={() => {
        void writeClipboard(text).then(() => setDone(true), () => setDone(false));
      }}
    >
      <IconCopy className="size-3.5" />
      {done ? "Copied" : label}
      <span role="status" className="sr-only">
        {done ? "Copied to the clipboard" : ""}
      </span>
    </TextButton>
  );
}

/* ── 24 hour strip ── */

export function Strip({ data, asOf }: { data: Bucket[]; asOf: number }) {
  const max = Math.max(1, ...data.map((b) => b.ok + b.failed));
  const ok = data.reduce((n, b) => n + b.ok, 0);
  const failed = data.reduce((n, b) => n + b.failed, 0);
  const start = asOf - 86_400_000;
  const marks = [0, 12, 24, 36].map((i) => ({ i, text: clock(start + i * (86_400_000 / BUCKETS)) }));
  return (
    <figure className="mt-2">
      <div role="img" aria-label={stripSummary(data)} className="flex h-20 items-end gap-[2px]">
        {data.map((b, i) => {
          const h = (n: number) => `${(n / max) * 100}%`;
          const empty = b.ok + b.failed === 0;
          return (
            <div key={i} className="relative flex h-full min-w-0 flex-1 flex-col justify-end">
              {empty ? (
                <div className="h-px bg-border" />
              ) : (
                <>
                  <div className="rounded-t-[3px] bg-red-600/85 dark:bg-[#dd585a]" style={{ height: h(b.failed) }} />
                  <div className={cn("bg-foreground/15", b.failed ? "" : "rounded-t-[3px]")} style={{ height: h(b.ok) }} />
                </>
              )}
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className="relative mt-1.5 h-4 border-t border-border pt-[5px] text-[13px] leading-4 text-muted-foreground">
        {marks.map((m) => (
          <span key={m.i} className="absolute top-[5px]" style={{ left: `${(m.i / BUCKETS) * 100}%`, transform: m.i === 0 ? undefined : "translateX(-50%)" }}>
            {m.text}
          </span>
        ))}
        <span className="absolute top-[5px] right-0">Now</span>
      </div>
      <figcaption className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] leading-[19.5px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-[3px] bg-foreground/15" />
          Delivered
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-[3px] bg-red-600/85 dark:bg-[#dd585a]" />
          Failed
        </span>
        <span>
          {ok + failed} events · {failed} failed
        </span>
        <span>Times in UTC</span>
      </figcaption>
    </figure>
  );
}

/* ── JSON ── */

function JsonLine({ line }: { line: string }) {
  const m = /^(\s*)("(?:[^"\\]|\\.)*")?(:\s)?(.*)$/.exec(line);
  if (!m) return <>{line}</>;
  const [, indent, key, colon, rest] = m;
  const hasKey = !!key && !!colon;
  const value = hasKey ? rest : `${key ?? ""}${colon ?? ""}${rest}`;
  const tone = (v: string) => {
    const bare = v.replace(/,$/, "");
    if (/^"/.test(bare)) return "text-emerald-700 dark:text-emerald-400";
    if (/^-?\d/.test(bare)) return "text-orange-700 dark:text-orange-400";
    if (/^(true|false|null)$/.test(bare)) return "text-sky-700 dark:text-sky-400";
    return "";
  };
  return (
    <>
      {indent}
      {hasKey && <span className="text-foreground">{key}</span>}
      {hasKey && ": "}
      <span className={tone(value)}>{value}</span>
    </>
  );
}

export function JsonBlock({ value, label }: { value: unknown; label: string }) {
  const text = JSON.stringify(value, null, 2) ?? "";
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-muted/40">
      <figcaption className="flex items-center justify-between border-b border-border px-4 py-2 text-[12.5px] text-muted-foreground">
        <span>JSON</span>
        <CopyButton text={text} label="Copy" />
      </figcaption>
      <pre dir="ltr" aria-label={label} tabIndex={0} className={cn("max-h-[26rem] overflow-auto px-5 py-4 font-mono text-[13px] leading-[1.6] text-foreground", focusRing)}>
        {text.split("\n").map((l, i) => (
          <div key={i}>
            <JsonLine line={l} />
          </div>
        ))}
      </pre>
    </figure>
  );
}

/* ── Inspector ── */

export type InspectorState = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; detail: DeliveryDetail };

export function Inspector({ event, id, state, onRetry }: { event: string; id: string; state: InspectorState; onRetry: () => void }) {
  const [tab, setTab] = useState<"payload" | "headers">("payload");
  return (
    <div>
      <div className="border-b border-border px-5 py-3.5">
        <p className="font-mono text-[14px] leading-5 text-foreground">{event}</p>
        <p className="text-[13px] leading-[19.5px] text-muted-foreground">{id}</p>
      </div>
      {state.status === "loading" && (
        <p role="status" className="flex items-center gap-2 px-5 py-6 text-[13px] text-muted-foreground">
          <Spinner label="" className="size-3.5" />
          Loading the delivery…
        </p>
      )}
      {state.status === "error" && (
        <div role="alert" className="flex flex-col items-start gap-3 px-5 py-5 text-[13.5px] text-foreground">
          {state.message}
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
      {state.status === "ready" && (
        <>
          <div className="flex flex-col gap-3 border-b border-border px-5 py-3.5">
            <p className="flex gap-5 text-[13.5px] text-muted-foreground">
              <span>
                Status <span className="text-foreground">{state.detail.response.statusCode ?? "No answer"}</span>
              </span>
              <span>
                Time <span className="text-foreground tabular-nums">{state.detail.response.durationMs} ms</span>
              </span>
            </p>
            {state.detail.response.body != null && <pre dir="ltr" className="overflow-x-auto rounded-xl border border-border px-3.5 py-2.5 font-mono text-[13px] text-foreground">{state.detail.response.body}</pre>}
          </div>
          <div className="px-5 pt-3 pb-5">
            <div role="tablist" aria-label="Request" className="flex gap-5 border-b border-border">
              {(["payload", "headers"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  id={`su-wh-tab-${t}`}
                  aria-selected={tab === t}
                  aria-controls="su-wh-tabpanel"
                  onClick={() => setTab(t)}
                  className={cn("-mb-px cursor-pointer border-b-2 px-0.5 pb-2 text-[13.5px] transition-colors", tab === t ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground", focusRing)}
                >
                  {t === "payload" ? "Payload" : "Headers"}
                </button>
              ))}
            </div>
            <div id="su-wh-tabpanel" role="tabpanel" aria-labelledby={`su-wh-tab-${tab}`} className="mt-3.5">
              <JsonBlock value={tab === "payload" ? state.detail.request.payload : state.detail.request.headers} label={tab === "payload" ? "Payload" : "Headers"} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ── Secret shown once ── */

export function SecretOnce({ title, secret, onDone }: { title: string; secret: string; onDone: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h5 className="text-[14px] leading-6 font-medium text-foreground">{title}</h5>
      <p className="mt-0.5 text-[13.5px] leading-[21px] text-muted-foreground">Copy it now. It is shown only this once, and it signs every delivery to this endpoint.</p>
      <div className="mt-3 flex items-center gap-3">
        <code className="min-w-0 flex-1 overflow-x-auto rounded-xl border border-border px-3.5 py-2.5 font-mono text-[14px] text-foreground">{secret}</code>
        <CopyButton text={secret} />
      </div>
      <div className="mt-3 flex justify-end">
        <Button variant="secondary" size="sm" onClick={onDone}>
          I have saved it
        </Button>
      </div>
    </div>
  );
}

/* ── Add form ── */

export function AddForm({ eventTypes, onAdd, onCancel }: { eventTypes: string[]; onAdd: (input: AddInput, signal: AbortSignal) => Promise<void>; onCancel: () => void }) {
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);

  const urlError = !/^https:\/\/[^\s/]+\.?[^\s]*$/i.test(url.trim()) ? (url.trim() ? "Use an https:// URL." : "Enter the URL events are sent to.") : null;
  const eventsError = events.length === 0 ? "Pick at least one event." : null;

  const submit = async () => {
    setTouched(true);
    if (urlError || eventsError || busy) return;
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setBusy(true);
    setError(null);
    try {
      await onAdd({ url: url.trim(), events, description: description.trim() }, c.signal);
    } catch (e) {
      if (!c.signal.aborted) setError(e instanceof Error && e.message ? e.message : "The endpoint could not be added.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="mx-5 mb-4 flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="su-wh-url" className="text-[13.5px] leading-5 font-medium text-foreground">
          Endpoint URL<span className="text-red-600" aria-hidden="true"> *</span>
        </label>
        <input id="su-wh-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://hooks.example.com/agents" inputMode="url" autoComplete="off" aria-invalid={touched && !!urlError} aria-describedby="su-wh-url-help" required className={cn(fieldClass, "h-9 px-3")} />
        <p id="su-wh-url-help" className={cn("text-[13px] leading-5", touched && urlError ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          {touched && urlError ? urlError : "Events are sent here with a POST."}
        </p>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13.5px] leading-5 font-medium text-foreground">
          Events<span className="text-red-600" aria-hidden="true"> *</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {eventTypes.map((t) => {
            const on = events.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => setEvents((cur) => (on ? cur.filter((x) => x !== t) : [...cur, t]))}
                className={cn("h-7 cursor-pointer rounded-full px-3 font-mono text-[12.5px] transition-colors", on ? "bg-foreground/8 text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_40%,transparent)]" : "text-muted-foreground shadow-[0_0_0_1px_var(--border)] hover:text-foreground", focusRing)}
              >
                {t}
              </button>
            );
          })}
        </div>
        {touched && eventsError && (
          <p className="text-[13px] text-red-600 dark:text-red-400">{eventsError}</p>
        )}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="su-wh-desc" className="text-[13.5px] leading-5 font-medium text-foreground">
          Description <span className="font-normal text-muted-foreground">Optional</span>
        </label>
        <textarea id="su-wh-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this endpoint is for" rows={2} className={cn(fieldClass, "resize-y px-3 py-2")} />
      </div>
      {error && (
        <p role="alert" className="text-[13.5px] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex items-center justify-end gap-3">
        <Button variant="quiet" size="md" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="md" loading={busy}>
          Add endpoint
        </Button>
      </div>
    </form>
  );
}

export type { ReactNode };
