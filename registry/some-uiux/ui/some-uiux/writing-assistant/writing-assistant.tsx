"use client";
/** @registry name="writing-assistant" type="ui" title="Writing Assistant" description="A compact writing helper for editors and sidebars: a cloud avatar, rewrites as a word-level diff you accept or discard, dictation, and the host's selected text handed in and out." */

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { TokenStream } from "@/components/ui/some-uiux/text-animation/token-stream";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { WritingAvatar, type AvatarState } from "./writing-avatar";
import {
  ACTION_LABEL,
  DEFAULT_SUGGESTIONS,
  SAMPLE_DRAFT,
  SAMPLE_TAKE,
  changeRatio,
  chunkWords,
  clip,
  countWords,
  sleep,
  standIn,
  wordDiff,
  type RewriteAction,
  type WritingSuggestion,
} from "./writing-assistant-utils";

export type { RewriteAction, WritingSuggestion } from "./writing-assistant-utils";

export interface RespondContext {
  selection: string;
  action?: RewriteAction;
  signal: AbortSignal;
}
export type RespondResult = string | Promise<string> | AsyncIterable<string>;

export interface WritingAssistantProps {
  /** The text highlighted in your editor. Rewrite actions act on it and are disabled when it is empty. */
  selection?: string;
  /** Your model call. For a rewrite action return the whole new text; a plain message may stream chunks. Without it a small stand-in writes while selection is left out; text of yours is never changed by it. */
  respond?: (message: string, ctx: RespondContext) => RespondResult;
  /** The person accepted a rewrite or inserted a draft: replace the selection with text. */
  onAccept?: (text: string, info: { action?: RewriteAction; original: string }) => void;
  /** The person undid an accepted rewrite: put original back. Without it Undo calls onAccept with the original. */
  onUndo?: (original: string) => void;
  suggestions?: WritingSuggestion[];
  /** Default "Margin". */
  name?: string;
  /** Default "Writing help in your draft". */
  tagline?: string;
  greeting?: ReactNode;
  /** Default "Ask, or select text and pick an action". */
  placeholder?: string;
  /** "auto" dictates with the Web Speech API and hides the button where the browser has none (the sample plays its take); "simulate" always plays it. */
  speech?: "auto" | "simulate";
  /** Dictation language (BCP 47). Default: the page language. */
  lang?: string;
  /** The words of the sample take. */
  simulatedTake?: string;
  /** Holds the avatar still. */
  paused?: boolean;
  className?: string;
}

