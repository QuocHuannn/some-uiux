"use client";
/** @registry part-of="template-learning-app" */
/** One step of a lesson at a time: meet a bird, or answer something about one. A wrong answer is answered with the two songs laid over each other. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Sortable, SortableHandle } from "@/components/ui/some-uiux/sortable/sortable";
import { BirdFigure } from "./bird";
import type { Bird, Course, CourseWords, Stroke } from "./course-data";
import { answered, birdOf, blank, isRight, plainOf, twinOf, type Answer, type Asked, type Step } from "./lesson-utils";
import { inkOf } from "./score";
import { joinPhrases, lengthOf, songOf, type Part, type Singer } from "./singer";
import { Sonogram, rangeOf } from "./sonogram";

const SLOW = 0.55;

const Speaker = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 6.2h2.3L8.2 3.3v9.4L4.8 9.8H2.5zM10.7 5.7a3.3 3.3 0 0 1 0 4.6M12.6 3.9a5.8 5.8 0 0 1 0 8.2" />
  </svg>
);
const Halt = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
    <rect x="4" y="4" width="8" height="8" rx="1.5" />
  </svg>
);

/** Play, and the same button to stop. */
export function PlayButton({ singer, name, parts, label, stopLabel, seconds, speed, size = "md", variant = "secondary", className }: { singer: Singer; name: string; parts: readonly Part[]; label: string; stopLabel: string; seconds?: number; speed?: number; size?: "sm" | "md" | "lg"; variant?: "primary" | "secondary"; className?: string }) {
  const on = singer.playing === name;
  return (
    <Button size={size} variant={variant} icon={on ? <Halt /> : <Speaker />} onClick={() => singer.play(name, parts, { seconds, speed })} className={className}>
      {on ? stopLabel : label}
    </Button>
  );
}

/** Pitches for a tune the learner has set: the bird's own high and low, held for as long as its notes are. */
function sung(b: Bird, tune: readonly (0 | 1)[]): Stroke[] {
  const notes = songOf(b);
  const middle = (level: 0 | 1) => {
    const f = notes.filter((_, i) => b.tune?.[i] === level).flatMap((s) => s.f);
    return f.reduce((sum, x) => sum + x, 0) / Math.max(1, f.length);
  };
  return notes.map((s, i) => ({ ...s, f: tune[i] === b.tune?.[i] ? s.f : [middle(tune[i] ?? 0), middle(tune[i] ?? 0) * 0.98] }));
}

const GAP = 0.9;
/** Songs one after another, and where each begins. */
function row(songs: Stroke[][]): { parts: Part[]; starts: number[]; seconds: number } {
  let t = 0;
  const starts = songs.map((s) => {
    const at = t;
    t += lengthOf(s) + GAP;
    return at;
  });
  return { parts: songs.map((strokes, i) => ({ strokes, at: starts[i] })), starts, seconds: t - GAP };
}

export interface LessonPlayerProps {
  course: Course;
  words: CourseWords;
  step: Step;
  /** Where this is, for the bar and the count. */
  index: number;
  total: number;
  /** The steps after this one are questions that were missed. */
  base: number;
  singer: Singer;
  /** The sound is off, or this browser has none: every question then works from pictures. */
  silent: boolean;
  /** Asked from the review list, where a miss stays on the list instead of coming back. */
  review: boolean;
  display: string;
  /** Called once per question, when it is checked. */
  onAnswer: (right: boolean, took?: string) => void;
  onNext: () => void;
}

