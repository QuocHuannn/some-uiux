"use client";
/** @registry name="pii-redaction" type="ui" title="PII Redaction" description="A chat composer that swaps names, emails, phone and card numbers and keys for placeholders before sending, fills the real values back into the reply, and shows what the model saw." */
/* Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/ai-redact.tsx @e143ddf. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { detectPii, flattenSegments, keepKey, maskSegments, restoreSegments, type PiiKind, type PiiMatch, type PiiSegment } from "./pii-redaction-utils";

export * from "./pii-redaction-utils";

/** A reply: the text, a Promise of it, or a stream of text deltas (like an AI SDK `textStream`). */
export type PiiReply = string | Promise<string> | AsyncIterable<string>;

export interface PiiRedactionProps {
  /**
   * Answers the masked prompt. It only ever sees placeholders like EMAIL_1; the ones it writes back are filled in
   * on this side. Throw (or reject) and the reply shows the error's message.
   */
  respond: (masked: string, signal: AbortSignal) => PiiReply;
  /** Header title. Default "Assistant". */
  title?: ReactNode;
  /** Text already in the composer. */
  defaultValue?: string;
  /** Names to mask, e.g. contacts from your CRM. Patterns cover emails, phone numbers, card numbers and keys. */
  names?: readonly string[];
  placeholder?: string;
  /** Shown in the empty thread. */
  emptyText?: ReactNode;
  className?: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  segments: PiiSegment[];
  error?: boolean;
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduced(on: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
}

const WORDS = /\S+\s*|\s+/g;
const KIND_WORD: Record<PiiKind, string> = { email: "email", phone: "phone number", card: "card number", secret: "key", name: "name" };

const isStream = (value: PiiReply): value is AsyncIterable<string> => typeof value === "object" && value !== null && Symbol.asyncIterator in value;

/** Splits text segments into words so a reply can stream in. */
const pieces = (segments: PiiSegment[]): PiiSegment[] => segments.flatMap((s): PiiSegment[] => (typeof s === "string" ? [...(s.match(WORDS) ?? [])] : [s]));

function KindGlyph({ kind }: { kind: PiiKind }) {
  const p = { "aria-hidden": true, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, className: "size-3 flex-none" };
  if (kind === "email")
    return (
      <svg {...p}>
        <rect x="2.25" y="3.75" width="11.5" height="8.5" rx="1.5" />
        <path d="m2.75 4.75 5.25 4 5.25-4" />
      </svg>
    );
  if (kind === "phone")
    return (
      <svg {...p}>
        <rect x="4.75" y="1.75" width="6.5" height="12.5" rx="1.5" />
        <path d="M7.25 11.75h1.5" />
      </svg>
    );
  if (kind === "card")
    return (
      <svg {...p}>
        <rect x="1.75" y="3.75" width="12.5" height="8.5" rx="1.5" />
        <path d="M1.75 6.75h12.5M4.25 9.75h2" />
      </svg>
    );
  if (kind === "secret")
    return (
      <svg {...p}>
        <circle cx="5.5" cy="10.5" r="2.75" />
        <path d="m7.5 8.5 5.25-5.25M11 5l1.5 1.5" />
      </svg>
    );
  return (
    <svg {...p}>
      <circle cx="8" cy="5.5" r="2.5" />
      <path d="M3.25 13.25a4.75 4.75 0 0 1 9.5 0" />
    </svg>
  );
}

/** Message text with masked values: a placeholder chip, or the value with a dotted underline. */
function Segments({ segments, masked, hideSecrets = false }: { segments: PiiSegment[]; masked: boolean; hideSecrets?: boolean }) {
  const out: ReactNode[] = [];
  let order = 0;
  let offset = 0;
  for (const s of segments) {
    const key = String(offset);
    if (typeof s === "string") {
      offset += s.length;
      out.push(<span key={key}>{s}</span>);
      continue;
    }
    offset += s.token.length;
    // Swaps ripple through the message one value at a time.
    const delay = `${Math.min(order, 6) * 50}ms`;
    order += 1;
    const asToken = masked || (hideSecrets && s.kind === "secret");
    out.push(
      asToken ? (
        <span
          key={`${key}t`}
          style={{ animationDelay: delay }}
          className="inline-block -translate-y-px rounded-[5px] bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] px-1 align-middle font-mono text-[11.5px] leading-5 text-foreground/80 motion-safe:animate-[su-word_var(--su-dur)_var(--su-ease-out)_both]"
        >
          {s.token}
        </span>
      ) : (
        <span
          key={`${key}v`}
          title={`Sent as ${s.token}`}
          style={{ animationDelay: delay }}
          className={cn("underline decoration-muted-foreground/70 decoration-dotted underline-offset-4 motion-safe:animate-[su-word_var(--su-dur)_var(--su-ease-out)_both]", (s.kind === "phone" || s.kind === "card" || s.kind === "name") && "whitespace-nowrap")}
        >
          {s.value}
        </span>
      ),
    );
  }
  return <>{out}</>;
}

/** Marks under the transparent textarea, letter for letter. */
function Highlights({ text, matches, kept, pointed }: { text: string; matches: PiiMatch[]; kept: Set<string>; pointed: string | null }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of matches) {
    out.push(text.slice(at, m.start));
    const keep = m.kind !== "secret" && kept.has(keepKey(m));
    out.push(
      <mark
        key={m.start}
        className={cn(
          "rounded-[3px] text-transparent transition-[background-color,box-shadow] duration-(--su-dur-fast) [box-decoration-break:clone]",
          keep ? "bg-transparent underline decoration-muted-foreground decoration-dotted underline-offset-4" : "bg-amber-500/20 dark:bg-amber-400/22",
          pointed === m.token && (keep ? "bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]" : "bg-amber-500/35 shadow-[0_0_0_1px_rgb(245_158_11/0.55)] dark:bg-amber-400/35"),
        )}
      >
        {m.value}
      </mark>,
    );
    at = m.end;
  }
  out.push(text.slice(at));
  return <>{out}</>;
}

