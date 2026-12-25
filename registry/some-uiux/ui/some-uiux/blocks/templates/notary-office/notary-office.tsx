"use client";
/** @registry name="template-notary-office" type="block" title="Notary Office" description="A notary's site that shows the last page first: a signature line for everybody who has to be there, what each of them brings, and a dry seal that comes up as things get ready." */

/**
 * NotaryOfficeTemplate: somebody was told to "get it notarized" and does not know what that means, who has to come, or
 * what it costs. They say it in their own words and see the last page of that paper: a line and a "sign here" tab for
 * each person, a list for each of them, and a date line that is the calendar. The list is kept in the browser.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { OpeningHours, OpenStatus } from "@/components/ui/some-uiux/opening-hours/opening-hours";
import { addDays, dayIn } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { Booked, Details, Diary, EMPTY_DRAFT, H2, Problem, type Draft } from "./booking";
import { OFFICE, type Answers, type BookingRequest, type Busy, type Office, type Signer, type Slot, type Visit } from "./notary-office-data";
import { bill, demoDiary, firstDay, lastDay, longDay, needed, picked, planOf, readPrice, slotProblem, spell } from "./notary-office-utils";
import { SEAL_CSS } from "./seal";
import { SignaturePage } from "./signature-page";
import { useFocusAfter } from "./use-focus-after";

export { OFFICE } from "./notary-office-data";

export interface NotaryOfficeTemplateProps {
  /** The office, its papers, fees, hours and the rules with their sources. Default: a made-up notary in Creston, British Columbia. */
  office?: Office;
  /** What is taken between two days, both included. Reject to show a retry. */
  getDiary?: (from: string, to: string) => Promise<Busy[]>;
  /** Books the time and returns its reference. Reject with an Error to keep the form and show its message; the diary is read again. */
  onBook?: (request: BookingRequest) => Promise<string>;
  onMove?: (visit: Visit, to: Slot) => Promise<void>;
  onCancel?: (visit: Visit) => Promise<void>;
  /** The paper that is open first, by id. */
  defaultAct?: string;
  defaultAnswers?: Answers;
  /** What is ready already: "you.id", or "will.you.list". */
  defaultReady?: string[];
  /** Opens on a visit that is booked, as from the link in a message. */
  defaultVisit?: Visit;
  /** Where the list is kept in this browser. Null keeps nothing. Default "su:notary-office". */
  storageKey?: string | null;
  /** Freezes the clock, for tests and screenshots. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A grey-green steel desk, thick white paper, blue ballpoint, and the bright tabs people stick where you have to sign. */
