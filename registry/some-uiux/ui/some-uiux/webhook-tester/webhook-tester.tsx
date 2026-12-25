"use client";
/**
 * Webhook Tester: one card for checking a single endpoint before it goes live. Pick an event type, edit its JSON in a
 * tinted editor with line numbers, and deliver it signed the Standard Webhooks way (id, timestamp and a v1 HMAC SHA-256
 * signature header). A three-node track follows the signature, the request and the reply; tabs show the response body,
 * its headers and the raw request; the test log keeps the last attempts, and a failed one can be sent again.
 *
 * One delivery is in flight at a time. Its AbortController and timers are dropped on unmount. Without `onSend` the
 * card answers from a simulated handler and, with `autoPlay`, sends one sample event shortly after it is half in view,
 * unless the reader has already touched the card. Script-driven sends announce nothing; reader sends announce the
 * outcome in one polite region.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject, useSyncExternalStore } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { JSON_TOKEN_CLASS, jsonTokens } from "@/lib/some-uiux/json";
import { MotionStyle, RowShell, SwapText, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Input } from "../input";
import { Kbd } from "../kbd";
import { Select } from "../select";
import { Spinner } from "../spinner";
import { CopyButton } from "../copy-button/copy-button";
import {
  buildRequest,
  byteSize,
  clockOf,
  endpointProblem,
  formatBytes,
  isSuccess,
  jsonProblem,
  localStamp,
  pause,
  payloadText,
  rawRequest,
  SAMPLE_ENDPOINT,
  SAMPLE_EVENTS,
  SAMPLE_LOG,
  SAMPLE_SECRET,
  simulateEndpoint,
  statusLine,
  type EndpointReply,
  type SignedTestEvent,
  type TestDelivery,
  type WebhookEventSample,
} from "./webhook-tester-data";

export type { EndpointReply, SignedTestEvent, TestDelivery, WebhookEventSample } from "./webhook-tester-data";
export { endpointProblem, jsonProblem, signPayload, simulateEndpoint } from "./webhook-tester-data";

export interface WebhookTesterProps {
  title?: string;
  /** Who signs the events: shown in the header with its mark. */
  sender?: { name: string; mark?: ReactNode };
  defaultEndpoint?: string;
  onEndpointChange?: (url: string) => void;
  /** Event types for the picker, each with the body it loads. */
  events?: WebhookEventSample[];
  defaultEventType?: string;
  /** The endpoint's signing secret. Signing happens client-side, so pass a test-mode secret only. */
  secret?: string;
  /** Header names are `<prefix>-id`, `<prefix>-timestamp` and `<prefix>-signature`. Default "webhook". */
  headerPrefix?: string;
  /** Earlier attempts, newest first. The first one is selected. */
  defaultLog?: TestDelivery[];
  /**
   * Delivers the signed event, normally through your server. Resolve with what the endpoint answered; a rejection is
   * logged as no response with its message. Without it only the sample endpoint answers, simulated, and your own card has no Deliver button.
   */
  onSend?: (event: SignedTestEvent, signal: AbortSignal) => Promise<EndpointReply>;
  /** Sends a failed attempt again, freshly signed. Default `onSend`. */
  onRetry?: (event: SignedTestEvent, previous: TestDelivery, signal: AbortSignal) => Promise<EndpointReply>;
  /** One sample send after the card is half in view, unless someone has used it. Default: on for the sample without `onSend`. */
  autoPlay?: boolean;
  className?: string;
}

