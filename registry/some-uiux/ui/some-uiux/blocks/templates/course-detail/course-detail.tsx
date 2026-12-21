"use client";
/** @registry name="template-course-detail" type="block" title="Course Detail" description="A course sales page in two columns: a drawn poster with a fact row, about and skills, a module syllabus that expands module by module with free preview lessons, the teacher, reviews filtered by star from a rating breakdown with scored aspects, and a FAQ; a sticky enrol rail with the price, a self-paced or cohort start, a weekly pace slider that works out the finish date, and an enrolled state." */
// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/course-detail/page.tsx @ a934e92.
/**
 * CourseDetailTemplate: read the pitch on the left, enrol from the rail on the right. From 60rem of the page's own
 * width the rail sits beside the content and sticks while it scrolls; narrower, it follows the course head, so the
 * price is never far down a phone screen. Watch a free lesson opens the first module and moves focus to it; the
 * rating breakdown filters the reviews by star; Enrol calls `onEnroll` with the chosen start and turns the rail into
 * an enrolled card. All copy and numbers come from one `course` object.
 */
import { useId, useRef, useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Rating, RatingBreakdown } from "@/components/ui/some-uiux/rating/rating";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { COURSE, PACE_MAX, PACE_MIN, TODAY, dayLabel, duration, finishAt, lessonCount, money, ratingSummary, videoMinutes, type Course } from "./course-detail-data";

/** What the learner picked in the rail. */
export type EnrollChoice = { mode: "self-paced"; hoursPerWeek: number } | { mode: "cohort"; cohortId: string };

export interface CourseDetailTemplateProps {
  /** Every word and number on the page. Default: a made-up watercolour course. */
  course?: Course;
  /** Called by Enrol with the chosen start. May be async: the button spins meanwhile, then the rail shows the enrolled card. */
  onEnroll?: (choice: EnrollChoice) => void | Promise<void>;
  /** page: the window scrolls. fill: it fills its parent and scrolls inside. */
  layout?: "page" | "fill";
  /** For a page inside another page: no main landmark of its own. */
  embedded?: boolean;
  /** Prefixes landmark names so several pages in one document stay distinct. */
  labelPrefix?: string;
  className?: string;
}

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 flex-none", className)}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const Play = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M5 3.5v9l7.5-4.5z" />
  </svg>
);

