"use client";
/** @registry name="template-fitness-studio" type="block" title="Fitness Studio" description="The website of a neighbourhood studio where every class is a paper on the wall with a tear-off tab for every place." */

/**
 * FitnessStudioTemplate: the timetable is a wall of photocopied papers. A tab along the foot is a place, a gap is a place
 * somebody has, and taking a spot is tearing one off. With no tabs left you write your name underneath in pencil. A pass
 * is a card that gets punched. "Now" is the studio's clock, read after mount.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { Button } from "@/components/ui/some-uiux/button";
import { ResponsiveDialog } from "@/components/ui/some-uiux/responsive-dialog/responsive-dialog";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WEEKDAYS, WEEKDAY_NAMES } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import { DoneView, GiveBack, ON_PAPER, PaperView, PassForm, giveBackLine, paperDialog, passLine } from "./class-dialog";
import { STUDIO, demoApi, type Member, type Occupancy, type Pass, type PassKind, type Spot, type Studio, type StudioApi } from "./fitness-studio-data";
import { Drawing, MiniTabs, PunchCard, Scrap, Tabs, paperStyle } from "./flyer";
import { addDaysIso, cancelKind, clash, clock, clockParts, closureOn, dayLabel, listOpen, nowIn, passFor, sessionState, sessionsOn, suits, tornTabs, type Now, type Session } from "./fitness-studio-utils";

export interface FitnessStudioTemplateProps {
  /** The whole studio: classes and their paper, timetable, passes, rules, coaches. Default: a made-up one in Toronto. */
  studio?: Studio;
  /** The studio's side: how full classes are, buying, taking, waiting, cancelling. Default: a made-up front desk that lives in the page. */
  api?: StudioApi;
  /** Somebody who is signed in: a value, or a function of the studio's clock. */
  defaultMember?: Member | ((now: Now) => Member);
  /** Parts of the week they can come, as "mon-eve". Empty is any time. */
  defaultFree?: string[];
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Copier paper on a pale wall by day; the same paper under a street lamp at night. */
const LIGHT: PaletteVars = {
  "--background": "#dfe1e0",
  "--foreground": "#141414",
  "--card": "#ffffff",
  "--card-foreground": "#141414",
  "--popover": "#ffffff",
  "--popover-foreground": "#141414",
  "--muted": "#cdd0cf",
  "--muted-foreground": "#474b4a",
  "--border": "rgb(20 20 20 / 0.24)",
  "--input": "rgb(20 20 20 / 0.36)",
  "--secondary": "#f3f4f3",
  "--secondary-foreground": "#141414",
  "--accent": "#f3f4f3",
  "--accent-foreground": "#141414",
  "--primary": "#141414",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a3190b",
  "--ring": "#141414",
  "--wall": "#dfe1e0",
  "--ink": "#141414",
  "--ink-soft": "#3a3a38",
  "--stock": "#ffffff",
  "--tape": "rgb(255 255 255 / 0.62)",
  "--paper-gold": "#ffc629",
  "--paper-salmon": "#ff9f8c",
  "--paper-sky": "#9ed4f5",
  "--paper-mint": "#a6e2b1",
  "--paper-lilac": "#cfbbf0",
  "--marker": "#fff04a",
};
const DARK: PaletteVars = {
  "--background": "#1a1b1d",
  "--foreground": "#f1f1ee",
  "--card": "#26282b",
  "--card-foreground": "#f1f1ee",
  "--popover": "#26282b",
  "--popover-foreground": "#f1f1ee",
  "--muted": "#303236",
  "--muted-foreground": "#b4b7ba",
  "--border": "rgb(241 241 238 / 0.22)",
  "--input": "rgb(241 241 238 / 0.32)",
  "--secondary": "#303236",
  "--secondary-foreground": "#f1f1ee",
  "--accent": "#303236",
  "--accent-foreground": "#f1f1ee",
  "--primary": "#f1f1ee",
  "--primary-foreground": "#141414",
  "--destructive": "#ff9a85",
  "--ring": "#ffd23f",
  "--wall": "#1a1b1d",
  "--ink": "#141414",
  "--ink-soft": "#33322f",
  "--stock": "#dcdad2",
  "--tape": "rgb(255 255 255 / 0.26)",
  "--paper-gold": "#e9b11f",
  "--paper-salmon": "#e58b79",
  "--paper-sky": "#86bcdc",
  "--paper-mint": "#8ecb9a",
  "--paper-lilac": "#b8a4dc",
  "--marker": "#e9b11f",
};
const CSS = `${paletteCss("gym", LIGHT, DARK)}
[data-palette="gym"] main :is(a,button,input){scroll-margin:5rem 0 6rem}
[data-palette="gym"] main>section{scroll-margin-top:4rem}`;

/** As black as a copier prints. Set `--su-display` to use a font of your own. */
const DISPLAY = "font-(family-name:--display) font-black tracking-[-0.055em]";
const H2 = cn(DISPLAY, "text-[34px] leading-[0.98] text-balance @min-[44rem]/gym:text-[52px]");
const WRAP = "mx-auto w-full max-w-[92rem] px-4 @min-[44rem]/gym:px-8";
const LINK = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
const AHEAD = 14;

function useNow(timeZone: string, fixed?: Date): Now | null {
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
  const t = fixed ?? now;
  return useMemo(() => (t ? nowIn(timeZone, t) : null), [t, timeZone]);
}