type Stage = "signing" | "sending" | "waiting";
type Row = TestDelivery & { stage?: Stage };
type Tab = "body" | "headers" | "request";
const TABS: { id: Tab; label: string; short: string }[] = [
  { id: "body", label: "Response body", short: "Response" },
  { id: "headers", label: "Response headers", short: "Headers" },
  { id: "request", label: "Raw request", short: "Raw" },
];
const LOG_LIMIT = 8;
// The platform never changes after load: read it on the client, assume not a Mac on the server.
const noSubscribe = () => () => {};
const isMacNow = () => /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
const notMac = () => false;

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ParcelMark = () => (
  <svg {...S} className="size-4">
    <path d="M8 1.75 13.75 4.5v7L8 14.25 2.25 11.5v-7L8 1.75Z" />
    <path d="M2.5 4.6 8 7.3l5.5-2.7M8 7.3v6.7M5.2 3.1l5.6 2.8" />
  </svg>
);
const Check = ({ className = "size-3.5" }: { className?: string }) => (
  <svg {...S} className={className}>
    <path d="m3.75 8.25 2.75 2.75 5.75-6" />
  </svg>
);
const Cross = ({ className = "size-3.5" }: { className?: string }) => (
  <svg {...S} className={className}>
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);
const Clock = ({ className = "size-3.5" }: { className?: string }) => (
  <svg {...S} className={className}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3.25l2 1.25" />
  </svg>
);
const Again = () => (
  <svg {...S} className="size-3.5">
    <path d="M2.75 8a5.25 5.25 0 0 1 9.1-3.6L13.25 6" />
    <path d="M13.25 2.75V6h-3.25" />
    <path d="M13.25 8a5.25 5.25 0 0 1-9.1 3.6L2.75 10" />
  </svg>
);
const Eye = ({ off }: { off: boolean }) => (
  <svg {...S} className="size-4">
    <path d="M1.75 8s2.25-4.25 6.25-4.25S14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8Z" />
    <circle cx="8" cy="8" r="1.9" />
    {off ? <path d="m2.75 2.75 10.5 10.5" /> : null}
  </svg>
);

type Tone = "ok" | "bad" | "none" | "live";
const TONE_CHIP: Record<Tone, string> = {
  ok: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  bad: "bg-red-500/10 text-red-700 dark:text-red-300",
  none: "bg-amber-500/12 text-amber-800 dark:text-amber-300",
  live: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
};
const TONE_TEXT: Record<Tone, string> = { ok: STATE_TEXT.finished, bad: STATE_TEXT.failed, none: STATE_TEXT.blocked, live: STATE_TEXT.busy };
const toneOf = (row: Row): Tone => (row.stage || !row.reply ? "live" : row.reply.status === 0 ? "none" : isSuccess(row.reply) ? "ok" : "bad");

function StatusChip({ row }: { row: Row }) {
  const tone = toneOf(row);
  const text = row.stage || !row.reply ? "Sending" : row.reply.status === 0 ? (row.reply.error?.toLowerCase().includes("time") ? "Timeout" : "No reply") : String(row.reply.status);
  return (
    <span className={cn("inline-flex h-6 min-w-[76px] items-center gap-1.5 rounded-full px-2 text-[12px] font-medium tabular-nums", TONE_CHIP[tone])}>
      {tone === "live" ? <Spinner className="size-3" label="" /> : tone === "ok" ? <Check className="size-3" /> : tone === "none" ? <Clock className="size-3" /> : <Cross className="size-3" />}
      <SwapText value={text}>{text}</SwapText>
    </span>
  );
}

type NodeState = "pending" | "active" | "done" | "failed";
function TrackNode({ state, title, detail }: { state: NodeState; title: string; detail: string }) {
  return (
    <div className="min-w-0">
      <span
        className={cn(
          "grid size-5 place-items-center rounded-full border transition-colors duration-(--su-dur) ease-(--su-ease-out)",
          state === "pending" && "border-dashed border-border text-muted-foreground",
          state === "active" && "border-indigo-500/40 text-indigo-600 dark:text-indigo-400",
          state === "done" && "border-emerald-600/40 text-emerald-700 dark:text-emerald-400",
          state === "failed" && "border-red-500/40 text-red-600 dark:text-red-400",
        )}
        aria-hidden
      >
        {state === "active" ? <Spinner className="size-3" label="" /> : state === "done" ? <Check className="size-3" /> : state === "failed" ? <Cross className="size-3" /> : null}
      </span>
      <p className="mt-1.5 truncate text-[13px] font-medium">
        <SwapText value={title}>{title}</SwapText>
      </p>
      <p className="truncate text-[12px] text-muted-foreground">
        <SwapText value={detail}>{detail}</SwapText>
      </p>
    </div>
  );
}

