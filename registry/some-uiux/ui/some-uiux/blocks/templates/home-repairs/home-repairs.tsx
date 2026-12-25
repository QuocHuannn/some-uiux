"use client";
/** @registry name="template-home-repairs" type="block" title="Home Repairs" description="A small repair crew's site where the bucket is the calendar: tap along with the drip and see which visits come before it is full." */

/**
 * HomeRepairsTemplate: somebody stands in front of a drip and wants to know how bad it is, what it costs and who comes
 * when. They tap with it; the page counts, says how long the bucket lasts, and draws the visits that come before that on
 * its side. A few questions narrow a price range, photos go along, and a visit is a real arrival window.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useId, useRef, useState } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { dayIn, dayText, timeText } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Booked, Details, Diary, EMPTY_DRAFT, PhotoPicker, usePhotos, type Draft, type Person } from "./booking";
import { Bucket, type Mark } from "./bucket";
import { DISPLAY, EstimatePanel, H2, Questions } from "./estimate";
import { CREW, demoDiary, VESSELS, type Crew, type DiarySlot, type Drip, type VesselId, type Visit, type VisitRequest } from "./home-repairs-data";
import { estimate, isRunning, lasts, levelAfter, litresOf, litresText, mlPerMinute, NEW_COUNT, onThePhone, rateFrom, refusal, sameSlot, slotState, spanText, startOf, timeTicks, visitState, whenText, type Answers } from "./home-repairs-utils";
import { useFocusAfter } from "./use-focus-after";

export { CREW } from "./home-repairs-data";

export interface HomeRepairsTemplateProps {
  /** The people, what they fix, the prices, the hours and the advice. Default: three made-up plumbers in North Shields. */
  crew?: Crew;
  /** The arrival windows from an ISO day on, with how many crews are free. Reject to show a retry. */
  getDiary?: (from: string) => Promise<DiarySlot[]>;
  /** Books a visit and returns its reference. Reject with an Error to keep the form and show its message; the diary is read again. */
  onBook?: (request: VisitRequest) => Promise<string>;
  onMove?: (visit: Visit, to: DiarySlot) => Promise<void>;
  onCancel?: (visit: Visit) => Promise<void>;
  /** Sends one photo. Call `onProgress` with 0 to 1. Reject with an Error to let the visitor try again. */
  onPhoto?: (file: File, onProgress: (share: number) => void) => Promise<void>;
  /** The problem that is open first. Default the one with the bucket. */
  defaultProblem?: string;
  /** A drip that was counted already. */
  defaultDrip?: Drip;
  /** Opens on a visit that is booked, as from the link in a message. */
  defaultVisit?: Visit;
  /** Freezes the clock, for tests and screenshots. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A bathroom tiled pink in 1958, copper, and a yellow bucket. At night the tiles go plum and the copper takes the light. */
