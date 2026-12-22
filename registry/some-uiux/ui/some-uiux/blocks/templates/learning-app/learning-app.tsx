"use client";
/** @registry name="template-learning-app" type="block" title="Learning App" description="The learner's side of one course: birdsong by ear, where every bird you learn joins a dawn chorus you can play." */

/**
 * LearningAppTemplate: what comes after buying the course. Progress is a piece of music: a score of one dawn with a lane
 * per bird, where the birds you have learnt are inked in and sing when you press play. A lesson asks in five ways and
 * checks each one; what is missed is explained with both songs side by side, comes back at the end and waits in a list.
 * The date and any stored progress are read after mount.
 */
import { useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { ResponsiveDialog } from "@/components/ui/some-uiux/responsive-dialog/responsive-dialog";
import { StreakBadge } from "@/components/ui/some-uiux/streak-card/streak-card";
import { StreakCalendar, useLocalToday } from "@/components/ui/some-uiux/streak-calendar/streak-calendar";
import { BirdFigure } from "./bird";
import { COURSE, COURSE_WORDS, type Course, type CourseWords } from "./course-data";
import { LessonPlayer, PlayButton } from "./lesson-player";
import { EMPTY, afterAnswer, afterFinish, askAgain, birdOf, knownBirds, lessonSteps, plainOf, readProgress, streakOf, twinOf, type Asked, type Missed, type Progress, type Step } from "./lesson-utils";
import { SCORE_SECONDS, Score, inkOf, performance } from "./score";
import { songOf, useSinger } from "./singer";
import { Sonogram } from "./sonogram";

export interface LearningAppTemplateProps {
  /** Birds, songs, lessons and words. Default: twelve garden birds in six mornings. */
  course?: Course;
  /** Where the learner is, or a function of today's ISO date. Default: a new learner. */
  defaultProgress?: Progress | ((today: string) => Progress);
  /** After every answer and every finished lesson: save it to your account here. */
  onProgress?: (progress: Progress) => void;
  /** Keeps progress in this browser under this name, and picks it up again. */
  storageKey?: string;
  /** Starts with the sound off: every question then works from pictures. */
  defaultMuted?: boolean;
  /** Freezes the date, for tests and screenshots. Default the visitor's date, read after mount. */
  today?: string;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Mist on a field by day; the hour before sunrise at night. One colour asks to be pressed: the robin's. */
const LIGHT: PaletteVars = {
  "--background": "#e3e8e9",
  "--foreground": "#161d2b",
  "--card": "#f7f9f9",
  "--card-foreground": "#161d2b",
  "--popover": "#ffffff",
  "--popover-foreground": "#161d2b",
  "--muted": "#d3dadc",
  "--muted-foreground": "#485262",
  "--border": "rgb(22 29 43 / 0.15)",
  "--input": "rgb(22 29 43 / 0.26)",
  "--secondary": "#d3dadc",
  "--secondary-foreground": "#161d2b",
  "--accent": "#d3dadc",
  "--accent-foreground": "#161d2b",
  "--primary": "#c03d10",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a3200c",
  "--ring": "#1f63b5",
  "--robin-text": "#a8340c",
  "--sun": "#e9a51d",
  "--pencil": "#a9b4ba",
  "--hover": "rgb(22 29 43 / 0.055)",
  "--good": "#1c6b3c",
  "--bad": "#a3200c",
  "--good-bg": "#cde3d3",
  "--bad-bg": "#f2d5cc",
};
const DARK: PaletteVars = {
  "--background": "#0d121d",
  "--foreground": "#e9edf3",
  "--card": "#182032",
  "--card-foreground": "#e9edf3",
  "--popover": "#1c2539",
  "--popover-foreground": "#e9edf3",
  "--muted": "#232d44",
  "--muted-foreground": "#a5b1c4",
  "--border": "rgb(214 226 245 / 0.15)",
  "--input": "rgb(214 226 245 / 0.25)",
  "--secondary": "#232d44",
  "--secondary-foreground": "#e9edf3",
  "--accent": "#232d44",
  "--accent-foreground": "#e9edf3",
  "--primary": "#ff8152",
  "--primary-foreground": "#1a0d07",
  "--destructive": "#ff8f78",
  "--ring": "#7db8ff",
  "--robin-text": "#ff9a72",
  "--sun": "#ffc247",
  "--pencil": "#46526b",
  "--hover": "rgb(214 226 245 / 0.07)",
  "--good": "#7fd6a0",
  "--bad": "#ff9a84",
  "--good-bg": "#143324",
  "--bad-bg": "#3f1f1b",
  "--bird-edge": "rgb(214 226 245 / 0.22)",
};
const CSS = `${paletteCss("dawn", LIGHT, DARK)}
@keyframes su-dawn-head{from{transform:translateX(0)}to{transform:translateX(100%)}}
@keyframes su-dawn-reveal{from{clip-path:inset(-10% 100% -10% 0)}to{clip-path:inset(-10% 0 -10% 0)}}
@keyframes su-dawn-upper{from{transform:none}to{transform:rotate(-13deg)}}
@keyframes su-dawn-lower{from{transform:none}to{transform:rotate(15deg)}}
@keyframes su-dawn-bar{from{transform:scaleY(.12)}to{transform:scaleY(.85)}}
@keyframes su-dawn-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.su-dawn-head{animation:su-dawn-head var(--song) linear both}
.su-dawn-reveal{animation:su-dawn-reveal var(--song) linear both}
.su-dawn-join{animation:su-dawn-reveal 2.4s var(--su-ease-out,cubic-bezier(.22,1,.36,1)) 300ms both}
.su-dawn-upper{animation:su-dawn-upper 170ms ease-in-out infinite alternate}
.su-dawn-lower{animation:su-dawn-lower 170ms ease-in-out infinite alternate}
.su-dawn-bar{animation:su-dawn-bar 460ms ease-in-out infinite alternate}
.su-dawn-fill{animation:su-dawn-fill 1s linear both}
[data-palette="dawn"] main :is(a,button,input){scroll-margin:5rem 0 7rem}
@media (prefers-reduced-motion:reduce){.su-dawn-head{display:none}.su-dawn-reveal,.su-dawn-join,.su-dawn-upper,.su-dawn-lower,.su-dawn-fill{animation:none}.su-dawn-bar{animation:none;transform:scaleY(.5)}}`;

/** A sturdy book face with real weight, as on the spine of a field guide. Set `--su-display` to use a font of your own. */
const DISPLAY = "[font-family:var(--su-display,Charter,'Bitstream_Charter','Sitka_Text',Cambria,'Noto_Serif',Georgia,serif)] font-bold tracking-[-0.015em]";
const H2 = cn(DISPLAY, "text-[24px] leading-tight @min-[44rem]/dawn:text-[28px]");

interface Session {
  mode: "lesson" | "practice" | "review";
  lesson: number | null;
  steps: Step[];
  /** Steps before the ones that were missed and came back. */
  base: number;
  i: number;
  missed: Missed[];
  right: number;
  asked: number;
}

function restore(key: string | undefined, c: Course): Progress | null {
  if (!key) return null;
  try {
    return readProgress(JSON.parse(localStorage.getItem(key) ?? "null"), c);
  } catch {
    return null;
  }
}

const SoundGlyph = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 6.2h2.3L8.2 3.3v9.4L4.8 9.8H2.5z" />
    <path d={off ? "m11 6.2 3.6 3.6m0-3.6L11 9.8" : "M10.7 5.7a3.3 3.3 0 0 1 0 4.6M12.6 3.9a5.8 5.8 0 0 1 0 8.2"} />
  </svg>
);

export function LearningAppTemplate({ course: c = COURSE, defaultProgress, onProgress, storageKey, defaultMuted = false, today: fixedToday, theme = "auto", className }: LearningAppTemplateProps) {
  const ownToday = useLocalToday(!fixedToday);
  const today = fixedToday ?? ownToday;
  const w = useMemo<CourseWords>(() => ({ ...COURSE_WORDS, ...c.words }), [c.words]);
  const root = useRef<HTMLDivElement>(null);
  const [stored, setProgress] = useState<Progress | null>(null);
  const [muted, setMuted] = useState(defaultMuted);
  const [session, setSession] = useState<Session | null>(null);
  const [ended, setEnded] = useState<{ session: Session; joined: string[] } | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const singer = useSinger(muted);
  // A browser that cannot sing gets the drawn questions, as with the sound off.
  const silent = muted || !singer.able;

  // Read once, when the date is known: what this browser kept, else what the page was given.
  if (today && !stored) setProgress(restore(storageKey, c) ?? readProgress(typeof defaultProgress === "function" ? defaultProgress(today) : defaultProgress, c) ?? EMPTY);
  const p = stored ?? EMPTY;
  const save = useCallback(
    (next: Progress) => {
      setProgress(next);
      onProgress?.(next);
      if (!storageKey) return;
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Private windows can refuse storage; the lesson goes on without it.
      }
    },
    [onProgress, storageKey],
  );

  const known = knownBirds(c, p.done);
  const complete = c.lessons.every((l) => p.done.includes(l.id));
  const nextLesson = c.lessons.findIndex((l) => !p.done.includes(l.id));
  const openAt = p.at ? c.lessons.findIndex((l) => l.id === p.at?.lesson) : -1;
  const doneToday = !!today && p.lessonOn === today && !p.at;
  const lessonIndex = openAt >= 0 ? openAt : nextLesson;
  const lesson = c.lessons[lessonIndex];
  const stepsOf = lessonSteps(c, lessonIndex).length + (p.at?.missed.length ?? 0);
  const streak = today ? streakOf(p.days, today) : 0;
  const poolFor = (index: number) => [...new Set([...known, ...(c.lessons[index]?.birds ?? [])])];

  const focusTitle = () => requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }));

  /* ── Starting, answering, finishing ── */

  const startLesson = (index: number) => {
    const l = c.lessons[index];
    if (!l) return;
    const steps = lessonSteps(c, index);
    const at = p.at?.lesson === l.id ? p.at : null;
    const back = (at?.missed ?? []).map((m, n) => askAgain(c, m, poolFor(index), n + 1));
    singer.stop();
    singer.wake();
    setOpened(null);
    const s: Session = { mode: p.done.includes(l.id) ? "practice" : "lesson", lesson: index, steps: [...steps, ...back], base: steps.length, i: at?.step ?? 0, missed: at?.missed ?? [], right: at?.right ?? 0, asked: steps.filter((x) => x.kind !== "meet").length };
    // Left after the last answer: nothing is asked twice, the lesson just ends.
    if (s.i >= s.steps.length) finish(s);
    else setSession(s);
  };
  const startReview = () => {
    const steps = p.review.map((m) => askAgain(c, m, known, p.days.length));
    if (!steps.length) return;
    singer.stop();
    singer.wake();
    setSession({ mode: "review", lesson: null, steps, base: steps.length, i: 0, missed: [], right: 0, asked: steps.length });
  };

  const answer = (right: boolean, took?: string) => {
    const s = session;
    const step = s?.steps[s.i];
    if (!s || !step || step.kind === "meet") return;
    const m: Missed = { kind: (step as Asked).kind, bird: step.bird, took };
    const first = s.i < s.base;
    // A miss comes back at the end of a lesson; in a review it simply stays on the list.
    const back = !right && s.mode !== "review";
    const next: Session = { ...s, right: s.right + Number(right && first), missed: back ? [...s.missed, m] : s.missed, steps: back ? [...s.steps, askAgain(c, m, poolFor(s.lesson ?? 0), s.missed.length + 1)] : s.steps };
    setSession(next);
    const after = afterAnswer(p, m, right, s.mode === "review");
    save(s.mode === "lesson" ? { ...after, at: { lesson: c.lessons[s.lesson ?? 0]?.id ?? "", step: s.i + 1, missed: next.missed, right: next.right } } : after);
  };

  const next = () => {
    const s = session;
    if (!s) return;
    singer.wake();
    if (s.i + 1 < s.steps.length) {
      setSession({ ...s, i: s.i + 1 });
      if (s.mode === "lesson") save({ ...p, at: { lesson: c.lessons[s.lesson ?? 0]?.id ?? "", step: s.i + 1, missed: s.missed, right: s.right } });
      return;
    }
    finish(s);
  };

  const finish = (s: Session) => {
    if (!today) return;
    const l = s.lesson === null ? null : (c.lessons[s.lesson] ?? null);
    // Practising an old lesson must not lose the place in the new one.
    const at = s.mode === "lesson" ? null : p.at;
    save({ ...afterFinish(p, c, l?.id ?? null, today), at });
    setEnded({ session: s, joined: s.mode === "lesson" ? [...(l?.birds ?? [])] : [] });
    setSession(null);
    window.scrollTo({ top: 0 });
    focusTitle();
  };

  const goHome = () => {
    singer.stop();
    setSession(null);
    setEnded(null);
    window.scrollTo({ top: 0 });
    focusTitle();
  };

  const names = (ids: readonly string[]) => new Intl.ListFormat(c.locale, { type: "conjunction" }).format(ids.map((id, i) => (i === 0 ? birdOf(c, id).name : plainOf(birdOf(c, id)))));
  const morning = <PlayButton singer={singer} name="morning" parts={performance(c, known)} seconds={SCORE_SECONDS} label={w.playMorning} stopLabel={w.stop} size="lg" variant={ended ? "primary" : "secondary"} />;
  const wrap = "mx-auto w-full max-w-[96rem] px-5 @min-[44rem]/dawn:px-10";

  const startOver = (
    <ConfirmPopover
      tone="neutral"
      title={w.startOverAsk}
      description={w.startOverText}
      confirmLabel={w.startOver}
      cancelLabel={w.startOverKeep}
      doneLabel={w.startOverDone}
      resultDuration={400}
      onDone={() => {
        save({ ...EMPTY, days: p.days });
        goHome();
      }}
    >
      {w.startOver}
    </ConfirmPopover>
  );

  const missedLine = (m: Missed) => (m.took ? w.tookFor(birdOf(c, m.took).a) : { who: w.missedWho, picture: w.missedPicture, order: w.missedOrder, tune: w.missedTune, spot: w.missedSpot }[m.kind]);
  const step = session?.steps[session.i];
  const bird = opened ? birdOf(c, opened) : null;
  const twin = bird ? twinOf(c, bird.id) : undefined;

  return (
    <div ref={root} data-palette="dawn" data-theme={theme === "auto" ? undefined : theme} className={cn("@container/dawn min-h-screen bg-background font-sans wrap-break-word text-foreground", className)}>
      <style href="su-dawn" precedence="default">
        {CSS}
      </style>
      <MotionStyle />
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background">
          <div className={cn(wrap, "flex h-16 items-center gap-2 @min-[44rem]/dawn:gap-4")}>
            {session ? (
              <>
                <Button variant="quiet" className="-ms-3 size-10" onClick={goHome} aria-label={`${w.close}. ${w.leaveNote}`} icon={<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>} />
                <div role="progressbar" aria-label={w.step(session.i + 1, session.steps.length)} aria-valuemin={0} aria-valuemax={session.steps.length} aria-valuenow={session.i} className="flex min-w-0 flex-1 gap-1">
                  {session.steps.map((s, i) => (
                    <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-(--su-dur)", i < session.i ? "bg-foreground" : i === session.i ? "bg-(--primary)" : i >= session.base ? "bg-(--sun)" : "bg-(--pencil)")} />
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className={cn(DISPLAY, "min-w-0 truncate text-[17px] @min-[24rem]/dawn:text-[19px] @min-[44rem]/dawn:text-[20px]")}>{c.title}</p>
                <p className="hidden text-[14.5px] text-muted-foreground tabular-nums @min-[44rem]/dawn:block">{w.birdsOf(known.length, c.birds.length)}</p>
                <span className="ms-auto flex-none whitespace-nowrap">{today && <StreakBadge count={streak} today={p.days.includes(today) ? "done" : "open"} />}</span>
              </>
            )}
            <Button variant="quiet" className="-me-2.5 h-10 min-w-10 flex-none px-2.5" aria-pressed={muted} icon={<SoundGlyph off={muted} />} aria-label={muted ? w.soundOff : w.soundOn} onClick={() => setMuted((m) => !m)}>
              <span className="hidden @min-[44rem]/dawn:inline">{muted ? w.soundOff : w.soundOn}</span>
            </Button>
          </div>
        </header>

        <main className="flex flex-1 flex-col">
          {session && step ? (
            <LessonPlayer key={`${session.mode}${session.lesson}${session.i}`} course={c} words={w} step={step} index={session.i} total={session.steps.length} base={session.base} singer={singer} silent={silent} review={session.mode === "review"} display={DISPLAY} onAnswer={answer} onNext={next} />
          ) : ended ? (
            /* ── After a lesson or a review ── */
            <div className={cn(wrap, "grid flex-1 content-start gap-x-14 gap-y-10 py-10 @min-[62rem]/dawn:grid-cols-[21rem_minmax(0,1fr)] @min-[72rem]/dawn:grid-cols-[25rem_minmax(0,1fr)] @min-[62rem]/dawn:py-14")}>
              <div>
                {ended.joined.length > 0 && (
                  <div className="mb-8 flex items-end gap-4">
                    {ended.joined.map((id, i) => (
                      <BirdFigure key={id} look={birdOf(c, id).look} singing={singer.playing === "morning"} className={cn("h-28 w-auto", i === 1 && "-scale-x-100")} />
                    ))}
                  </div>
                )}
                <h1 tabIndex={-1} className={cn(DISPLAY, "text-[36px] leading-[1.06] text-balance outline-none @min-[44rem]/dawn:text-[46px]")}>
                  {ended.joined.length ? (complete ? w.courseDone(c.birds.length) : w.finishedTitle(names(ended.joined))) : ended.session.mode === "review" ? w.reviewDone(p.review.length) : w.practised}
                </h1>
                <p className="mt-4 text-[17px] leading-relaxed">
                  {w.finishedLine(ended.session.right, ended.session.asked)} {today && w.finishedStreak(streak, p.days.length === 1)}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  {morning}
                  <Button size="lg" variant="secondary" onClick={goHome}>
                    {w.home}
                  </Button>
                </div>
                {ended.session.missed.length > 0 && <MissedList course={c} missed={ended.session.missed} line={missedLine} className="mt-10" />}
              </div>
              <div className="min-w-0 rounded-lg bg-card px-3 py-5 @min-[44rem]/dawn:px-6">
                <Score course={c} words={w} known={known} joined={ended.joined} playing={singer.playing === "morning"} />
              </div>
            </div>
          ) : (
            /* ── Home ── */
            <>
              <div className={cn(wrap, "grid gap-x-10 gap-y-10 py-6 @min-[62rem]/dawn:grid-cols-[21rem_minmax(0,1fr)] @min-[72rem]/dawn:grid-cols-[25rem_minmax(0,1fr)] @min-[62rem]/dawn:py-8")}>
                <div className="flex min-w-0 flex-col gap-9">
                  <section>
                    <p className="text-[14.5px] text-muted-foreground">{complete ? c.title : doneToday ? w.today : w.todayLesson(lessonIndex + 1)}</p>
                    {complete ? (
                      <>
                        <h1 tabIndex={-1} className={cn(DISPLAY, "mt-1 text-[36px] leading-[1.05] text-balance outline-none @min-[44rem]/dawn:text-[44px]")}>
                          {w.courseDone(c.birds.length)}
                        </h1>
                        <p className="mt-4 max-w-[46ch] text-[16.5px] leading-relaxed text-pretty">{w.courseDoneLine(new Intl.DateTimeFormat(c.locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${p.finishedOn ?? today}T12:00:00Z`)))}</p>
                        <div className="mt-6">{startOver}</div>
                      </>
                    ) : (
                      lesson && (
                        <>
                          <h1 tabIndex={-1} className={cn(DISPLAY, "mt-1 text-[36px] leading-[1.05] text-balance outline-none @min-[44rem]/dawn:text-[44px]")}>
                            {doneToday ? w.doneToday : lesson.title}
                          </h1>
                          {/* The two birds of the lesson, face to face. */}
                          <div className="mt-5 flex items-end gap-[6%]">
                            {lesson.birds.map((id, i) => (
                              <span key={id} className="w-[45%] max-w-[11.5rem]">
                                <BirdFigure look={birdOf(c, id).look} className={cn("h-auto w-full", i === 1 && "-scale-x-100")} />
                              </span>
                            ))}
                          </div>
                          <p className="mt-5 text-[16px] leading-relaxed">{doneToday ? w.next(lesson.title) : p.at ? w.stoppedAt(Math.min(p.at.step + 1, stepsOf), stepsOf) : w.fresh(stepsOf)}</p>
                          <Button size="lg" className="mt-4 w-full" variant={doneToday ? "secondary" : "primary"} disabled={!today} onClick={() => startLesson(lessonIndex)}>
                            {doneToday ? w.ahead : p.at ? w.resume : w.start}
                          </Button>
                        </>
                      )
                    )}
                  </section>

                  <section aria-labelledby="su-dawn-review" className="border-t border-border pt-6">
                    <div className="flex items-baseline justify-between gap-4">
                      <h2 id="su-dawn-review" className={cn(DISPLAY, "text-[22px]")}>
                        {w.review}
                      </h2>
                      {p.review.length > 0 && <p className="text-[14.5px] text-muted-foreground">{w.reviewLine(p.review.length)}</p>}
                    </div>
                    {p.review.length ? (
                      <>
                        <MissedList course={c} missed={p.review.slice(-6)} line={missedLine} className="mt-3" />
                        <Button size="lg" variant="secondary" className="mt-4 w-full" onClick={startReview}>
                          {w.reviewStart(p.review.length)}
                        </Button>
                      </>
                    ) : (
                      <p className="mt-2 max-w-[44ch] text-[15px] leading-relaxed text-muted-foreground">{w.reviewEmpty}</p>
                    )}
                  </section>
                </div>

                <section aria-labelledby="su-dawn-score" className="min-w-0 rounded-lg bg-card px-3 pt-5 pb-3 @min-[44rem]/dawn:px-6 @min-[44rem]/dawn:pt-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 px-1">
                    <div>
                      <h2 id="su-dawn-score" className={H2}>
                        {w.score}
                      </h2>
                      <p className="mt-1 max-w-[56ch] text-[15px] text-muted-foreground">{w.scoreLine(known.length, c.birds.length)}</p>
                    </div>
                    {known.length > 0 && morning}
                  </div>
                  <Score course={c} words={w} known={known} today={lesson && !complete && !doneToday ? lesson.birds : []} playing={singer.playing === "morning"} onOpen={setOpened} />
                  <p className="border-t border-border px-1 pt-3 pb-1 text-[14px] leading-relaxed text-pretty text-muted-foreground">{w.simplified}</p>
                </section>
              </div>

              <div className={cn(wrap, "grid gap-x-10 gap-y-10 border-t border-border pt-8 pb-14 @min-[62rem]/dawn:grid-cols-[21rem_minmax(0,1fr)] @min-[72rem]/dawn:grid-cols-[25rem_minmax(0,1fr)]")}>
                <section aria-label={w.mornings} className="min-w-0">
                  <h2 className={cn(DISPLAY, "mb-4 text-[22px]")}>{w.mornings}</h2>
                  {today && <StreakCalendar active={p.days} today={today} label={w.mornings} labels={{ active: w.dayDone, open: w.dayOpen, missed: w.dayMissed }} />}
                </section>
                <section aria-labelledby="su-dawn-all" className="min-w-0">
                  <h2 id="su-dawn-all" className={cn(DISPLAY, "text-[22px]")}>
                    {w.allLessons(c.lessons.length)}
                  </h2>
                  <ol className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-x-8 @min-[44rem]/dawn:grid-cols-2">
                    {c.lessons.map((l, i) => {
                      const done = p.done.includes(l.id);
                      return (
                        <li key={l.id} className="flex min-h-14 items-center gap-4 border-t border-border py-2">
                          <span className="w-5 flex-none text-[15px] text-muted-foreground tabular-nums">{i + 1}</span>
                          <span className={cn("min-w-0 flex-1 text-[15.5px] leading-snug", !done && i !== lessonIndex && "text-muted-foreground")}>{l.title}</span>
                          {done ? (
                            <Button size="sm" variant="quiet" className="h-10 px-2" onClick={() => startLesson(i)} aria-label={`${w.again}: ${l.title}`}>
                              {w.again}
                            </Button>
                          ) : (
                            <span className={cn("px-2 text-[14px]", i === lessonIndex ? "font-semibold text-(--robin-text)" : "text-muted-foreground")}>{i === lessonIndex ? w.ready : w.later}</span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                  <p className="mt-8 max-w-[62ch] text-[14.5px] leading-relaxed text-muted-foreground">{c.by}</p>
                </section>
              </div>
            </>
          )}
        </main>
      </div>

      {/* ── One bird ── */}
      <ResponsiveDialog
        open={!!bird}
        onOpenChange={(open) => {
          if (open) return;
          singer.stop();
          setOpened(null);
        }}
        size="lg"
        title={bird?.name ?? ""}
        description={bird?.latin}
      >
        {bird && (
          <div className="pb-5">
            <div className="flex items-end justify-between gap-6">
              <BirdFigure look={bird.look} singing={singer.playing === "bird"} className="h-28 w-auto" />
              <PlayButton singer={singer} name="bird" parts={[{ strokes: songOf(bird) }]} label={w.play} stopLabel={w.stop} size="lg" variant="primary" />
            </div>
            <div className="mt-6 rounded-lg bg-(--hover) px-5 pt-7 pb-12" style={{ color: inkOf(bird) } as CSSProperties}>
              <Sonogram strokes={songOf(bird)} mark={bird.mark} playing={singer.playing === "bird"} className="h-24" />
            </div>
            <p className="mt-5 text-[16px] leading-relaxed text-pretty">{bird.listen}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{w.simplified}</p>
            <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-6 gap-y-3 border-t border-border pt-4 text-[14.5px]">
              <dt className="text-muted-foreground">{w.record}</dt>
              <dd className="flex gap-1.5">
                {(p.record[bird.id] ?? []).length
                  ? (p.record[bird.id] ?? []).map((ok, i) => (
                      <span key={i} role="img" aria-label={ok ? w.recordRight : w.recordWrong} className={cn("grid size-5 place-items-center rounded-full text-[12px] font-bold", ok ? "bg-(--good) text-(--card)" : "text-(--bad) ring-2 ring-(--bad) ring-inset")}>
                        {ok ? "✓" : "×"}
                      </span>
                    ))
                  : w.noRecord}
              </dd>
              {twin && (known.includes(twin) || (!doneToday && lesson?.birds.includes(twin))) && (
                <>
                  <dt className="text-muted-foreground">{w.twin}</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() => {
                        singer.stop();
                        setOpened(twin);
                      }}
                      className={cn("cursor-pointer rounded-sm font-semibold underline underline-offset-4", focusRing)}
                    >
                      {birdOf(c, twin).name}
                    </button>
                  </dd>
                </>
              )}
            </dl>
          </div>
        )}
      </ResponsiveDialog>
    </div>
  );
}

function MissedList({ course: c, missed, line, className }: { course: Course; missed: Missed[]; line: (m: Missed) => string; className?: string }) {
  return (
    <ul className={className}>
      {missed.map((m, i) => {
        const b = birdOf(c, m.bird);
        return (
          <li key={`${m.kind}${m.bird}${i}`} className="flex items-center gap-4 border-t border-border py-2.5 first:border-0">
            <BirdFigure look={b.look} className="h-8 w-auto flex-none" />
            <span className="min-w-0 leading-snug">
              <span className="block text-[15px] font-semibold">{b.name}</span>
              <span className="block text-[14px] text-muted-foreground">{line(m)}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