/**
 * A chat composer that masks personal data before it leaves the browser: names, emails, phone numbers, card
 * numbers and keys become placeholders, the model answers with placeholders, and the real values are filled
 * back in on this side. A chip per value lets the person send one as is.
 */
export function PiiRedaction({ respond, title = "Assistant", defaultValue = "", names = [], placeholder = "Write a message…", emptyText, className }: PiiRedactionProps) {
  const [text, setText] = useState(defaultValue);
  const [kept, setKept] = useState<Set<string>>(() => new Set());
  const [messages, setMessages] = useState<Message[]>([]);
  const [shown, setShown] = useState(0);
  const [restored, setRestored] = useState(true);
  const [view, setView] = useState<"you" | "model">("you");
  const [pointed, setPointed] = useState<string | null>(null);
  // A streamed reply is still arriving; its placeholders stay until it ends.
  const [receiving, setReceiving] = useState(false);
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED_QUERY).matches, () => false);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  const matches = useMemo(() => detectPii(text, names), [text, names]);
  const tokens = useMemo(() => [...new Map(matches.map((m) => [m.token, m])).values()], [matches]);
  const masking = tokens.filter((t) => t.kind === "secret" || !kept.has(keepKey(t)));

  const reply = messages.at(-1);
  const replyPieces = useMemo(() => (reply?.role === "assistant" ? pieces(reply.segments) : []), [reply]);
  const streaming = reply?.role === "assistant" && (receiving || shown < replyPieces.length);
  const modelView = view === "model";

  // Grow the composer with its text, so the marks underneath line up.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);

  // Reduced motion: the reply is there at once, with the real values as soon as it has all arrived.
  if (reduced && reply?.role === "assistant") {
    if (shown !== replyPieces.length) setShown(replyPieces.length);
    if (!receiving && !restored) setRestored(true);
  }

  // Write the reply out word by word with placeholders, then fill the real values back in.
  useEffect(() => {
    if (reduced || reply?.role !== "assistant") return;
    if (shown < replyPieces.length) {
      const t = setTimeout(() => setShown((n) => n + 1), 36);
      return () => clearTimeout(t);
    }
    if (receiving) return;
    const t = setTimeout(() => setRestored(true), 420);
    return () => clearTimeout(t);
  }, [reply, replyPieces, shown, reduced, receiving]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Follow the reply as it grows.
  useEffect(() => {
    const el = threadRef.current;
    if (el && messages.length) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [messages.length, shown, reduced]);

  const send = () => {
    if (!text.trim() || streaming) return;
    const segments = maskSegments(text, matches, kept);
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    const userId = `m${nextId.current++}`;
    const id = `m${nextId.current++}`;
    const write = (next: Partial<Message>) => setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...next } : m)));
    const sent = matches;
    let result: PiiReply;
    try {
      result = respond(flattenSegments(segments), controller.signal);
    } catch (e) {
      result = Promise.reject(e);
    }
    setMessages((list) => [...list, { id: userId, role: "user", segments }, { id, role: "assistant", segments: typeof result === "string" ? restoreSegments(result, sent) : [] }]);
    setShown(0);
    setRestored(false);
    setText("");
    setKept(new Set());
    if (typeof result === "string") return;
    setReceiving(true);
    const reply = result;
    (async () => {
      if (!isStream(reply)) {
        write({ segments: restoreSegments(await reply, sent) });
        return;
      }
      let acc = "";
      for await (const delta of reply) {
        if (controller.signal.aborted) return;
        acc += delta;
        write({ segments: restoreSegments(acc, sent) });
      }
    })()
      .catch((e: unknown) => {
        if (!controller.signal.aborted) write({ segments: [e instanceof Error && e.message ? e.message : "Something went wrong. Try again."], error: true });
      })
      .finally(() => {
        if (!controller.signal.aborted) setReceiving(false);
      });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const toggle = (key: string) =>
    setKept((set) => {
      const next = new Set(set);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const status = masking.length > 0 ? `${masking.length} ${masking.length === 1 ? "item" : "items"} will be masked. Press one to send it as is.` : tokens.length > 0 ? "Everything is sent as written." : "Nothing to mask.";

  return (
    <section aria-label={typeof title === "string" ? title : "Assistant"} data-slot="pii-redaction" data-state={streaming ? "streaming" : "idle"} className={cn("flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <header className="flex items-center gap-2 border-b py-2 pr-2 pl-4">
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4 flex-none text-muted-foreground">
          <path d="M8 1.75 2.75 3.5v4.1c0 3.05 2.2 5.55 5.25 6.65 3.05-1.1 5.25-3.6 5.25-6.65V3.5L8 1.75Z" />
          <path d="m5.75 8.25 1.5 1.5 3-3.25" />
        </svg>
        <h3 className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{title}</h3>
        <SegmentedControl
          size="sm"
          aria-label="Show the conversation as"
          value={view}
          onValueChange={(v) => setView(v as "you" | "model")}
          options={[
            { value: "you", label: "You see" },
            { value: "model", label: "Model sees" },
          ]}
        />
      </header>

      <div ref={threadRef} role="log" aria-label="Conversation" tabIndex={0} className="su-scroll-auto h-64 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]">
        {messages.length === 0 && (
          <p className="mx-auto max-w-72 pt-14 text-center text-[12.5px] leading-relaxed text-muted-foreground">
            {emptyText ?? "Names, emails, numbers and keys are swapped for placeholders before anything leaves the browser. Replies are filled back in here."}
          </p>
        )}
        {messages.map((m) => {
          const live = m === reply && m.role === "assistant";
          if (m.role === "user")
            return (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[88%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-[13.5px] leading-6 [overflow-wrap:anywhere]">
                  <Segments masked={modelView} segments={m.segments} />
                </p>
              </div>
            );
          const waiting = live && receiving && m.segments.length === 0;
          return (
            <p key={m.id} role={m.error ? "alert" : undefined} aria-busy={live && (streaming || !restored) ? true : undefined} className={cn("text-[13.5px] leading-6 [overflow-wrap:anywhere]", m.error ? "text-red-700 dark:text-red-300" : "text-foreground/90")}>
              {waiting ? (
                <span className="inline-flex items-center gap-1 py-2" aria-label="Writing a reply">
                  {[0, 1, 2].map((i) => (
                    <span key={i} style={{ animationDelay: `${i * 160}ms` }} className="size-1.5 rounded-full bg-muted-foreground/60 motion-safe:animate-pulse" />
                  ))}
                </span>
              ) : (
                <Segments hideSecrets masked={modelView || (live && !restored)} segments={live ? replyPieces.slice(0, shown) : m.segments} />
              )}
            </p>
          );
        })}
      </div>

      <div className="p-2 pt-0">
        <div className="rounded-xl border bg-muted/40 transition-[background-color,border-color,box-shadow] duration-(--su-dur-fast) focus-within:border-ring focus-within:bg-background focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_22%,transparent)] motion-reduce:transition-none">
          <div className="relative px-3 pt-2.5">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-2.5 bottom-0 overflow-hidden [scrollbar-gutter:stable]">
              <div ref={layerRef} className="whitespace-pre-wrap break-words text-[13.5px] leading-6 text-transparent pointer-coarse:text-base">
                <Highlights text={text} matches={matches} kept={kept} pointed={pointed} />
                {"\u200b"}
              </div>
            </div>
            <textarea
              ref={textareaRef}
              aria-label="Message"
              rows={2}
              value={text}
              placeholder={placeholder}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKeyDown}
              onScroll={(e) => {
                // Past its max height the textarea scrolls; the marks follow.
                if (layerRef.current) layerRef.current.style.transform = `translateY(${-e.currentTarget.scrollTop}px)`;
              }}
              className="relative block max-h-40 min-h-12 w-full resize-none overflow-y-auto bg-transparent text-[13.5px] leading-6 text-foreground caret-amber-600 outline-none [scrollbar-gutter:stable] placeholder:text-muted-foreground dark:caret-amber-400 pointer-coarse:text-base"
            />
          </div>
          <div className="flex items-end gap-2 p-2">
            <ul aria-label="Detected" className="flex min-h-7 min-w-0 flex-1 flex-wrap items-center gap-1">
              {tokens.map((t) => {
                const locked = t.kind === "secret";
                const keep = !locked && kept.has(keepKey(t));
                return (
                  <li key={t.token}>
                    <button
                      type="button"
                      aria-pressed={locked ? undefined : !keep}
                      aria-disabled={locked || undefined}
                      aria-label={locked ? `${t.token}: keys are always masked` : keep ? `${t.value} is sent as is. Press to mask it as ${t.token}` : `${t.value} is sent as ${t.token}. Press to send it as is`}
                      title={locked ? "Keys are always masked" : `${KIND_WORD[t.kind]}: ${t.value}`}
                      onClick={locked ? undefined : () => toggle(keepKey(t))}
                      onFocus={() => setPointed(t.token)}
                      onBlur={() => setPointed(null)}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(t.token)}
                      onPointerLeave={() => setPointed(null)}
                      className={cn(
                        "inline-flex h-6 items-center gap-1 rounded-full px-2 font-mono text-[11px] transition-colors duration-(--su-dur-fast) motion-safe:animate-[su-pop_var(--su-dur-fast)_var(--su-ease-out)_both] pointer-coarse:h-8",
                        keep
                          ? "text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] hover:text-foreground"
                          : "bg-amber-500/14 text-amber-900 shadow-[inset_0_0_0_1px_rgb(245_158_11/0.35)] dark:bg-amber-400/15 dark:text-amber-200",
                        !keep && !locked && "hover:bg-amber-500/22 dark:hover:bg-amber-400/22",
                        locked && "cursor-default",
                        focusRing,
                      )}
                    >
                      <KindGlyph kind={t.kind} />
                      <span className={cn(keep && "line-through")}>{t.token}</span>
                      {locked && (
                        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="-mr-0.5 size-2.5 opacity-70">
                          <rect x="3.25" y="7" width="9.5" height="6.75" rx="1.5" />
                          <path d="M5.25 7V5.25a2.75 2.75 0 0 1 5.5 0V7" />
                        </svg>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <Button
              size="sm"
              aria-label="Send"
              disabled={!text.trim() || streaming}
              onClick={send}
              className="rounded-full pointer-coarse:size-10"
              icon={
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 13V3.5M3.75 7.5 8 3.25l4.25 4.25" />
                </svg>
              }
            />
          </div>
        </div>
        <p aria-live="polite" className="flex min-h-7 items-center px-2 text-[12px] text-muted-foreground">
          {status}
        </p>
      </div>
    </section>
  );
}

export default PiiRedaction;