function Connector({ fill, tone, travelling }: { fill: boolean; tone: "ok" | "bad" | "live"; travelling: boolean }) {
  return (
    <span className="relative mt-2.5 h-px min-w-6 flex-1 self-start overflow-hidden bg-border" aria-hidden>
      <span
        className={cn(
          "absolute inset-0 origin-left transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none",
          tone === "ok" ? "bg-emerald-600/60 dark:bg-emerald-400/60" : tone === "bad" ? "bg-red-500/60" : "bg-indigo-500/60",
        )}
        style={{ transform: `scaleX(${fill ? 1 : 0})` }}
      />
      {travelling ? (
        <span className="absolute inset-0 animate-[su-webhook-tester-travel_900ms_linear_infinite] motion-reduce:hidden">
          <span className="absolute -top-[2px] left-0 size-[5px] -translate-x-full rounded-full bg-indigo-500" />
        </span>
      ) : null}
    </span>
  );
}

/** A JSON editor: a transparent textarea over a tinted copy of the same text, with line numbers that scroll along. */
function PayloadEditor({
  value,
  onChange,
  onSubmit,
  label,
  problemLine,
  describedBy,
  editorRef,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  label: string;
  problemLine: number | null;
  describedBy: string;
  editorRef: RefObject<HTMLTextAreaElement | null>;
  className?: string;
}) {
  const lines = value.split("\n");
  const keyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      onSubmit();
      return;
    }
    if (e.key !== "Enter" || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    const { selectionStart: start, selectionEnd: end, value: text } = el;
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const indent = /^[ \t]*/.exec(text.slice(lineStart, start))?.[0] ?? "";
    const opener = /[{[]\s*$/.test(text.slice(lineStart, start));
    const closerNext = /^[ \t]*[}\]]/.test(text.slice(end));
    const head = `\n${indent}${opener ? "  " : ""}`;
    const insert = opener && closerNext ? `${head}\n${indent}` : head;
    e.preventDefault();
    // insertText keeps the browser's undo history; setRangeText is the fallback where it is missing.
    const done = typeof document.execCommand === "function" && document.execCommand("insertText", false, insert);
    if (!done) {
      el.setRangeText(insert, start, end, "end");
      onChange(el.value);
    }
    const caret = start + head.length;
    el.setSelectionRange(caret, caret);
  };
  return (
    <div dir="ltr" className={cn("overflow-auto rounded-[10px] border border-border bg-muted/40 font-mono text-[12.5px] leading-5 dark:bg-muted/30", className)}>
      <div className="relative flex min-h-full w-max min-w-full">
        <div aria-hidden className="sticky left-0 z-10 flex-none select-none border-r border-border/70 bg-muted py-2.5 pl-3 pr-2 text-right text-muted-foreground tabular-nums dark:bg-[color-mix(in_oklab,var(--muted)_70%,var(--card))]">
          {lines.map((_, i) => (
            <div key={i} className={cn(problemLine === i + 1 && "font-semibold text-red-600 dark:text-red-400")}>
              {i + 1}
            </div>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <pre aria-hidden className="m-0 whitespace-pre py-2.5 pl-3 pr-4 font-[inherit]">
            {jsonTokens(value).map((t, i) => (t.kind === "plain" ? t.text : <span key={i} className={JSON_TOKEN_CLASS[t.kind]}>{t.text}</span>))}
            {value.endsWith("\n") || value === "" ? " " : null}
          </pre>
          <textarea
            ref={editorRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={keyDown}
            aria-label={label}
            aria-invalid={problemLine !== null || undefined}
            aria-describedby={describedBy}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            className="absolute inset-0 m-0 size-full resize-none overflow-hidden whitespace-pre bg-transparent py-2.5 pl-3 pr-4 font-[inherit] text-transparent caret-foreground outline-none selection:bg-primary/20"
          />
        </div>
      </div>
    </div>
  );
}

export function WebhookTester(props: WebhookTesterProps) {
  // The sample endpoint answers when no data is given. Your own events go out only through onSend, signed with your secret.
  const data = orSample(props, { sender: { name: "Tallyroute", mark: <ParcelMark /> }, defaultEndpoint: SAMPLE_ENDPOINT, events: SAMPLE_EVENTS, secret: SAMPLE_SECRET, defaultLog: SAMPLE_LOG });
  return <Tester key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function Tester({ data, sample }: { data: WebhookTesterProps; sample: boolean }) {
  const canSend = (sample || !!data.onSend) && !!data.secret && !!data.events?.length;
  const {
    title = "Test your endpoint",
    sender,
    defaultEndpoint = "",
    onEndpointChange,
    events = NONE,
    defaultEventType,
    secret = "",
    headerPrefix = "webhook",
    defaultLog = NONE,
    onSend,
    onRetry,
    autoPlay,
    className,
  } = data;
  const uid = useId();
  const [endpoint, setEndpoint] = useState(defaultEndpoint);
  // The first event is open at the start, also when the events come after mount. It stays when another is put before it.
  const [pickedType, setEventType] = useState(defaultEventType ?? events[0]?.type);
  if (pickedType === undefined && events[0]) setEventType(events[0].type);
  const eventType = pickedType ?? "";
  const [typed, setPayload] = useState<string>();
  const picked = useMemo(() => payloadText(events.find((e) => e.type === eventType)?.payload ?? {}), [events, eventType]);
  const payload = typed ?? picked;
  const [revealed, setRevealed] = useState(false);
  const [rows, setRows] = useState<Row[]>(defaultLog);
  const [selected, setSelected] = useState<string | null>(defaultLog[0]?.id ?? null);
  // Earlier attempts can come after mount too: they go under what was sent here.
  const [logged, setLogged] = useState(defaultLog.length > 0);
  if (!logged && defaultLog.length) {
    setLogged(true);
    setRows([...rows, ...defaultLog].slice(0, LOG_LIMIT));
    setSelected(selected ?? defaultLog[0]!.id);
  }
  const [tab, setTab] = useState<Tab>("body");
  const [busy, setBusy] = useState(false);
  // Set by a send attempt, not on blur: a problem line appearing on blur would push Deliver out from under the pointer.
  const [touchedUrl, setTouchedUrl] = useState(false);
  const [say, setSay] = useState("");
  const mac = useSyncExternalStore(noSubscribe, isMacNow, notMac);

  const root = useRef<HTMLElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const urlInput = useRef<HTMLInputElement>(null);
  const rowButtons = useRef(new Map<string, HTMLButtonElement>());
  const tabButtons = useRef(new Map<Tab, HTMLButtonElement>());
  const focusRow = useRef<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const seq = useRef(0);
  const interacted = useRef(false);
  const busyRef = useRef(false);
  const simulated = !onSend;
  const senderName = sender?.name ?? "";
  const play = canSend && (autoPlay ?? (sample && simulated));

  const urlProblem = endpointProblem(endpoint);
  const json = jsonProblem(payload);
  const bytes = byteSize(payload);
  const known = events.map((e) => e.type);
  const row = rows.find((r) => r.id === selected) ?? null;

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    const id = focusRow.current;
    if (!id) return;
    focusRow.current = null;
    rowButtons.current.get(id)?.focus();
  }, [rows]);

  const patch = (id: string, next: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...next } : r)));

  const deliver = useCallback(
    async ({ type, body, auto = false, previous }: { type: string; body: string; auto?: boolean; previous?: TestDelivery }) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      const controller = new AbortController();
      abort.current = controller;
      const { signal } = controller;
      const n = ++seq.current;
      const id = `t-${n}-${uid}`;
      const url = previous?.request.endpoint ?? endpoint.trim();
      const placeholder: SignedTestEvent = { endpoint: url, eventType: type, id: "", signedAt: 0, signature: "", headers: {}, body };
      if (previous) focusRow.current = id;
      setRows((all) => [{ id, eventType: type, at: localStamp(), request: placeholder, stage: "signing" as Stage }, ...all.map((r) => (r.id === previous?.id ? { ...r, retried: true } : r))].slice(0, LOG_LIMIT));
      setSelected(id);
      if (!auto) setSay(previous ? `Sending ${type} again.` : `Sending ${type}.`);
      const started = performance.now();
      try {
        const [request] = await Promise.all([buildRequest({ endpoint: url, eventType: type, body, secret, prefix: headerPrefix, sender: senderName, seq: n }), pause(240, signal)]);
        patch(id, { request, stage: "sending" });
        await pause(260, signal);
        patch(id, { stage: "waiting" });
        let reply: EndpointReply;
        try {
          const handler = previous && onRetry ? (s: AbortSignal) => onRetry(request, previous, s) : onSend ? (s: AbortSignal) => onSend(request, s) : (s: AbortSignal) => simulateEndpoint(request, known, s);
          reply = await handler(signal);
        } catch (e) {
          if (signal.aborted) return;
          reply = { status: 0, ms: Math.round(performance.now() - started), error: e instanceof Error ? e.message : "The request failed." };
        }
        if (signal.aborted) return;
        patch(id, { reply, stage: undefined });
        if (!auto) {
          const outcome = reply.status === 0 ? `No response: ${reply.error ?? "the request failed"}.` : `${statusLine(reply.status)} in ${reply.ms} ms.`;
          setSay(`${type}: ${outcome}${simulated ? " Demo only: nothing left this page." : ""}`);
        }
      } catch (e) {
        // Signing failed (an empty secret, WebCrypto refusing the key): settle the row instead of leaving it spinning.
        if (!signal.aborted) {
          const error = e instanceof Error && e.message ? `Could not sign the request: ${e.message}` : "Could not sign the request.";
          patch(id, { reply: { status: 0, ms: Math.round(performance.now() - started), error }, stage: undefined });
          setSay(`${type}: ${error}`);
        }
      } finally {
        if (!signal.aborted) {
          busyRef.current = false;
          setBusy(false);
        }
      }
    },
    // known is rebuilt from events each render; events is the real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [endpoint, events, headerPrefix, onRetry, onSend, secret, senderName, simulated, uid],
  );

  const sendNow = () => {
    if (busyRef.current || !canSend) return;
    if (urlProblem) {
      setTouchedUrl(true);
      urlInput.current?.focus();
      setSay(urlProblem);
      return;
    }
    if (json) {
      editor.current?.focus();
      setSay(`The payload does not parse at line ${json.line}, column ${json.column}.`);
      return;
    }
    void deliver({ type: eventType, body: payload });
  };

  // One script-driven send: about a second after the card is half in view, in a visible tab, if nobody has used it.
  useEffect(() => {
    const el = root.current;
    if (!play || !el || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fire = () => {
      if (interacted.current) return;
      if (document.visibilityState !== "visible") {
        document.addEventListener("visibilitychange", fire, { once: true });
        return;
      }
      void deliver({ type: eventType, body: payload, auto: true });
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        timer = setTimeout(fire, 1000);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", fire);
    };
    // Runs once per mount: later edits must not schedule another sample send.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play]);

  const pickEvent = (type: string) => {
    setEventType(type);
    setPayload(undefined);
  };

  const prettify = () => {
    if (json) return;
    setPayload(JSON.stringify(JSON.parse(payload), null, 2));
  };

  const tabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i - 1 + TABS.length) % TABS.length : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    const id = TABS[next]?.id ?? "body";
    setTab(id);
    tabButtons.current.get(id)?.focus();
  };

  const tabText = (r: Row | null, t: Tab): string => {
    if (!r) return "";
    if (t === "request") return r.stage === "signing" ? "Signing…" : rawRequest(r.request);
    if (!r.reply) return "Waiting for the endpoint…";
    if (t === "headers") return Object.entries(r.reply.headers ?? {}).map(([k, v]) => `${k}: ${v}`).join("\n") || "No headers came back.";
    return r.reply.body ?? r.reply.error ?? "Empty body.";
  };

  const listRows = useMotionList(rows, (r) => r.id);
  const failing = rows.filter((r) => r.reply && !isSuccess(r.reply) && !r.retried).length;

  // Track nodes for the selected attempt.
  const stage = row?.stage;
  // A settled row with no signature failed while signing: nothing was sent.
  const unsigned = !!row && !stage && !row.request.signature;
  const signNode: NodeState = stage === "signing" ? "active" : unsigned ? "failed" : row ? "done" : "pending";
  const sendNode: NodeState = !row || unsigned || stage === "signing" ? "pending" : stage === "sending" ? "active" : "done";
  const replyNode: NodeState = !row || unsigned || stage === "signing" || stage === "sending" ? "pending" : stage === "waiting" ? "active" : isSuccess(row.reply) ? "done" : "failed";
  const replyTitle = !row || replyNode === "pending" ? "Reply" : replyNode === "active" ? "Waiting" : statusLine(row.reply?.status ?? 0);
  const replyDetail = unsigned ? "Not sent" : !row || replyNode === "pending" ? "Not yet" : replyNode === "active" ? "Request is out" : `${row.reply?.ms ?? 0} ms`;
  const replyTone = replyNode === "failed" ? "bad" : replyNode === "done" ? "ok" : "live";

  const problemId = `${uid}-url-problem`;
  const editorStatusId = `${uid}-editor-status`;
  const panelId = `${uid}-panel`;
  const showUrlProblem = touchedUrl && urlProblem;
  const masked = `${secret.slice(0, 5)}${"•".repeat(16)}`;

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      onPointerDownCapture={() => (interacted.current = true)}
      onKeyDownCapture={() => (interacted.current = true)}
      onFocusCapture={() => (interacted.current = true)}
      className={cn("@container w-full max-w-[760px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <header className="flex items-center gap-3 border-b border-border px-4 py-3 @[560px]:px-5">
        <span className="grid size-8 flex-none place-items-center rounded-[9px] border border-border bg-muted text-foreground [&_svg]:size-4" aria-hidden>
          {sender?.mark ?? <ParcelMark />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${uid}-title`} className="truncate text-[14px] font-semibold">
            {title}
          </h2>
          {secret && <p className="text-[12.5px] text-muted-foreground">{sender ? `${sender.name} signs every test with this endpoint's secret` : "Every test is signed with this endpoint's secret"}</p>}
        </div>
        <span className="flex-none rounded-full border border-border px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground">Signs in browser</span>
      </header>

      <div className="grid @[680px]:grid-cols-2">
        <form
          noValidate
          className="flex min-w-0 flex-col gap-3 p-4 @[560px]:px-5"
          onSubmit={(e) => {
            e.preventDefault();
            sendNow();
          }}
        >
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-3 gap-y-2.5 @[420px]:grid-cols-[96px_minmax(0,1fr)] @[420px]:items-center">
            <label htmlFor={`${uid}-url`} className="text-[12.5px] font-medium text-muted-foreground">
              URL
            </label>
            <Input
              ref={urlInput}
              id={`${uid}-url`}
              size="sm"
              prefix={<span className="font-mono text-[11px]">POST</span>}
              value={endpoint}
              inputMode="url"
              spellCheck={false}
              autoComplete="off"
              invalid={!!showUrlProblem}
              aria-describedby={showUrlProblem ? problemId : undefined}
              onChange={(e) => {
                setEndpoint(e.target.value);
                onEndpointChange?.(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  sendNow();
                }
              }}
              className="font-mono text-[12px]"
            />
            {showUrlProblem ? (
              <p id={problemId} className="text-[12px] text-red-600 @[420px]:col-start-2 dark:text-red-400">
                {urlProblem}
              </p>
            ) : null}
            {events.length > 0 && <label htmlFor={`${uid}-event`} className="text-[12.5px] font-medium text-muted-foreground">
              Event type
            </label>}
            {events.length > 0 && <Select id={`${uid}-event`} size="sm" value={eventType} options={events.map((e) => e.type)} onChange={(e) => pickEvent(e.target.value)} className="font-mono [&_select]:text-[12px]!" />}
            {secret && <span id={`${uid}-secret-label`} className="text-[12.5px] font-medium text-muted-foreground">
              Signing secret
            </span>}
            {secret && <div className="flex h-7 min-w-0 items-center gap-1 rounded-[8px] border border-border bg-muted/40 pl-2.5 pr-1 pointer-coarse:h-9" role="group" aria-labelledby={`${uid}-secret-label`}>
              <span className="min-w-0 flex-1 truncate font-mono text-[12px]">
                {revealed ? (
                  secret
                ) : (
                  <>
                    <span aria-hidden>{masked}</span>
                    <span className="sr-only">Hidden</span>
                  </>
                )}
              </span>
              <button
                type="button"
                aria-label="Show signing secret"
                aria-pressed={revealed}
                onClick={() => setRevealed((v) => !v)}
                className={cn("grid size-6 flex-none cursor-pointer place-items-center rounded-[6px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", focusRing)}
              >
                <Eye off={revealed} />
              </button>
              <CopyButton value={secret} label="Copy signing secret" iconOnly variant="ghost" size="xs" />
            </div>}
          </div>

          <div className="flex min-h-0 flex-1 flex-col rounded-[10px] has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-ring has-[textarea:focus-visible]:outline-solid">
            <PayloadEditor
              value={payload}
              onChange={setPayload}
              onSubmit={sendNow}
              label={eventType ? `${eventType} payload, JSON` : "Payload, JSON"}
              problemLine={json?.line ?? null}
              describedBy={editorStatusId}
              editorRef={editor}
              className="h-[236px] rounded-b-none @[680px]:h-auto @[680px]:min-h-[236px] @[680px]:flex-1 @[680px]:basis-0"
            />
            <div className="flex h-9 items-center gap-2 rounded-b-[10px] border border-t-0 border-border bg-muted/40 pl-3 pr-1.5 dark:bg-muted/30">
              <p id={editorStatusId} className={cn("flex min-w-0 flex-1 items-center gap-1.5 text-[12px]", json ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                {json ? <Cross className="size-3.5 flex-none" /> : <Check className="size-3.5 flex-none text-emerald-700 dark:text-emerald-400" />}
                <span className="truncate">
                  <SwapText value={json ? "bad" : "ok"}>{json ? `Line ${json.line}, column ${json.column} does not parse` : `${formatBytes(bytes)}, no syntax errors`}</SwapText>
                </span>
              </p>
              <Button type="button" size="xs" variant="ghost" disabled={!!json} onClick={prettify}>
                Reindent
              </Button>
            </div>
          </div>

          {canSend && <div className="flex items-center justify-between gap-3">
            <p className="hidden items-center gap-1 text-[12px] text-muted-foreground @[360px]:flex" aria-hidden>
              <Kbd size="sm">{mac ? "⌘" : "Ctrl"}</Kbd>
              <Kbd size="sm">Enter</Kbd>
              <span className="ml-0.5">sends it</span>
            </p>
            <Button type="submit" size="sm" loading={busy} aria-disabled={!!urlProblem || !!json || undefined} className="ml-auto">
              Deliver test event
            </Button>
          </div>}
        </form>

        <div className="flex min-w-0 flex-col gap-3 border-t border-border p-4 @[560px]:px-5 @[680px]:border-l @[680px]:border-t-0">
          <div className="flex items-start gap-2" role="group" aria-label="Delivery steps">
            <TrackNode state={signNode} title="Signature" detail={stage === "signing" ? "Signing…" : unsigned ? "Failed" : "SHA-256, v1"} />
            <Connector fill={sendNode !== "pending"} tone={sendNode === "done" ? "ok" : "live"} travelling={false} />
            <TrackNode state={sendNode} title="Request" detail={row ? `POST · ${formatBytes(byteSize(row.request.body))}` : "POST"} />
            <Connector fill={!!row?.reply} tone={replyTone} travelling={stage === "waiting"} />
            <TrackNode state={replyNode} title={replyTitle} detail={replyDetail} />
          </div>

          <div className="flex min-h-[208px] flex-1 flex-col overflow-hidden rounded-[10px] border border-border">
            <div className="flex items-center gap-1 border-b border-border pl-1.5 pr-1">
              <div role="tablist" aria-label="Delivery details" className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto py-1">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    ref={(el) => {
                      if (el) tabButtons.current.set(t.id, el);
                      else tabButtons.current.delete(t.id);
                    }}
                    type="button"
                    role="tab"
                    id={`${uid}-tab-${t.id}`}
                    aria-selected={tab === t.id}
                    aria-controls={panelId}
                    aria-label={t.label}
                    tabIndex={tab === t.id ? 0 : -1}
                    onClick={() => setTab(t.id)}
                    onKeyDown={tabKey}
                    className={cn(
                      "h-7 flex-none cursor-pointer rounded-[7px] px-2 text-[12.5px] transition-colors duration-(--su-dur-fast)",
                      tab === t.id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                      focusRing,
                      "focus-visible:outline-offset-[-2px]",
                    )}
                  >
                    {t.short}
                  </button>
                ))}
              </div>
              <CopyButton value={() => tabText(row, tab)} label="Copy this tab" iconOnly variant="ghost" size="xs" disabled={!row} />
            </div>
            <div
              id={panelId}
              role="tabpanel"
              aria-labelledby={`${uid}-tab-${tab}`}
              tabIndex={0}
              className={cn("relative min-h-0 flex-1 basis-0 overflow-auto bg-muted/25 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid")}
            >
              <pre key={`${row?.id}-${tab}`} dir="ltr" className="m-0 animate-[su-webhook-tester-in_160ms_ease-out_both] whitespace-pre px-3 py-2.5 font-mono text-[12px] leading-5 motion-reduce:animate-none">
                {!row ? (
                  <span className="text-muted-foreground">Nothing sent yet.</span>
                ) : tab === "body" && row.reply?.body && !jsonProblem(row.reply.body) ? (
                  jsonTokens(row.reply.body).map((t, i) => (t.kind === "plain" ? t.text : <span key={i} className={JSON_TOKEN_CLASS[t.kind]}>{t.text}</span>))
                ) : (
                  <span className={cn(!row.reply && tab !== "request" && "text-muted-foreground", tab === "body" && row.reply?.status === 0 && cn(TONE_TEXT.none, "whitespace-pre-wrap break-words"))}>{tabText(row, tab)}</span>
                )}
              </pre>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border px-2 pb-2 pt-3 @[560px]:px-3">
        <div className="flex items-baseline justify-between px-2 pb-1.5">
          <h3 className="text-[13px] font-semibold">Attempts</h3>
          <p className={cn("text-[12px]", failing ? TONE_TEXT.bad : "text-muted-foreground")}>{failing ? `${failing} to retry` : rows.length ? "All delivered" : null}</p>
        </div>
        <ul aria-label="Attempts" className="grid">
          {listRows.map((lr) => {
            const r = lr.item;
            const failed = !!r.reply && !isSuccess(r.reply);
            const clock = clockOf(r.at);
            const status = r.stage || !r.reply ? "sending" : statusLine(r.reply.status);
            return (
              <RowShell key={lr.key} row={lr} innerClassName="relative flex h-10 items-center gap-1">
                <button
                  ref={(el) => {
                    if (el) rowButtons.current.set(r.id, el);
                    else rowButtons.current.delete(r.id);
                  }}
                  type="button"
                  aria-current={r.id === selected || undefined}
                  aria-label={`${r.eventType}, ${status}, ${clock}`}
                  onClick={() => setSelected(r.id)}
                  className={cn(
                    "flex h-10 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-[9px] px-2 text-left transition-colors duration-(--su-dur-fast)",
                    r.id === selected ? "bg-muted" : "hover:bg-muted/60",
                    focusRing,
                    "focus-visible:outline-offset-[-2px]",
                  )}
                >
                  <StatusChip row={r} />
                  <span className="min-w-0 flex-1 truncate font-mono text-[12.5px]">{r.eventType}</span>
                  <span className="hidden flex-none text-[12px] tabular-nums text-muted-foreground @[420px]:inline">{clock}</span>
                  <span className={cn("w-[60px] flex-none text-right text-[12px] tabular-nums text-muted-foreground", failed && !r.retried && "w-[76px]")}>{r.reply && !failed ? `${r.reply.ms} ms` : r.retried ? "Retried" : ""}</span>
                </button>
                {failed && !r.retried && canSend ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    icon={<Again />}
                    aria-disabled={busy || undefined}
                    aria-label={`Send ${r.eventType} again`}
                    onClick={() => {
                      if (!busyRef.current) void deliver({ type: r.eventType, body: r.request.body, previous: r });
                    }}
                    className="absolute right-1.5"
                  >
                    Retry
                  </Button>
                ) : null}
              </RowShell>
            );
          })}
        </ul>
        {rows.length === 0 && <p className="px-2 pb-1.5 pt-0.5 text-[12px] text-muted-foreground">Each test you deliver lands here, newest on top.</p>}
      </div>

      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </section>
  );
}

export default WebhookTester;
