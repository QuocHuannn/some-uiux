"use client";
/** @registry name="photo-finish" type="ui" title="Photo Finish" description="Models race to answer the same prompt: lanes fill as answers stream, finishers pop into place with a rolling time, and a close finish opens a photo strip." */

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { isPhotoFinish, ordinal, placings, seconds, winnerOf, type Racer } from "./photo-finish-utils";

export { isPhotoFinish, placings, winnerOf, type Racer, type Placing } from "./photo-finish-utils";

function onMotionChange(changed: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}

export interface PhotoFinishProps {
  racers: Racer[];
  /** The first two finishing this close open the photo strip. Default 150. */
  photoMs?: number;
  /** Change it for a new race: places, the strip and the announcement reset. */
  raceKey?: string | number;
  /** Each lane becomes a button that opens that answer. */
  onRacerSelect?: (id: string) => void;
  /** The prompt or the round's name. Default "Race". */
  title?: string;
  className?: string;
}

/** Digits that roll to their value, from zero. Reduced motion: at once. */
function Odometer({ text, className }: { text: string; className?: string }) {
  const [go, setGo] = useState(prefersReducedMotion());
  useEffect(() => {
    const id = requestAnimationFrame(() => setGo(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" style={{ display: "inline-flex" }}>
        {Array.from(text).map((ch, i) =>
          /\d/.test(ch) ? (
            <span key={i} style={{ position: "relative", display: "inline-block", overflow: "hidden", verticalAlign: "bottom", height: "1.2em", lineHeight: "1.2em" }}>
              <span style={{ visibility: "hidden" }}>{ch}</span>
              <span
                style={{ position: "absolute", insetInline: 0, top: 0, display: "flex", flexDirection: "column", transform: `translateY(-${go ? Number(ch) * 10 : 0}%)`, transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)" }}
              >
                {Array.from({ length: 10 }, (_, d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={i}>{ch}</span>
          ),
        )}
      </span>
    </span>
  );
}

export function PhotoFinish({ racers, photoMs = 150, raceKey, onRacerSelect, title = "Race", className }: PhotoFinishProps) {
  const hid = useId();
  const ranked = placings(racers);
  const placeOf = new Map(ranked.map((p) => [p.racer.id, p]));
  const finished = ranked.filter((p) => p.place !== undefined).length;
  const photo = isPhotoFinish(racers, photoMs);
  const winner = winnerOf(racers);
  const sorted = racers.filter((r) => r.finishedMs !== undefined).sort((a, b) => a.finishedMs! - b.finishedMs!);
  const margin = sorted.length >= 2 ? sorted[1]!.finishedMs! - sorted[0]!.finishedMs! : 0;

  const decided = sorted.length >= 2 || (racers.length === 1 && sorted.length === 1);
  const text = decided && winner ? (photo ? `Photo finish: ${winner.name} wins by ${seconds(margin)}.` : `${winner.name} wins in ${seconds(winner.finishedMs!)}.`) : "";
  // The announcement, once per race: when two have finished (or the only racer has). It is written into the live region
  // after paint, so a race that is over when the card mounts is read out too.
  const status = useRef<HTMLSpanElement>(null);
  const said = useRef<{ key: unknown; text: string }>({ key: raceKey, text: "" });
  useEffect(() => {
    if (said.current.key !== raceKey) said.current = { key: raceKey, text: "" };
    if (!said.current.text) said.current.text = text;
    const el = status.current;
    if (el && el.textContent !== said.current.text) el.textContent = said.current.text;
  }, [raceKey, text]);

  // The slit sweeps across when the strip opens (already across with reduced motion).
  const [swept, setSwept] = useState(false);
  if (!photo && swept) setSwept(false);
  const still = useSyncExternalStore(onMotionChange, prefersReducedMotion, () => false);
  useEffect(() => {
    if (!photo) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setSwept(true)));
    return () => cancelAnimationFrame(id);
  }, [photo, raceKey]);

  const first = Math.min(80, 80);
  const second = 80 - Math.min(20, margin * 0.258);

  return (
    <section aria-labelledby={`${hid}-h`} className={cn("flex flex-col gap-3 rounded-2xl border border-border bg-card px-5 py-4 shadow-xs", className)}>
      <MotionStyle />
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={`${hid}-h`} className="text-[14px] font-semibold">
          {title}
        </h3>
        <span className="text-[12.5px] text-muted-foreground tabular-nums">
          {finished} of {racers.length} finished
        </span>
      </div>
      <ol className="flex flex-col gap-1">
        {racers.map((r) => {
          const p = placeOf.get(r.id)!;
          const done = r.finishedMs !== undefined;
          const pct = Math.round(Math.min(1, Math.max(0, r.progress)) * 100);
          const label = done ? `${r.name}: ${ordinal(p.place!)}, ${seconds(r.finishedMs!)}` : `${r.name}: ${pct}% written`;
          const Tag = onRacerSelect ? "button" : "div";
          return (
            <li key={`${raceKey}-${r.id}`}>
              <Tag
                {...(onRacerSelect ? { type: "button" as const, onClick: () => onRacerSelect(r.id) } : {})}
                aria-label={label}
                className={cn(
                  "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-[10px] px-2 py-2 text-left sm:grid-cols-[auto_minmax(0,9rem)_1fr_auto]",
                  onRacerSelect && "cursor-pointer transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <span aria-hidden="true" className={cn("inline-grid size-6 shrink-0 place-items-center rounded-full text-[10.5px] font-semibold tabular-nums", p.place === 1 ? "bg-foreground text-background" : p.place ? "bg-foreground/10 text-foreground" : "bg-muted text-muted-foreground")}>
                  <span key={p.place ?? 0} data-su-m={p.place ? "pop" : undefined}>
                    {p.place ?? ""}
                  </span>
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[13px] font-medium">{r.name}</span>
                  {r.detail && <span className="truncate text-[11.5px] text-muted-foreground">{r.detail}</span>}
                </span>
                <span aria-hidden="true" className="relative col-span-3 h-2 overflow-hidden rounded-full bg-muted max-sm:order-last sm:col-span-1">
                  <span
                    className={cn("block h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout)", p.place === 1 ? "bg-foreground" : "bg-foreground/40")}
                    style={{ transform: `scaleX(${done ? 1 : Math.min(1, Math.max(0, r.progress))})` }}
                  />
                </span>
                <span className="w-14 text-right text-[12.5px] tabular-nums">
                  {done ? <Odometer text={seconds(r.finishedMs!)} className="font-medium" /> : <span className="text-muted-foreground">{r.tokens ?? pct} {r.tokens !== undefined ? "tok" : "%"}</span>}
                </span>
              </Tag>
            </li>
          );
        })}
      </ol>
      <Fold open={photo}>
        <div className="flex flex-col gap-2 border-t pt-3">
          <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
            <span className="font-medium">Photo finish</span>
            <span className="text-muted-foreground">
              {winner?.name} by <Odometer text={seconds(margin)} className="font-medium text-foreground" />
            </span>
          </div>
          <div aria-hidden="true" className="relative h-14 overflow-hidden rounded-xl border bg-muted/40">
            <span className="absolute inset-y-0 w-px border-l border-dashed border-foreground/40" style={{ left: `${first}%` }} />
            <span className="absolute top-3 left-0 h-2.5 rounded-r-full bg-foreground/80" style={{ width: `${first}%` }} />
            <span className="absolute top-8 left-0 h-2.5 rounded-r-full bg-foreground/35" style={{ width: `${second}%` }} />
            <span
              className="absolute inset-0 border-l-2 border-sky-500 bg-card/80"
              style={{ transform: `translateX(${swept || still ? 100 : 0}%)`, transition: still ? "none" : "transform 900ms cubic-bezier(0.34, 1.2, 0.64, 1)" }}
            />
          </div>
        </div>
      </Fold>
      <span ref={status} role="status" className="sr-only" />
    </section>
  );
}
