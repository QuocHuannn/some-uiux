"use client";
/** @registry name="score-survey" type="ui" title="Score Survey" description="One question answered with a number, 0 to 10 in a row or a few steps on an arc, then a second question that depends on the score. The note stays when you change your mind, and a failed send keeps everything." */
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/nps-strip/nps-strip.tsx and components/effort-dial/effort-dial.tsx at 5752467.
   Rewritten for some-uiux: both looks on one set of native radios, no traffic-light colours before you answer and no name
   for the group you landed in, follow-ups by score, saving and failure, and the answer stays on show after sending. */

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Fold, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Textarea } from "../textarea";

export interface ScoreFollowUp {
  /** Shown for scores up to and including this one, unless an earlier entry already covers it. */
  upTo: number;
  question: string;
  placeholder?: string;
}

export interface ScoreAnswer {
  score: number;
  note: string;
}

export interface ScoreSurveyProps {
  question: ReactNode;
  description?: ReactNode;
  /** "row" is a strip of numbers; "arc" is a gauge for three to seven steps. Default "row". */
  look?: "row" | "arc";
  min?: number;
  max?: number;
  /** What the two ends mean. They are written under the scale and read with the first and last score. */
  low?: string;
  high?: string;
  /** A word for each score from `min` up. The arc shows it in the middle. */
  words?: readonly string[];
  /** The second question, by score. A score past the last `upTo` asks nothing. */
  followUps?: readonly ScoreFollowUp[];
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (score: number) => void;
  /** Return the promise: the button waits, and if it rejects the score and the note stay. */
  onSubmit?: (answer: ScoreAnswer) => void | Promise<unknown>;
  submitLabel?: string;
  /** Shown in place of the second question once sent. */
  thanks?: string | ((answer: ScoreAnswer) => string);
  errorText?: string;
  /** Heading level of the question. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

interface ScaleProps {
  name: string;
  scores: number[];
  score: number | null;
  nameOf: (s: number) => string;
  wordOf: (s: number) => string | undefined;
  locked: boolean;
  sent: boolean;
  onPick: (s: number) => void;
}

/** The radios of a scale. They fill their cell and are see-through, so the cell is the thing you press. */
function Radio({ scale, score, onFocus, onBlur }: { scale: ScaleProps; score: number; onFocus?: (visible: boolean) => void; onBlur?: () => void }) {
  return (
    <input
      type="radio"
      name={scale.name}
      value={score}
      checked={scale.score === score}
      // Locked while sending, but still focusable: the keyboard keeps its place if sending fails.
      aria-disabled={scale.locked || undefined}
      disabled={scale.sent}
      onChange={() => !scale.locked && scale.onPick(score)}
      onFocus={(e) => onFocus?.(e.currentTarget.matches(":focus-visible"))}
      onBlur={onBlur}
      aria-label={scale.nameOf(score)}
      className={cn("absolute inset-0 m-0 size-full cursor-pointer appearance-none opacity-0", (scale.locked || scale.sent) && "cursor-default")}
    />
  );
}

function Row(scale: ScaleProps) {
  const { scores, score, sent } = scale;
  const n = scores.length;
  const at = score === null ? -1 : scores.indexOf(score);
  const vars = { "--su-i": Math.max(0, at), "--su-rest": `${(100 * (n - at - 1)) / n}%`, gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` } as CSSProperties;
  return (
    <div className="relative grid rounded-xl bg-muted" style={vars}>
      {/* Everything up to the score. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-xl bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_13%,transparent)] transition-[clip-path] duration-(--su-dur-glide) ease-(--su-ease-glide) [clip-path:inset(0_var(--su-rest)_0_0)] motion-reduce:transition-none rtl:[clip-path:inset(0_0_0_var(--su-rest))]"
      />
      <span
        aria-hidden="true"
        style={{ width: `${100 / n}%` }}
        className={cn(
          "absolute inset-y-0 start-0 translate-x-[calc(var(--su-i)*100%)] transition-[translate,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none rtl:translate-x-[calc(var(--su-i)*-100%)]",
          at < 0 && "opacity-0",
        )}
      >
        <span className="absolute inset-0 rounded-xl bg-[color:var(--su-accent,var(--primary))] forced-colors:bg-[Highlight]" />
      </span>
      {scores.map((s) => (
        <span key={s} className="group/cell relative grid h-10 place-items-center rounded-xl has-[:focus-visible]:z-10 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-solid pointer-coarse:h-12">
          {s !== score && !sent && <span aria-hidden="true" className="absolute inset-0 rounded-xl bg-foreground/8 opacity-0 transition-opacity duration-(--su-dur-fast) group-hover/cell:opacity-100" />}
          <span
            aria-hidden="true"
            className={cn("relative text-[13.5px] font-medium tabular-nums transition-colors duration-(--su-dur) motion-reduce:transition-none", s === score ? "text-[color:var(--su-accent-foreground,var(--primary-foreground))]" : "text-foreground")}
          >
            {s}
          </span>
          <Radio scale={scale} score={s} />
        </span>
      ))}
    </div>
  );
}

/* The arc, in a 280 by 152 box: centre at the bottom middle, opening upward. */
const W = 280;
const H = 152;
const C = { x: 140, y: 142 };
const R = { out: 132, in: 94 };
// Rounded, so the server and the browser write the same path.
const at = (deg: number, r: number) => [Math.round((C.x - r * Math.cos((deg * Math.PI) / 180)) * 100) / 100, Math.round((C.y - r * Math.sin((deg * Math.PI) / 180)) * 100) / 100] as const;
const wedge = (from: number, to: number, out = R.out, inner = R.in) => `M${at(from, out)} A${out} ${out} 0 0 1 ${at(to, out)} L${at(to, inner)} A${inner} ${inner} 0 0 0 ${at(from, inner)} Z`;
/** The same wedge as a clip for the cell you press, a little deeper than what is drawn. */
const cut = (from: number, to: number) => {
  const steps = Array.from({ length: 7 }, (_, i) => from + ((to - from) * i) / 6);
  return `polygon(${[...steps.map((d) => at(d, R.out + 6)), ...steps.reverse().map((d) => at(d, R.in - 12))].map(([x, y]) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`).join(", ")})`;
};

function Arc(scale: ScaleProps) {
  const { scores, score, wordOf } = scale;
  const [focus, setFocus] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const span = 180 / scores.length;
  const i = score === null ? -1 : scores.indexOf(score);
  const near = hover ?? score;
  return (
    <div dir="ltr" className="relative mx-auto w-full max-w-[320px]" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        {scores.map((s, k) => {
          const [from, to] = [k * span + (k ? 0.9 : 0), (k + 1) * span - (k < scores.length - 1 ? 0.9 : 0)];
          const [x, y] = at((k + 0.5) * span, (R.out + R.in) / 2);
          return (
            <g key={s}>
              <path
                d={wedge(from, to)}
                strokeWidth="4"
                strokeLinejoin="round"
                className={cn(
                  "transition-[fill,stroke] duration-(--su-dur) motion-reduce:transition-none",
                  k === i
                    ? "fill-[var(--su-accent,var(--primary))] stroke-[var(--su-accent,var(--primary))]"
                    : hover === s
                      ? "fill-[color-mix(in_srgb,var(--foreground)_18%,var(--muted))] stroke-[color-mix(in_srgb,var(--foreground)_18%,var(--muted))]"
                      : k < i
                        ? "fill-[color-mix(in_srgb,var(--su-accent,var(--primary))_18%,var(--muted))] stroke-[color-mix(in_srgb,var(--su-accent,var(--primary))_18%,var(--muted))]"
                        : "fill-muted stroke-muted",
                )}
              />
              {focus === s && <path d={wedge(from - 1, to + 1, R.out + 6, R.in - 6)} fill="none" strokeWidth="2" strokeLinejoin="round" className="stroke-ring" />}
              <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className={cn("text-[14px] font-medium tabular-nums transition-[fill] duration-(--su-dur) motion-reduce:transition-none", k === i ? "fill-[var(--su-accent-foreground,var(--primary-foreground))]" : "fill-foreground")}>
                {s}
              </text>
            </g>
          );
        })}
        {/* The pointer rides the inside of the arc to the answer. */}
        <g
          style={{ transform: `rotate(${i < 0 ? 0 : (i + 0.5) * span - 90}deg)`, transformOrigin: `${C.x}px ${C.y}px` }}
          className={cn("transition-[transform,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", i < 0 && "opacity-0")}
        >
          <path d={`M${C.x} ${C.y - R.in + 7}l5.5 9h-11Z`} strokeWidth="2" strokeLinejoin="round" className="fill-foreground stroke-foreground" />
        </g>
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[22%] bottom-[7%] text-center">
        <p className={cn("text-[19px] leading-tight font-semibold tracking-[-0.01em] text-balance", near === null && "text-[15px] font-medium text-muted-foreground")}>
          <SwapText value={near ?? ""}>{near === null ? "Pick one" : (wordOf(near) ?? near)}</SwapText>
        </p>
      </div>
      {scores.map((s, k) => (
        <span key={s} className="absolute inset-0" style={{ clipPath: cut(k * span, (k + 1) * span) }} onPointerEnter={(e) => e.pointerType === "mouse" && !scale.locked && !scale.sent && setHover(s)} onPointerLeave={() => setHover(null)}>
          <Radio
            // A pick shows its own word, also when the mouse was left lying on another step.
            scale={{ ...scale, onPick: (v) => (setHover(null), scale.onPick(v)) }}
            score={s}
            onFocus={(v) => setFocus(v ? s : null)}
            onBlur={() => setFocus(null)}
          />
        </span>
      ))}
    </div>
  );
}

/** Takes the focus when it arrives, because the button that had it has gone. */
function Thanks({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <p ref={ref} tabIndex={-1} className="pt-4 text-[13.5px] leading-relaxed text-pretty outline-none">
      {children}
    </p>
  );
}

export function ScoreSurvey({
  question,
  description,
  look = "row",
  min = look === "arc" ? 1 : 0,
  max = look === "arc" ? 5 : 10,
  low,
  high,
  words,
  followUps = [],
  value,
  defaultValue = null,
  onValueChange,
  onSubmit,
  submitLabel = "Send",
  thanks = "Thank you. We read every answer.",
  errorText = "That didn’t send. Your answer is still here.",
  headingLevel = 3,
  className,
}: ScoreSurveyProps) {
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const scores = Array.from({ length: Math.max(1, max - min + 1) }, (_, i) => min + i);
  const [own, setOwn] = useState<number | null>(defaultValue);
  const score = value === undefined ? own : value;
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [answer, setAnswer] = useState<ScoreAnswer | null>(null);
  const sent = status === "sent";

  const ask = score === null ? undefined : [...followUps].sort((a, b) => a.upTo - b.upTo).find((f) => score <= f.upTo);
  // While it folds away the old question stays readable.
  const [lastAsk, setLastAsk] = useState(ask);
  if (ask && ask !== lastAsk && ask.question !== lastAsk?.question) setLastAsk(ask);
  const shown = ask ?? lastAsk;

  const wordOf = (s: number) => words?.[s - min];
  const nameOf = (s: number) => {
    const word = wordOf(s) ?? (s === min ? low : s === max ? high : undefined);
    return word ? `${s}, ${word}` : `${s}`;
  };

  const send = async () => {
    if (score === null || status === "sending" || sent) return;
    const out = { score, note: ask ? note.trim() : "" };
    setAnswer(out);
    try {
      const result = onSubmit?.(out);
      if (result && typeof result.then === "function") {
        setStatus("sending");
        await result;
      }
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  const scale: ScaleProps = {
    name: `${id}-score`,
    scores,
    score,
    nameOf,
    wordOf,
    locked: status === "sending",
    sent,
    onPick: (s) => {
      if (value === undefined) setOwn(s);
      onValueChange?.(s);
      setStatus("idle");
    },
  };

  return (
    <form
      data-slot="score-survey"
      aria-labelledby={`${id}-q`}
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
      className={cn("w-full max-w-md rounded-2xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", look === "arc" && "max-w-sm", className)}
    >
      <Heading id={`${id}-q`} className={cn("text-[16px] leading-snug font-semibold tracking-[-0.01em] text-balance", look === "arc" && "text-center")}>
        {question}
      </Heading>
      {description && <p className={cn("mt-1 text-[13px] leading-relaxed text-pretty text-muted-foreground", look === "arc" && "text-center")}>{description}</p>}
      <div role="radiogroup" aria-labelledby={`${id}-q`} className="mt-4">
        {look === "arc" ? <Arc {...scale} /> : <Row {...scale} />}
      </div>
      {(low || high) && (
        // The arc runs left to right in every script, and so do the words for its ends.
        <div aria-hidden="true" dir={look === "arc" ? "ltr" : undefined} className={cn("mt-2 flex justify-between gap-6 text-[12.5px] leading-snug text-muted-foreground", look === "arc" && "mx-auto max-w-[320px]")}>
          <span>{low}</span>
          <span className="text-end">{high}</span>
        </div>
      )}

      {/* Until there is a score there is nothing to send. */}
      <Fold open={score !== null && !sent} className="-mx-1 -mb-1">
        {/* The fold clips, so the room for the focus ring is inside it. */}
        <div className="px-1 pt-4 pb-1">
          <Fold open={!!ask} className="-mx-1">
            <div className="px-1 pt-0.5 pb-3">
              <label htmlFor={`${id}-note`} className="mb-1.5 block text-[13.5px] font-medium">
                <SwapText value={shown?.question ?? ""}>{shown?.question}</SwapText>
              </label>
              <Textarea id={`${id}-note`} autosize minRows={2} maxRows={6} value={note} readOnly={status === "sending"} placeholder={shown?.placeholder} onChange={(e) => setNote(e.target.value)} />
            </div>
          </Fold>
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
            {status === "failed" && (
              <p role="alert" className={cn("min-w-0 flex-1 basis-40 text-[13px] leading-snug", STATE_TEXT.failed)}>
                {errorText}
              </p>
            )}
            <Button type="submit" size="lg" loading={status === "sending"}>
              {status === "failed" ? "Try again" : submitLabel}
            </Button>
          </div>
        </div>
      </Fold>
      <Fold open={sent}>
        <Thanks>{answer && (typeof thanks === "function" ? thanks(answer) : thanks)}</Thanks>
      </Fold>
    </form>
  );
}

export default ScoreSurvey;