const LIGHT: PaletteVars = {
  "--background": "#ffffff",
  "--foreground": "#2a1218",
  "--card": "#ffffff",
  "--card-foreground": "#2a1218",
  "--popover": "#ffffff",
  "--popover-foreground": "#2a1218",
  "--muted": "#f7e6e8",
  "--muted-foreground": "#6b4a52",
  "--border": "rgb(42 18 24 / 0.17)",
  "--input": "rgb(42 18 24 / 0.34)",
  "--secondary": "#ffffff",
  "--secondary-foreground": "#2a1218",
  "--accent": "#f3d9dc",
  "--accent-foreground": "#2a1218",
  "--primary": "#2a1218",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a81a24",
  "--ring": "#2a1218",
  "--color-red-600": "#a81a24",
  "--tile": "#f3b4bd",
  "--grout": "#f9d3d8",
  "--tile-ink": "#2a1218",
  "--copper": "#c5703d",
  "--copper-hi": "#f0ab7d",
  "--copper-lo": "#8d4620",
  "--steel": "#8d8f96",
  "--pail": "#f6c21c",
  "--pail-lo": "#d79a05",
  "--pail-in": "#ffe9a3",
  "--water": "#2f7fd1",
  "--water-hi": "#9fd0f7",
  "--drop": "#1b62ad",
  "--mark": "#2a1218",
  "--mark-ink": "#ffffff",
  "--mark-soft": "#2a1218",
  "--floor-shadow": "rgb(90 20 35 / 0.22)",
  "--plaster": "#f7f0ea",
  "--plaster-lo": "#d9c9be",
  "--stain": "#c99a63",
  "--alarm": "#a81a24",
  "--alarm-ink": "#ffffff",
  "--urgent": "#a81a24",
  "--urgent-ink": "#ffffff",
  "--band": "#2a1218",
  "--band-ink": "#f9d3d8",
  "--wash": "#fdf1f2",
  "--line": "rgb(42 18 24 / 0.17)",
  "--line-strong": "rgb(42 18 24 / 0.5)",
};
const DARK: PaletteVars = {
  "--background": "#170d11",
  "--foreground": "#fbeaec",
  "--card": "#24151a",
  "--card-foreground": "#fbeaec",
  "--popover": "#2a191f",
  "--popover-foreground": "#fbeaec",
  "--muted": "#33202700",
  "--muted-foreground": "#cba9b0",
  "--border": "rgb(251 234 236 / 0.18)",
  "--input": "rgb(251 234 236 / 0.34)",
  "--secondary": "#332027",
  "--secondary-foreground": "#fbeaec",
  "--accent": "#442b33",
  "--accent-foreground": "#fbeaec",
  "--primary": "#f6c21c",
  "--primary-foreground": "#241500",
  "--destructive": "#ffa3a3",
  "--ring": "#f6c21c",
  "--tile": "#472431",
  "--grout": "#5a3040",
  "--tile-ink": "#fdeef0",
  "--copper": "#c9723e",
  "--copper-hi": "#ffbd8f",
  "--copper-lo": "#6d3216",
  "--steel": "#8b8590",
  "--pail": "#eab516",
  "--pail-lo": "#b27c00",
  "--pail-in": "#6a4a12",
  "--water": "#3f93e6",
  "--water-hi": "#c2e3ff",
  "--drop": "#8ac6fb",
  "--mark": "#fdeef0",
  "--mark-ink": "#2a1218",
  "--mark-soft": "#fdeef0",
  "--floor-shadow": "rgb(0 0 0 / 0.4)",
  "--plaster": "#6a5a58",
  "--plaster-lo": "#3f3231",
  "--stain": "#8f6436",
  "--alarm": "#ffa3a3",
  "--alarm-ink": "#3a0509",
  "--urgent": "#5e1119",
  "--urgent-ink": "#ffeceb",
  "--band": "#10070a",
  "--band-ink": "#f6cdd3",
  "--wash": "#1f1216",
  "--line": "rgb(251 234 236 / 0.18)",
  "--line-strong": "rgb(251 234 236 / 0.5)",
};
const CSS = `${paletteCss("tiles", LIGHT, { ...DARK, "--muted": "#332027" })}
.su-tiles{background-color:var(--tile);background-image:linear-gradient(var(--grout) 2px,transparent 2px),linear-gradient(90deg,var(--grout) 2px,transparent 2px);background-size:88px 88px;background-position:-2px -2px}
.su-paper{--tile:#b7c8df;--grout:#cbd8ea;--tile-ink:#14203a;--band:#14203a;--band-ink:#cbd8ea;--ring:var(--tile-ink);background-color:var(--tile);background-image:repeating-linear-gradient(90deg,var(--grout) 0 22px,transparent 22px 58px,var(--grout) 58px 62px,transparent 62px 98px)}
:where(.dark) .su-paper,[data-theme="dark"] .su-paper{--tile:#24314c;--grout:#2d3c5b;--tile-ink:#eaf1fc;--band:#0b1120;--band-ink:#cbd8ea;--background:#10182a;--foreground:#eaf1fc;--card:#18233b;--secondary:#1f2c49;--muted:#1f2c49;--muted-foreground:#b4c3dc;--accent:#2c3d61}
[data-theme="light"] .su-paper{--tile:#b7c8df;--grout:#cbd8ea;--tile-ink:#14203a;--band:#14203a}`;

const WRAP = "mx-auto max-w-[84rem] px-5 @min-[44rem]/tiles:px-10";
const exact = (c: Crew, minor: number) => new Intl.NumberFormat(c.locale, { style: "currency", currency: c.currency, minimumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100);
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** The demo's post: a second and a bit for a picture, in steps. */
async function demoPhoto(_file: File, onProgress: (share: number) => void) {
  for (let i = 1; i <= 6; i++) {
    await pause(180);
    onProgress(i / 6);
  }
}

function useClock(fixed?: Date): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (fixed) return;
    const read = () => setNow(new Date());
    const first = requestAnimationFrame(read);
    const every = setInterval(read, 30000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
    };
  }, [fixed]);
  return fixed ?? now;
}