const LIGHT: PaletteVars = {
  "--background": "#f4f6f1",
  "--foreground": "#1c231b",
  "--card": "#ffffff",
  "--card-foreground": "#1c231b",
  "--popover": "#ffffff",
  "--popover-foreground": "#1c231b",
  "--muted": "#e4e9de",
  "--muted-foreground": "#4b5648",
  "--border": "rgb(28 35 27 / 0.17)",
  "--input": "rgb(28 35 27 / 0.38)",
  "--secondary": "#ffffff",
  "--secondary-foreground": "#1c231b",
  "--accent": "#dbe2d4",
  "--accent-foreground": "#1c231b",
  "--primary": "#1b3aa8",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a3151d",
  "--color-red-600": "#a3151d",
  "--color-emerald-700": "#0b4429",
  "--color-amber-700": "#5e3500",
  "--ring": "#1b3aa8",
  "--desk": "#b3bea6",
  "--desk-ink": "#171d16",
  "--desk-soft": "#354031",
  "--desk-line": "rgb(23 29 22 / 0.24)",
  "--desk-lit": "#c8d1be",
  "--paper": "#fdfdfb",
  "--paper-ink": "#1c231b",
  "--paper-soft": "#545e51",
  "--rule": "rgb(28 35 27 / 0.16)",
  "--ink": "#1b3aa8",
  "--on-ink": "#ffffff",
  "--tab-1": "#ffe14a",
  "--tab-2": "#ff9ec4",
  "--tab-3": "#8be0a4",
  "--tab-4": "#ffb867",
  "--tab-office": "#d5dbe6",
  "--tab-ink": "#1c231b",
  "--relief-low": "rgb(40 48 60 / 0.5)",
  "--relief-high": "#ffffff",
  "--relief-face": "#f3f4f1",
  "--relief-line": "rgb(28 35 27 / 0.2)",
  "--lift": "0 1px 1px rgb(30 38 26 / 0.25), 0 14px 30px -12px rgb(30 38 26 / 0.45)",
};
const DARK: PaletteVars = {
  "--background": "#111512",
  "--foreground": "#e9efe5",
  "--card": "#1c231e",
  "--card-foreground": "#e9efe5",
  "--popover": "#212923",
  "--popover-foreground": "#e9efe5",
  "--muted": "#29322b",
  "--muted-foreground": "#aebaa8",
  "--border": "rgb(233 239 229 / 0.17)",
  "--input": "rgb(233 239 229 / 0.36)",
  "--secondary": "#29322b",
  "--secondary-foreground": "#e9efe5",
  "--accent": "#354037",
  "--accent-foreground": "#e9efe5",
  "--primary": "#a9bfff",
  "--primary-foreground": "#0d1738",
  "--destructive": "#ffa6a6",
  "--ring": "#a9bfff",
  "--desk": "#1a201b",
  "--desk-ink": "#e9efe5",
  "--desk-soft": "#b7c3b0",
  "--desk-line": "rgb(233 239 229 / 0.2)",
  "--desk-lit": "#2b342c",
  "--paper": "#2d3532",
  "--paper-ink": "#f0f4ee",
  "--paper-soft": "#b9c4b9",
  "--rule": "rgb(240 244 238 / 0.18)",
  "--ink": "#b3c7ff",
  "--on-ink": "#0d1738",
  "--tab-1": "#e8c92f",
  "--tab-2": "#e8809f",
  "--tab-3": "#6fc78a",
  "--tab-4": "#e89c4b",
  "--tab-office": "#94a1b5",
  "--tab-ink": "#12160f",
  "--relief-low": "rgb(0 0 0 / 0.75)",
  "--relief-high": "rgb(255 244 214 / 0.62)",
  "--relief-face": "#38423e",
  "--relief-line": "rgb(240 244 238 / 0.24)",
  "--lift": "0 0 0 1px rgb(255 255 255 / 0.05), 0 18px 40px -12px rgb(0 0 0 / 0.8)",
};
const CSS = `${paletteCss("desk", LIGHT, DARK)}
[data-palette="desk"]{--su-display:Copperplate,"Copperplate Gothic Bold","Copperplate Gothic Light","Trajan Pro",Constantia,Georgia,serif}
.su-sheet{box-shadow:var(--lift)}
${SEAL_CSS}`;

const WRAP = "mx-auto w-full max-w-[82rem] px-5 @min-[48rem]/desk:px-10";
const LINK = cn("rounded-[2px] font-medium underline decoration-1 underline-offset-4 hover:decoration-2", focusRing);
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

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

/** What this browser remembers between visits. */
interface Kept {
  act: string;
  answers: Record<string, Answers>;
  ready: string[];
  names: Record<string, string>;
  by: Record<string, string>;
  price: string;
  visit: Visit | null;
}

function parseKept(text: string | null, or: Kept): Kept {
  if (!text) return or;
  try {
    const v = JSON.parse(text) as Partial<Kept> | null;
    return v && typeof v === "object" && Array.isArray(v.ready) ? { ...or, ...v } : or;
  } catch {
    return or;
  }
}

/** State that is written to the browser when it changes, and follows the same page in another tab. */
function useKept(key: string | null, start: Kept): [Kept, (change: (k: Kept) => Kept) => void, () => void] {
  const [kept, setKept] = useState(start);
  const now = useRef(start);
  const [first] = useState(start);
  useEffect(() => {
    if (!key) return;
    const read = (mount: boolean) => {
      let text: string | null = null;
      try {
        text = localStorage.getItem(key);
      } catch {
        // Storage is refused: the list lasts as long as the page.
      }
      const found = parseKept(text, first);
      // A visit that was handed over, as from a link in a message, comes before the one kept here.
      now.current = mount && first.visit ? { ...found, visit: first.visit, act: first.act, answers: { ...found.answers, ...first.answers } } : found;
      setKept(now.current);
    };
    read(true);
    const other = (e: StorageEvent) => (e.key === key || e.key === null) && read(false);
    window.addEventListener("storage", other);
    return () => window.removeEventListener("storage", other);
  }, [key, first]);
  const change = useCallback(
    (f: (k: Kept) => Kept) => {
      now.current = f(now.current);
      setKept(now.current);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(now.current));
      } catch {
        // Same as above.
      }
    },
    [key],
  );
  const forget = useCallback(() => {
    now.current = { ...first, answers: {}, ready: [], names: {}, by: {}, price: "", visit: null };
    setKept(now.current);
    try {
      if (key) localStorage.removeItem(key);
    } catch {
      // Same as above.
    }
  }, [key, first]);
  return [kept, change, forget];
}