/** How full every class is. Kept in step with what the visitor does; read again when the studio says otherwise. */
function useWeek(from: string | null, api: StudioApi) {
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState<{ key: string; all: Map<string, Occupancy> | null } | null>(null);
  const key = `${from} ${turn}`;
  useEffect(() => {
    if (!from) return;
    let stale = false;
    api.week(from, AHEAD).then(
      (all) => !stale && setAnswer({ key, all: new Map(all.map((o) => [o.id, o])) }),
      () => !stale && setAnswer({ key, all: null }),
    );
    return () => {
      stale = true;
    };
  }, [from, key, api]);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  const patch = useCallback((id: string, taken: number, waiting: number) => {
    setAnswer((a) => {
      const o = a?.all?.get(id);
      if (!a?.all || !o) return a;
      const all = new Map(a.all);
      all.set(id, { id, taken: Math.max(0, o.taken + taken), waiting: Math.max(0, o.waiting + waiting) });
      return { ...a, all };
    });
  }, []);
  const status: "loading" | "error" | "ready" = answer?.all ? "ready" : answer && answer.key === key ? "error" : "loading";
  return { status, of: (id: string) => answer?.all?.get(id), reload, patch };
}

const Tape = ({ className }: { className?: string }) => <span aria-hidden="true" className={cn("absolute z-10 h-7 w-24 bg-(--tape) shadow-[0_1px_1px_rgb(0_0_0/0.12)]", className)} />;

type Held = { id: string | null; step: "paper" | "pass" | "done"; tab: number | null; first: string | null };