type Status = "pending" | "accepted" | "undone" | "discarded";
type Msg =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; kind: "text"; text: string }
  | { id: number; role: "assistant"; kind: "rewrite"; action: RewriteAction; label: string; original: string; result: string; status: Status; view: "changes" | "result" }
  | { id: number; role: "assistant"; kind: "draft"; text: string; streaming: boolean; status: Status; original: string; copied?: boolean };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Check = () => (
  <svg {...S}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Undo = () => (
  <svg {...S}>
    <path d="M6 3.5 3 6.5l3 3M3.5 6.5H10a3 3 0 0 1 0 6H8" />
  </svg>
);
const Insert = () => (
  <svg {...S}>
    <path d="M8 2.5v7.5M5 7l3 3 3-3M3 13h10" />
  </svg>
);
const Copy = () => (
  <svg {...S}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
    <path d="M10.5 5.5v-1a1.75 1.75 0 0 0-1.75-1.75h-4A1.75 1.75 0 0 0 3 4.5v4.25a1.75 1.75 0 0 0 1.75 1.75h.75" />
  </svg>
);
const S24 = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", className: "size-4", "aria-hidden": true } as const;
const Mic = () => (
  <svg {...S24}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
const Send = () => (
  <svg {...S24}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </svg>
);
const Stop = () => (
  <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
    <rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor" />
  </svg>
);

const BUBBLE = "max-w-[90%] rounded-2xl px-3 py-2 text-[13.5px] leading-[1.55] break-words";
const USER_BUBBLE = `${BUBBLE} ml-auto rounded-br-md border border-border text-foreground`;
const USER_STYLE = { background: "color-mix(in srgb, var(--su-accent, var(--primary)) 13%, var(--card))", borderColor: "color-mix(in srgb, var(--su-accent, var(--primary)) 24%, transparent)" };
const NO_CHANGE = "That text already reads well, so I left it as it is.";
const WAVE_BARS = 14;

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
const speechCtor = (): (new () => SpeechRecognitionLike) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
const noSubscribe = () => () => {};
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

async function collect(r: RespondResult): Promise<string> {
  const v = await r;
  if (typeof v === "string") return v;
  let out = "";
  for await (const c of v) out += c;
  return out;
}

export function WritingAssistant(props: WritingAssistantProps) {
  // Data that comes after the sample starts afresh.
  return <WritingAssistantView key={props.respond || props.selection !== undefined ? "data" : "sample"} {...props} />;
}

function WritingAssistantView({
  selection: selectionProp,
  respond,
  onAccept,
  onUndo,
  suggestions = DEFAULT_SUGGESTIONS,
  name = "Margin",
  tagline = "Writing help in your draft",
  greeting,
  placeholder = "Ask, or select text and pick an action",
  speech = "auto",
  lang,
  simulatedTake = SAMPLE_TAKE,
  paused,
  className,
}: WritingAssistantProps) {
  const selection = selectionProp ?? "";
  // Answers come from respond. The stand-in writes only while there is no text of yours to change.
  const canWrite = !!respond || selectionProp === undefined;
  const pretends = !respond && selectionProp === undefined;
  const uid = useId();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [dictating, setDictating] = useState<{ transcript: string; simulated: boolean } | null>(null);
  const [mood, setMood] = useState<"happy" | "worried" | null>(null);
  const [tick, setTick] = useState(0);
  const [announce, setAnnounce] = useState("");
  const idRef = useRef(1);
  const ctrl = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const recog = useRef<SpeechRecognitionLike | null>(null);
  const moodTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // The server cannot know, so the button shows there and leaves after hydration where the browser has no recognition.
  const hears = useSyncExternalStore(noSubscribe, () => speechCtor() !== null, () => true);
  const canDictate = speech === "simulate" || pretends || hears;
  const hasSel = selection.trim() !== "";
  const nextId = () => idRef.current++;
  const patch = useCallback((id: number, fn: (m: Msg) => Msg) => setMsgs((all) => all.map((m) => (m.id === id ? fn(m) : m))), []);
  const feel = (m: "happy" | "worried") => {
    setMood(m);
    clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => setMood(null), m === "happy" ? 2200 : 2800);
  };
  useEffect(() => () => clearTimeout(moodTimer.current), []);

  // Autosize the message box; keep the log at its newest row.
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [text]);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, dictating?.transcript]);

  /* ── Sending ── */
  const send = useCallback(
    async (label: string, action?: RewriteAction) => {
      const message = label.trim();
      if (!message) return;
      ctrl.current?.abort();
      const c = new AbortController();
      ctrl.current = c;
      setMsgs((all) => [...all, { id: nextId(), role: "user", text: message }]);
      setBusy(true);
      setStreaming(false);
      setMood(null);
      try {
        const ctx: RespondContext = { selection, action, signal: c.signal };
        let source: RespondResult;
        if (respond) source = respond(message, ctx);
        else {
          await sleep(900, c.signal);
          source = action ? standIn(action, selection) : SAMPLE_DRAFT;
        }
        if (action) {
          const result = (await collect(source)).trim();
          if (c.signal.aborted) return;
          if (!result || result === selection.trim()) {
            setMsgs((all) => [...all, { id: nextId(), role: "assistant", kind: "text", text: NO_CHANGE }]);
            setAnnounce(`${name}: ${NO_CHANGE}`);
          } else {
            const ratio = changeRatio(wordDiff(selection, result));
            setMsgs((all) => [
              ...all,
              { id: nextId(), role: "assistant", kind: "rewrite", action, label: ACTION_LABEL[action] ?? action, original: selection, result, status: "pending", view: ratio > 0.5 ? "result" : "changes" },
            ]);
            setAnnounce(`${name}: ${ACTION_LABEL[action] ?? action}, ${countWords(selection)} to ${countWords(result)} words. Press Command or Control and Enter to accept.`);
          }
          return;
        }
        const id = nextId();
        setMsgs((all) => [...all, { id, role: "assistant", kind: "draft", text: "", streaming: true, status: "pending", original: selection }]);
        setStreaming(true);
        const add = (chunk: string) => patch(id, (m) => (m.role === "assistant" && m.kind === "draft" ? { ...m, text: m.text + chunk } : m));
        const v = await source;
        if (typeof v === "string") {
          for (const w of chunkWords(v)) {
            if (c.signal.aborted) break;
            add(w);
            await sleep(34, c.signal);
          }
        } else {
          for await (const chunk of v) {
            if (c.signal.aborted) break;
            add(chunk);
          }
        }
        patch(id, (m) => (m.role === "assistant" && m.kind === "draft" ? { ...m, streaming: false } : m));
        if (c.signal.aborted) return;
        setAnnounce(`${name}: draft ready. Press Command or Control and Enter to insert it.`);
      } catch (e) {
        if ((e as Error)?.name === "AbortError" || c.signal.aborted) {
          setMsgs((all) => all.map((m) => (m.role === "assistant" && m.kind === "draft" && m.streaming ? { ...m, streaming: false } : m)));
          return;
        }
        setMsgs((all) => [...all, { id: nextId(), role: "assistant", kind: "text", text: "Something went wrong. Try again." }]);
        setAnnounce(`${name}: something went wrong.`);
        feel("worried");
      } finally {
        if (ctrl.current === c) {
          ctrl.current = null;
          setBusy(false);
          setStreaming(false);
        }
      }
    },
    [respond, name, patch, selection],
  );

  const stop = () => {
    ctrl.current?.abort();
    ctrl.current = null;
    setBusy(false);
    setStreaming(false);
  };
  const submit = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    void send(t);
  };
  const pick = (s: WritingSuggestion) => {
    if (s.action) void send(s.label, s.action);
    else void send(s.prompt ?? s.label);
  };

  /* ── Cards ── */
  const accept = (m: Msg) => {
    if (m.role !== "assistant" || m.kind === "text" || m.status !== "pending") return;
    if (m.kind === "rewrite") onAccept?.(m.result, { action: m.action, original: m.original });
    else onAccept?.(m.text.trim(), { action: "draft", original: m.original });
    patch(m.id, (x) => (x.role === "assistant" && x.kind !== "text" ? { ...x, status: "accepted" } : x));
    feel("happy");
    setAnnounce(`${name}: applied to your text.`);
  };
  const discard = (m: Msg) => {
    if (m.role !== "assistant" || m.kind === "text" || m.status !== "pending") return;
    patch(m.id, (x) => (x.role === "assistant" && x.kind !== "text" ? { ...x, status: "discarded" } : x));
    setAnnounce(`${name}: discarded.`);
  };
  const undo = (m: Msg) => {
    if (m.role !== "assistant" || m.kind === "text" || m.status !== "accepted") return;
    if (onUndo) onUndo(m.original);
    else onAccept?.(m.original, { action: m.kind === "rewrite" ? m.action : "draft", original: m.original });
    patch(m.id, (x) => (x.role === "assistant" && x.kind !== "text" ? { ...x, status: "undone" } : x));
    setAnnounce(`${name}: undone, your original is back.`);
  };
  const pending = [...msgs].reverse().find((m) => m.role === "assistant" && m.kind !== "text" && m.status === "pending");

  /* ── Dictation ── */
  const finishDictation = useCallback((transcript: string) => {
    recog.current = null;
    setDictating(null);
    const t = transcript.trim();
    if (t) setText((prev) => (prev.trim() ? `${prev.trimEnd()} ${t}` : t));
    requestAnimationFrame(() => areaRef.current?.focus());
  }, []);

  const startDictation = () => {
    stop();
    const Ctor = speech === "auto" ? speechCtor() : null;
    if (!Ctor) {
      if (speech === "auto" && !pretends) return;
      setDictating({ transcript: "", simulated: true });
      return;
    }
    const r = new Ctor();
    r.lang = lang ?? (typeof document !== "undefined" ? document.documentElement.lang : "") ?? "";
    r.continuous = true;
    r.interimResults = true;
    let final = "";
    let heard = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const part = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += part;
        else interim += part;
      }
      heard = (final + interim).trim();
      setDictating({ transcript: heard, simulated: false });
    };
    r.onerror = () => {
      // Recognition failed (no microphone, permission denied): the sample plays its take, a real message keeps what was heard.
      if (!pretends) return finishDictation(heard);
      recog.current = null;
      setDictating({ transcript: "", simulated: true });
    };
    r.onend = () => {
      if (recog.current === r) finishDictation(heard);
    };
    recog.current = r;
    setDictating({ transcript: "", simulated: false });
    try {
      r.start();
    } catch {
      recog.current = null;
      setDictating(pretends ? { transcript: "", simulated: true } : null);
    }
  };
  const stopDictation = () => {
    const r = recog.current;
    if (r) {
      recog.current = null;
      // The words on screen are taken now. Anything it still says would open the panel again.
      r.onresult = r.onerror = r.onend = null;
      r.abort();
    }
    finishDictation(dictating?.transcript ?? "");
  };
  useEffect(
    () => () => {
      const r = recog.current;
      recog.current = null;
      r?.abort();
      ctrl.current?.abort();
    },
    [],
  );

  // The sample take: a word every ~210ms, then the dictation ends by itself.
  const simulated = dictating?.simulated ?? false;
  useEffect(() => {
    if (!simulated) return;
    const take = words(simulatedTake);
    let i = 0;
    const t = setInterval(() => {
      i++;
      if (i > take.length) {
        clearInterval(t);
        finishDictation(take.join(" "));
        return;
      }
      setDictating({ transcript: take.slice(0, i).join(" "), simulated: true });
    }, 210);
    return () => clearInterval(t);
  }, [simulated, simulatedTake, finishDictation]);
  useEffect(() => {
    if (!dictating || reduced()) return;
    const t = setInterval(() => setTick((n) => n + 1), 90);
    return () => clearInterval(t);
  }, [!!dictating]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Render ── */
  const state: AvatarState = dictating ? "listening" : mood ?? (streaming ? "speaking" : busy ? "thinking" : "idle");
  const empty = msgs.length === 0 && !dictating;
  const selId = `${uid}-sel`;
  const firstAction = suggestions.find((s) => s.action)?.id;
  const bars = useMemo(
    () => Array.from({ length: WAVE_BARS }, (_, i) => 0.22 + 0.78 * Math.abs(Math.sin(tick * 0.55 + i * 0.9) * Math.cos(tick * 0.21 + i * 0.37))),
    [tick],
  );

  const chips = (
    <div className={cn("flex flex-wrap gap-1.5", empty ? "mt-1" : "px-1")}>
      {suggestions.map((s) => {
        const noSel = !!s.action && !hasSel;
        const waiting = busy || !!dictating ? (s.action ? true : !!dictating) : false;
        const lead = !!s.action && hasSel && s.id === firstAction;
        return (
          <button
            key={s.id}
            type="button"
            disabled={noSel}
            aria-disabled={waiting || undefined}
            title={s.action && !hasSel ? "Select some text first" : undefined}
            onClick={() => !waiting && pick(s)}
            style={{
              ["--chip-hover" as string]: `color-mix(in srgb, var(--su-accent, var(--primary)) ${lead ? 14 : 8}%, transparent)`,
              ["--chip-edge" as string]: "color-mix(in srgb, var(--su-accent, var(--primary)) 45%, transparent)",
            }}
            className={cn(
              "h-7 shrink-0 rounded-full border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:bg-(--chip-hover) focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 aria-disabled:cursor-default aria-disabled:opacity-45",
              lead
                ? "border-(--chip-edge) bg-(--chip-hover) text-foreground"
                : !s.action && hasSel
                  ? "border-transparent bg-transparent text-muted-foreground"
                  : "bg-background/60",
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );

  const actions = (m: Extract<Msg, { kind: "rewrite" | "draft" }>) => {
    const row = "mt-3 flex gap-2 flex-wrap items-center gap-y-1.5";
    if (m.status === "pending") {
      const isDraft = m.kind === "draft";
      return (
        <div className="mt-3 flex gap-2 flex-col items-stretch @[22rem]:flex-row @[22rem]:items-center">
          <Button variant="primary" size="md" icon={isDraft ? <Insert /> : <Check />} disabled={isDraft && m.streaming} onClick={() => accept(m)}>
            <span className="inline-flex items-center gap-2">
              {isDraft ? (
                <>
                  <span className="@[22rem]:hidden">Insert into draft</span>
                  <span className="hidden @[22rem]:inline">Insert</span>
                </>
              ) : (
                "Accept"
              )}
              <span aria-hidden="true" className="hidden rounded-[5px] bg-current/15 px-1 py-px text-[11px] font-medium leading-4 tracking-wide opacity-80 @[22rem]:inline">
                ⌘↵
              </span>
            </span>
          </Button>
          <div className="flex items-center justify-between gap-1 @[22rem]:contents">
            {isDraft && (
              <Button
                variant="ghost"
                size="md"
                icon={<Copy />}
                onClick={async () => {
                  try {
                    await writeClipboard(m.text.trim());
                  } catch {
                    return;
                  }
                  patch(m.id, (x) => (x.role === "assistant" && x.kind === "draft" ? { ...x, copied: true } : x));
                  setTimeout(() => patch(m.id, (x) => (x.role === "assistant" && x.kind === "draft" ? { ...x, copied: false } : x)), 1500);
                }}
              >
                {m.copied ? "Copied" : "Copy"}
              </Button>
            )}
            <Button variant="ghost" size="md" onClick={() => discard(m)}>
              Discard
            </Button>
          </div>
        </div>
      );
    }
    if (m.status === "accepted")
      return (
        <div className={row}>
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium [&_svg]:size-3.5" style={{ color: "color-mix(in srgb, var(--su-accent, var(--primary)) 72%, var(--foreground))" }}>
            <Check /> {m.kind === "draft" ? "Inserted into your text" : "Applied to your text"}
          </span>
          <Button variant="ghost" size="xs" icon={<Undo />} onClick={() => undo(m)}>
            Undo
          </Button>
        </div>
      );
    return (
      <div className={row}>
        <span className="text-[12.5px] text-muted-foreground">{m.status === "undone" ? "Undone, your original is back" : "Discarded"}</span>
      </div>
    );
  };

  const card = (m: Extract<Msg, { kind: "rewrite" | "draft" }>) => {
    const dim = m.status === "discarded" || m.status === "undone";
    const body = m.kind === "rewrite" ? (dim ? m.original : m.result) : m.text;
    return (
      <div className="rounded-xl border border-border bg-background/70 p-3" data-status={m.status}>
        <div className="mb-2 flex items-center justify-between gap-2 text-[11.5px] font-medium text-muted-foreground">
          <span className="truncate">{m.kind === "rewrite" ? `${m.label} · ${countWords(m.original)} to ${countWords(m.result)} words` : "Draft"}</span>
          {m.kind === "rewrite" && m.status === "pending" && (
            <span role="group" aria-label="Show" className="flex shrink-0 rounded-[7px] bg-muted p-0.5">
              {(["changes", "result"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={m.view === v}
                  onClick={() => patch(m.id, (x) => (x.role === "assistant" && x.kind === "rewrite" ? { ...x, view: v } : x))}
                  className={cn(
                    "h-5 rounded-[5px] px-1.5 text-[11px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    m.view === v ? "bg-card text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]" : "hover:text-foreground",
                  )}
                >
                  {v === "changes" ? "Changes" : "Result"}
                </button>
              ))}
            </span>
          )}
        </div>
        {m.kind === "draft" ? (
          <TokenStream text={m.text} simulate={false} streaming={m.streaming} className={cn("text-[13.5px] leading-[1.6]", dim && "text-muted-foreground line-through decoration-muted-foreground/40")} />
        ) : m.status === "pending" && m.view === "changes" ? (
          <p className="text-[13.5px] leading-[1.6] break-words">
            {wordDiff(m.original, m.result).map((p, i, all) => {
              const sp = i < all.length - 1 ? " " : "";
              if (p.type === "same") return <span key={i}>{p.text}{sp}</span>;
              if (p.type === "del")
                return (
                  <span key={i}>
                    <del className="rounded-[3px] bg-red-500/10 px-0.5 text-muted-foreground decoration-red-500/60">{p.text}</del>
                    {sp}
                  </span>
                );
              return (
                <span key={i}>
                  <ins
                    className="rounded-[3px] px-0.5 no-underline [text-underline-offset:3px]"
                    style={{
                      background: "color-mix(in srgb, var(--su-accent, var(--primary)) 14%, transparent)",
                      textDecoration: "underline color-mix(in srgb, var(--su-accent, var(--primary)) 60%, transparent) 1.5px",
                    }}
                  >
                    {p.text}
                  </ins>
                  {sp}
                </span>
              );
            })}
          </p>
        ) : (
          <p className={cn("text-[13.5px] leading-[1.6] break-words", dim && "text-muted-foreground line-through decoration-muted-foreground/40")}>
            {body}
          </p>
        )}
        {actions(m)}
        {m.status === "pending" && <span className="sr-only">Press Command or Control and Enter to accept, Escape to discard.</span>}
      </div>
    );
  };

  return (
    <section
      aria-label={`${name}, writing assistant`}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && pending) {
          e.preventDefault();
          accept(pending);
        } else if (e.key === "Escape") {
          if (dictating) {
            e.preventDefault();
            stopDictation();
          } else if (pending) {
            e.preventDefault();
            discard(pending);
          }
        }
      }}
      className={cn(
        "@container relative isolate flex w-full max-w-[380px] flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-18px_rgb(0_0_0/0.25)]",
        className,
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40" style={{ background: "radial-gradient(70% 100% at 18% 0%, color-mix(in srgb, var(--su-accent, var(--primary)) 22%, transparent), transparent 75%)" }} />
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px" style={{ background: "linear-gradient(90deg, transparent, color-mix(in srgb, var(--su-accent, var(--primary)) 70%, transparent), transparent)" }} />
      <header className="flex items-center gap-3 px-4 pt-3.5">
        <div className="-ml-1 size-[54px] shrink-0">
          <WritingAvatar name={name} state={state} paused={paused} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold tracking-tight">{name}</div>
          <div className="truncate text-[12.5px] text-muted-foreground @max-[17rem]:hidden">{tagline}</div>
        </div>
      </header>

      <div ref={logRef} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions" className={cn("flex max-h-[min(26rem,60vh)] flex-col gap-2.5 overflow-y-auto px-4 pb-3 pt-3", canWrite && "min-h-[188px]")}>
        {empty && (
          <>
            {(canWrite || greeting) && <div className={`${BUBBLE} rounded-bl-md bg-muted`}>{greeting ?? `Hi, I’m ${name}. Select some text and I’ll tighten it, fix the tone or translate it. Or tell me what to write.`}</div>}
            {canWrite && chips}
          </>
        )}
        {msgs.map((m) =>
          m.role === "user" ? (
            <div key={m.id}>
              <div className={USER_BUBBLE} style={USER_STYLE}>
                <span className="sr-only">You: </span>
                {m.text}
              </div>
            </div>
          ) : m.kind === "text" ? (
            <div key={m.id} className={`${BUBBLE} w-fit rounded-bl-md bg-muted`}>
              <span className="sr-only">{name}: </span>
              {m.text}
            </div>
          ) : (
            <div key={m.id}>
              <span className="sr-only">{name}: </span>
              {card(m)}
            </div>
          ),
        )}
        {dictating && (
          <>
            {dictating.transcript && (
              <div className={`${USER_BUBBLE} opacity-90`} style={USER_STYLE}>
                {dictating.transcript}
                <span aria-hidden="true" className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[2px] bg-current/70" />
              </div>
            )}
            <div className="mt-auto flex items-center gap-3 rounded-xl border border-border px-3 py-2" style={{ background: "color-mix(in srgb, var(--su-accent, var(--primary)) 6%, transparent)", borderColor: "color-mix(in srgb, var(--su-accent, var(--primary)) 20%, var(--border))" }}>
              <span aria-hidden="true" className="flex h-7 items-center gap-[3px]">
                {bars.map((h, i) => (
                  <span
                    key={i}
                    className="h-7 w-[3px] origin-center rounded-full [scale:1_var(--h)] motion-reduce:[scale:1_0.45]"
                    style={{ ["--h" as string]: h.toFixed(3), backgroundColor: `color-mix(in srgb, var(--su-accent, var(--primary)) ${(50 + h * 45).toFixed(1)}%, transparent)` }}
                  />
                ))}
              </span>
              <div className="min-w-0 flex-1 text-[12.5px]">
                <div className="font-medium">Listening</div>
                <div className="truncate text-muted-foreground">{dictating.simulated ? "Sample take" : "Speak now"}</div>
              </div>
              <Button variant="secondary" size="xs" onClick={stopDictation}>
                Stop
              </Button>
            </div>
          </>
        )}
      </div>

      <footer className="flex flex-col gap-2 px-3 pb-3">
        {canWrite && !empty && chips}
        <div className="px-1 text-[11.5px] text-muted-foreground" id={selId}>
          {hasSel ? (
            <>
              Working on <span className="text-foreground/80">“{clip(selection)}”</span> · {countWords(selection)} words
            </>
          ) : (
            canWrite ? "Nothing selected. Highlight text in your draft to rewrite it." : "Nothing selected."
          )}
        </div>
        {canWrite && <div className="flex items-end gap-1.5 rounded-[14px] border bg-background/80 p-1.5 focus-within:border-(--su-focus)" style={{ ["--su-focus" as string]: "color-mix(in srgb, var(--su-accent, var(--primary)) 55%, var(--border))" }}>
          <textarea
            ref={areaRef}
            rows={1}
            value={text}
            placeholder={dictating ? "Dictating…" : placeholder}
            aria-label="Message"
            aria-describedby={selId}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            className="max-h-32 min-h-8 flex-1 resize-none bg-transparent px-2 py-1.5 text-[13.5px] leading-5 outline-none placeholder:text-muted-foreground"
          />
          {canDictate && <Button variant={dictating ? "primary" : "ghost"} size="md" aria-label="Dictate" aria-pressed={!!dictating} icon={<Mic />} onClick={() => (dictating ? stopDictation() : startDictation())} />}
          {busy ? (
            <Button variant="secondary" size="md" aria-label="Stop" icon={<Stop />} onClick={stop} />
          ) : (
            <Button variant="secondary" size="md" aria-label="Send" icon={<Send />} disabled={!text.trim()} onClick={submit} />
          )}
        </div>}
      </footer>
      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
    </section>
  );
}

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);

export default WritingAssistant;