export function NotaryOfficeTemplate({ office = OFFICE, getDiary, onBook, onMove, onCancel, defaultAct, defaultAnswers, defaultReady, defaultVisit, storageKey = "su:notary-office", now: fixed, theme = "auto", className }: NotaryOfficeTemplateProps) {
  const now = useClock(fixed);
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const sheetTitle = useRef<HTMLHeadingElement>(null);
  const diaryTitle = useRef<HTMLHeadingElement>(null);
  const formTitle = useRef<HTMLHeadingElement>(null);
  const visitTitle = useRef<HTMLHeadingElement>(null);
  const focusSoon = useFocusAfter();
  const go = (id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start" }));

  const [start] = useState<Kept>(() => {
    const act = defaultVisit?.act ?? defaultAct ?? office.acts[0]!.id;
    return {
      act,
      answers: { [act]: defaultVisit?.answers ?? defaultAnswers ?? {} },
      ready: defaultReady ?? [],
      names: Object.fromEntries(Object.entries(defaultVisit?.names ?? {}).map(([id, n]) => [id === "you" ? id : `${act}.${id}`, n])),
      by: {},
      price: "",
      visit: defaultVisit ?? null,
    };
  });
  const [kept, change, forget] = useKept(storageKey, start);
  const act = office.acts.find((a) => a.id === kept.act) ?? office.acts[0]!;
  const answers = useMemo(() => kept.answers[act.id] ?? {}, [kept.answers, act.id]);
  const visit = kept.visit && office.acts.some((a) => a.id === kept.visit!.act) ? kept.visit : null;
  /** The paper on screen is the one that is booked, so its answers stand as they are. */
  const booked = visit?.act === act.id;
  const plan = useMemo(() => planOf(office, act, booked ? visit.answers : answers), [office, act, answers, booked, visit]);
  const ready = useMemo(() => new Set(kept.ready), [kept.ready]);
  const nameKey = (id: string) => (id === "you" ? id : `${act.id}.${id}`);
  const names = Object.fromEntries(plan.signers.map((s) => [s.id, kept.names[nameKey(s.id)] ?? ""]));
  const setName = (s: Signer, name: string) => change((k) => ({ ...k, names: { ...k.names, [nameKey(s.id)]: name } }));
  const by = kept.by[act.id] ?? "";

  const money = useMemo(() => {
    const f = new Intl.NumberFormat(office.locale, { style: "currency", currency: office.currency, currencyDisplay: "narrowSymbol" });
    return (cents: number) => f.format(cents / 100).replace("-", "−");
  }, [office.locale, office.currency]);
  const typed = kept.price.trim();
  const readTyped = typed ? readPrice(typed) : null;
  const price = readTyped ?? act.transfer?.start ?? 0;
  const { lines, later, total } = bill(office, act, plan, booked ? visit.answers : answers, price);

  /* ── The diary ── */
  const today = now && dayIn(office.timeZone, now);
  const [turn, setTurn] = useState(0);
  const [diary, setDiary] = useState<{ status: "loading" | "error" | "ready"; busy: Busy[] }>({ status: "loading", busy: [] });
  const read = useRef(getDiary);
  useLayoutEffect(() => {
    read.current = getDiary;
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    const to = addDays(today, office.ahead);
    (read.current ?? ((a: string, b: string) => pause(500).then(() => demoDiary(a, b))))(today, to).then(
      (busy) => !stale && setDiary({ status: "ready", busy }),
      () => !stale && setDiary({ status: "error", busy: [] }),
    );
    return () => {
      stale = true;
    };
  }, [today, turn, office]);

  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const count = useRef(0);
  const trouble = slot && now && diary.status === "ready" ? slotProblem(office, act, plan, slot, diary.busy, now, moving ? "" : by, moving ? visit?.slot.day : undefined) : null;
  const lost = !slot || !trouble ? null : trouble === "early" ? `We can’t have it written by ${longDay(office, slot.day)}. Pick a later day above.` : trouble === "late" ? "That’s too late for the day you need it. Pick an earlier one above." : `${slot.from} on ${longDay(office, slot.day)} doesn’t work any more. It’s taken, or your answers need more time or another witness. Pick another above. What you typed stays.`;

  const reset = () => {
    setDay(null);
    setSlot(null);
    setMoveError(null);
  };
  const choose = (id: string) => {
    if (id === act.id) return;
    change((k) => ({ ...k, act: id }));
    setMoving(false);
    reset();
  };
  const answer = (q: string, o: string) => change((k) => ({ ...k, answers: { ...k.answers, [act.id]: { ...k.answers[act.id], [q]: o } } }));
  const toDiary = () => {
    go("day");
    focusSoon(() => (visit && !moving ? visitTitle.current : diaryTitle.current));
  };
  const pick = (s: Slot) => {
    setSlot({ day: s.day, from: s.from });
    setMoveError(null);
    if (!moving) {
      go("details");
      focusSoon(() => formTitle.current);
    }
  };
  const send = async () => {
    if (!slot) return;
    const coming = Object.fromEntries(plan.coming.map((s) => [s.id, names[s.id]!.trim()]));
    const request: BookingRequest = { act: act.id, answers: Object.fromEntries(picked(act, answers).map((c) => [c.question, c.option.id])), slot, minutes: plan.minutes, names: coming, email: draft.email.trim(), phone: draft.phone, note: draft.note.trim(), total };
    let reference = `TA-${2107 + ++count.current * 3}`;
    try {
      if (onBook) reference = await onBook(request);
      else await pause(900);
    } catch (err) {
      setTurn((n) => n + 1);
      throw err;
    }
    change((k) => ({ ...k, visit: { ...request, reference } }));
    setDraft(EMPTY_DRAFT);
    reset();
    go("day");
    focusSoon(() => visitTitle.current);
  };
  const move = async () => {
    if (!visit || !slot || saving || lost) return;
    setSaving(true);
    setMoveError(null);
    try {
      if (onMove) await onMove(visit, slot);
      else await pause(700);
      change((k) => ({ ...k, visit: k.visit && { ...k.visit, slot } }));
      setMoving(false);
      reset();
      go("day");
      focusSoon(() => visitTitle.current);
    } catch (err) {
      setMoveError(err instanceof Error && err.message ? err.message : "It didn’t go through. Your old time still stands.");
      setTurn((n) => n + 1);
    }
    setSaving(false);
  };
  const startMove = () => {
    if (!visit) return;
    // The table is set for the paper that was booked, so that is the one whose times are shown.
    change((k) => ({ ...k, act: visit.act }));
    reset();
    setMoving(true);
    go("day");
    focusSoon(() => diaryTitle.current);
  };
  const dropVisit = () => {
    change((k) => ({ ...k, visit: null }));
    setMoving(false);
    reset();
    go("day");
    focusSoon(() => diaryTitle.current);
  };

  const visitAct = visit && office.acts.find((a) => a.id === visit.act)!;
  const visitPlan = visitAct && planOf(office, visitAct, visit.answers);
  const source = (id?: string) => office.sources.find((s) => s.id === id);
  const refuseAt = source(plan.refuse?.source);

  return (
    <div ref={root} data-palette="desk" data-theme={theme === "auto" ? undefined : theme} className={cn("@container/desk min-h-full bg-background font-sans text-foreground", theme === "dark" && "dark", className)}>
      <style>{CSS}</style>

      <div className="overflow-x-clip bg-(--desk) text-(--desk-ink)">
        <header className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 pt-6")}>
          <p>
            <span className="font-(family-name:--su-display) text-[21px] leading-tight font-bold">{office.name}</span>
            <span className="block text-[14px] text-(--desk-soft)">{office.what}</span>
          </p>
          <nav aria-label="Main" className="-mx-2 flex flex-wrap items-baseline text-[15px]">
            {[
              ["rules", "The rules"],
              ["find", "Find us"],
            ].map(([id, label]) => (
              <a key={id} href={`#${id}`} className={cn("rounded-[3px] px-2 py-2 underline-offset-4 hover:underline pointer-coarse:py-3", focusRing)}>
                {label}
              </a>
            ))}
            <a href={office.contact.href} className={cn("rounded-[3px] px-2 py-2 font-semibold whitespace-nowrap underline-offset-4 hover:underline pointer-coarse:py-3", focusRing)}>
              {office.contact.phone}
            </a>
          </nav>
        </header>

        <main className={cn(WRAP, "grid items-start gap-x-16 gap-y-10 pt-10 pb-16 @min-[64rem]/desk:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] @min-[64rem]/desk:pt-14 @min-[64rem]/desk:pe-20")}>
          <div className="min-w-0">
            <h1 className="font-(family-name:--su-display) text-[34px] leading-[1.04] font-bold text-balance @min-[48rem]/desk:text-[46px]">{office.headline}</h1>
            <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-(--desk-soft)">{office.lead}</p>

            <ul aria-label="What do you need?" className="mt-7 border-b border-(--desk-line)">
              {office.acts.map((a) => {
                const on = a.id === act.id;
                return (
                  <li key={a.id} className="border-t border-(--desk-line)">
                    <button type="button" aria-pressed={on} onClick={() => choose(a.id)} className={cn("flex min-h-12 w-full cursor-pointer items-center gap-3 py-2.5 text-start text-[18px] leading-snug", on ? "font-semibold" : "hover:underline hover:underline-offset-4", focusRing, "focus-visible:outline-offset-0")}>
                      <span aria-hidden="true" className={cn("h-3 w-5 flex-none [clip-path:polygon(0_50%,35%_0,100%_0,100%_100%,35%_100%)] transition-colors rtl:-scale-x-100", on ? "bg-(--tab-1)" : "bg-(--desk-line)")} />
                      {a.say}
                    </button>
                    {on && (
                      <div className="grid gap-5 pt-1 pb-6">
                        {booked ? (
                          <p className="text-[15px] leading-relaxed text-(--desk-soft)">
                            Booked as: {picked(a, visit.answers).map((c) => `${a.questions.find((q) => q.id === c.question)!.ask} ${c.option.label}.`).join(" ")} If that changes, ring us: it can change how long it takes.
                          </p>
                        ) : (
                          a.questions.map((q) => {
                            const now = picked(a, answers).find((c) => c.question === q.id)!.option;
                            return (
                              <div key={q.id}>
                                <p className="text-[15.5px] font-medium">{q.ask}</p>
                                {q.hint && <p className="mt-0.5 text-[14px] leading-snug text-(--desk-soft)">{q.hint}</p>}
                                <SegmentedControl aria-label={q.ask} value={now.id} onValueChange={(v) => answer(q.id, v)} options={q.options.map((o) => ({ value: o.id, label: o.label }))} className="mt-2" />
                                {now.says && <p className="mt-2 text-[15px] leading-relaxed text-(--desk-soft)">{now.says}</p>}
                              </div>
                            );
                          })
                        )}
                        {/* One column: the paper is below the other sentences, so it is a press away. */}
                        <a
                          href="#sheet"
                          onClick={(e) => {
                            e.preventDefault();
                            go("sheet");
                            focusSoon(() => sheetTitle.current);
                          }}
                          className={cn(LINK, "inline-flex min-h-9 items-center justify-self-start text-[16px] font-semibold pointer-coarse:min-h-11 @min-[64rem]/desk:hidden")}
                        >
                          {plan.refuse ? "See why not" : "See who signs, and what they bring"}
                        </a>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div id="sheet" className="min-w-0 scroll-mt-6">
            {plan.refuse ? (
              <article className="su-sheet rounded-[2px] bg-(--paper) px-5 py-9 text-(--paper-ink) @min-[48rem]/desk:px-12 @min-[48rem]/desk:py-12">
                <h2 ref={sheetTitle} tabIndex={-1} className={cn(H2, "outline-none")}>
                  {plan.refuse.title}
                </h2>
                <p className="mt-4 max-w-[56ch] text-[17px] leading-relaxed">{plan.refuse.text}</p>
                {refuseAt && (
                  <a href={refuseAt.url} className={cn(LINK, "mt-4 inline-block text-[15px] text-(--ink)")}>
                    {refuseAt.title}
                  </a>
                )}
              </article>
            ) : (
              <SignaturePage office={office} act={act} plan={plan} ready={ready} onReady={(key, on) => change((k) => ({ ...k, ready: on ? [...k.ready.filter((r) => r !== key), key] : k.ready.filter((r) => r !== key) }))} names={booked ? visit.names : names} onName={setName} slot={booked ? visit.slot : slot && !lost ? slot : null} booked={booked} onDate={toDiary} heading={sheetTitle} />
            )}
            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-[14px] leading-relaxed text-(--desk-soft)">
              <p className="max-w-[54ch]">{storageKey ? "Your answers, names and ticks stay in this browser. Nothing is sent until you book." : "Nothing is sent until you book."} This is general information, not legal advice.</p>
              {storageKey && (
                <button
                  type="button"
                  onClick={() => {
                    forget();
                    reset();
                    setMoving(false);
                    setDraft(EMPTY_DRAFT);
                    focusSoon(() => sheetTitle.current);
                  }}
                  className={cn("min-h-6 cursor-pointer rounded-[2px] font-medium text-(--desk-ink) underline underline-offset-4 pointer-coarse:min-h-11", focusRing)}
                >
                  {visit ? "Clear this browser (your visit stays booked)" : "Clear this browser"}
                </button>
              )}
            </div>
          </div>
        </main>
      </div>

      {!plan.refuse && (
        <section aria-labelledby={`${uid}-cost`} className={cn(WRAP, "grid gap-x-16 gap-y-12 pt-16 @min-[60rem]/desk:grid-cols-2")}>
          <div className="min-w-0">
            <h2 id={`${uid}-cost`} className={H2}>
              {money(total)} in all
            </h2>
            {act.transfer && (
              <FormField label={act.transfer.ask} hint={act.transfer.hint} error={typed && readTyped === null ? "A price in dollars, like 485,000" : undefined} className="mt-5 max-w-72">
                <Input size="lg" inputMode="decimal" prefix="$" value={kept.price} placeholder={new Intl.NumberFormat(office.locale).format(act.transfer.start / 100)} onChange={(e) => change((k) => ({ ...k, price: e.target.value }))} />
              </FormField>
            )}
            <dl className="mt-5">
              {[...lines, { id: "total", label: "In all", amount: total, source: undefined }].map((l) => {
                const from = source(l.source);
                return (
                  <div key={l.id} className={cn("flex items-baseline justify-between gap-6 border-t border-border py-2.5 text-[16px]", l.id === "total" && "border-t-2 border-foreground font-semibold")}>
                    <dt className="min-w-0">
                      {l.label}
                      {l.id === "transfer" && ` on ${money(price).replace(/\.00$/, "")}`}
                      {from && (
                        <a href={from.url} className={cn(LINK, "ms-2 text-[14px] font-normal text-muted-foreground")} aria-label={`Source for ${l.label}: ${from.title}`}>
                          source
                        </a>
                      )}
                    </dt>
                    <dd className="flex-none tabular-nums">{money(l.amount)}</dd>
                  </div>
                );
              })}
            </dl>
            {later.map((l) => (
              <p key={l.id} className="mt-3 text-[15px] leading-relaxed">
                {l.label}: {money(l.amount)}, not in this total. You pay it to them, later.{" "}
                <a href={source(l.source)?.url} className={cn(LINK, "text-[14px] text-muted-foreground")} aria-label={`Source for ${l.label}: ${source(l.source)?.title}`}>
                  source
                </a>
              </p>
            ))}
            <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-muted-foreground">Our fee is ours to set. Public fees are passed on as they are; we add nothing for ourselves. If it turns out to be more work, we tell you before we go on.</p>
          </div>

          <div className="min-w-0">
            <h2 className={H2}>How long it takes</h2>
            <ol className="mt-5">
              {[
                booked && act.lead ? ["Written before you come", "We send it to you to read. Ring us if a word is wrong, and we change it before the day."] : [act.lead ? `${act.lead} working days to write it` : "No waiting", `${act.before}${act.lead && now ? ` Counted from today, that makes it ${longDay(office, firstDay(office, act, now))} at the earliest.` : ""}`],
                [`${spell(plan.minutes)} at the table`, `With ${["you", "both of you", "all three of you", "all four of you"][plan.coming.length - 1] ?? "all of you"}${plan.needsStaff ? ` and ${office.staff!.name.split(" ")[0]}` : ""}. We read it out, you ask, and then you sign.`],
                [act.done ? `${act.done} working ${act.done === 1 ? "day" : "days"} after that` : "Done when you leave", act.after],
              ].map(([t, text]) => (
                <li key={t} className="border-t border-border py-3.5">
                  <p className="text-[17px] font-semibold">{t}</p>
                  <p className="mt-1 max-w-[52ch] text-[16px] leading-relaxed text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {(!plan.refuse || visit) && (
        <section id="day" aria-label="Day and time" className={cn(WRAP, "scroll-mt-4 pt-20")}>
          {visit && visitAct && visitPlan && now && !moving ? (
            <Booked office={office} act={visitAct} plan={visitPlan} visit={visit} total={money(visit.total)} missing={needed(visitAct, visitPlan).filter((n) => !ready.has(n.key)).map((n) => `${n.thing.text.charAt(0).toLowerCase()}${n.thing.text.slice(1)}${n.signer.id === "you" ? "" : ` (${visit.names[n.signer.id] || n.signer.tab})`}`)} now={now} title={visitTitle} onMove={startMove} onCancel={async () => {
              if (onCancel) await onCancel(visit);
              else await pause(700);
            }} onCancelled={dropVisit} onAgain={dropVisit} onSheet={() => {
              choose(visit.act);
              focusSoon(() => sheetTitle.current);
              go("sheet");
            }} />
          ) : (
            <>
              <h2 ref={diaryTitle} tabIndex={-1} className={cn(H2, "outline-none")}>
                {moving ? "Which day instead?" : plan.coming.length > 1 ? "When can everybody come?" : "When can you come?"}
              </h2>
              {!moving && (
                <FormField label={act.deadline} optional hint={act.done ? "We leave days that would finish too late out of the calendar." : "We leave later days out of the calendar."} className="mt-6 max-w-72">
                  <Input size="lg" type="date" min={today ?? undefined} value={by} onChange={(e) => change((k) => ({ ...k, by: { ...k.by, [act.id]: e.target.value } }))} />
                </FormField>
              )}
              <div className="mt-6">
                {!now || diary.status === "loading" ? (
                  <div role="status" aria-label="Reading the diary" className="grid gap-x-14 gap-y-8 @min-[48rem]/desk:grid-cols-[20rem_minmax(0,1fr)]">
                    <Skeleton className="h-80 w-full max-w-80 rounded-[min(6px,calc(var(--radius,1rem)*99))]" />
                    <div className="grid content-start gap-3">
                      <Skeleton className="h-6 w-56 rounded-[4px]" />
                      <Skeleton className="h-28 w-full max-w-md rounded-[4px]" />
                    </div>
                  </div>
                ) : diary.status === "error" ? (
                  <div role="alert" className="max-w-[52ch]">
                    <p className="text-[17px] leading-relaxed">We can’t read our own diary right now. Your list and what you typed are safe. Try again, or ring {office.contact.phone}.</p>
                    <Button size="lg" className="mt-4" onClick={() => {
                      setDiary({ status: "loading", busy: [] });
                      setTurn((n) => n + 1);
                      focusSoon(() => diaryTitle.current);
                    }}>
                      Try again
                    </Button>
                  </div>
                ) : (
                  <Diary key={act.id} office={office} act={act} plan={plan} busy={diary.busy} now={now} by={moving ? "" : by} had={moving ? visit?.slot.day : undefined} day={day && day <= lastDay(office, now) ? day : null} onDay={(d) => {
                    setDay(d);
                    if (slot && slot.day !== d) setSlot(null);
                  }} value={slot} onPick={pick} />
                )}
              </div>
              {moving && visit && (
                <div className="mt-8 border-t border-border pt-5">
                  <p className="text-[16px]">
                    {slot ? `From ${longDay(office, visit.slot.day)} at ${visit.slot.from} to ${longDay(office, slot.day)} at ${slot.from}.` : `You have ${longDay(office, visit.slot.day)} at ${visit.slot.from} until you pick another.`}
                  </p>
                  {(lost ?? moveError) && <Problem>{lost ?? moveError}</Problem>}
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button size="lg" loading={saving} aria-disabled={!slot || !!lost || undefined} className={cn((!slot || lost) && "opacity-60")} onClick={() => void move()}>
                      Move the visit
                    </Button>
                    <Button size="lg" variant="secondary" onClick={() => {
                      setMoving(false);
                      reset();
                      focusSoon(() => visitTitle.current);
                    }}>
                      Keep the old time
                    </Button>
                  </div>
                </div>
              )}
              {!moving && slot && (
                <div id="details" className="mt-10 scroll-mt-4 border-t border-border pt-8">
                  <Details office={office} act={act} plan={plan} slot={slot} total={money(total)} names={names} onName={setName} draft={draft} onDraft={(d) => setDraft((v) => ({ ...v, ...d }))} lost={lost} onDiary={toDiary} title={formTitle} onSend={send} />
                </div>
              )}
            </>
          )}
        </section>
      )}

      <section id="rules" aria-labelledby={`${uid}-rules`} className={cn(WRAP, "grid scroll-mt-4 gap-x-16 gap-y-12 pt-20 @min-[60rem]/desk:grid-cols-2")}>
        <div className="min-w-0">
          <h2 id={`${uid}-rules`} className={H2}>
            Whose rules are these?
          </h2>
          <ul className="mt-5">
            {act.rules.map((r) => (
              <li key={r.text} className="border-t border-border py-3.5">
                <p className="max-w-[56ch] text-[17px] leading-relaxed">{r.text}</p>
                <a href={source(r.source)?.url} className={cn(LINK, "mt-1 inline-block text-[14px] text-muted-foreground")}>
                  {source(r.source)?.title}
                </a>
              </li>
            ))}
          </ul>
          <p className="max-w-[56ch] border-t border-border pt-3.5 text-[15px] leading-relaxed text-muted-foreground">Read there on {office.checked}. Two pieces of ID, our fees and our waiting times are the office’s own.</p>
        </div>
        <div className="min-w-0">
          <h2 className={H2}>What we can’t do</h2>
          <ul className="mt-5">
            {office.cannot.map((t) => (
              <li key={t} className="border-t border-border py-3.5 text-[17px] leading-relaxed">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer id="find" className="mt-20 scroll-mt-0 bg-(--desk) text-(--desk-ink)">
        <div className={cn(WRAP, "grid gap-x-16 gap-y-10 py-14 @min-[60rem]/desk:grid-cols-2")}>
          <div className="min-w-0">
            <h2 className={H2}>Find us</h2>
            <address className="mt-4 text-[17px] leading-relaxed not-italic">
              {office.address.lines.map((l) => (
                <span key={l} className="block">
                  {l}
                </span>
              ))}
              <a href={office.contact.href} className={cn(LINK, "me-5 inline-block py-1")}>
                {office.contact.phone}
              </a>
              <a href={`mailto:${office.contact.email}`} className={cn(LINK, "inline-block py-1 break-all")}>
                {office.contact.email}
              </a>
            </address>
            <p className="mt-3 max-w-[44ch] text-[16px] leading-relaxed">{office.address.how}</p>
            <dl className="mt-8 grid gap-4">
              {office.people.map((p) => (
                <div key={p.name}>
                  <dt className="text-[17px] font-semibold">{p.name}</dt>
                  <dd className="max-w-[48ch] text-[16px] leading-relaxed text-(--desk-soft)">{p.line}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="min-w-0 max-w-md [--muted-foreground:var(--desk-soft)] [--muted:var(--desk-lit)]">
            <OpenStatus hours={office.hours} timeZone={office.timeZone} holidays={office.holidays} now={fixed} locale={office.locale} className="text-[16px]" />
            <OpeningHours hours={office.hours} timeZone={office.timeZone} holidays={office.holidays} now={fixed} locale={office.locale} showStatus={false} className="mt-4 text-[15px]" />
          </div>
          <p className="max-w-[70ch] border-t border-(--desk-line) pt-5 text-[14px] leading-relaxed text-(--desk-soft) @min-[60rem]/desk:col-span-2">{office.small}</p>
        </div>
      </footer>
    </div>
  );
}
