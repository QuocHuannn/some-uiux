"use client";

/**
 * ToneTuner: steer a written reply with a few dials instead of a prompt. Voice chips and two three-step sliders
 * (formality and detail) ask your model for a rewrite after the last change settles; only the sentences that changed
 * fade out and back in, so the rest of the message stays still. Words the first draft did not have can be
 * marked, the header counts them, and Copy takes the version on screen. The rewrite is your callback: the component
 * builds the instructions, aborts superseded requests and shows rewriting, done and failed states.
 */
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type ToneLevel = 0 | 1 | 2;

export interface ToneValue {
  formality: ToneLevel;
  detail: ToneLevel;
  /** A voice id from `voices`, or null for none. */
  voice: string | null;
}

export interface ToneVoice {
  id: string;
  label: string;
  /** How the model should sound, added to the instructions: "upbeat and light". */
  describe: string;
  icon?: ReactNode;
  /** Where the sliders jump when the chip is picked. */
  start?: Partial<Pick<ToneValue, "formality" | "detail">>;
}

export interface ToneRequest extends ToneValue {
  /** The original draft. */
  draft: string;
  /** A ready instruction for the model, from the settings. */
  instructions: string;
}

export interface ToneTunerProps {
  /** The original draft and the base of every rewrite. A blank line starts a paragraph; a lone line break stays as a break. */
  draft: string;
  /** Your model call: resolve with the rewritten plain text (same paragraph breaks). Superseded calls are aborted. */
  redraft: (request: ToneRequest, signal: AbortSignal) => Promise<string>;
  value?: ToneValue;
  /** Default { formality: 1, detail: 1, voice: null }; the draft is shown as is at these settings. */
  defaultValue?: ToneValue;
  /** Every chip press or slider step, before the wait. */
  onValueChange?: (value: ToneValue) => void;
  /** When a rewrite lands. */
  onRedraft?: (text: string, value: ToneValue) => void;
  onCopy?: (text: string) => void;
  /** The chips. Default Facts first, Apology first, Cheerful and By the book. */
  voices?: ToneVoice[];
  /** Who the message is for, in the header. */
  recipient?: { name: string; subject?: string; image?: string };
  /** Mark the words the first draft did not have. */
  markNew?: boolean;
  /** Default true. */
  defaultMarkNew?: boolean;
  onMarkNewChange?: (show: boolean) => void;
  /** How long the dials must rest, in ms, before a request goes out. Default 250. */
  settleMs?: number;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  facts: (
    <svg {...svg}>
      <rect x="2.75" y="3.5" width="10.5" height="9.75" rx="1.5" />
      <path d="M2.75 6.75h10.5M5.5 2.25v2.5M10.5 2.25v2.5" />
    </svg>
  ),
  apology: (
    <svg {...svg}>
      <path d="M3 3.75h10v6.5H7.25L4.5 12.5v-2.25H3z" />
    </svg>
  ),
  cheer: (
    <svg {...svg}>
      <circle cx="8" cy="8" r="2.5" />
      <path d="M8 2v1.5M8 12.5V14M2 8h1.5M12.5 8H14M3.75 3.75l1 1M11.25 11.25l1 1M12.25 3.75l-1 1M4.75 11.25l-1 1" />
    </svg>
  ),
  book: (
    <svg {...svg}>
      <path d="M8 2.5l5 3H3zM3.5 6.5h9M4.75 6.5v5M8 6.5v5M11.25 6.5v5M2.5 13.25h11" />
    </svg>
  ),
  check: (
    <svg {...svg}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  draft: (
    <svg {...svg}>
      <path d="M4.25 2.75h5l2.5 2.5v8H4.25z" />
      <path d="M6 8.25h4M6 10.5h2.5" />
    </svg>
  ),
  alert: (
    <svg {...svg}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 5v3.25M8 10.75v.25" />
    </svg>
  ),
};

export const TONE_VOICES: ToneVoice[] = [
  { id: "facts", label: "Facts first", describe: "opening with the date, the time and what happens next", icon: I.facts, start: { detail: 2 } },
  { id: "apology", label: "Apology first", describe: "opening with one sincere apology before the details", icon: I.apology },
  { id: "cheer", label: "Cheerful", describe: "upbeat and light, without jokes or exclamation marks", icon: I.cheer, start: { formality: 0, detail: 0 } },
  { id: "book", label: "By the book", describe: "precise and formal, the way an official notice reads", icon: I.book, start: { formality: 2, detail: 2 } },
];

const FORMALITY = ["Chatty", "Plain", "Polished"] as const;
const DETAIL = ["Brief", "Standard", "Thorough"] as const;

/** The instruction the component sends with every rewrite. */
export function toneInstructions(s: ToneValue, voices: ToneVoice[] = TONE_VOICES) {
  const voice = voices.find((v) => v.id === s.voice);
  return [
    `Rewrite the message below. Keep every fact, number, date and name exactly as written.`,
    `Formality: ${FORMALITY[s.formality].toLowerCase()}. Length: ${DETAIL[s.detail].toLowerCase()}.`,
    voice ? `Voice: ${voice.describe}.` : "",
    "Return plain text with the same paragraph breaks.",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Paragraphs (blank-line separated) of lines (single breaks) of sentences (ending at . ! ? and a space). */
function sentences(text: string): string[][][] {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.split("\n").map((line) => line.split(/(?<=[.!?])\s+(?=\S)/).filter((x) => x.trim().length > 0)));
}
const sentenceMap = (text: string) => {
  const out = new Map<string, string>();
  sentences(text).forEach((p, i) => p.forEach((line, l) => line.forEach((x, j) => out.set(`${i}.${l}.${j}`, x))));
  return out;
};

const words = (s: string) => s.split(/\s+/).filter(Boolean);
const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}$%]/gu, "");