/** A landscape drawn in the theme's own colours: three hills, a low sun, a lake. Decorative. */
function Poster() {
  const id = useId();
  return (
    <svg viewBox="0 0 640 360" aria-hidden="true" className="block h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--muted)" />
          <stop offset="1" stopColor="var(--card)" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#${id}-sky)`} />
      {/* Opaque layers mixed from the theme, so nothing shows through and both themes read as dusk. */}
      <circle cx="470" cy="104" r="44" fill="color-mix(in srgb, var(--foreground) 7%, var(--card))" />
      <circle cx="470" cy="104" r="26" fill="color-mix(in srgb, var(--foreground) 16%, var(--card))" />
      <path d="M0 206c70-46 140-66 214-50s118 28 188 6 160-28 238 12v186H0Z" fill="color-mix(in srgb, var(--foreground) 11%, var(--card))" />
      <path d="M0 240c96-32 172-34 256-13s152 17 226-6 120-15 158 0v139H0Z" fill="color-mix(in srgb, var(--foreground) 20%, var(--card))" />
      <path d="M0 272h640v88H0Z" fill="color-mix(in srgb, var(--foreground) 5%, var(--card))" />
      <path d="M418 290h104M444 304h52M90 312h120M300 326h150M180 342h80" stroke="color-mix(in srgb, var(--foreground) 16%, var(--card))" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CourseDetailTemplate({ course = COURSE, onEnroll, layout = "page", embedded, labelPrefix, className }: CourseDetailTemplateProps) {
  const [open, setOpen] = useState<string[]>([course.modules[0]?.id ?? ""]);
  const [mode, setMode] = useState<"self-paced" | "cohort">("self-paced");
  const [pace, setPace] = useState(4);
  const [cohortId, setCohortId] = useState(course.cohorts.find((c) => c.seatsLeft > 0)?.id ?? "");
  const [stars, setStars] = useState<number | null>(null);
  const [allReviews, setAllReviews] = useState(false);
  const [busy, setBusy] = useState(false);
  const [enrolled, setEnrolled] = useState<EnrollChoice | null>(null);
  const [enrolError, setEnrolError] = useState<string | null>(null);
  const uid = useId();
  const syllabus = useRef<HTMLElement>(null);
  const enrolledHeading = useRef<HTMLHeadingElement>(null);
  const enrolButton = useRef<HTMLButtonElement>(null);
  const name = (s: string) => (labelPrefix ? `${labelPrefix} ${s.toLowerCase()}` : s);

  const lessons = lessonCount(course);
  const minutes = videoMinutes(course);
  const { average, total } = ratingSummary(course.ratingCounts);
  const finish = finishAt(course.hours, pace, TODAY);
  const cohort = course.cohorts.find((c) => c.id === cohortId);
  const shownReviews = course.reviews.filter((r) => stars === null || r.score === stars);
  const reviews = allReviews || stars !== null ? shownReviews : shownReviews.slice(0, 3);
  const allOpen = open.length === course.modules.length;

  // Watch a free lesson: open the first module, bring the syllabus into view and land on the module's header.
  const watchPreview = () => {
    const first = course.modules[0]?.id;
    if (!first) return;
    setOpen((o) => (o.includes(first) ? o : [...o, first]));
    syllabus.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    syllabus.current?.querySelector<HTMLButtonElement>("[data-acc-trigger]")?.focus({ preventScroll: true });
  };

  const enroll = async () => {
    if (busy) return;
    const choice: EnrollChoice = mode === "cohort" ? { mode, cohortId } : { mode, hoursPerWeek: pace };
    setBusy(true);
    setEnrolError(null);
    try {
      await onEnroll?.(choice);
      setEnrolled(choice);
      // The Enrol button is gone: move focus to the card that replaced it.
      requestAnimationFrame(() => enrolledHeading.current?.focus());
    } catch (e) {
      // A failed onEnroll keeps the rail as it was, with the reason above the button (which keeps focus).
      setEnrolError(e instanceof Error && e.message ? e.message : "We could not enrol you. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  const Main = embedded ? "div" : "main";
  const h2 = "text-[18px] font-semibold tracking-[-0.01em]";

  const head = (
    <header className="grid gap-5">
      <div className="grid gap-3">
        <p className="text-[12.5px] font-medium text-muted-foreground">{course.category}</p>
        <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.02em] text-balance @[40rem]/cd:text-[34px]">{course.title}</h1>
        <p className="max-w-[60ch] text-[15px] leading-relaxed text-pretty text-muted-foreground">{course.tagline}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="font-semibold tabular-nums">{average.toFixed(1)}</span>
            <Rating readOnly value={average} size="sm" aria-label={`Rated ${average.toFixed(1)} out of 5`} />
            <span className="text-muted-foreground tabular-nums">({total.toLocaleString("en-US")} ratings)</span>
          </span>
          <span aria-hidden="true" className="hidden text-muted-foreground @[40rem]/cd:inline">
            ·
          </span>
          <span className="text-muted-foreground">
            Taught by <span className="font-medium text-foreground">{course.teacher.name}</span>
          </span>
        </div>
      </div>
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-muted">
        <Poster />
        <div className="absolute inset-0 grid place-items-center">
          <Button size="lg" variant="secondary" icon={<Play />} onClick={watchPreview} className="shadow-md">
            Watch a free lesson
          </Button>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border p-4 text-[13px] @[40rem]/cd:grid-cols-4">
        {[
          ["Level", course.level],
          ["Lessons", `${lessons} in ${course.modules.length} modules`],
          ["Video", duration(minutes)],
          ["Language", course.languages],
        ].map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-[12px] text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 font-medium break-words">{v}</dd>
          </div>
        ))}
      </dl>
    </header>
  );

  const rail = enrolled ? (
    <div className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
        <Check />
        <h2 ref={enrolledHeading} tabIndex={-1} className={cn("rounded-sm text-[16px] font-semibold text-foreground outline-none", focusRing)}>
          You are enrolled
        </h2>
      </div>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        {enrolled.mode === "cohort" && cohort
          ? `Your cohort starts on ${dayLabel(cohort.starts)}, with live critiques on ${cohort.detail}.`
          : `At ${pace} h a week you finish around ${dayLabel(finish.date)}. Lessons are open now.`}
      </p>
      <Button onClick={watchPreview} className="w-full">
        Go to the syllabus
      </Button>
      <button
        type="button"
        onClick={() => {
          setEnrolled(null);
          // The enrolled card goes away: hand focus to the Enrol button that comes back.
          requestAnimationFrame(() => enrolButton.current?.focus());
        }}
        className={cn("justify-self-center rounded-[4px] text-[12.5px] text-muted-foreground underline-offset-[3px] hover:text-foreground hover:underline", focusRing)}
      >
        Change how you start
      </button>
    </div>
  ) : (
    <div className="grid gap-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-[28px] font-semibold tracking-[-0.02em] tabular-nums">{money(course.price, course.currency)}</span>
          {course.wasPrice && (
            <>
              <span className="text-[14px] text-muted-foreground tabular-nums line-through">
                <span className="sr-only">was </span>
                {money(course.wasPrice, course.currency)}
              </span>
              <Badge tone="danger" size="sm">
                {Math.round((1 - course.price / course.wasPrice) * 100)}% off
              </Badge>
            </>
          )}
        </div>
        <p className="text-[12.5px] text-muted-foreground">One payment, yours to keep. 30-day refund.</p>
      </div>

      <div className="grid gap-3">
        <span aria-hidden="true" className="text-[13px] font-medium">
          How do you want to start?
        </span>
        <SegmentedControl
          aria-label="How do you want to start?"
          value={mode}
          onValueChange={(v) => {
            setMode(v as "self-paced" | "cohort");
            setEnrolError(null);
          }}
          className="w-full"
          options={[
            { value: "self-paced", label: "Self-paced" },
            { value: "cohort", label: "With a cohort" },
          ]}
        />
        {mode === "self-paced" ? (
          <div className="grid gap-2">
            <Slider label="Weekly pace" value={pace} onValueChange={(v) => setPace(v as number)} min={PACE_MIN} max={PACE_MAX} step={1} formatValue={(v) => `${v} h a week`} />
            <p className="text-[12.5px] text-muted-foreground" aria-live="polite">
              {finish.weeks} {finish.weeks === 1 ? "week" : "weeks"}, finishing around <span className="font-medium text-foreground">{dayLabel(finish.date)}</span> if you start today.
            </p>
          </div>
        ) : (
          <RadioGroup
            aria-label="Cohort start"
            value={cohortId}
            onValueChange={setCohortId}
            options={course.cohorts.map((c) => ({
              value: c.id,
              label: dayLabel(c.starts),
              description: `${c.detail} · ${c.seatsLeft === 0 ? "full" : `${c.seatsLeft} ${c.seatsLeft === 1 ? "seat" : "seats"} left`}`,
              disabled: c.seatsLeft === 0,
            }))}
          />
        )}
      </div>

      {enrolError && (
        <p role="alert" className="-mb-2 text-[13px] text-red-600 dark:text-red-400">
          {enrolError}
        </p>
      )}
      <Button ref={enrolButton} size="lg" loading={busy} onClick={() => void enroll()} disabled={mode === "cohort" && !cohort} className="w-full">
        Enrol for {money(course.price, course.currency)}
      </Button>

      <div className="grid gap-2 border-t border-border pt-4">
        <p className="text-[13px] font-medium">Included</p>
        <ul className="grid gap-1.5">
          {course.includes.map((x) => (
            <li key={x} className="flex items-start gap-2 text-[13px] text-muted-foreground">
              <Check className="mt-0.5 text-foreground" />
              {x}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className={cn("@container/cd bg-background text-foreground", layout === "fill" ? "h-full overflow-y-auto overscroll-contain" : "min-h-dvh", className)}>
      <Main aria-label={embedded ? name("Course") : undefined} role={embedded ? "region" : undefined} className="mx-auto grid max-w-6xl gap-x-10 gap-y-10 px-4 py-8 @[40rem]/cd:px-8 @[60rem]/cd:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 @[60rem]/cd:col-start-1 @[60rem]/cd:row-start-1">{head}</div>

        <aside aria-label={name("Enrol")} className="min-w-0 @[60rem]/cd:sticky @[60rem]/cd:top-6 @[60rem]/cd:col-start-2 @[60rem]/cd:row-span-2 @[60rem]/cd:row-start-1 @[60rem]/cd:self-start">
          {rail}
        </aside>

        <div className="grid min-w-0 gap-12 @[60rem]/cd:col-start-1 @[60rem]/cd:row-start-2">
          <section aria-labelledby={`${uid}-about`} className="grid gap-4">
            <h2 id={`${uid}-about`} className={h2}>
              About this course
            </h2>
            {course.about.map((p) => (
              <p key={p.slice(0, 24)} className="max-w-[68ch] text-[14.5px] leading-relaxed text-pretty">
                {p}
              </p>
            ))}
            <ul aria-label="Skills you will learn" className="flex flex-wrap gap-2">
              {course.skills.map((s) => (
                <li key={s} className="rounded-full border border-border px-3 py-1 text-[12.5px]">
                  {s}
                </li>
              ))}
            </ul>
          </section>

          <section ref={syllabus} aria-labelledby={`${uid}-syllabus`} className="grid scroll-mt-6 gap-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id={`${uid}-syllabus`} className={h2}>
                  Syllabus
                </h2>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
                  {course.modules.length} modules · {lessons} lessons · {duration(minutes)} of video
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setOpen(allOpen ? [] : course.modules.map((m) => m.id))}>
                {allOpen ? "Collapse all" : "Expand all"}
              </Button>
            </div>
            <div className="rounded-xl border border-border px-4">
              <Accordion type="multiple" value={open} onValueChange={(v) => setOpen(v as string[])}>
                {course.modules.map((m, mi) => (
                  <AccordionItem key={m.id} value={m.id} className="border-b border-border last:border-b-0">
                    <AccordionTrigger className="text-[14.5px]">
                      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-start">
                        <span className="min-w-0">
                          <span className="text-muted-foreground tabular-nums">{mi + 1}. </span>
                          {m.title}
                          <span className="sr-only">, </span>
                        </span>
                        <span className="text-[12.5px] font-normal text-muted-foreground tabular-nums">
                          {m.lessons.length} lessons · {duration(m.lessons.reduce((n, l) => n + l.minutes, 0))}
                        </span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <ol className="grid gap-0.5 pb-3">
                        {m.lessons.map((l) => (
                          <li key={l.title} className="flex items-baseline gap-3 rounded-md py-1.5 text-[13.5px]">
                            <span className="min-w-0 flex-1">{l.title}</span>
                            {l.preview && (
                              <Badge tone="info" size="sm">
                                Free preview
                              </Badge>
                            )}
                            <span className="w-14 flex-none text-end text-[12.5px] text-muted-foreground tabular-nums">{duration(l.minutes)}</span>
                          </li>
                        ))}
                      </ol>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </section>

          <section aria-labelledby={`${uid}-teacher`} className="grid gap-4">
            <h2 id={`${uid}-teacher`} className={h2}>
              Your teacher
            </h2>
            <div className="flex flex-col gap-4 rounded-xl border border-border p-5 @[36rem]/cd:flex-row">
              <Avatar label={course.teacher.name} size="xl" />
              <div className="grid gap-2">
                <div>
                  <p className="text-[15px] font-semibold">{course.teacher.name}</p>
                  <p className="text-[13px] text-muted-foreground">{course.teacher.role}</p>
                </div>
                <p className="text-[14px] leading-relaxed text-pretty">{course.teacher.bio}</p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted-foreground">
                  {course.teacher.facts.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section aria-labelledby={`${uid}-reviews`} className="grid gap-5">
            <h2 id={`${uid}-reviews`} className={h2}>
              What learners say
            </h2>
            <div className="grid gap-6 @[40rem]/cd:grid-cols-2">
              <RatingBreakdown counts={course.ratingCounts} selected={stars} onScoreSelect={setStars} label="Filter reviews by stars" />
              <ul aria-label="Scores by aspect" className="grid content-start gap-3">
                {course.aspects.map((a) => (
                  <li key={a.label} className="grid gap-1.5">
                    <div className="flex justify-between text-[13px]">
                      <span>{a.label}</span>
                      <span className="font-medium tabular-nums">{a.score.toFixed(1)}</span>
                    </div>
                    <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${(a.score / 5) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <p role="status" className="text-[13px] text-muted-foreground">
              {stars === null ? `Showing ${reviews.length} of ${course.reviews.length} reviews` : `${shownReviews.length} ${shownReviews.length === 1 ? "review" : "reviews"} with ${stars} ${stars === 1 ? "star" : "stars"}`}
            </p>
            {reviews.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">No written reviews with this score yet.</p>
            ) : (
              <ul className="grid gap-3">
                {reviews.map((r) => (
                  <li key={r.id} className="grid gap-2 rounded-xl border border-border p-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Avatar label={r.name} size="sm" />
                      <span className="text-[13.5px] font-medium">{r.name}</span>
                      <Rating readOnly value={r.score} size="sm" aria-label={`${r.score} out of 5`} />
                      <span className="ms-auto text-[12px] text-muted-foreground">{r.when}</span>
                    </div>
                    <p className="text-[14px] leading-relaxed text-pretty">{r.text}</p>
                  </li>
                ))}
              </ul>
            )}
            {stars === null && course.reviews.length > 3 && (
              <Button variant="secondary" size="sm" onClick={() => setAllReviews((a) => !a)} className="justify-self-start">
                {allReviews ? "Show fewer reviews" : `Show all ${course.reviews.length} reviews`}
              </Button>
            )}
          </section>

          <section aria-labelledby={`${uid}-faq`} className="grid gap-3">
            <h2 id={`${uid}-faq`} className={h2}>
              Questions
            </h2>
            <div className="rounded-xl border border-border px-4">
              <Accordion type="single" collapsible>
                {course.faqs.map((f, i) => (
                  <AccordionItem key={f.q} value={`faq-${i}`} className="border-b border-border last:border-b-0">
                    <AccordionTrigger className="text-[14.5px]">{f.q}</AccordionTrigger>
                    <AccordionContent>
                      <p className="pb-4 text-[14px] leading-relaxed text-muted-foreground">{f.a}</p>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </section>
        </div>
      </Main>
    </div>
  );
}
