"use client";
/** @registry name="stream-overlay" type="block" title="Stream Overlay" description="A live quiz for OBS or any browser source: transparent, safe-area aware, sized in container units, with live answer bars, a countdown ring and a top-5 leaderboard." */

import type { CSSProperties } from "react";
import { CheckGlyph } from "@/lib/some-uiux/quiz-glyphs";
import { choicesOf, type QuizQuestion, type QuizResponse } from "@/lib/some-uiux/quiz";
import { cn } from "@/lib/some-uiux/utils";

/** One leaderboard row. `move` is the places gained (positive) or lost (negative) since the last ranking. */
export type LeaderRow = { id: string; name: string; score: number; move?: number };

/**
 * Ranks rows by score, highest first, and works out each row's move against an earlier ranking.
 * `previous` is the order of ids before (best first); without it nobody moves.
 */
export function leaderboard(rows: readonly { id: string; name: string; score: number }[], previous?: readonly string[]): LeaderRow[] {
  const sorted = [...rows].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return sorted.map((r, i) => {
    const was = previous ? previous.indexOf(r.id) : -1;
    return { ...r, move: was < 0 ? 0 : was - i };
  });
}

export interface StreamOverlayProps {
  /** The question on screen. */
  question: QuizQuestion;
  /** Every response so far. The newest of each student counts. */
  responses: readonly QuizResponse[];
  /** Students in the class, for the answered count. */
  classSize: number;
  /** Drives the ring with question.timeLimitSec. Leave out for no ring. */
  secondsLeft?: number;
  /** Mark the right answer and show the explanation. */
  revealed?: boolean;
  /** Ranked rows with move. The top five show. Build it with leaderboard(). */
  leaderboard?: readonly LeaderRow[];
  /** 5% or 10% inside the frame. Default "action". */
  safe?: "action" | "title";
  /** Type and panel size, in container units. Default "md". */
  size?: "sm" | "md" | "lg";
  /** How dark the glass is, 0 to 1. Default 0.62. */
  scrim?: number;
  /** Bar and ring tint. Default #60a5fa. */
  accent?: string;
  /** Draw the frame edge and the safe area. */
  guides?: boolean;
  className?: string;
}

const UNIT = { sm: 0.78, md: 0.9, lg: 1.08 } as const;
const LETTERS = "ABCDEFGH";
const pct = (n: number, of: number) => (of > 0 ? Math.round((n / of) * 100) : 0);