export function FitnessStudioTemplate({ studio: s = STUDIO, api: apiProp, defaultMember, defaultFree, now: fixedNow, theme = "auto", className }: FitnessStudioTemplateProps) {
  const [own] = useState(() => demoApi(s));
  const api = apiProp ?? own;
  const now = useNow(s.timeZone, fixedNow);
  const week = useWeek(now?.day ?? null, api);
  const root = useRef<HTMLDivElement>(null);
  const pocketTitle = useRef<HTMLHeadingElement>(null);
  const wallTitle = useRef<HTMLHeadingElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const [changed, setMember] = useState<Member | null>(null);
  const [arrived, setArrived] = useState<Now | null>(null);
  if (now && !arrived) setArrived(now);
  const given = useMemo<Member>(() => (typeof defaultMember === "function" ? (arrived ? defaultMember(arrived) : null) : defaultMember) ?? { name: "", email: "", passes: [], spots: [] }, [defaultMember, arrived]);
  const member = changed ?? given;
  const latest = useRef(member);
  useLayoutEffect(() => {
    latest.current = member;
  });
  const change = (f: (m: Member) => Member) => {
    latest.current = f(latest.current);
    setMember(latest.current);
  };

  const [free, setFree] = useState<ReadonlySet<string>>(() => new Set(defaultFree));
  const [kinds, setKinds] = useState<ReadonlySet<string>>(new Set());
  const [later, setLater] = useState(0);
  const [half, setHalf] = useState("0");
  const [phoneDay, setPhoneDay] = useState(0);
  const [mine, setMine] = useState<Record<string, number>>({});
  const [held, setHeld] = useState<Held | null>(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [news, setNews] = useState<string | null>(null);

  // The scrap and the button that was pressed are gone by the time this runs, so focus goes to the pocket, which says what happened.
  const [givenBack, setGivenBack] = useState(0);
  useEffect(() => {
    if (!givenBack) return;
    const t = setTimeout(() => (pocketTitle.current ?? wallTitle.current)?.focus({ preventScroll: true }), 60);
    return () => clearTimeout(t);
  }, [givenBack]);

  // Each step of the paper starts on its own first control. Closing it can leave nothing to go back to, since a taken class leaves the top sheet.
  const step = held && `${held.id} ${held.step} ${!!held.id && !!week.of(held.id)}`;
  const wasShown = useRef(false);
  useEffect(() => {
    if (!shown && !wasShown.current) return;
    wasShown.current = shown;
    const t = setTimeout(() => {
      if (shown) root.current?.querySelector<HTMLElement>('dialog[open] :is([data-autofocus],[role="radio"][tabindex="0"])')?.focus({ preventScroll: true });
      else if (document.activeElement === document.body) sheet.current?.focus({ preventScroll: true });
    }, 30);
    return () => clearTimeout(t);
  }, [shown, step]);

  const money = useMemo(() => {
    const f = new Intl.NumberFormat(s.locale, { style: "currency", currency: s.currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: 0 });
    return (n: number) => f.format(n);
  }, [s.locale, s.currency]);

  const days = useMemo(() => (now ? Array.from({ length: AHEAD }, (_, i) => addDaysIso(now.day, i)) : []), [now?.day]); // eslint-disable-line react-hooks/exhaustive-deps -- only the day moves the wall
  const sessions = useMemo(() => days.flatMap((d) => sessionsOn(s, d)), [days, s]);
  const ready = week.status === "ready" && !!now;
  /** A name on a pencil list counts while the list still moves. After that it holds no class and stands in nobody's way. */
  const live = member.spots.filter((p) => {
    if (p.state === "in") return true;
    const x = sessions.find((q) => q.id === p.session);
    return !!x && !!now && listOpen(x, s.rules, now);
  });
  const spotOf = (id: string) => live.find((p) => p.session === id);
  const stateOf = (x: Session) => (now ? sessionState(x, week.of(x.id), s.rules, now) : "free");
  const tornOf = (x: Session) => tornTabs(x.id, x.places, week.of(x.id)?.taken ?? 0, held?.id === x.id && held.tab !== null ? held.tab : spotOf(x.id)?.state === "in" ? (mine[x.id] ?? Math.floor(x.places / 2)) : null);
  const kindOf = (x: Session) => s.kinds.find((k) => k.id === x.kind)!;
  const wanted = (x: Session) => suits(s, x, free) && (kinds.size === 0 || kinds.has(x.kind));

  const dayName = (d: string) => (now && d === now.day ? "Today" : now && d === addDaysIso(now.day, 1) ? "Tomorrow" : dayLabel(d, s.locale, { weekday: "long" }));
  const nearDay = (d: string) => (now && d > addDaysIso(now.day, 6) ? dayLabel(d, s.locale, { weekday: "long", day: "numeric", month: "short" }) : dayName(d));
  const when = (x: Session) => `${nearDay(x.day)} ${clock(x.time, s.hour12)}`;

  const fits = sessions.filter((x) => wanted(x) && stateOf(x) !== "started");
  // On top goes a class with a place that does not run into one they already have.
  const open = ready ? fits.filter((x) => stateOf(x) === "free" && !spotOf(x.id) && !clash(sessions, live, x)) : [];
  const offer = open.length ? open[later % open.length]! : null;

  /** A class kept for somebody's place on a pencil list is not there to spend twice. */
  const spendable = member.passes.map((p) => (p.left === null ? p : { ...p, left: p.left - live.filter((x) => x.state === "waiting" && x.pass === p.id).length }));
  const focusSoon = (el: () => HTMLElement | null | undefined) => requestAnimationFrame(() => requestAnimationFrame(() => el()?.focus({ preventScroll: true })));

  const show = (h: Held) => {
    setHeld(h);
    setShown(true);
  };
  const close = () => {
    setShown(false);
    setProblem(null);
    // The torn tab goes back on the sheet if nothing came of it.
    setHeld((h) => (h ? { ...h, tab: null } : h));
  };
  const punch = (m: Member, id: string, n: number): Member => ({ ...m, passes: m.passes.map((p) => (p.id === id && p.left !== null ? { ...p, left: Math.max(0, Math.min(p.classes ?? p.left, p.left + n)) } : p)) });

  /** Take the tab, or a line on the pencil list, with a pass that pays for it. */
  const settle = async (x: Session, pass: Pass, tab: number | null) => {
    setBusy(x.id);
    setProblem(null);
    try {
      if (stateOf(x) === "full") {
        const { place, moved } = await api.wait(x, pass);
        change((m) => ({ ...m, spots: [...m.spots, { session: x.id, state: "waiting", place, pass: pass.id }] }));
        week.patch(x.id, 0, 1);
        moved?.then(
          () => {
            if (latest.current.spots.find((p) => p.session === x.id)?.state !== "waiting") return;
            change((m) => punch({ ...m, spots: m.spots.map((p) => (p.session === x.id ? { ...p, state: "in", place: undefined, movedUp: true } : p)) }, pass.id, -1));
            week.patch(x.id, 0, -1);
            setNews(`A tab came back. You are in: ${kindOf(x).name}, ${when(x)}.`);
          },
          () => undefined,
        );
      } else {
        await api.take(x, pass);
        if (tab !== null) setMine((m) => ({ ...m, [x.id]: tab }));
        change((m) => punch({ ...m, spots: [...m.spots.filter((p) => p.session !== x.id), { session: x.id, state: "in", pass: pass.id }] }, pass.id, -1));
        week.patch(x.id, 1, 0);
      }
      setLater(0);
      show({ id: x.id, step: "done", tab: null, first: null });
    } catch (err) {
      week.reload();
      setProblem(err instanceof Error && err.message ? err.message : "Somebody was quicker, or the line dropped. Nothing was used. Try again.");
      show({ id: x.id, step: "paper", tab: null, first: null });
    } finally {
      setBusy(null);
    }
  };
  const take = (x: Session, tab: number | null) => {
    if (busy) return;
    const other = clash(sessions, live, x);
    if (other) {
      setProblem(`You already ${spotOf(other.id)?.state === "in" ? "have a spot in" : "wait for"} ${kindOf(other).name} at ${clock(other.time, s.hour12)}, which runs into this one. Give that back first.`);
      show({ id: x.id, step: "paper", tab: null, first: null });
      return;
    }
    const pass = passFor(spendable, x.day);
    if (pass) void settle(x, pass, tab);
    else show({ id: x.id, step: "pass", tab, first: null });
  };
  const buy = async (kind: PassKind, who: { name: string; email: string }) => {
    const pass = await api.buy(kind, who, now!.day);
    change((m) => ({ ...m, ...who, passes: [...m.passes, pass] }));
    const x = held?.id ? sessions.find((q) => q.id === held.id) : undefined;
    if (x) await settle(x, pass, held?.tab ?? null);
    else show({ id: null, step: "done", tab: null, first: null });
  };
  const cancel = async (x: Session, spot: Spot) => {
    const waiting = week.of(x.id)?.waiting ?? 0;
    const cost = cancelKind(x, waiting, s.rules, now!);
    setNews(null);
    // Somebody on the list takes the place, unless it is too late to call them.
    const passedOn = spot.state === "in" && waiting > 0 && listOpen(x, s.rules, now!);
    await api.cancel(x, spot, passedOn);
    change((m) => {
      const without = { ...m, spots: m.spots.filter((p) => p.session !== x.id) };
      return spot.state === "in" && cost !== "spent" ? punch(without, spot.pass, 1) : without;
    });
    if (spot.state === "waiting") week.patch(x.id, 0, -1);
    else week.patch(x.id, passedOn ? 0 : -1, passedOn ? -1 : 0);
    setNews(spot.state === "waiting" ? `Your name is off the list for ${kindOf(x).name}.` : `${kindOf(x).name} is given back. ${cost === "spent" ? "That class is used." : member.passes.find((p) => p.id === spot.pass)?.left === null ? "Somebody else can have it." : "The class is on your pass again."}`);
    if (shown) close();
    setGivenBack((n) => n + 1);
  };

  const heldSession = held?.id ? (sessions.find((x) => x.id === held.id) ?? null) : null;
  const inPocket = member.spots.flatMap((p) => {
    const x = sessions.find((q) => q.id === p.session);
    return x && now && x.starts + x.minutes * 60000 > now.at ? [{ spot: p, x }] : [];
  });
  inPocket.sort((a, b) => a.x.starts - b.x.starts);
  const cards = member.passes.filter((p) => !!now && p.until >= now.day);
  const doneSpot = heldSession ? spotOf(heldSession.id) : undefined;
  const donePass = doneSpot ? member.passes.find((p) => p.id === doneSpot.pass) : member.passes.at(-1);

  const reason = (x: Session | null): string => {
    if (!x) return "One price each, no joining fee, nothing renews by itself.";
    if (!member.passes.length) return "One card for the pass, one punch for every class. Nothing renews by itself.";
    if (member.passes.some((p) => p.until < x.day && (p.left === null || p.left > 0))) return "Your pass runs out before this class. Pick one that reaches it.";
    return live.some((p) => p.state === "waiting") && member.passes.some((p) => p.left !== null && p.left > 0) ? "What is left on your pass is kept for the pencil lists you are on. Pick another for this one." : "Your pass is used up. Pick the next one.";
  };
  const dialogTitle = !held ? "" : held.step === "done" ? (!heldSession ? "That is yours." : doneSpot?.state === "waiting" ? "Your name is down." : "You are in.") : held.step === "pass" ? (heldSession ? `${kindOf(heldSession).name}, ${when(heldSession)}` : "Take a pass") : heldSession ? `${kindOf(heldSession).name}, ${when(heldSession)}` : "";

  const pocket = (inPocket.length > 0 || cards.length > 0 || news) && now && (
    <section id="pocket" aria-labelledby="pocket-title" className="pt-10 pb-2">
      <div className={WRAP}>
        <h2 id="pocket-title" ref={pocketTitle} tabIndex={-1} className={cn(H2, "outline-none")}>
          In your pocket
        </h2>
        <p role="status" className={cn("text-[16px] leading-relaxed", news && "mt-3 font-semibold")}>
          {news}
        </p>
        <div className="mt-6 grid items-start gap-x-6 gap-y-6 @min-[60rem]/gym:grid-cols-[minmax(0,1fr)_20rem]">
          {inPocket.length ? (
            <ul className="grid gap-4 @min-[40rem]/gym:grid-cols-2">
              {inPocket.map(({ spot, x }) => (
                <li key={x.id} className="relative">
                  <Scrap id={x.id} paper={kindOf(x).paper} className="pe-28">
                    <p className={cn(DISPLAY, "text-[26px] leading-none")}>{clock(x.time, s.hour12)}</p>
                    <p className="mt-2 text-[15.5px] font-semibold wrap-anywhere">
                      {nearDay(x.day)}, {kindOf(x).name}
                    </p>
                    <p className="mt-1 text-[14px] leading-relaxed text-(--ink-soft)">{!live.includes(spot) ? "No tab came back in time. The list has closed, and it has not cost you anything." : x.starts <= now.at ? "On now. Come in quietly." : spot.state === "waiting" ? `Number ${spot.place ?? 1} on the pencil list.` : `${spot.movedUp ? "You came off the list. " : ""}${giveBackLine(s, x, week.of(x.id)?.waiting ?? 0, now)}`}</p>
                  </Scrap>
                  {x.starts > now.at && (
                    <div className={cn(ON_PAPER, "absolute end-3 top-5")}>
                      <Button size="lg" variant="secondary" aria-label={`Look at ${kindOf(x).name}, ${when(x)}`} onClick={() => show({ id: x.id, step: "paper", tab: null, first: null })}>
                        Look
                      </Button>
                    </div>
                  )}
                  {x.starts > now.at && (
                    <div className={cn(ON_PAPER, "-mt-px bg-(--paper) px-4 pb-4")} style={paperStyle(kindOf(x).paper)}>
                      {live.includes(spot) ? (
                        <GiveBack studio={s} session={x} when={when(x)} spot={spot} waiting={week.of(x.id)?.waiting ?? 0} now={now} onCancel={() => cancel(x, spot)} />
                      ) : (
                        <Button
                          size="lg"
                          variant="secondary"
                          onClick={() => {
                            change((m) => ({ ...m, spots: m.spots.filter((p) => p !== spot) }));
                            setGivenBack((n) => n + 1);
                          }}
                        >
                          Throw it away
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[16px] leading-relaxed text-muted-foreground">No tabs in it. Tear one off the wall.</p>
          )}
          <div className="grid gap-4">
            {cards.map((p) => (
              <PunchCard key={p.id} pass={p}>
                <p className="mt-3 text-[14.5px]">{passLine(s, p)}</p>
              </PunchCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
  const pocketFirst = given.spots.length > 0;
  const first = Number(half) * 7;
  const board = days.slice(first, first + 7);

  return (
    <div
      ref={root}
      data-palette="gym"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/gym min-h-full bg-background font-sans wrap-break-word text-foreground [--display:var(--su-display,'Arial_Black','Helvetica_Neue',Inter,ui-sans-serif,system-ui,sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style href="su-gym" precedence="default">
        {CSS}
      </style>
      <MotionStyle />

      <header className="sticky top-0 z-40 border-b-2 border-foreground bg-background">
        <div className={cn(WRAP, "flex h-14 items-center gap-6")}>
          <a href="#top" className={cn(DISPLAY, "min-w-0 truncate rounded-sm text-[21px]", focusRing)}>
            {s.name}
          </a>
          <nav aria-label={s.name} className="hidden gap-6 text-[14.5px] font-medium @min-[52rem]/gym:flex">
            {[
              ["#wall", "The wall"],
              ["#passes", "Passes"],
              ["#papers", "The classes"],
              ["#door", "The door"],
            ].map(([href, label]) => (
              <a key={href} href={href} className={LINK}>
                {label}
              </a>
            ))}
          </nav>
          {pocket ? (
            <a href="#pocket" className={cn("ms-auto flex-none rounded-sm py-3 text-[14.5px] font-semibold underline underline-offset-4", focusRing)}>
              Your pocket{inPocket.length ? `, ${inPocket.length}` : ""}
            </a>
          ) : (
            <a href={s.phoneHref} className={cn(LINK, "ms-auto flex-none py-3 text-[14.5px] font-semibold tabular-nums")}>
              {s.phone}
            </a>
          )}
        </div>
      </header>

      <main id="top">
        <section aria-label="The next class you can make" className="overflow-x-clip pt-6 pb-4 @min-[44rem]/gym:pt-8">
          <div className={cn(WRAP, "grid items-end gap-x-12 gap-y-3 @min-[64rem]/gym:grid-cols-[minmax(0,1fr)_23rem]")}>
            <h1 className={cn(DISPLAY, "text-[38px] leading-[0.96] text-balance @min-[44rem]/gym:text-[56px]")}>{s.headline}</h1>
            <p className="max-w-[44ch] text-[16px] leading-relaxed text-pretty">{s.intro}</p>
          </div>
        </section>
        {pocketFirst && pocket}
        <section aria-label="Next up" className="overflow-x-clip pt-4 pb-10">
          <div className={WRAP}>
            <div ref={sheet} tabIndex={-1} className="outline-none">
              {offer && now ? (
                <Poster studio={s} session={offer} when={nearDay(offer.day)} torn={tornOf(offer)} busy={busy === offer.id} giveBack={giveBackLine(s, offer, 0, now)} onTake={(tab) => take(offer, tab)}>
                  {open.length > 1 && (
                    <Button size="lg" variant="secondary" className="h-12! px-5! text-[15px]!" onClick={() => setLater((n) => (n + 1) % open.length)}>
                      {later % open.length === open.length - 1 ? "Back to the first" : "Show a later one"}
                    </Button>
                  )}
                </Poster>
              ) : (
                <BlankSheet>
                  {week.status === "error" ? (
                    <div role="alert" className="grid justify-items-start gap-4">
                      <p>We could not count the tabs just now. The timetable is right, the places are not known.</p>
                      <Button
                        size="lg"
                        onClick={() => {
                          week.reload();
                          focusSoon(() => sheet.current);
                        }}
                      >
                        Count again
                      </Button>
                    </div>
                  ) : ready ? (
                    <div className="grid justify-items-start gap-4">
                      <p role="status">{fits.length ? "Every class that fits is full or runs into one of yours. Write your name under a full one on the wall." : "Nothing runs when you are free. Tick another part of the week."}</p>
                      {(free.size > 0 || kinds.size > 0) && (
                        <Button
                          size="lg"
                          onClick={() => {
                            setFree(new Set());
                            setKinds(new Set());
                            focusSoon(() => sheet.current);
                          }}
                        >
                          Any time, any class
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p role="status">Counting the tabs…</p>
                  )}
                </BlankSheet>
              )}
            </div>
          </div>
        </section>

        {!pocketFirst && pocket}

        <section id="wall" className="pt-14 pb-16">
          <div className={WRAP}>
            <div className="grid gap-x-14 gap-y-8 @min-[64rem]/gym:grid-cols-[minmax(0,1fr)_33rem]">
              <div>
                <h2 ref={wallTitle} tabIndex={-1} className={cn(H2, "outline-none")}>
                  When can you come?
                </h2>
                <p className="mt-4 max-w-[46ch] text-[16.5px] leading-relaxed">Mark the parts of your week that are free. The rest of the wall folds itself up.</p>
                <p aria-live="polite" className="mt-4 text-[16.5px] font-semibold">
                  {now ? `${fits.length} of the ${sessions.filter((x) => x.starts > now.at).length} classes in the next two weeks fit.` : ""}
                </p>
                <div role="group" aria-label="Which classes" className="mt-5 flex flex-wrap gap-2">
                  {s.kinds.map((k) => {
                    const on = kinds.has(k.id);
                    return (
                      <button
                        key={k.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          setKinds((v) => toggle(v, [k.id]));
                          setLater(0);
                        }}
                        style={paperStyle(k.paper)}
                        className={cn("h-9 max-w-full cursor-pointer truncate border-2 bg-(--paper) px-3 text-[14px] font-semibold text-(--ink) pointer-coarse:h-11", on ? "border-(--ink) shadow-[0_0_0_2px_var(--foreground)]" : "border-transparent hover:border-(--ink)/50", focusRing)}
                      >
                        {k.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <FreeGrid
                studio={s}
                free={free}
                onFree={(v) => {
                  setFree(v);
                  setLater(0);
                }}
              />
            </div>

            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t-2 border-foreground pt-5">
              <SegmentedControl
                aria-label="Which days"
                value={half}
                onValueChange={(v) => {
                  setHalf(v);
                  setPhoneDay(0);
                }}
                options={[
                  { value: "0", label: "Next seven days" },
                  { value: "1", label: "The seven after" },
                ]}
              />
              <p className="text-[14.5px] text-muted-foreground">
                Times on the clock in {s.timeZone.split("/").pop()?.replace(/_/g, " ")}. Papers go up {AHEAD} days ahead.
              </p>
            </div>
            {week.status === "error" && (
              <p role="alert" className="mt-5 flex flex-wrap items-center gap-4 text-[15.5px]">
                The tabs could not be counted.
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => {
                    week.reload();
                    focusSoon(() => wallTitle.current);
                  }}
                >
                  Count again
                </Button>
              </p>
            )}

            <div role="group" aria-label="Day" className="mt-5 grid grid-cols-7 gap-1 @min-[72rem]/gym:hidden">
              {board.map((d, i) => {
                const n = sessionsOn(s, d).filter((x) => wanted(x) && stateOf(x) !== "started").length;
                return (
                  <button key={d} type="button" aria-pressed={i === phoneDay} aria-label={`${dayLabel(d, s.locale)}, ${n} that fit`} onClick={() => setPhoneDay(i)} className={cn("grid min-w-0 cursor-pointer justify-items-center py-2 text-[13px] leading-tight", i === phoneDay ? "bg-foreground text-background" : "bg-secondary hover:bg-muted", focusRing)}>
                    <span>{dayLabel(d, s.locale, { weekday: "short" })}</span>
                    <span className="text-[17px] font-bold tabular-nums">{dayLabel(d, s.locale, { day: "numeric" })}</span>
                    <span aria-hidden="true" className={cn("mt-1 h-1.5 w-1.5 rounded-full", n ? "bg-current" : "bg-transparent")} />
                  </button>
                );
              })}
            </div>

            <div className="mt-6 grid gap-x-2.5 @min-[72rem]/gym:grid-cols-7">
              {!now && <p role="status" className="py-10 @min-[72rem]/gym:col-span-7">Putting the papers up…</p>}
              {board.map((d, i) => {
                const list = sessionsOn(s, d);
                const shut = closureOn(d, s.closures);
                return (
                  <div key={d} className={cn("min-w-0", i !== phoneDay && "hidden @min-[72rem]/gym:block")}>
                    <h3 className="mb-3 flex items-baseline justify-between gap-2 border-b-2 border-foreground pb-1.5 text-[15.5px] font-bold">
                      {first === 0 ? dayName(d) : dayLabel(d, s.locale, { weekday: "long" })}
                      <span className="text-[13.5px] font-normal text-muted-foreground tabular-nums">{dayLabel(d, s.locale, { day: "numeric", month: "short" })}</span>
                    </h3>
                    {list.length === 0 ? (
                      <p className="py-3 text-[14.5px] leading-relaxed text-muted-foreground">{shut ? `Closed. ${shut.label}` : "Nothing on. The room rests too."}</p>
                    ) : (
                      <ul className="grid gap-2.5">
                        {list.map((x) => (
                          <SmallPaper key={x.id} studio={s} session={x} when={when(x)} state={stateOf(x)} counted={ready} occupancy={week.of(x.id)} torn={tornOf(x)} spot={spotOf(x.id)} folded={!wanted(x) && !spotOf(x.id)} onOpen={() => show({ id: x.id, step: "paper", tab: null, first: null })} />
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="passes" className="border-t-2 border-foreground py-16">
          <div className={WRAP}>
            <h2 className={H2}>A hole for every class</h2>
            <p className="mt-4 max-w-[56ch] text-[16.5px] leading-relaxed">No joining fee, and nothing renews by itself. Give a tab back {s.rules.freeHours} hours before and the hole closes again.</p>
            <ul className="mt-8 grid gap-4 @min-[40rem]/gym:grid-cols-2 @min-[72rem]/gym:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
              {s.passes.map((p) => (
                <li key={p.id} className="flex">
                  <PunchCard pass={p} className={cn(ON_PAPER, "flex w-full flex-col shadow-[0_1px_0_rgb(0_0_0/0.2),0_12px_22px_-16px_rgb(0_0_0/0.6)]")}>
                    <p className="mt-3 text-[14.5px] leading-relaxed">{p.line}</p>
                    <div className="mt-auto flex items-end justify-between gap-3 pt-6">
                      <p className={cn(DISPLAY, "text-[40px] leading-none tabular-nums")}>{money(p.price)}</p>
                      <Button size="lg" disabled={!now} aria-label={`Buy ${p.name}, ${money(p.price)}`} onClick={() => show({ id: null, step: "pass", tab: null, first: p.id })}>
                        Buy
                      </Button>
                    </div>
                  </PunchCard>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="papers" className="border-t-2 border-foreground py-16">
          <div className={WRAP}>
            <h2 className={H2}>What is on the papers</h2>
            <ul className="mt-8">
              {s.kinds.map((k) => (
                <li key={k.id} style={paperStyle(k.paper)} className="mb-2.5 grid items-center gap-x-8 gap-y-3 bg-(--paper) p-5 text-(--ink) @min-[60rem]/gym:grid-cols-[7rem_minmax(0,18rem)_minmax(0,1fr)] @min-[60rem]/gym:px-7">
                  <Drawing picture={k.picture} className="size-24" />
                  <div>
                    <h3 className={cn(DISPLAY, "text-[25px] leading-[1.02] wrap-anywhere")}>{k.name}</h3>
                    <p className="mt-1.5 text-[15px]">
                      {k.line}. {k.minutes} minutes.
                    </p>
                  </div>
                  <p className="max-w-[60ch] text-[16px] leading-relaxed">
                    {k.text} {k.bring}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="door" className="border-t-2 border-foreground py-16">
          <div className={cn(WRAP, "grid gap-x-16 gap-y-12 @min-[60rem]/gym:grid-cols-[minmax(0,1fr)_25rem]")}>
            <div>
              <h2 className={H2}>Before you come</h2>
              <Accordion type="multiple" className="mt-6 border-t-2 border-foreground">
                {s.questions.map((q, i) => (
                  <AccordionItem key={q.q} value={`q${i}`}>
                    <AccordionTrigger className="cursor-pointer py-3.5 text-[17px] font-semibold text-foreground">{q.q}</AccordionTrigger>
                    <AccordionContent className="max-w-[60ch] text-[16px]">{q.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
            <div className="grid content-start gap-8 text-[16px] leading-relaxed">
              <div>
                <h3 className={cn(DISPLAY, "text-[25px]")}>The door</h3>
                <p className="mt-2 font-semibold">{s.address}</p>
                <p className="mt-1">{s.door}</p>
                <p className="mt-2">
                  <a href={s.phoneHref} className={cn(LINK, "font-semibold underline")}>
                    {s.phone}
                  </a>
                </p>
              </div>
              <div>
                <h3 className={cn(DISPLAY, "text-[25px]")}>Who counts</h3>
                <dl className="mt-2 grid gap-3">
                  {s.coaches.map((c) => (
                    <div key={c.name}>
                      <dt className="font-semibold">{c.name}</dt>
                      <dd className="text-muted-foreground">{c.text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-foreground py-8">
        <div className={cn(WRAP, "flex flex-wrap justify-between gap-x-10 gap-y-3 text-[15px]")}>
          <p>
            <span className={cn(DISPLAY, "me-3 text-[17px]")}>{s.name}</span>
            {s.address}
          </p>
          <a href="#top" className={cn(LINK, "underline")}>
            Back up
          </a>
        </div>
      </footer>

      {held && now && (
        <div style={paperStyle(heldSession ? kindOf(heldSession).paper : "gold")}>
          <ResponsiveDialog open={shown} onOpenChange={(v) => !v && close()} title={dialogTitle} size="lg" bodyClassName="px-5 pt-1 pb-5" className={cn(paperDialog, "max-w-[36rem]!")}>
            <div key={`${held.id}${held.step}`}>
              {held.step === "pass" ? (
                <PassForm studio={s} session={heldSession} list={!!heldSession && stateOf(heldSession) === "full"} today={now.day} who={member} first={held.first} reason={reason(heldSession)} money={money} onBuy={buy} />
              ) : held.step === "done" ? (
                <DoneView studio={s} session={heldSession} when={heldSession ? when(heldSession) : ""} spot={doneSpot} pass={donePass} now={now} waiting={0} onDone={close} />
              ) : heldSession ? (
                <PaperView studio={s} session={heldSession} when={when(heldSession)} occupancy={week.of(heldSession.id)} state={stateOf(heldSession)} torn={tornOf(heldSession)} spot={spotOf(heldSession.id)} now={now} problem={problem} busy={busy === heldSession.id} onTake={(tab) => take(heldSession, tab)} onCancel={() => cancel(heldSession, spotOf(heldSession.id)!)} onCount={week.reload} onDone={close} />
              ) : null}
            </div>
          </ResponsiveDialog>
        </div>
      )}
    </div>
  );
}

function toggle(set: ReadonlySet<string>, ids: string[]): ReadonlySet<string> {
  const out = new Set(set);
  const all = ids.every((id) => out.has(id));
  for (const id of ids) {
    if (all) out.delete(id);
    else out.add(id);
  }
  return out;
}

function BlankSheet({ children }: { children: ReactNode }) {
  return (
    <div style={paperStyle("gold")} className={cn(ON_PAPER, "relative grid min-h-[24rem] place-items-center bg-(--paper) p-8 text-[19px] leading-relaxed font-semibold")}>
      <Tape className="-top-3 left-8 -rotate-6" />
      <Tape className="-top-3 right-8 rotate-3" />
      <div className="max-w-[38ch]">{children}</div>
    </div>
  );
}

/** The next class, as big as the wall allows. */
function Poster({ studio: s, session: x, when, torn, busy, giveBack, onTake, children }: { studio: Studio; session: Session; when: string; torn: ReadonlySet<number>; busy: boolean; giveBack: string; onTake: (tab: number | null) => void; children?: ReactNode }) {
  const kind = s.kinds.find((k) => k.id === x.kind)!;
  const { digits, half } = clockParts(x.time, s.hour12);
  // 12:10 is a figure wider than 6:45, and on a narrow sheet the picture stands right beside it.
  const wide = digits.length > 4;
  const left = x.places - torn.size;
  // Another class is another paper pinned up, on the same sheet: the button that asked for it keeps the focus.
  const sheet = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const pin = sheet.current?.animate([{ transform: "translateY(-14px) rotate(1.2deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
    return () => pin?.cancel();
  }, [x.id]);
  return (
    <div ref={sheet} style={paperStyle(kind.paper)} className={cn(ON_PAPER, "relative [--tab-h:104px] [--tab-type:11px] @min-[44rem]/gym:[--tab-h:152px] @min-[44rem]/gym:[--tab-type:15px]")}>
      <Tape className="-top-3 left-6 -rotate-6" />
      <Tape className="-top-3 right-6 rotate-3" />
      <div className="relative overflow-hidden bg-(--paper) px-5 pt-7 pb-6 @min-[44rem]/gym:px-10 @min-[44rem]/gym:pt-8">
        <Drawing picture={kind.picture} className={cn("absolute end-3 top-6 @min-[60rem]/gym:end-12", wide ? "w-[19cqw]" : "w-[22cqw]", "@min-[60rem]/gym:top-9 @min-[60rem]/gym:w-[min(25cqw,24rem)]")} />
        <div aria-live="polite" className="relative">
          <p className="text-[17px] font-bold @min-[44rem]/gym:text-[21px]">
            {when}, with {x.coach}
          </p>
          <p className={cn(DISPLAY, "-ms-[0.04em] mt-1 leading-[0.86] tracking-[-0.05em] tabular-nums @min-[60rem]/gym:text-[min(17.5cqw,17rem)]", wide ? "text-[18.5cqw]" : "text-[23cqw]")}>
            {digits}
            {half && <span className="ms-[0.1em] text-[0.26em] tracking-[-0.05em]"> {half}</span>}
          </p>
          <p className={cn(DISPLAY, "mt-3 max-w-[14ch] text-balance wrap-anywhere text-[9cqw] leading-[0.94] @min-[44rem]/gym:max-w-none @min-[60rem]/gym:text-[min(5cqw,4.6rem)]")}>{kind.name}</p>
        </div>
        <div className="relative mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="flex flex-wrap gap-3">
            <Button size="lg" loading={busy} className="h-12! px-6! text-[15px]!" onClick={() => onTake(null)}>
              Take a spot
            </Button>
            {children}
          </div>
          <p className="max-w-[46ch] text-[15.5px] leading-relaxed">
            <strong>
              {left} {left === 1 ? "tab" : "tabs"} left.
            </strong>{" "}
            {kind.line}, {x.minutes} minutes. {giveBack}
          </p>
        </div>
      </div>
      <Tabs id={x.id} places={x.places} torn={torn} text={`${dayLabel(x.day, s.locale, { weekday: "short" })} ${clock(x.time, s.hour12)}`} note={kind.name} onTear={busy ? undefined : onTake} />
    </div>
  );
}

interface SmallPaperProps {
  studio: Studio;
  session: Session;
  when: string;
  state: ReturnType<typeof sessionState>;
  counted: boolean;
  occupancy: Occupancy | undefined;
  torn: ReadonlySet<number>;
  spot: Spot | undefined;
  folded: boolean;
  onOpen: () => void;
}
function SmallPaper({ studio: s, session: x, when, state, counted, occupancy, torn, spot, folded, onOpen }: SmallPaperProps) {
  const kind = s.kinds.find((k) => k.id === x.kind)!;
  const left = x.places - torn.size;
  const over = state === "started";
  const line = over ? "Started" : spot?.state === "in" ? "You are in" : spot ? `You are number ${spot.place ?? 1}` : !counted ? "" : state === "free" ? `${left} ${left === 1 ? "tab" : "tabs"} left` : state === "full" ? `Full${occupancy?.waiting ? `, ${occupancy.waiting} waiting` : ""}` : "Full, list closed";
  const time = clock(x.time, s.hour12);
  if (folded || over)
    return (
      <li>
        <button type="button" onClick={onOpen} disabled={over} aria-label={`${kind.name}, ${when}, ${over ? "started" : "outside your times"}`} style={paperStyle(kind.paper)} className={cn("flex w-full items-baseline justify-between gap-2 border-b-2 border-(--ink)/20 bg-[color-mix(in_srgb,var(--paper)_45%,var(--wall))] px-3 py-1.5 text-start text-[13px] text-foreground", over ? "text-muted-foreground" : "cursor-pointer hover:bg-[color-mix(in_srgb,var(--paper)_60%,var(--wall))]", focusRing)}>
          <span className="flex-none font-semibold tabular-nums">{time}</span>
          <span className="truncate">{over ? "Started" : kind.name}</span>
        </button>
      </li>
    );
  return (
    <li>
      <button type="button" onClick={onOpen} aria-label={`${kind.name}, ${when}, with ${x.coach}. ${line || "Counting the tabs"}. Look closer.`} style={paperStyle(kind.paper)} className={cn("group block w-full cursor-pointer text-start text-(--ink) transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none", focusRing)}>
        <span className="block bg-(--paper) px-3 pt-3 pb-2.5">
          <span className={cn(DISPLAY, "block text-[27px] leading-none tabular-nums")}>{time}</span>
          <span className="mt-2 block text-[15px] leading-tight font-bold wrap-anywhere">{kind.name}</span>
          <span className="mt-1 block text-[13.5px] leading-snug text-(--ink-soft)">
            {x.coach}, {x.minutes} min
          </span>
          <span className={cn("mt-2 block min-h-[1.4em] text-[13.5px] leading-snug font-semibold", spot && "w-fit bg-(--ink) px-1.5 py-0.5 text-white")}>{line}</span>
        </span>
        <MiniTabs id={x.id} places={x.places} torn={counted ? torn : NONE} />
      </button>
    </li>
  );
}
const NONE: ReadonlySet<number> = new Set();

/** The visitor's week as a planner: seven days by the parts of a day, coloured in with a marker where they are free. */
function FreeGrid({ studio: s, free, onFree }: { studio: Studio; free: ReadonlySet<string>; onFree: (v: ReadonlySet<string>) => void }) {
  const grid = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const rows = s.parts;
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
    if (!step) return;
    e.preventDefault();
    const next: [number, number] = [Math.max(0, Math.min(rows.length - 1, at[0] + step[0]!)), Math.max(0, Math.min(6, at[1] + step[1]!))];
    setAt(next);
    grid.current?.querySelector<HTMLElement>(`[data-cell="${next.join("-")}"]`)?.focus();
  };
  const preset = (label: string, ids: string[]) => {
    const on = free.size === ids.length && ids.every((id) => free.has(id));
    return (
      <Button key={label} size="md" variant={on ? "primary" : "secondary"} aria-pressed={on} onClick={() => onFree(new Set(ids))}>
        {label}
      </Button>
    );
  };
  const evening = rows.filter((r) => r.until > 1020).map((r) => r.id);
  const work = WEEKDAYS.slice(0, 5);
  return (
    <div>
      <div role="group" aria-label="Quick choices" className="mb-4 flex flex-wrap gap-2">
        {preset("Any time", [])}
        {preset("Before work", work.map((d) => `${d}-${rows[0]!.id}`))}
        {preset("After work", work.flatMap((d) => evening.map((r) => `${d}-${r}`)))}
        {preset("Weekend", (["sat", "sun"] as const).flatMap((d) => rows.map((r) => `${d}-${r.id}`)))}
      </div>
      <div ref={grid} role="group" aria-label="Your week. Arrow keys move, Space marks." onKeyDown={keys} className="grid grid-cols-[4.7rem_repeat(7,minmax(0,1fr))] gap-[3px] text-[13.5px]">
        <span />
        {WEEKDAYS.map((d) => (
          <span key={d} aria-hidden="true" className="pb-1 text-center font-semibold">
            <span className="@min-[30rem]/gym:hidden">{WEEKDAY_NAMES[d].slice(0, 2)}</span>
            <span className="hidden @min-[30rem]/gym:inline">{WEEKDAY_NAMES[d].slice(0, 3)}</span>
          </span>
        ))}
        {rows.map((r, i) => (
          <div key={r.id} className="contents">
            <button type="button" onClick={() => onFree(toggle(free, WEEKDAYS.map((d) => `${d}-${r.id}`)))} aria-label={`${r.label}, every day`} className={cn("cursor-pointer rounded-sm pe-2 text-start leading-tight font-semibold hover:underline", focusRing)}>
              {r.label}
            </button>
            {WEEKDAYS.map((d, j) => {
              const id = `${d}-${r.id}`;
              const on = free.has(id);
              return (
                <button
                  key={id}
                  type="button"
                  data-cell={`${i}-${j}`}
                  aria-pressed={on}
                  aria-label={`${WEEKDAY_NAMES[d]}, ${r.label.toLowerCase()}`}
                  tabIndex={at[0] === i && at[1] === j ? 0 : -1}
                  onFocus={() => setAt([i, j])}
                  onClick={() => onFree(toggle(free, [id]))}
                  className={cn("grid h-11 cursor-pointer place-items-center border transition-colors motion-reduce:transition-none", on ? "border-(--ink) bg-(--marker) text-(--ink)" : "border-border bg-secondary hover:bg-muted", focusRing)}
                >
                  {on && (
                    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 11l4 4L16 5" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