export function HomeRepairsTemplate({ crew: c = CREW, getDiary, onBook, onMove, onCancel, onPhoto = demoPhoto, defaultProblem, defaultDrip, defaultVisit, now: fixed, theme = "auto", className }: HomeRepairsTemplateProps) {
  const now = useClock(fixed);
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const formTitle = useRef<HTMLHeadingElement>(null);
  const visitTitle = useRef<HTMLHeadingElement>(null);
  const wrongTitle = useRef<HTMLHeadingElement>(null);
  const diaryTitle = useRef<HTMLHeadingElement>(null);
  const focusSoon = useFocusAfter();
  const go = (id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start" }));
  const money = useMemo(() => {
    const whole = new Intl.NumberFormat(c.locale, { style: "currency", currency: c.currency, maximumFractionDigits: 0 });
    return (minor: number) => whole.format(Math.round(minor / 100));
  }, [c.locale, c.currency]);

  /* ── The drip ── */
  const [drip, setDrip] = useState<Drip>(defaultDrip ?? { rate: c.drip.guess, vessel: "bucket" });
  const [counted, setCounted] = useState(!!defaultDrip);
  const [presses, setPresses] = useState<number[]>([]);
  const [total, setTotal] = useState(0);
  const [running, setRunning] = useState(false);
  const [counting, setCounting] = useState(false);
  const quiet = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(quiet.current), []);
  const press = (at: number) => {
    const list = presses.length && at - presses[presses.length - 1]! < NEW_COUNT ? [...presses.slice(-6), at] : [at];
    const rate = rateFrom(list);
    setPresses(list);
    setTotal((n) => n + 1);
    setRunning(false);
    if (rate) {
      setDrip((d) => ({ ...d, rate }));
      setCounted(true);
      const it = c.problems.find((p) => p.drips);
      if (it && !visit) choose(it.id);
    }
    setCounting(true);
    clearTimeout(quiet.current);
    quiet.current = setTimeout(() => setCounting(false), Math.max(2500, rate ? 90000 / rate : NEW_COUNT / 4));
  };

  /* ── The problem ── */
  const [problemId, setProblemId] = useState(defaultVisit?.problem ?? defaultProblem ?? c.problems.find((p) => p.drips)?.id ?? c.problems[0]!.id);
  const [answers, setAnswers] = useState<Answers>(defaultVisit?.answers ?? {});
  const problem = c.problems.find((p) => p.id === problemId) ?? c.problems[0]!;
  const e = estimate(c, problem, answers);
  const no = refusal(problem, answers);
  const scale = useMemo(() => Math.ceil(Math.max(...c.problems.map((p) => estimate(c, p, {}).total[1])) / 5000) * 5000, [c]);
  function choose(id: string) {
    if (id === problemId) return;
    setProblemId(id);
    setAnswers({});
    setSlot(null);
  }

  /* ── The diary ── */
  const [turn, setTurn] = useState(0);
  const [diary, setDiary] = useState<{ status: "loading" | "error" | "ready"; slots: DiarySlot[] }>({ status: "loading", slots: [] });
  const [visit, setVisit] = useState<Visit | null>(defaultVisit ?? null);
  const [moving, setMoving] = useState(false);
  const [slot, setSlot] = useState<DiarySlot | null>(null);
  const today = now && dayIn(c.timeZone, now);
  const read = useRef(getDiary);
  useLayoutEffect(() => {
    read.current = getDiary;
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    (read.current ?? ((from: string) => pause(600).then(() => demoDiary(c, from))))(today).then(
      (slots) => !stale && setDiary({ status: "ready", slots }),
      () => !stale && setDiary({ status: "error", slots: [] }),
    );
    return () => {
      stale = true;
    };
  }, [today, turn, c]);
  /** The demo's diary forgets, so the visit booked here is taken off it by hand. */
  const slots = !getDiary && visit && !visit.cancelled ? diary.slots.map((s) => (sameSlot(s, visit.slot) ? { ...s, left: Math.max(0, s.left - 1) } : s)) : diary.slots;
  // A window that shut or was taken while the form stood open is not held any longer.
  const live = slot && now ? slots.find((s) => sameSlot(s, slot)) : undefined;
  const why = live && now ? slotState(c, live, now, problem, e.minutes) : "full";
  const lost = !!slot && !!now && diary.status === "ready" && why !== "open";

  const another = useRef<HTMLButtonElement>(null);
  const refused = useRef(false);
  useEffect(() => {
    // The button that was pressed cannot be pressed any more once its time is gone.
    if (lost && refused.current) another.current?.focus();
    refused.current = false;
  }, [lost]);

  useEffect(() => {
    // The diary shrank to a sentence above the form: bring back what the form has to say.
    if (diary.status !== "error" || !refused.current) return;
    refused.current = false;
    root.current?.querySelector("#details form [role=alert]")?.scrollIntoView({ block: "center" });
  }, [diary.status]);

  const photos = usePhotos(onPhoto);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const waiting = photos.items.some((x) => x.progress < 1 && x.status !== "failed");
  const [moveError, setMoveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const count = useRef(0);

  const pick = (s: DiarySlot) => {
    setSlot(s);
    setMoveError(null);
    if (!moving) {
      go("details");
      focusSoon(() => formTitle.current);
    }
  };
  const send = async (p: Person) => {
    if (!slot) return;
    const request: VisitRequest = { ...p, problem: problem.id, answers, price: e.total, slot, photos: photos.items.filter((x) => x.status === "done").map((x) => x.name) };
    let reference = `DO-${1040 + ++count.current * 3}`;
    try {
      if (onBook) reference = await onBook(request);
      else await pause(900);
    } catch (err) {
      refused.current = true;
      setTurn((n) => n + 1);
      throw err;
    }
    setVisit({ ...request, reference });
    setSlot(null);
    photos.clear();
    go("visit");
    focusSoon(() => visitTitle.current);
  };
  const move = async () => {
    if (!visit || !slot || saving) return;
    setSaving(true);
    setMoveError(null);
    try {
      if (onMove) await onMove(visit, slot);
      else await pause(700);
      setVisit({ ...visit, slot });
      setMoving(false);
      setSlot(null);
      go("visit");
      focusSoon(() => visitTitle.current);
    } catch (err) {
      setMoveError(err instanceof Error && err.message ? err.message : "It didn’t go through. Your old time still stands.");
      setTurn((n) => n + 1);
    }
    setSaving(false);
  };
  const again = () => {
    setVisit(null);
    setMoving(false);
    setSlot(null);
    setAnswers({});
    go("wrong");
    focusSoon(() => wrongTitle.current);
  };

  /* ── What the bucket shows ── */
  const litres = litresOf(drip.vessel);
  const last = lasts(drip.rate, litres);
  const pouring = running || isRunning(drip.rate, litres);
  /** Too fast for a pan is not yet too fast for a bucket. */
  const small = pouring && !running && !isRunning(drip.rate, litresOf("bucket"));
  const dripProblem = c.problems.find((p) => p.drips);
  // The lines are for the drip, whatever else is open further down.
  const reach = dripProblem && dripProblem.id === problem.id ? e.minutes : dripProblem ? estimate(c, dripProblem, {}).minutes : e.minutes;
  const minutesTo = useCallback((s: DiarySlot) => (now ? (startOf(s, c.timeZone).getTime() - now.getTime()) / 60000 : 0), [now, c.timeZone]);
  const open = now && dripProblem ? slots.filter((s) => slotState(c, s, now, dripProblem, reach) === "open") : [];
  const first = open[0];
  const booked = visit && !visit.cancelled && now && minutesTo(visit.slot) > 0 ? visit.slot : null;
  const target = (problem.drips ? slot : null) ?? booked ?? first ?? null;
  const water = target ? levelAfter(drip.rate, litres, minutesTo(target)) : null;
  const label = (s: DiarySlot) => `${s.day === today ? "Today" : dayText(s.day, c.locale, { weekday: "short" })} ${s.from}`;
  const marks: Mark[] = [];
  // Two lines closer than a line of text would be one smudge.
  const apart = drip.vessel === "bucket" ? 0.13 : 0.24;
  if (now && !pouring) {
    if (target && water && !water.emptied) marks.push({ id: "target", share: water.level / litres, label: label(target), kind: "target" });
    for (const s of open) {
      const share = levelAfter(drip.rate, litres, minutesTo(s)).total / litres;
      if (share < 0.94 && marks.length < 4 && marks.every((m) => Math.abs(m.share - share) > apart)) marks.push({ id: `${s.day}${s.from}`, share, label: label(s), kind: "visit" });
    }
  }
  if (now && !pouring)
    for (const t of timeTicks(now, last, c.timeZone)) {
      const share = (t.getTime() - now.getTime()) / 60000 / last;
      if (share > 0.06 && share < 0.94 && marks.every((m) => Math.abs(m.share - share) > apart)) marks.push({ id: t.toISOString(), share, label: last > 2880 ? dayText(dayIn(c.timeZone, t), c.locale, { weekday: "short" }) : timeText(t, c.timeZone, c.locale, 24), kind: "tick" });
    }
  const fullAt = now && !pouring ? new Date(now.getTime() + last * 60000) : null;
  const who = now && onThePhone(c, now);
  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
  const more = presses.length > 0 && presses.length < 3 ? 3 - presses.length : 0;
  const bucketName = VESSELS.find((v) => v.id === drip.vessel)!.name.toLowerCase();

  const phoneLine = !who
    ? null
    : who.who === "office"
      ? `We pick up until ${whenText(who.until!, c, now!).replace(/^today at /, "")}. If we have to come out after hours, the first hour is ${money(c.late.first)} instead of ${money(c.rates.first)}.`
      : who.who === "late"
        ? `The office is shut, but one of us is on call until ${whenText(who.until!, c, now!).replace(/^today at /, "")}. The first hour costs ${money(c.late.first)} now, then ${money(c.late.quarter)} a quarter.`
        : `We’re all asleep${who.next ? ` and pick up again ${whenText(who.next, c, now!)}` : ""}. ${c.asleep}`;

  return (
    <div
      ref={root}
      data-palette="tiles"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/tiles min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,'DIN_Alternate',Bahnschrift,'Barlow_Semi_Condensed','Roboto_Condensed','Arial_Narrow',sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{CSS}</style>
      <MotionStyle />

      <div className={cn("overflow-clip text-(--tile-ink) [--ring:var(--tile-ink)]", c.scene === "ceiling" ? "su-paper" : "su-tiles")}>
        <header className={cn(WRAP, "relative z-10 flex flex-wrap items-center gap-x-6 gap-y-3 py-4 text-[15px]")}>
          <p className={cn(DISPLAY, "me-auto text-[23px] leading-none")}>{c.name}</p>
          <nav aria-label="Page" className="contents">
            <div className="order-1 flex w-full gap-x-6 @min-[38rem]/tiles:order-none @min-[38rem]/tiles:w-auto">
              <a href="#wrong" className={link}>
                {visit ? "Your visit" : "Price and visit"}
              </a>
              <a href="#rates" className={link}>
                Rates
              </a>
              <a href="#who" className={link}>
                Who comes
              </a>
            </div>
            <a href="#urgent" className={cn("rounded-[min(4px,calc(var(--radius,1rem)*99))] bg-(--alarm) px-3 py-2 font-semibold text-(--alarm-ink)", focusRing)}>
              {c.urgentTitle}
            </a>
          </nav>
        </header>

        <section aria-labelledby="drip-title" className={cn(WRAP, "grid gap-x-10 @min-[60rem]/tiles:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] @min-[60rem]/tiles:grid-rows-[auto_1fr]")}>
          <div className="relative z-10 min-w-0 pt-4 pb-5 @min-[60rem]/tiles:pt-32 @min-[60rem]/tiles:pb-0">
            <h1 id="drip-title" className={cn(DISPLAY, "text-[42px] leading-[0.98] text-balance @min-[44rem]/tiles:text-[60px]")}>
              {c.headline}
            </h1>
            <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed">{c.lead}</p>
          </div>

          {/* On a phone the bucket stands between the words and the button, so every press is seen to fall. */}
          <div className="relative min-w-0 @min-[60rem]/tiles:col-start-2 @min-[60rem]/tiles:row-span-2 @min-[60rem]/tiles:row-start-1">
            <Bucket scene={c.scene} vessel={drip.vessel} share={pouring ? 1 : water ? (water.emptied ? 1 : water.level / litres) : 0} rate={drip.rate} marks={marks} rim={fullAt && now ? `Full ${whenText(fullAt, c, now)}` : undefined} presses={total} counting={counting} running={running} className="mx-auto w-full max-w-[23rem] @min-[60rem]/tiles:max-w-[40rem]" />
          </div>

          <div className="relative z-10 min-w-0 pt-5 pb-8 @min-[60rem]/tiles:pt-6 @min-[60rem]/tiles:pb-14">
            <div className="flex items-center gap-4">
              <button
                type="button"
                // The moment the finger lands is the moment of the drop; a click comes when it lifts.
                onPointerDown={(ev) => ev.button === 0 && press(ev.timeStamp)}
                onClick={(ev) => ev.detail === 0 && press(ev.timeStamp)}
                className={cn("size-28 flex-none cursor-pointer touch-manipulation rounded-full bg-(--drop) text-[22px] text-white shadow-[inset_0_-8px_0_rgb(0_0_0/.18)] transition-transform duration-75 select-none active:scale-95 motion-reduce:transition-none dark:text-[#06203a]", DISPLAY, focusRing)}
              >
                {c.drip.button}
              </button>
              <p className="min-w-0 text-[16px] leading-snug">
                {more ? `Good. ${more === 1 ? "Once more" : "Twice more"}.` : counting && counted ? "Got it. Keep going to be surer." : c.drip.ask}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-start gap-x-5 gap-y-4">
              <div className="grid gap-1.5 text-[14px] font-semibold">
                <label htmlFor={`${uid}-count`} className="w-fit">
                  Drips a minute
                </label>
                <NumberField id={`${uid}-count`} size="lg" value={drip.rate} min={1} max={400} onValueChange={(rate) => {
                  if (!rate) return;
                  setDrip((d) => ({ ...d, rate }));
                  setCounted(true);
                  setRunning(false);
                }} incrementLabel="One more drip" decrementLabel="One drip fewer" className="w-32 bg-background font-normal text-foreground" />
              </div>
              <div className="grid min-w-0 gap-1.5">
                <span className="text-[14px] font-semibold">Under it stands a</span>
                <SegmentedControl aria-label="What stands under it" value={drip.vessel} onValueChange={(v) => setDrip((d) => ({ ...d, vessel: v as VesselId }))} options={VESSELS.map((v) => ({ value: v.id, label: v.id === "bowl" ? "Bowl" : v.name }))} className="bg-(--grout) text-foreground [--muted-foreground:var(--tile-ink)]" />
              </div>
            </div>
            {!pouring && (
              <button type="button" onClick={() => {
                setRunning(true);
                setCounting(false);
                focusSoon(() => root.current?.querySelector<HTMLElement>("#pouring a"));
              }} className={cn("mt-4 min-h-9 cursor-pointer rounded-sm text-[16px] font-semibold underline underline-offset-4", focusRing)}>
                {c.drip.running}
              </button>
            )}
          </div>
        </section>

        <div className="relative z-10 bg-(--band) text-(--band-ink) [--ring:var(--band-ink)]">
          <div className={cn(WRAP, "py-5 text-[17px] leading-relaxed @min-[44rem]/tiles:text-[19px]")}>
            {pouring ? (
              <div id="pouring" role="status">
                <p className={cn(DISPLAY, "text-[24px] leading-tight")}>{small ? "Put something bigger under it." : "That won’t wait for a visit."}</p>
                <p className="mt-1.5 max-w-[70ch]">
                  {running ? "" : `At ${drip.rate} drips a minute, a ${bucketName} is full in ${spanText(last)}. `}
                  {small ? `A bucket lasts about ${spanText(lasts(drip.rate, litresOf("bucket")))}. No bucket? ` : ""}
                  {c.urgent[0]!.steps[0]} {who?.who === "nobody" ? `We’re asleep${who.next ? ` and pick up again ${whenText(who.next, c, now!)}` : ""}, so follow all the steps until then.` : "Then ring us."}
                </p>
                <p className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <a href={c.contact.href} className={cn("rounded-[min(6px,calc(var(--radius,1rem)*99))] bg-(--band-ink) px-4 py-2.5 font-semibold text-(--band)", focusRing)}>
                    Ring {c.contact.phone}
                  </a>
                  <a href="#urgent" className={cn("rounded-sm underline underline-offset-4", focusRing)}>
                    All the steps
                  </a>
                  {small && (
                    <button type="button" onClick={() => {
                      setDrip((d) => ({ ...d, vessel: "bucket" }));
                      focusSoon(() => root.current?.querySelector<HTMLElement>('[aria-labelledby="drip-title"] button'));
                    }} className={cn("cursor-pointer rounded-sm underline underline-offset-4", focusRing)}>
                      I’ve got a bucket
                    </button>
                  )}
                  {running && (
                    <button type="button" onClick={() => {
                      setRunning(false);
                      focusSoon(() => root.current?.querySelector<HTMLElement>('[aria-labelledby="drip-title"] button'));
                    }} className={cn("cursor-pointer rounded-sm underline underline-offset-4", focusRing)}>
                      No, it only drips
                    </button>
                  )}
                </p>
              </div>
            ) : (
              <p role="status" className="max-w-[86ch]">
                <strong className="font-semibold">
                  {counted ? `${drip.rate} drips a minute` : `Say it’s ${drip.rate} drips a minute`}: a {litres} litre {bucketName} lasts about {spanText(last)}.
                </strong>{" "}
                {target && water && now
                  ? `${sameSlot(target, booked) ? "We come" : sameSlot(target, slot) ? "You picked" : "Our first free visit is"} ${whenText(startOf(target, c.timeZone), c, now)}, with ${water.emptied ? `${water.emptied === 1 ? "one trip" : `${water.emptied} trips`} to empty it before that.` : `${litresText(water.level, c.locale)} in it.`} `
                  : ""}
                Real drops vary, so look at it now and then. {litresText((mlPerMinute(drip.rate) * 1440) / 1000, c.locale)} a day, if it stays like this. {c.drip.note}
              </p>
            )}
          </div>
        </div>
      </div>

      <main>
        <span id="wrong" />
        {visit && now ? (
          <section id="visit" aria-label="Your visit" className={cn(WRAP, "scroll-mt-4 py-14 @min-[44rem]/tiles:py-20")}>
            <Booked
              crew={c}
              visit={visit}
              problem={c.problems.find((p) => p.id === visit.problem) ?? problem}
              money={money}
              now={now}
              title={visitTitle}
              onMove={() => {
                setMoving(true);
                setSlot(null);
                go("diary");
                focusSoon(() => diaryTitle.current);
              }}
              onCancel={async () => {
                if (onCancel) await onCancel(visit);
                else await pause(700);
              }}
              onCancelled={() => {
                setVisit({ ...visit, cancelled: { fee: visitState(c, visit, fixed ?? new Date()).fee } });
                setMoving(false);
                setSlot(null);
                focusSoon(() => visitTitle.current);
              }}
              onAgain={again}
            />
          </section>
        ) : (
          <section aria-labelledby="wrong-title" className={cn(WRAP, "py-14 @min-[44rem]/tiles:py-20")}>
            <h2 id="wrong-title" ref={wrongTitle} tabIndex={-1} className={cn(H2, "outline-none")}>
              What’s wrong?
            </h2>
            <div className="mt-7 grid gap-x-16 gap-y-10 @min-[60rem]/tiles:grid-cols-[minmax(0,1fr)_24rem]">
              <Questions crew={c} problem={problem} answers={answers} money={money} onProblem={choose} onAnswer={(q, o) => setAnswers((a) => ({ ...a, [q]: o }))} />
              <div className="min-w-0">
                <div className="@min-[60rem]/tiles:sticky @min-[60rem]/tiles:top-6">
                  <EstimatePanel crew={c} problem={problem} answers={answers} money={money} scale={scale} />
                </div>
              </div>
            </div>
          </section>
        )}

        {!visit && !no && (
          <section aria-labelledby="photo-title" className={cn(WRAP, "pb-14 @min-[44rem]/tiles:pb-20")}>
            <div className="grid gap-x-16 gap-y-5 border-t border-border pt-10 @min-[60rem]/tiles:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
              <div>
                <h2 id="photo-title" className={H2}>
                  Show us
                </h2>
                <p className="mt-3 text-[16px] leading-relaxed">You don’t have to. But with these we bring the right part the first time.</p>
              </div>
              <PhotoPicker crew={c} problem={problem} photos={photos} now={now} />
            </div>
          </section>
        )}

        {now && (moving ? visit : !visit && !no) && (
          <section id="diary" aria-labelledby="diary-title" className="scroll-mt-0 bg-(--wash)">
            <div className={cn(WRAP, "py-14 @min-[44rem]/tiles:py-20")}>
              <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
                <h2 id="diary-title" ref={diaryTitle} tabIndex={-1} className={cn(H2, "outline-none")}>
                  {moving ? "When suits you better?" : "When shall we come?"}
                </h2>
                <p className="max-w-[52ch] text-[16px] leading-relaxed">We arrive somewhere in these two hours, and ring when we set off.</p>
              </div>
              <div className="mt-8">
                <Diary
                  key={`${problem.id}-${moving}`}
                  crew={c}
                  problem={problem}
                  minutes={e.minutes}
                  drip={problem.drips && !pouring ? drip : null}
                  status={diary.status}
                  slots={slots}
                  now={now}
                  value={lost ? null : slot}
                  moving={moving ? visit?.slot : undefined}
                  onPick={pick}
                  onRetry={() => {
                    setDiary({ status: "loading", slots: [] });
                    setTurn((n) => n + 1);
                    focusSoon(() => diaryTitle.current);
                  }}
                />
              </div>
              {moving && (
                <div className="mt-6">
                  {moveError && (
                    <p role="alert" className="mb-4 max-w-[56ch] text-[16px] leading-relaxed font-medium text-(--alarm)">
                      {moveError}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <Button size="lg" loading={saving} disabled={!slot || lost} onClick={move}>
                      {slot && !lost ? `Move it to ${dayText(slot.day, c.locale, { weekday: "long" })}, ${slot.from}` : "Pick a time"}
                    </Button>
                    <Button size="lg" variant="secondary" onClick={() => {
                      setMoving(false);
                      setSlot(null);
                      focusSoon(() => visitTitle.current);
                    }}>
                      Keep the old time
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {slot && !visit && !no && (
          <section id="details" aria-label="Your details" className={cn(WRAP, "scroll-mt-4 py-14 @min-[44rem]/tiles:py-20")}>
            {lost && (
              <div role="alert" className="mb-8 border-s-4 border-(--alarm) ps-4 text-[17px] leading-relaxed">
                <p>{why === "long" ? "With that answer it may take longer than an afternoon, so we’d start in the morning." : why === "shut" ? "It’s too late for that time now." : "That time has gone."} What you type here stays.</p>
                <Button ref={another} size="lg" className="mt-2" onClick={() => {
                  go("diary");
                  focusSoon(() => diaryTitle.current);
                }}>
                  Pick another
                </Button>
              </div>
            )}
            <Details crew={c} slot={slot} price={e.total} money={money} now={now!} draft={draft} onDraft={(next) => setDraft((o) => ({ ...o, ...next }))} waiting={waiting} unsent={photos.items.filter((x) => x.status === "failed").length} gone={lost} title={formTitle} onSend={send} />
          </section>
        )}

        <section id="urgent" aria-labelledby="urgent-title" className="scroll-mt-0 bg-(--urgent) text-(--urgent-ink) [--ring:var(--urgent-ink)]">
          <div className={cn(WRAP, "py-14 @min-[44rem]/tiles:py-20")}>
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
              <div className="min-w-0">
                <h2 id="urgent-title" className={H2}>
                  {c.urgentTitle}
                </h2>
                {phoneLine && <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed">{phoneLine}</p>}
              </div>
              <a href={c.contact.href} className={cn(DISPLAY, "rounded-[min(6px,calc(var(--radius,1rem)*99))] bg-(--urgent-ink) px-5 py-3 text-[22px] whitespace-nowrap text-(--urgent)", focusRing)}>
                {c.contact.phone}
              </a>
            </div>
            <div className="mt-10 grid gap-x-10 gap-y-10 @min-[44rem]/tiles:grid-cols-2 @min-[76rem]/tiles:grid-cols-4">
              {c.urgent.map((u) => (
                <div key={u.id} className="min-w-0 border-t-2 border-current pt-4">
                  <h3 className={cn(DISPLAY, "text-[22px] leading-tight text-balance")}>{u.title}</h3>
                  <ol className="mt-3 list-decimal space-y-2 ps-5 text-[16px] leading-relaxed">
                    {u.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  {u.call && (
                    <p className="mt-4 text-[15px] leading-relaxed">
                      <a href={u.call.href} className={cn("inline-block rounded-[min(6px,calc(var(--radius,1rem)*99))] border-2 border-current px-3.5 py-2 text-[17px] font-semibold", focusRing)}>
                        {u.call.phone}
                      </a>
                      <span className="mt-2 block">
                        {u.call.label}. {u.call.why}
                      </span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="rates" aria-labelledby="rates-title" className={cn(WRAP, "scroll-mt-4 py-14 @min-[44rem]/tiles:py-20")}>
          <h2 id="rates-title" className={H2}>
            What we charge
          </h2>
          <div className="mt-7 grid gap-x-16 gap-y-8 @min-[60rem]/tiles:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <table className="w-full self-start text-start text-[16px]">
              <thead>
                <tr className="border-b-2 border-foreground text-[15px]">
                  <td className="py-2" />
                  <th scope="col" className="py-2 ps-4 text-end font-semibold">
                    First hour
                  </th>
                  <th scope="col" className="py-2 ps-4 text-end font-semibold">
                    15 min more
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {[
                  ["A booked visit", c.rates] as const,
                  ["Evenings, Sundays, holidays", c.late] as const,
                ].map(([name, r]) => (
                  <tr key={name} className="border-b border-border">
                    <th scope="row" className="py-3 text-start font-normal">
                      {name}
                    </th>
                    <td className="py-3 ps-4 text-end font-semibold">{exact(c, r.first)}</td>
                    <td className="py-3 ps-4 text-end font-semibold">{exact(c, r.quarter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="max-w-[58ch] space-y-3 text-[16px] leading-relaxed">
              <p>{c.rates.text}</p>
              <p>{c.rates.promise}</p>
              <p>{c.area.text}</p>
            </div>
          </div>
        </section>

        <section id="who" aria-labelledby="who-title" className={cn(WRAP, "scroll-mt-4 pb-16 @min-[44rem]/tiles:pb-24")}>
          <div className="grid gap-x-16 gap-y-6 border-t border-border pt-10 @min-[60rem]/tiles:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <h2 id="who-title" className={H2}>
                {c.about.title}
              </h2>
              {c.about.text.map((t) => (
                <p key={t} className="mt-4 max-w-[52ch] text-[17px] leading-relaxed">
                  {t}
                </p>
              ))}
            </div>
            <ul>
              {c.about.people.map((p) => (
                <li key={p.name} className="border-t border-border py-4 first:border-0 first:pt-1">
                  <h3 className={cn(DISPLAY, "text-[21px] leading-tight")}>{p.name}</h3>
                  <p className="mt-1 text-[16px] leading-relaxed text-muted-foreground">{p.line}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 py-9 text-[14.5px]")}>
          <p className="min-w-0 max-w-[64ch] leading-relaxed">
            <span className={cn(DISPLAY, "me-2 text-[18px]")}>{c.name}</span>
            {c.what} {c.small}
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={c.contact.href} className={link}>
              {c.contact.phone}
            </a>
            <a href={`mailto:${c.contact.email}`} className={cn(link, "break-all")}>
              {c.contact.email}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