const Arrow = ({ up }: { up: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[calc(var(--u)*1.2)]">
    <path d={up ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
  </svg>
);

/** The quiz drawn for the audience: no controls, no background, ready for a browser source. */
export function StreamOverlay({ question: q, responses, classSize, secondsLeft, revealed = false, leaderboard: board, safe = "action", size = "md", scrim = 0.62, accent = "#60a5fa", guides = false, className }: StreamOverlayProps) {
  // The newest answer of each student to this question.
  const latest = new Map<string, QuizResponse>();
  for (const r of responses) {
    const prev = latest.get(r.studentId);
    if (r.questionId === q.id && (!prev || r.atMs >= prev.atMs)) latest.set(r.studentId, r);
  }
  const answered = latest.size;
  const choices = choicesOf(q);
  const counts = new Map<string, number>();
  for (const r of latest.values()) for (const v of r.value) counts.set(v, (counts.get(v) ?? 0) + 1);
  const top = Math.max(1, ...choices.map((c) => counts.get(c.id) ?? 0));
  const inset = safe === "title" ? 10 : 5;
  const rows = (board ?? []).slice(0, 5);
  const limit = q.timeLimitSec;
  const ring = secondsLeft !== undefined && limit ? Math.max(0, Math.min(1, secondsLeft / limit)) : null;
  const glass = `color-mix(in oklab, black ${Math.round(scrim * 100)}%, transparent)`;

  return (
    <div
      role="region"
      aria-label="Live quiz"
      className={cn("dark pointer-events-none absolute inset-0 select-none font-sans text-white", className)}
      style={{ containerType: "size" } as CSSProperties}
    >
      {guides && (
        <>
          <div aria-hidden="true" className="absolute inset-0 border border-dashed border-white/60" />
          <div aria-hidden="true" className="absolute border border-dashed border-sky-300/80" style={{ inset: `${inset}cqh ${inset}cqw` }} />
        </>
      )}
      <div className="absolute inset-0" style={{ padding: `${inset}cqh ${inset}cqw`, ["--u" as string]: `calc(${UNIT[size]} * 1cqw)` } as CSSProperties}>
        <div className="relative size-full">
          <section
            aria-label="Question"
            className="absolute bottom-0 left-0 flex w-[calc(var(--u)*59)] @max-[560px]:w-full flex-col gap-[calc(var(--u)*1.5)] rounded-[calc(var(--u)*1.5)] p-[calc(var(--u)*2)] backdrop-blur-md shadow-[0_0_0_1px_rgb(255_255_255/0.12)]"
            style={{ background: glass }}
          >
            <header className="flex items-start justify-between gap-[calc(var(--u)*2)]">
              <div className="min-w-0">
                <p className="mb-[calc(var(--u)*0.6)] text-[length:max(11px,calc(var(--u)*1.25))] leading-none tracking-wide text-white/70 uppercase tabular-nums">
                  <span className="tabular-nums">{answered}</span>/{classSize} answered
                </p>
                <h2 className="text-[length:max(13px,calc(var(--u)*2.5))] leading-[1.15] font-semibold tracking-[-0.015em] text-balance">{q.prompt}</h2>
              </div>
              {ring !== null && (
                <div role="timer" aria-label={`${secondsLeft} seconds left`} className="relative size-[max(30px,calc(var(--u)*6.2))] flex-none">
                  <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
                    <circle cx="50" cy="50" r="44" fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="9" />
                    <circle cx="50" cy="50" r="44" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ring} strokeWidth="9" strokeLinecap="round" className="transition-[stroke-dashoffset,stroke] duration-1000 ease-linear motion-reduce:transition-none" style={{ stroke: accent }} />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center text-[length:max(11px,calc(var(--u)*2.3))] leading-none font-semibold tabular-nums">{secondsLeft}</span>
                </div>
              )}
            </header>
            {choices.length > 0 && (
              <ul className="grid grid-cols-2 gap-[calc(var(--u)*1)]">
                {choices.map((c, i) => {
                  const n = counts.get(c.id) ?? 0;
                  const right = revealed && q.answer.includes(c.id);
                  return (
                    <li
                      key={c.id}
                      className={cn(
                        "relative flex items-center gap-[calc(var(--u)*1)] overflow-hidden rounded-[calc(var(--u)*0.9)] bg-white/8 px-[calc(var(--u)*1.1)] py-[calc(var(--u)*1)] text-[length:max(11px,calc(var(--u)*1.75))] leading-none transition-[opacity,box-shadow] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                        revealed && !right && "opacity-45",
                        right && "shadow-[0_0_0_1px_rgb(110_231_183/0.7)]",
                      )}
                    >
                      <span aria-hidden="true" className="absolute inset-0 origin-left transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ transform: `scaleX(${n / top})`, background: `color-mix(in oklab, ${right ? "rgb(52 211 153)" : accent} 42%, transparent 58%)` }} />
                      <span className="relative grid size-[max(18px,calc(var(--u)*2.7))] flex-none place-items-center rounded-[calc(var(--u)*0.6)] bg-white/14 font-mono text-[length:max(11px,calc(var(--u)*1.4))]">{LETTERS[i]}</span>
                      <span className="relative min-w-0 flex-1 truncate">{c.label}</span>
                      {right && (
                        <span className="relative size-[calc(var(--u)*1.8)] flex-none text-emerald-300">
                          <CheckGlyph size={undefined} className="size-full" />
                          <span className="sr-only">Right answer</span>
                        </span>
                      )}
                      <span className="relative w-[max(52px,calc(var(--u)*7))] flex-none text-right text-[length:max(11px,calc(var(--u)*1.5))] text-white/80 tabular-nums">
                        <span className="tabular-nums">{n}</span> · {pct(n, answered)}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p aria-live="polite" className={cn("text-[length:max(11px,calc(var(--u)*1.5))] leading-snug text-white/85 transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", revealed && q.explanation ? "opacity-100" : "opacity-0")} style={{ minHeight: "calc(var(--u) * 2.2)" }}>
              {q.explanation}
            </p>
          </section>

          {rows.length > 0 && (
            <section aria-label="Leaderboard" className="absolute top-0 right-0 @max-[560px]:hidden w-[calc(var(--u)*23)] rounded-[calc(var(--u)*1.5)] p-[calc(var(--u)*1.4)] backdrop-blur-md shadow-[0_0_0_1px_rgb(255_255_255/0.12)]" style={{ background: glass }}>
              <h3 className="mb-[calc(var(--u)*1)] text-[length:calc(var(--u)*1.25)] leading-none tracking-wide text-white/70 uppercase">Top 5</h3>
              <ol className="relative" style={{ height: "calc(var(--u) * 18.5)" }}>
                {rows.map((r, i) => {
                  const m = r.move ?? 0;
                  return (
                    <li key={r.id} className="absolute inset-x-0 top-0 flex h-[calc(var(--u)*3.7)] items-center gap-[calc(var(--u)*0.9)] text-[length:calc(var(--u)*1.6)] transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ transform: `translateY(${i * 100}%)` }}>
                      <span className="grid size-[calc(var(--u)*2.6)] flex-none place-items-center rounded-full bg-white/14 text-[length:calc(var(--u)*1.3)] font-semibold tabular-nums">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{r.name}</span>
                      <span className={cn("flex w-[calc(var(--u)*2.6)] flex-none items-center justify-end gap-[calc(var(--u)*0.2)] text-[length:calc(var(--u)*1.2)] font-semibold tabular-nums transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", m === 0 ? "opacity-0" : "opacity-100", m > 0 ? "text-emerald-300" : "text-rose-300")}>
                        <Arrow up={m > 0} />
                        {Math.abs(m)}
                        <span className="sr-only">{m > 0 ? ` up ${m}` : m < 0 ? ` down ${-m}` : ""}</span>
                      </span>
                      <span className="tabular-nums w-[calc(var(--u)*5.4)] flex-none text-right text-[length:calc(var(--u)*1.5)] font-medium">{r.score}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default StreamOverlay;