/** Which words of `next` are not in the longest common word sequence with `base` (an O(n×m) table). */
export function changedWords(base: string, next: string): boolean[] {
  const a = words(base).map(norm);
  const b = words(next).map(norm);
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out = new Array<boolean>(b.length).fill(true);
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out[j] = false;
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }
  return out;
}

const same = (a: ToneValue, b: ToneValue) => a.formality === b.formality && a.detail === b.detail && a.voice === b.voice;
const FADE_OUT = 100;

export function ToneTuner({
  draft: text,
  redraft,
  value: valueProp,
  defaultValue = { formality: 1, detail: 1, voice: null },
  onValueChange,
  onRedraft,
  onCopy,
  voices = TONE_VOICES,
  recipient,
  markNew: showProp,
  defaultMarkNew = true,
  onMarkNewChange,
  settleMs = 250,
  className,
}: ToneTunerProps) {
  const uid = useId();
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [showOwn, setShowOwn] = useState(defaultMarkNew);
  const show = showProp ?? showOwn;
  const [base] = useState(defaultValue);

  // What is on screen, the sentences fading out before a swap, and the ones fading in after it.
  const [shown, setShown] = useState(text);
  const [leaving, setLeaving] = useState<Set<string>>(() => new Set());
  const [arriving, setArriving] = useState<{ keys: Set<string>; turn: number }>({ keys: new Set(), turn: 0 });
  // The outcome of the last request, tagged with the settings it was for: anything newer is still rewriting.
  const [result, setResult] = useState<{ key: string; kind: "done" | "error"; error?: string }>({ key: "", kind: "done" });
  const [note, setNote] = useState("");
  // Bumped by every settings change and by Try again, so an old outcome for the same settings never shows as current.
  const [turn, setTurn] = useState(0);

  const shownRef = useRef(shown);
  const messageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    shownRef.current = shown;
  });
  const swapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(swapTimer.current), []);

  const land = (next: string, settings: ToneValue | null) => {
    const before = sentenceMap(shownRef.current);
    const after = sentenceMap(next);
    const changed = new Set<string>();
    for (const [k, v] of after) if (before.get(k) !== v) changed.add(k);
    for (const [k, v] of before) if (after.get(k) !== v) changed.add(k);
    clearTimeout(swapTimer.current);
    if (prefersReducedMotion() || changed.size === 0) {
      setShown(next);
      setLeaving(new Set());
    } else {
      // Every changed sentence fades out together, swaps while unseen, then fades in: the paragraph reflows once.
      setLeaving(changed);
      swapTimer.current = setTimeout(() => {
        setShown(next);
        setLeaving(new Set());
        setArriving((a) => ({ keys: changed, turn: a.turn + 1 }));
      }, FADE_OUT);
    }
    if (settings) onRedraft?.(next, settings);
  };

  // A settled change asks for a rewrite; a newer change aborts the one in flight. Back at the starting settings the
  // draft itself returns after the same wait, without a call.
  const request = useEffectEvent((settings: ToneValue, key: string, signal: AbortSignal) => {
    if (same(settings, base)) return () => land(text, null);
    return () =>
      redraft({ ...settings, draft: text, instructions: toneInstructions(settings, voices) }, signal).then(
        (next) => {
          if (signal.aborted) return;
          land(next, settings);
          setResult({ key, kind: "done" });
          const v = voices.find((x) => x.id === settings.voice);
          setNote(`Redrafted: ${[v?.label, FORMALITY[settings.formality], DETAIL[settings.detail]].filter(Boolean).join(", ").toLowerCase()}`);
        },
        (e: unknown) => {
          if (signal.aborted) return;
          const msg = e instanceof Error && e.message ? e.message : "The model didn't answer.";
          setResult({ key, kind: "error", error: msg });
          setNote(`Rewrite failed. ${msg}`);
        },
      );
  });
  const { formality, detail, voice } = value;
  const key = `${formality}|${detail}|${voice ?? ""}|${turn}`;
  const atStart = same(value, base);
  const phase = atStart ? "original" : result.key === key ? result.kind : "busy";
  const error = result.error ?? "";
  useEffect(() => {
    const c = new AbortController();
    const call = request({ formality, detail, voice }, key, c.signal);
    const t = setTimeout(call, settleMs);
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [formality, detail, voice, key, settleMs]);

  const set = (next: ToneValue) => {
    if (same(next, value)) return;
    setTurn((n) => n + 1);
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const pickVoice = (v: ToneVoice) => {
    if (value.voice === v.id) set({ ...value, voice: null });
    else set({ formality: v.start?.formality ?? value.formality, detail: v.start?.detail ?? value.detail, voice: v.id });
  };

  const marks = useMemo(() => changedWords(text, shown), [text, shown]);
  // Paragraphs of lines of sentences of words, each word with its mark (words are counted across the message).
  const doc = useMemo(() => {
    let w = 0;
    return sentences(shown).map((p) => p.map((line) => line.map((x) => words(x).map((word) => ({ word, changed: marks[w++] ?? false })))));
  }, [shown, marks]);
  const changedCount = marks.filter(Boolean).length;
  const total = marks.length;
  const statusText =
    phase === "busy" ? "Redrafting" : phase === "error" ? "Rewrite failed" : phase === "done" ? "Redrafted" : "Your draft";
  const settingsText = [voices.find((v) => v.id === value.voice)?.label, FORMALITY[value.formality], DETAIL[value.detail]].filter(Boolean).join(" · ");

  return (
    <section aria-labelledby={`${uid}-title`} aria-busy={phase === "busy" || undefined} className={cn("@container w-full max-w-[640px] rounded-2xl border bg-card text-card-foreground", className)}>
      <header className="flex items-center gap-3 border-b px-4 py-3 @[520px]:px-5">
        {recipient && (
          <span aria-hidden="true" className="grid size-9 flex-none place-items-center overflow-hidden rounded-full bg-muted text-[12px] font-medium text-muted-foreground">
            {recipient.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- any portrait URL the caller passes
              <img src={recipient.image} alt="" className="size-full object-cover" />
            ) : (
              recipient.name
                .split(/\s+/)
                .map((p) => p[0])
                .slice(0, 2)
                .join("")
            )}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 id={`${uid}-title`} className="truncate text-[13.5px] font-medium">
            {recipient ? `To ${recipient.name}` : "Reply"}
          </h3>
          {recipient?.subject && <p className="truncate text-[12.5px] text-muted-foreground">{recipient.subject}</p>}
        </div>
        <p className="flex-none text-[12px] text-muted-foreground tabular-nums">
          {show && changedCount > 0 && <span className="mr-2 hidden @[400px]:inline">{`${changedCount} new`}</span>}
          {`${total} words`}
        </p>
      </header>

      {/* The dials sit above the message, so a longer or shorter rewrite never moves them under the pointer. */}
      <div className="flex flex-col gap-4 border-b bg-muted/30 px-4 py-4 @[520px]:px-5">
        {/* Two chips a row on narrow cards, all in one row once there is room, whatever the number of voices. */}
        <div role="group" aria-label="Voice" className="flex flex-wrap gap-1.5">
          {voices.map((v) => {
            const on = value.voice === v.id;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={on}
                onClick={() => pickVoice(v)}
                className={cn(
                  "inline-flex h-8 min-w-0 flex-1 basis-[calc(50%-3px)] items-center justify-center gap-1.5 rounded-full border px-2 text-[13px] transition-colors duration-(--su-dur-fast) pointer-coarse:h-10 @[560px]:basis-0 [&_svg]:size-3.5 [&_svg]:flex-none",
                  on ? "border-foreground bg-foreground font-medium text-background" : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                  focusRing,
                )}
              >
                {v.icon}
                <span className="truncate">{v.label}</span>
              </button>
            );
          })}
        </div>
        <div className="grid gap-4 @[520px]:grid-cols-2 @[520px]:gap-6">
          <Slider
            label="Formality"
            min={0}
            max={2}
            step={1}
            value={value.formality}
            onValueChange={(v) => set({ ...value, formality: v as ToneLevel })}
            formatValue={(v) => FORMALITY[v as ToneLevel] ?? String(v)}
            marks={FORMALITY.map((l, i) => ({ value: i, label: l }))}
            size="sm"
          />
          <Slider
            label="Detail"
            min={0}
            max={2}
            step={1}
            value={value.detail}
            onValueChange={(v) => set({ ...value, detail: v as ToneLevel })}
            formatValue={(v) => DETAIL[v as ToneLevel] ?? String(v)}
            marks={DETAIL.map((l, i) => ({ value: i, label: l }))}
            size="sm"
          />
        </div>
      </div>

      <div ref={messageRef} tabIndex={-1} className="px-4 py-4 text-[14px] leading-relaxed outline-none @[520px]:px-5" aria-label="Message" role="group">
        {doc.map((p, i) => (
          <p key={i} className="mb-3 last:mb-0">
            {p.map((line, l) => (
              <span key={l}>
                {l > 0 && <br />}
                {line.map((parts, j) => {
                  const key = `${i}.${l}.${j}`;
                  return (
                    <span key={`${key}-${arriving.keys.has(key) ? arriving.turn : 0}`}>
                      {j > 0 && " "}
                      <span
                        className={cn(
                          "transition-opacity duration-100 ease-out motion-reduce:transition-none",
                          leaving.has(key) && "opacity-0",
                          arriving.keys.has(key) && "motion-safe:animate-[su-tone-tuner-in_160ms_var(--su-ease-out)_both]",
                        )}
                      >
                        {parts.map((x, k) => (
                          <span key={k}>
                            {k > 0 && " "}
                            {show && x.changed ? <mark className="rounded-[4px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_14%,transparent)] px-0.5 text-inherit">{x.word}</mark> : x.word}
                          </span>
                        ))}
                      </span>
                    </span>
                  );
                })}
              </span>
            ))}
          </p>
        ))}
      </div>

      {phase === "error" && <p className="border-t px-4 pt-3 text-[12.5px] text-red-600 @[520px]:px-5 dark:text-red-400">{error}</p>}
      <footer className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 @[520px]:px-5", phase !== "error" && "border-t")}>
        <p className={cn("flex min-w-0 items-center gap-1.5 text-[12.5px]", phase === "error" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          <span className={cn("size-3.5 flex-none", phase === "done" && "text-emerald-700 dark:text-emerald-400")}>{phase === "error" ? I.alert : phase === "done" ? I.check : I.draft}</span>
          {phase === "busy" ? <ShimmerText text="Redrafting" /> : <span className="flex-none">{statusText}</span>}
          {phase === "done" && <span className="hidden truncate @[520px]:inline">{`· ${settingsText}`}</span>}
          {phase === "error" && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                // Try again goes away once the rewrite lands: focus waits on the message it rewrites.
                messageRef.current?.focus();
                setTurn((n) => n + 1);
              }}
            >
              Try again
            </Button>
          )}
        </p>
        <div className="ml-auto flex items-center gap-3">
          <Switch
            checked={show}
            onCheckedChange={(v) => {
              if (showProp === undefined) setShowOwn(v);
              onMarkNewChange?.(v);
            }}
            label="Mark new words"
          />
          <CopyButton value={shown} label="Copy" onCopy={(t) => onCopy?.(t)} />
        </div>
      </footer>

      <p role="status" aria-live="polite" className="sr-only">
        {note}
      </p>
    </section>
  );
}

export default ToneTuner;