/** Give it a `key` per step: what is chosen belongs to one question. */
export function LessonPlayer({ course: c, words: w, step, index, total, base, singer, silent: muted, review, display, onAnswer, onNext }: LessonPlayerProps) {
  const [answer, setAnswer] = useState<Answer>(() => (step.kind === "meet" ? { kind: "one", id: null } : blank(step, c)));
  const [checked, setChecked] = useState<boolean | null>(null);
  const [heard, setHeard] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const after = useRef<HTMLDivElement>(null);
  const b = birdOf(c, step.bird);
  const song = songOf(b);
  const { play, playing } = singer;
  const done = checked !== null;

  // Each step starts on its question. The song starts by itself, since a press on Continue asked for it.
  const first = useRef({ play, line: step.kind === "spot" ? row(step.line.map((id) => songOf(birdOf(c, id)))) : null, song });
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    if (muted) return;
    const { play: start, line, song: own } = first.current;
    const t = window.setTimeout(() => start("ask", line?.parts ?? [{ strokes: own }]), 350);
    return () => window.clearTimeout(t);
    // Only when the step opens: turning the sound on later should not start a song.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (playing === "ask" && !heard) setHeard(true);

  const press = () => {
    if (step.kind === "meet" || done) {
      singer.stop();
      onNext();
      return;
    }
    const right = isRight(step, answer, c);
    setChecked(right);
    singer.stop();
    onAnswer(right, answer.kind === "one" && answer.id && !right ? answer.id : undefined);
    requestAnimationFrame(() => after.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };

  const question =
    step.kind === "meet" ? b.name : step.kind === "who" ? w.askWho : step.kind === "picture" ? (muted ? w.askPictureSilent(plainOf(b)) : w.askPicture) : step.kind === "order" ? w.askOrder(plainOf(b)) : step.kind === "tune" ? w.askTune(plainOf(b)) : w.askSpot(plainOf(b));

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[58rem] flex-1 px-5 pt-8 pb-10 @min-[44rem]/dawn:px-10 @min-[44rem]/dawn:pt-14">
        <p className="text-[14px] text-muted-foreground">{index >= base ? w.againTitle : step.kind === "meet" ? w.meet : w.step(index + 1, total)}</p>
        <h1 ref={title} tabIndex={-1} className={cn(display, "mt-1 max-w-[30ch] text-[32px] leading-[1.08] text-balance outline-none @min-[44rem]/dawn:text-[46px]")}>
          {question}
        </h1>

        <div className="mt-8">
          {step.kind === "meet" && <Meet course={c} words={w} bird={b} singer={singer} />}
          {step.kind === "who" && (
            <>
              <Stage singer={singer} words={w} parts={[{ strokes: song }]}>
                <Sonogram strokes={song} range={rangeOf(song)} playing={playing === "ask" || playing === "ask-slow"} speed={playing === "ask-slow" ? SLOW : 1} label={muted ? b.listen : undefined} hidden={!muted && !heard && !done} className="h-20 flex-1 @min-[44rem]/dawn:h-24" />
              </Stage>
              <Options step={step} words={w} answer={answer} checked={done} onPick={(id) => setAnswer({ kind: "one", id })}>
                {(id) => {
                  const x = birdOf(c, id);
                  return (
                    <span className="flex items-center gap-4 @min-[44rem]/dawn:flex-col @min-[44rem]/dawn:items-start">
                      <BirdFigure look={x.look} className="h-12 w-auto flex-none @min-[44rem]/dawn:h-auto @min-[44rem]/dawn:w-full @min-[44rem]/dawn:max-w-[9.5rem]" />
                      <span className="text-[17px] font-semibold">{x.name}</span>
                    </span>
                  );
                }}
              </Options>
            </>
          )}
          {step.kind === "picture" && (
            <>
              {!muted && (
                <Stage singer={singer} words={w} parts={[{ strokes: song }]}>
                  <Pulse on={playing === "ask" || playing === "ask-slow"} />
                </Stage>
              )}
              <Options step={step} words={w} answer={answer} checked={done} onPick={(id) => setAnswer({ kind: "one", id })}>
                {(id, i) => {
                  const x = birdOf(c, id);
                  return (
                    <span className="block">
                      <Sonogram strokes={songOf(x)} seconds={Math.max(...step.options.map((o) => lengthOf(songOf(birdOf(c, o)))))} range={rangeOf(...step.options.map((o) => songOf(birdOf(c, o))))} className="h-16 @min-[44rem]/dawn:h-32" weight={3} />
                      <span className="sr-only">{x.listen}</span>
                      <span className="mt-3 block text-[15px] font-semibold">{done ? x.name : w.picture(i + 1)}</span>
                    </span>
                  );
                }}
              </Options>
            </>
          )}
          {step.kind === "order" && answer.kind === "order" && (
            <>
              <Stage singer={singer} words={w} parts={[{ strokes: song }]} label={w.whole}>
                {muted ? <p className="text-[16px] leading-relaxed">{b.listen}</p> : <Pulse on={playing === "ask" || playing === "ask-slow"} />}
              </Stage>
              <p className="mt-6 max-w-[62ch] text-[14.5px] leading-relaxed text-muted-foreground">{w.orderHint}</p>
              <Sortable
                value={answer.order}
                onValueChange={(order) => !done && setAnswer({ kind: "order", order })}
                getItemValue={(i) => `piece-${i}`}
                getItemLabel={(i) => w.piece(step.start.indexOf(i) + 1)}
                orientation="horizontal"
                handle
                aria-label={question}
                className="mt-4 [&>li]:min-w-0 [&>li]:flex-1 [&>li]:shrink"
              >
                {(i, at) => {
                  const phrase = joinPhrases(b.phrases, [i]);
                  const name = w.piece(step.start.indexOf(i) + 1);
                  return (
                    <div className={cn("rounded-lg border-2 bg-card p-2 @min-[44rem]/dawn:p-3", done ? (at === i ? "border-(--good)" : "border-(--bad)") : "border-transparent")} style={{ color: inkOf(b) }}>
                      <SortableHandle aria-label={name} disabled={done} className="block w-full rounded-md py-4 text-inherit hover:text-inherit">
                        <Sonogram strokes={phrase} range={rangeOf(song)} playing={playing === `piece-${i}`} weight={4} className="h-20 @min-[44rem]/dawn:h-24" />
                      </SortableHandle>
                      {!muted && (
                        <button type="button" onClick={() => play(`piece-${i}`, [{ strokes: phrase }])} aria-label={`${w.play}: ${name}`} className={cn("mt-1 flex h-9 w-full cursor-pointer items-center justify-center rounded-md text-foreground hover:bg-(--hover)", focusRing)}>
                          {playing === `piece-${i}` ? <Halt /> : <Speaker />}
                        </button>
                      )}
                    </div>
                  );
                }}
              </Sortable>
            </>
          )}
          {step.kind === "tune" && answer.kind === "tune" && (
            <>
              <Stage singer={singer} words={w} parts={[{ strokes: song }]}>
                {muted ? <p className="text-[16px] leading-relaxed">{b.listen}</p> : <Pulse on={playing === "ask" || playing === "ask-slow"} />}
              </Stage>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14.5px] text-muted-foreground">{w.tuneHint}</p>
                {!muted && <PlayButton singer={singer} name="mine" parts={[{ strokes: sung(b, answer.tune) }]} label={w.playYours} stopLabel={w.stop} size="sm" />}
              </div>
              <div role="group" aria-label={question} className="mt-3 flex h-44 gap-1.5 rounded-lg bg-card p-3 @min-[44rem]/dawn:h-52 @min-[44rem]/dawn:gap-2.5" style={{ color: inkOf(b) }}>
                {answer.tune.map((level, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={done}
                    aria-label={w.note(i + 1, level === 1)}
                    aria-pressed={level === 1}
                    onClick={() => setAnswer({ kind: "tune", tune: answer.tune.map((x, k) => (k === i ? (x ? 0 : 1) : x)) })}
                    className={cn("relative min-w-0 cursor-pointer rounded-md bg-(--hover) transition-colors disabled:cursor-default", !done && "hover:bg-muted", focusRing)}
                    style={{ flexGrow: Math.max(0.12, song[i]?.d ?? 0.2) + 0.2 }}
                  >
                    <span className={cn("absolute inset-x-[14%] top-[calc(50%-7px)] h-3.5 rounded-full transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", done && level !== b.tune?.[i] ? "bg-(--bad)" : "bg-current")} style={{ transform: `translateY(${level ? "-3.2rem" : "3.2rem"})` }} />
                  </button>
                ))}
              </div>
            </>
          )}
          {step.kind === "spot" && answer.kind === "places" && <Spot course={c} words={w} step={step} bird={b} places={answer.places} checked={done} singer={singer} muted={muted} display={display} onChange={(places) => setAnswer({ kind: "places", places })} />}
        </div>

        <div ref={after} aria-live="polite" className="scroll-mb-28">
          {step.kind !== "meet" && done && <Feedback course={c} words={w} step={step} answer={answer} right={checked} after={review ? w.staysOnList : w.comesBack} singer={singer} display={display} />}
        </div>
      </div>

      <div className="sticky bottom-0 z-20 border-t border-border bg-background">
        <div className="mx-auto flex max-w-[58rem] items-center justify-between gap-4 px-5 py-4 @min-[44rem]/dawn:px-10">
          <p className="text-[14px] text-muted-foreground tabular-nums">{!singer.able ? w.noAudio : muted && step.kind !== "meet" ? w.silentNote : ""}</p>
          <Button size="lg" onClick={press} disabled={step.kind !== "meet" && !done && !answered(answer)} className="min-w-36">
            {step.kind === "meet" ? w.gotIt : done ? w.carryOn : w.check}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The play controls and whatever stands beside them. */
function Stage({ singer, words: w, parts, label, children }: { singer: Singer; words: CourseWords; parts: readonly Part[]; label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 rounded-lg bg-card p-5 @min-[44rem]/dawn:flex-row @min-[44rem]/dawn:items-center @min-[44rem]/dawn:gap-8 @min-[44rem]/dawn:p-7">
      <div className="flex flex-none gap-2 @min-[44rem]/dawn:flex-col">
        <PlayButton singer={singer} name="ask" parts={parts} label={label ?? w.play} stopLabel={w.stop} size="lg" variant="primary" />
        <PlayButton singer={singer} name="ask-slow" parts={parts} speed={SLOW} label={w.slower} stopLabel={w.stop} />
      </div>
      <div className="flex min-w-0 flex-1 items-center">{children}</div>
    </div>
  );
}

/** Something is sounding, without giving away its shape. */
const Pulse = ({ on }: { on: boolean }) => (
  <span aria-hidden="true" className="flex h-16 w-full items-center gap-[3px] text-(--pencil)">
    {Array.from({ length: 56 }, (_, i) => (
      <span key={i} className={cn("h-full flex-1 rounded-full bg-current", on && "su-dawn-bar text-foreground")} style={{ transform: "scaleY(.07)", animationDelay: `-${(i * 173) % 920}ms` }} />
    ))}
  </span>
);

function Meet({ course: c, words: w, bird: b, singer }: { course: Course; words: CourseWords; bird: Bird; singer: Singer }) {
  const song = songOf(b);
  const twin = twinOf(c, b.id);
  return (
    <div className="grid gap-x-12 gap-y-8 @min-[60rem]/dawn:grid-cols-[16rem_minmax(0,1fr)]">
      <div>
        <BirdFigure look={b.look} singing={singer.playing === "ask"} className="h-36 w-auto @min-[60rem]/dawn:h-44" />
        <p className="mt-3 text-[15px] text-muted-foreground italic">{b.latin}</p>
      </div>
      <div className="min-w-0">
        <div className="rounded-lg bg-card px-5 pt-8 pb-14" style={{ color: inkOf(b) }}>
          <Sonogram strokes={song} mark={b.mark} playing={singer.playing === "ask" || singer.playing === "ask-slow"} speed={singer.playing === "ask-slow" ? SLOW : 1} className="h-28" />
        </div>
        <div className="mt-4 flex gap-2">
          <PlayButton singer={singer} name="ask" parts={[{ strokes: song }]} label={w.play} stopLabel={w.stop} size="lg" />
          <PlayButton singer={singer} name="ask-slow" parts={[{ strokes: song }]} speed={SLOW} label={w.slower} stopLabel={w.stop} size="lg" />
        </div>
        <p className="mt-6 max-w-[48ch] text-[18px] leading-relaxed text-pretty">{b.listen}</p>
        {twin && <p className="mt-3 text-[15px] text-muted-foreground">{w.oftenTaken(plainOf(birdOf(c, twin)))}</p>}
        <p className="mt-3 max-w-[62ch] text-[14px] leading-relaxed text-muted-foreground">{w.simplified}</p>
      </div>
    </div>
  );
}

const Mark = ({ right, className = "top-3 right-3" }: { right: boolean; className?: string }) => (
  <span aria-hidden="true" className={cn("absolute grid size-6 place-items-center rounded-full text-(--card)", right ? "bg-(--good)" : "bg-(--bad)", className)}>
    <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={right ? "M2.5 6.5 5 9l4.5-6" : "M3 3l6 6M9 3l-6 6"} />
    </svg>
  </span>
);

function Options({ step, words: w, answer, checked, onPick, children }: { step: Extract<Asked, { options: string[] }>; words: CourseWords; answer: Answer; checked: boolean; onPick: (id: string) => void; children: (id: string, i: number) => ReactNode }) {
  const picked = answer.kind === "one" ? answer.id : null;
  return (
    <fieldset disabled={checked} className="mt-5">
      <legend className="sr-only">{step.kind === "who" ? w.askWho : w.askPicture}</legend>
      <div className={cn("grid gap-3", step.options.length === 4 ? "@min-[44rem]/dawn:grid-cols-4" : "@min-[44rem]/dawn:grid-cols-3")}>
        {step.options.map((id, i) => {
          const on = picked === id;
          const right = id === step.bird;
          return (
            <label
              key={id}
              className={cn(
                "relative min-w-0 rounded-lg border-2 bg-card p-3 transition-[border-color,background-color] duration-(--su-dur-fast) @min-[44rem]/dawn:p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                !checked && "cursor-pointer hover:bg-(--hover)",
                checked && right ? "border-(--good)" : checked && on ? "border-(--bad)" : on ? "border-foreground" : "border-transparent",
                checked && !right && !on && "opacity-55",
              )}
            >
              <input type="radio" name="su-dawn-answer" value={id} checked={on} onChange={() => onPick(id)} className="absolute inset-0 cursor-[inherit] appearance-none opacity-0" />
              {children(id, i)}
              {checked && (right || on) && <Mark right={right} className="right-3 bottom-3" />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Spot({ course: c, words: w, step, bird: b, places, checked, singer, muted, display, onChange }: { course: Course; words: CourseWords; step: Extract<Asked, { kind: "spot" }>; bird: Bird; places: number[]; checked: boolean; singer: Singer; muted: boolean; display: string; onChange: (places: number[]) => void }) {
  const birds = step.line.map((id) => birdOf(c, id));
  const line = row(birds.map(songOf));
  const range = rangeOf(...birds.map(songOf));
  const slow = singer.playing === "ask-slow";
  const on = singer.playing === "ask" || slow;
  return (
    <>
      <Stage singer={singer} words={w} parts={line.parts}>
        <p className="text-[16px] leading-relaxed">{muted ? w.spotHintSilent : w.spotHint}</p>
      </Stage>
      <div role="group" aria-label={w.askSpot(plainOf(b))} className="relative mt-5 flex flex-col gap-2 @min-[44rem]/dawn:flex-row">
        {birds.map((x, i) => {
          const mine = places.includes(i);
          const right = x.id === b.id;
          const start = line.starts[i] ?? 0;
          return (
            <button
              key={i}
              type="button"
              disabled={checked}
              aria-pressed={mine}
              onClick={() => onChange(mine ? places.filter((p) => p !== i) : [...places, i])}
              className={cn(
                "relative flex min-h-16 min-w-0 flex-1 cursor-pointer flex-col items-stretch justify-between overflow-hidden rounded-lg border-2 bg-card p-4 text-start transition-[border-color,background-color] duration-(--su-dur-fast) disabled:cursor-default @min-[44rem]/dawn:min-h-44",
                !checked && "hover:bg-(--hover)",
                checked ? (right ? "border-(--good)" : mine ? "border-(--bad)" : "border-transparent") : mine ? "border-foreground" : "border-transparent",
                focusRing,
              )}
            >
              {/* The place that is sounding fills from left to right. */}
              {on && <span aria-hidden="true" className="su-dawn-fill absolute inset-0 origin-left bg-(--hover)" style={{ animationDuration: `${lengthOf(songOf(x)) / (slow ? SLOW : 1)}s`, animationDelay: `${start / (slow ? SLOW : 1)}s` }} />}
              <span className="relative flex items-baseline gap-2.5">
                <span aria-hidden="true" className={cn(display, "text-[30px] leading-none")}>
                  {i + 1}
                </span>
                <span className={cn("text-[15px] font-semibold", !checked && "sr-only")}>{checked ? x.name : w.place(i + 1)}</span>
              </span>
              {(muted || checked) && (
                <span className="relative mt-3 block" style={{ color: checked ? inkOf(x) : undefined }}>
                  <Sonogram strokes={songOf(x)} range={range} weight={3} className="h-12 @min-[44rem]/dawn:h-20" />
                  {!checked && <span className="sr-only">{x.listen}</span>}
                </span>
              )}
              {checked && (right || mine) && <Mark right={right} />}
            </button>
          );
        })}
      </div>
    </>
  );
}

function Feedback({ course: c, words: w, step, answer, right, after, singer, display }: { course: Course; words: CourseWords; step: Asked; answer: Answer; right: boolean; /** What happens to it now. */ after: string; singer: Singer; display: string }) {
  const b = birdOf(c, step.bird);
  const song = songOf(b);
  const took = answer.kind === "one" && answer.id && answer.id !== b.id ? birdOf(c, answer.id) : null;
  const lesson = took ? c.lessons.find((l) => l.birds.includes(b.id) && l.birds.includes(took.id)) : null;
  // What the learner made of it, to lay next to what it was.
  const mine = took ? songOf(took) : answer.kind === "order" ? joinPhrases(b.phrases, answer.order) : answer.kind === "tune" ? sung(b, answer.tune) : null;
  const seconds = mine ? Math.max(lengthOf(song), lengthOf(mine)) : lengthOf(song);
  const range = mine ? rangeOf(song, mine) : rangeOf(song);
  const says = took ? (lesson?.tell ?? `${b.listen} ${took.name}: ${took.listen}`) : b.listen;
  const line = right ? w.right : took ? w.wrong(b.a) : answer.kind === "order" ? w.wrongOrder : answer.kind === "tune" ? w.wrongTune : w.wrongSpot;

  const strip = (name: string, title: string, strokes: Stroke[], ink: string, mark?: Bird["mark"]) => (
    <div className={cn("grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 @min-[44rem]/dawn:grid-cols-[9rem_minmax(0,1fr)]", mark && "pb-7")}>
      <div>
        <p className="mb-1.5 text-[14px] leading-tight font-semibold text-foreground">{title}</p>
        <PlayButton singer={singer} name={name} parts={[{ strokes }]} label={w.play} stopLabel={w.stop} size="sm" />
      </div>
      <div className="min-w-0 self-stretch py-1" style={{ color: ink }}>
        <Sonogram strokes={strokes} seconds={seconds} range={range} mark={mark} playing={singer.playing === name} className="h-full min-h-16" weight={4} />
      </div>
    </div>
  );

  return (
    <section className={cn("mt-6 rounded-lg p-5 @min-[44rem]/dawn:p-7", right ? "bg-(--good-bg)" : "bg-(--bad-bg)")}>
      <h2 className={cn(display, "text-[24px] leading-tight")}>{line}</h2>
      <p className="mt-2 max-w-[64ch] text-[16.5px] leading-relaxed text-pretty">{says}</p>
      {!right && (
        <div className="mt-6 grid gap-6">
          {strip("was", took ? b.name : w.itWas, song, inkOf(b), b.mark)}
          {mine && strip("mine", took ? took.name : w.yours, mine, took ? inkOf(took) : "var(--foreground)")}
        </div>
      )}
      {!right && <p className="mt-5 text-[14.5px] text-foreground/80">{after}</p>}
    </section>
  );
}
