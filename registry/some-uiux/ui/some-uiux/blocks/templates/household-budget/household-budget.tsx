"use client";
/** @registry name="template-household-budget" type="block" title="Household Budget" description="A money app for two adults sharing a household, where what is safe to spend is a loaf cut into one slice for every day until payday." */

/**
 * HouseholdBudgetTemplate: what is safe to spend until payday is a loaf, a slice a day. The joint account less the pots
 * less the bills still to come is its length; everything the two do with their money (sorting a purchase, moving money,
 * planning a bill, cutting a day thicker) changes the slices, and every form shows them before it is sent.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { BudgetDialog, perDay, type Money, type Sheet } from "./budget-dialogs";
import { DEMO_TODAY, HOUSEHOLD, type Household, type Purchase } from "./household-budget-data";
import { LOAF, apply, cut, dayText, dayWord, debt, dueBefore, evenPace, nextLoaf, sinceEven, split, todayIn, type Change } from "./household-budget-utils";
import { Loaf, loafWords } from "./loaf";
import { EnamelPot } from "./pot";
import { useFocusAfter } from "./use-focus-after";

export { DEMO_TODAY, HOUSEHOLD } from "./household-budget-data";

export interface HouseholdBudgetTemplateProps {
  /** The household as it stands. Default: a made-up one in Leith. */
  household?: Household;
  /** Or a way to get it: the page shows itself loading, and a retry when this rejects. */
  load?: () => Promise<Household>;
  /** Saves a change; `next` is the household after it. Reject with an Error to undo it on the page and show the message. */
  onSave?: (next: Household, change: Change) => Promise<void>;
  /** The id of whoever holds the phone. Default the first of the two. */
  defaultPerson?: string;
  /** ISO day. Default the demo's Wednesday; with your own household, today in its time zone, read after mount. */
  today?: string;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A linen tea towel with woad stripes, a maple board and a crust. At night the kitchen is dark and the lamp is on the bread. */
const LIGHT: PaletteVars = {
  "--background": "#ffffff",
  "--foreground": "#16233a",
  "--card": "#ffffff",
  "--card-foreground": "#16233a",
  "--popover": "#ffffff",
  "--popover-foreground": "#16233a",
  "--muted": "#eaeff5",
  "--muted-foreground": "#50607a",
  "--border": "rgb(22 35 58 / 0.15)",
  "--input": "rgb(22 35 58 / 0.3)",
  "--secondary": "#eaeff5",
  "--secondary-foreground": "#16233a",
  "--accent": "#eaeff5",
  "--accent-foreground": "#16233a",
  "--primary": "#22457d",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a5281c",
  "--ring": "#22457d",
  "--alarm": "#a5281c",
  "--linen": "#edf1f5",
  "--linen-ink": "#16233a",
  "--linen-soft": "#47566e",
  "--stripe": "#2f5590",
  "--board": "#d9b27a",
  "--board-edge": "#b98d53",
  "--crust-light": "#e7ab5a",
  "--crust": "#bd7630",
  "--crust-dark": "#8a4f1e",
  "--crumb": "#fdeecb",
  "--crumb-edge": "#f3d79f",
  "--crumb-hole": "#eccf96",
  "--crumb-ink": "#3a2209",
  "--butter": "#ffe27a",
  "--blade": "#8d9db2",
  "--handle": "#2b3a52",
  "--pot-rim": "#16233a",
  "--pot-1": "#2f6fb0",
  "--pot-2": "#c2452d",
  "--pot-3": "#3f7d57",
  "--pot-4": "#d99a1c",
  "--pot-5": "#7a4f8f",
  "--pot-6": "#5c6b7c",
};
const DARK: PaletteVars = {
  "--background": "#0f141d",
  "--foreground": "#eef1f6",
  "--card": "#171e2a",
  "--card-foreground": "#eef1f6",
  "--popover": "#1b2331",
  "--popover-foreground": "#eef1f6",
  "--muted": "#222c3c",
  "--muted-foreground": "#a5b1c4",
  "--border": "rgb(238 241 246 / 0.16)",
  "--input": "rgb(238 241 246 / 0.3)",
  "--secondary": "#222c3c",
  "--secondary-foreground": "#eef1f6",
  "--accent": "#222c3c",
  "--accent-foreground": "#eef1f6",
  "--primary": "#f4c56c",
  "--primary-foreground": "#2a1804",
  "--destructive": "#ff9f8f",
  "--ring": "#f4c56c",
  "--alarm": "#ffa596",
  "--linen": "#182130",
  "--linen-ink": "#eef1f6",
  "--linen-soft": "#aebacd",
  "--stripe": "#5078b8",
  "--board": "#7a5832",
  "--board-edge": "#523a20",
  "--crust-light": "#f0b45f",
  "--crust": "#b56c29",
  "--crust-dark": "#5f3413",
  "--crumb": "#ffe9b8",
  "--crumb-edge": "#f0cd8c",
  "--crumb-hole": "#e8c582",
  "--crumb-ink": "#3a2209",
  "--butter": "#ffe27a",
  "--blade": "#b9c6d8",
  "--handle": "#0a0e15",
  "--pot-rim": "#dbe3ee",
  "--pot-1": "#5b9ade",
  "--pot-2": "#e06b52",
  "--pot-3": "#62ad80",
  "--pot-4": "#e8b044",
  "--pot-5": "#a47bbb",
  "--pot-6": "#8696a9",
};
const CSS = `${paletteCss("bread", LIGHT, DARK)}
@keyframes su-bread-in{from{opacity:0;transform:translateY(8px)}}
.su-bread-note{animation:su-bread-in 220ms ease-out}
.su-loaf-slice{transition:translate 160ms}
@media (hover:hover){.su-loaf-slice:hover{translate:0 -4px}}
@media (prefers-reduced-motion:reduce){.su-bread-note{animation:none}.su-loaf-slice{transition:none}}`;

const WRAP = "mx-auto max-w-[76rem] px-4 @min-[44rem]/bread:px-10";
const DISPLAY = "[font-family:var(--display)] font-bold tracking-[-0.015em]";
/** A quiet button beside an amount: underlined, so it reads as one without a pointer to hover it. */
const QUIET = "underline decoration-(--input) underline-offset-4";
const H2 = cn(DISPLAY, "text-[26px] leading-tight outline-none");
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export function HouseholdBudgetTemplate({ household, load, onSave, defaultPerson, today: fixed, theme = "auto", className }: HouseholdBudgetTemplateProps) {
  const [home, setHome] = useState<Household | null>(household ?? (load ? null : HOUSEHOLD));
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const ask = useRef(load);
  useEffect(() => {
    if (household || !ask.current) return;
    let stale = false;
    ask.current().then(
      (h) => !stale && setHome(h),
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [turn, household]);

  /* The day, on the household's own calendar. It is looked at again when the page comes back, so a phone left open overnight does not show yesterday's slice. */
  const [read, setRead] = useState<string | null>(null);
  const zone = home?.timeZone;
  const demo = !household && !load;
  useEffect(() => {
    if (fixed || demo || !zone) return;
    const look = () => setRead(todayIn(zone, new Date()));
    const soon = requestAnimationFrame(look);
    document.addEventListener("visibilitychange", look);
    const every = setInterval(look, 60000);
    return () => {
      cancelAnimationFrame(soon);
      clearInterval(every);
      document.removeEventListener("visibilitychange", look);
    };
  }, [fixed, demo, zone]);
  const today = fixed ?? (demo ? DEMO_TODAY : read);

  return (
    <div
      data-palette="bread"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/bread min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,'Palatino_Nova','Palatino_Linotype',Palatino,'Book_Antiqua','URW_Palladio_L',serif)]", theme === "dark" && "dark", className)}
    >
      <style>{CSS}</style>
      <MotionStyle />
      {home && today ? (
        <Kitchen first={home} today={today} onSave={onSave} person={defaultPerson ?? home.people[0].id} />
      ) : failed ? (
        <main className={cn(WRAP, "min-h-dvh py-20")}>
          <h1 className={cn(DISPLAY, "text-[34px] leading-tight")}>We couldn’t get to your money.</h1>
          <p className="mt-3 max-w-[44ch] text-[16px] leading-relaxed text-muted-foreground">It’s still where it was. Only this page couldn’t reach it, most likely because the signal dropped.</p>
          <Button
            size="lg"
            className="mt-6"
            onClick={() => {
              setFailed(false);
              setTurn((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </main>
      ) : (
        <main aria-busy="true" aria-label="Counting" className={cn(WRAP, "min-h-dvh")}>
          <Skeleton className="mt-5 h-8 w-40" />
          <Skeleton className="mt-10 h-10 w-64" />
          <Skeleton className="mt-3 h-5 w-full max-w-[26rem]" />
          <Skeleton className="mt-8 h-[150px] w-full rounded-[28px] @min-[44rem]/bread:h-[230px]" />
          <Skeleton className="mt-12 h-7 w-32" />
          <Skeleton className="mt-4 h-24 w-full" />
        </main>
      )}
    </div>
  );
}

function Kitchen({ first, today, onSave, person }: { first: Household; today: string; onSave?: HouseholdBudgetTemplateProps["onSave"]; person: string }) {
  const [h, setH] = useState(first);
  const [me, setMe] = useState(person);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [note, setNote] = useState<{ text: string; back?: Household; after?: Household } | null>(null);
  const [undoing, setUndoing] = useState(false);
  /** The purchase taken up again, ahead of the others. */
  const [again, setAgain] = useState<string | null>(null);
  const [older, setOlder] = useState(false);
  /** The one sorted last, on top of its list. */
  const [placed, setPlaced] = useState<string | null>(null);
  /** Where the focus was before it went to the note, to give it back when the note is closed. */
  const last = useRef<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter();
  const money: Money = useMemo(() => {
    const full = new Intl.NumberFormat(h.locale, { style: "currency", currency: h.currency, currencyDisplay: "narrowSymbol" });
    const unit = 10 ** (full.resolvedOptions().maximumFractionDigits ?? 2);
    return (minor) => full.format(minor / unit);
  }, [h.locale, h.currency]);

  const c = useMemo(() => cut(h, today), [h, today]);
  const even = evenPace(h, today);
  /** The board is a little longer than an evenly eaten loaf, or than the one the page opened with. */
  const [full] = useState(() => {
    const start = cut(first, today);
    return Math.max(1, evenPace(first, today) * 1.14, (start.safe + start.today.eaten) * 1.14);
  });
  const each = perDay(c);
  const next = useMemo(() => nextLoaf(h), [h]);
  const between = debt(h);
  const open = h.purchases.filter((p) => !p.sorted).sort((a, b) => Number(b.id === again) - Number(a.id === again));
  /** What went where since payday. What somebody kept to themselves is only listed for them. */
  const sorted = h.purchases.filter((p) => p.sorted && p.day >= h.lastPay.day && (p.sorted.to !== "own" || p.paidBy === me)).sort((a, b) => Number(b.id === placed) - Number(a.id === placed));
  const placeOf = (p: Purchase) => {
    const to = p.sorted?.to;
    if (to === "split") return "for both of you";
    if (to === "own") return "just for you";
    const pot = h.pots.find((x) => x.id === to);
    return !pot ? "from the loaf" : (p.sorted?.took ?? 0) < p.amount ? `${money(p.sorted?.took ?? 0)} from ${pot.name}, the rest from the loaf` : `from ${pot.name}`;
  };
  const nameOf = (id: string) => (id === me ? "you" : (h.people.find((p) => p.id === id)?.name ?? ""));
  const payday = dayText(h.pay.next, h.locale);
  const ahead = c.safe + c.today.eaten - even;
  /** Payday has come and the money has not been put in yet. */
  const due = today >= h.pay.next;

  /** Changes wait for each other, so a second one never starts from a household the first has already left behind. */
  const latest = useRef(first);
  const line = useRef<Promise<unknown>>(Promise.resolve());
  /** Saves a change and returns what puts it on the page. */
  const keep = useCallback(
    (change: Change, text: string): Promise<() => void> => {
      const job = line.current
        .catch(() => undefined)
        .then(async () => {
          const back = latest.current;
          const after = apply(back, change);
          if (onSave) await onSave(after, change);
          else await pause(350);
          latest.current = after;
          return () => {
            setH(latest.current);
            setNote({ text, back, after });
          };
        });
      line.current = job;
      return job;
    },
    [onSave],
  );
  const save = useCallback(async (change: Change, text: string) => (await keep(change, text))(), [keep]);
  /** Shows a bill that was taken off, once its popover has said so. */
  const show = useRef<(() => void) | null>(null);
  const undo = async () => {
    const { back, after } = note ?? {};
    if (!back || undoing) return;
    setUndoing(true);
    const job = line.current
      .catch(() => undefined)
      .then(async () => {
        // Something newer was saved while this waited: that has a note, and an Undo, of its own.
        if (latest.current !== after) return;
        if (onSave) await onSave(back, { kind: "undo" });
        else await pause(300);
        latest.current = back;
        setH(back);
        setNote({ text: "Taken back. Everything is as it was." });
      });
    line.current = job;
    try {
      await job;
    } catch {
      setNote({ text: "That couldn’t be taken back just now. Try again.", back, after });
    }
    focusAfter(() => root.current?.querySelector<HTMLElement>("[data-note]"));
    setUndoing(false);
  };

  const actions = (
    <>
      <Button size="lg" onClick={() => setSheet({ kind: "add" })}>
        We bought something
      </Button>
      <Button size="lg" variant="secondary" onClick={() => setSheet({ kind: "move" })}>
        Move money
      </Button>
      <Button size="lg" variant="secondary" onClick={() => setSheet({ kind: "bill" })}>
        Plan a bill
      </Button>
    </>
  );
  const soon = h.bills.flatMap((b) => dueBefore(b, h.pay.next).map((day, i) => ({ b, day, i }))).sort((x, y) => x.day.localeCompare(y.day));
  const later = h.bills.map((b) => ({ b, day: dueBefore(b, h.pay.next).length ? null : b.due })).filter((x): x is { b: (typeof h.bills)[number]; day: string } => !!x.day).sort((x, y) => x.day.localeCompare(y.day));

  const billRow = ({ b, day, i = 0 }: { b: Household["bills"][number]; day: string; i?: number }) => (
    <li key={`${b.id}-${day}`} className="grid grid-cols-[5.250rem_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-border py-2.5 text-[15.500px]">
      <span className="text-[14px] leading-tight whitespace-nowrap text-muted-foreground">{dayText(day, h.locale, { weekday: "short", day: "numeric", month: "short" })}</span>
      <span className="min-w-0">
        <span className="block font-medium [overflow-wrap:anywhere]">{b.name}</span>
        <span className="block text-[14px] text-muted-foreground tabular-nums">
          {money(b.amount)} {b.every === "once" ? "once" : `every ${b.every}`}
        </span>
      </span>
      {i === 0 ? (
        <ConfirmPopover
          align="end"
          size="sm"
          tone="neutral"
          title={`Take ${b.name} off the plan?`}
          description={`The company still takes its money. This page just won’t keep ${money(b.amount)} aside for it.`}
          confirmLabel="Take it off"
          cancelLabel="Keep it"
          pendingLabel="Taking it off"
          doneLabel="Off"
          resultDuration={300}
          onConfirm={async () => {
            show.current = await keep({ kind: "unbill", id: b.id }, `${b.name} is off the plan.`);
          }}
          onDone={() => {
            show.current?.();
            focusAfter(() => root.current?.querySelector<HTMLElement>("#bills"));
          }}
        >
          Remove
        </ConfirmPopover>
      ) : (
        <span />
      )}
    </li>
  );

  return (
    <div
      ref={root}
      onFocusCapture={(e) => {
        if (e.target instanceof HTMLElement && !e.target.closest("[data-note]")) last.current = e.target;
      }}
    >
      <div className="relative overflow-hidden bg-(--linen) text-(--linen-ink)">
        <header className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4")}>
          <p className={cn(DISPLAY, "min-w-0 text-[20px] leading-tight [overflow-wrap:anywhere]")}>{h.name}</p>
          <div className="flex items-center gap-2.5 text-[14px]">
            <span className="text-(--linen-soft)" id="bread-me">
              I’m
            </span>
            <SegmentedControl aria-label="Who is looking" value={me} onValueChange={setMe} options={h.people.map((p) => ({ value: p.id, label: p.name }))} />
          </div>
        </header>
        <main className={cn(WRAP, "pt-4 @min-[44rem]/bread:pt-8")}>
          <div className="grid gap-x-16 gap-y-3 @min-[60rem]/bread:grid-cols-[minmax(0,1fr)_27rem] @min-[60rem]/bread:items-end">
            <h1 className={cn(DISPLAY, "max-w-[18ch] text-[34px] leading-[1.06] tracking-[-0.025em] text-balance @min-[44rem]/bread:text-[54px]")}>
              {due ? (today === h.pay.next ? "It’s payday." : `Payday was ${dayWord(h.pay.next, today, h.locale)}.`) : c.safe <= 0 ? (c.safe < 0 ? `The board is empty, and ${money(-c.safe)} short.` : "The board is empty.") : c.today.over > 0 ? `${money(c.today.over)} over for today.` : c.today.eaten ? `${money(c.today.left)} left for today.` : `${money(c.today.left)} for today.`}
            </h1>
            <p className="max-w-[48ch] text-[16px] leading-relaxed @min-[60rem]/bread:pb-1.5">
              {due ? (
                <>
                  Once the pay is in the joint account, say so here and the next loaf is cut. {c.safe < 0 ? `Until then you’re ${money(-c.safe)} short.` : c.safe ? <>Until then there’s <strong className="font-semibold">{money(c.safe)}</strong> of the old one.</> : "The old one is gone."}
                </>
              ) : c.safe <= 0 ? (
                <>
                  Payday is {dayWord(h.pay.next, today, h.locale)}. Until then, everything in the account is meant for the pots and the bills{c.safe < 0 ? ", and it isn’t quite enough" : ""}.{" "}
                  {h.pots.some((p) => p.amount > 0) ? "Something from a pot puts bread back on the board." : "A bill that can wait is the only thing left to move."}
                </>
              ) : (
                <>
                  <strong className="font-semibold">{money(c.safe)}</strong> is safe to spend until payday, {payday}. {!c.rest.length ? "Today’s is the last slice." : c.rest.every((s) => s.fixed) ? "Every day after today is cut to size." : `After today that’s ${money(each)} a day${c.rest.some((s) => s.fixed) ? ", apart from what you cut to size" : ""}.`}{" "}
                  {Math.abs(ahead) * 50 > even && <span className="text-(--linen-soft)">{ahead < 0 ? `The knife shows where you’d be if every day had cost the same: ${money(-ahead)} further on.` : `That’s ${money(ahead)} more than if every day had cost the same.`}</span>}
                </>
              )}
            </p>
          </div>

          <p className="sr-only">{loafWords(c, today, h.pay.next, money)}</p>
          <Loaf cut={c} today={today} locale={h.locale} money={money} full={full} even={even || undefined} onPick={(day) => setSheet({ kind: "size", day })} className="mt-5 h-[155px] @min-[40rem]/bread:mt-8 @min-[40rem]/bread:h-[229px]" />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-3 pb-6">
            <div className="hidden flex-wrap gap-2 @min-[44rem]/bread:flex">{actions}</div>
            {due ? (
              <Button size="lg" onClick={() => setSheet({ kind: "payday" })}>
                The pay is in
              </Button>
            ) : c.safe <= 0 && h.pots.some((p) => p.amount > 0) ? (
              <Button size="lg" variant="secondary" onClick={() => setSheet({ kind: "move", from: [...h.pots].sort((a, b) => b.amount - a.amount)[0]?.id, to: LOAF })}>
                Take something from a pot
              </Button>
            ) : (
              c.safe > 0 && c.rest.length > 0 && (
                <Button size="lg" variant="secondary" onClick={() => setSheet({ kind: "size" })}>
                  Cut one day thicker
                </Button>
              )
            )}
          </div>
        </main>
        {/* The towel's hem. */}
        <div aria-hidden="true" className="grid gap-[3px] pb-3">
          <div className="h-[3px] bg-(--stripe)" />
          <div className="h-[9px] bg-(--stripe)" />
          <div className="h-[3px] bg-(--stripe)" />
        </div>
      </div>

      <div className={cn(WRAP, "grid gap-x-16 gap-y-14 py-10 @min-[44rem]/bread:py-14 @min-[60rem]/bread:grid-cols-[minmax(0,1fr)_27rem]")}>
        <div className="grid min-w-0 content-start gap-14">
          <section aria-labelledby="sort">
            <h2 id="sort" tabIndex={-1} className={H2}>
              {open.length ? `${open.length} to sort` : "Nothing to sort"}
            </h2>
            {open.length ? (
              <ToSort
                key={open[0]?.id}
                h={h}
                today={today}
                money={money}
                me={me}
                p={open[0] as Purchase}
                waiting={open.slice(1)}
                onSort={async (to, words) => {
                  await save({ kind: "sort", id: open[0]?.id ?? "", to }, words);
                  setPlaced(open[0]?.id ?? null);
                  focusAfter(() => root.current?.querySelector<HTMLElement>("[data-sorting]") ?? root.current?.querySelector<HTMLElement>("#sort"));
                }}
                onDrop={async () => {
                  await save({ kind: "drop", id: open[0]?.id ?? "" }, `${open[0]?.shop} is taken out.`);
                  focusAfter(() => root.current?.querySelector<HTMLElement>("[data-sorting]") ?? root.current?.querySelector<HTMLElement>("#sort"));
                }}
              />
            ) : (
              <p className="mt-2 max-w-[48ch] text-[16px] leading-relaxed text-muted-foreground">Every purchase has a place. The next one shows up here when a card is used, or put it in yourself.</p>
            )}
            {sorted.length > 0 && (
              <>
                <h3 className="mt-8 pb-2 text-[15px] font-semibold">Sorted since payday</h3>
                <ul>
                  {(older ? sorted : sorted.slice(0, 3)).map((p) => (
                    <SortedRow
                      key={p.id}
                      p={p}
                      line={`${dayWord(p.day, today, h.locale)}, ${placeOf(p)}`}
                      money={money}
                      onAgain={async () => {
                        await save({ kind: "unsort", id: p.id }, `${p.shop} is back to be sorted.`);
                        setAgain(p.id);
                        root.current?.querySelector("#sort")?.scrollIntoView({ block: "start" });
                        focusAfter(() => root.current?.querySelector<HTMLElement>("[data-sorting]"));
                      }}
                    />
                  ))}
                </ul>
                {sorted.length > 3 && (
                  <Button size="sm" variant="ghost" className={cn("-ms-3 mt-1", QUIET)} aria-expanded={older} onClick={() => setOlder(!older)}>
                    {older ? "Show fewer" : `Show all ${sorted.length}`}
                  </Button>
                )}
              </>
            )}
          </section>

          <section aria-labelledby="pots">
            <h2 id="pots" className={H2}>
              Pots
            </h2>
            {h.pots.length ? (
              <ul className="mt-4">
                {h.pots.map((p) => (
                  <li key={p.id} className="grid grid-cols-[3.500rem_minmax(0,1fr)_auto] items-center gap-x-4 border-t border-border py-3">
                    <EnamelPot enamel={p.enamel} fill={p.goal ? p.amount / p.goal : p.amount ? 1 : 0} className="w-14" />
                    <div className="min-w-0">
                      <h3 className="text-[16px] leading-snug font-semibold [overflow-wrap:anywhere]">{p.name}</h3>
                      <p className="text-[14px] leading-snug text-muted-foreground">
                        {p.goal ? (p.amount >= p.goal ? "Full. " : `${money(p.goal - p.amount)} to go. `) : ""}
                        {p.note}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="text-[17px] font-semibold tabular-nums">{money(p.amount)}</p>
                      <Button size="sm" variant="ghost" className={cn("-me-3", QUIET)} aria-label={`Move money from or to ${p.name}`} onClick={() => setSheet(p.amount ? { kind: "move", from: p.id } : { kind: "move", from: LOAF, to: p.id })}>
                        Move
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[16px] text-muted-foreground">No pots yet. All of it is in the loaf.</p>
            )}
          </section>
        </div>

        <div className="grid min-w-0 content-start gap-14">
          <section aria-labelledby="bills">
            <h2 id="bills" tabIndex={-1} className={H2}>
              Bills
            </h2>
            <h3 className="mt-4 pb-2 text-[15px] font-semibold">{soon.length ? `Before payday, already off the loaf: ${money(soon.reduce((a, x) => a + x.b.amount, 0))}` : "Nothing more before payday"}</h3>
            <ul>{soon.map(billRow)}</ul>
            {later.length > 0 && (
              <>
                <h3 className="mt-6 pb-2 text-[15px] font-semibold">After that</h3>
                <ul>{later.map(billRow)}</ul>
              </>
            )}
            <p className="border-t border-border pt-3 text-[15px] leading-relaxed">
              {next.safe > 0 ? (
                <>
                  The next loaf is cut {dayWord(next.from, today, h.locale)}: about <strong className="font-semibold">{money(next.perDay)}</strong> a day, before anything goes into the pots.
                </>
              ) : (
                <strong className="font-semibold text-(--alarm)">The next pay is {money(-next.safe)} short of the bills that follow it.</strong>
              )}
            </p>
            {!due && (
              <Button size="sm" variant="secondary" className="mt-3" onClick={() => setSheet({ kind: "payday" })}>
                The pay came early
              </Button>
            )}
          </section>

          <section aria-labelledby="two">
            <h2 id="two" className={H2}>
              {between ? `${nameOf(between.from.id) === "you" ? "You owe" : `${between.from.name} owes`} ${nameOf(between.to.id)} ${money(between.amount)}` : "You two are even"}
            </h2>
            <p className="mt-2 max-w-[44ch] text-[15px] leading-relaxed text-muted-foreground">
              What one of you paid for both with their own card{h.share === 5000 ? ", split down the middle" : `, split ${h.share / 100} to ${100 - h.share / 100}, ${h.people[0].name} first`}.
            </p>
            <ul className="mt-4">
              {sinceEven(h).map(({ shared: p, sent: s }) => {
                if (s)
                  return (
                    <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-t border-border py-2.5 text-[15.500px] text-muted-foreground">
                      <span className="min-w-0 first-letter:uppercase">
                        {nameOf(s.from)} sent {nameOf(s.to)}, {dayWord(s.day, today, h.locale)}
                      </span>
                      <span className="tabular-nums">{money(s.amount)}</span>
                    </li>
                  );
                if (!p) return null;
                const parts = split(p.amount, h.share);
                const other = h.people.find((x) => x.id !== p.paidBy);
                return (
                  <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-t border-border py-2.5 text-[15.500px]">
                    <span className="min-w-0">
                      <span className="block font-medium [overflow-wrap:anywhere]">{p.shop}</span>
                      <span className="block text-[14px] text-muted-foreground first-letter:uppercase">
                        {nameOf(p.paidBy)} paid {money(p.amount)}, {dayWord(p.day, today, h.locale)}
                      </span>
                    </span>
                    <span className="text-end text-[14px] text-muted-foreground">
                      <span className="block text-[15.500px] font-medium text-foreground tabular-nums">{money(p.paidBy === h.people[0].id ? parts[1] : parts[0])}</span>
                      {other?.id === me ? "your part" : `${other?.name}’s part`}
                    </span>
                  </li>
                );
              })}
            </ul>
            {between && (
              <Button size="lg" variant="secondary" className="mt-4" onClick={() => setSheet({ kind: "settle" })}>
                Settle up
              </Button>
            )}
          </section>
        </div>
      </div>

      {/* What was just done, and on a phone the things to do, where the thumb is. */}
      <div className="sticky bottom-0 z-20">
        <div role="status" className={cn(WRAP, "pointer-events-none")}>
          {note && (
            <div key={note.text} data-note="" tabIndex={-1} className="su-bread-note pointer-events-auto mx-auto mb-3 flex w-fit max-w-full items-center gap-3 rounded-[min(10px,calc(var(--radius,1rem)*99))] bg-foreground py-2 ps-4 pe-2 text-[15px] leading-snug text-background shadow-lg outline-none">
              <span className="min-w-0 [overflow-wrap:anywhere]">{note.text}</span>
              {note.back && (
                <button type="button" onClick={undo} className={cn("h-9 flex-none cursor-pointer rounded-[min(7px,calc(var(--radius,1rem)*99))] px-3 font-semibold underline underline-offset-4 hover:bg-background/15", focusRing)}>
                  {undoing ? "Wait…" : "Undo"}
                </button>
              )}
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setNote(null);
                  focusAfter(() => (last.current?.isConnected ? last.current : root.current?.querySelector<HTMLElement>("#sort")));
                }}
                className={cn("grid size-9 flex-none cursor-pointer place-items-center rounded-[min(7px,calc(var(--radius,1rem)*99))] hover:bg-background/15", focusRing)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 border-t border-border bg-background px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] @min-[44rem]/bread:hidden">
          <Button size="lg" className="w-full" onClick={() => setSheet({ kind: "add" })}>
            Bought
          </Button>
          <Button size="lg" variant="secondary" className="w-full" onClick={() => setSheet({ kind: "move" })}>
            Move
          </Button>
          <Button size="lg" variant="secondary" className="w-full" onClick={() => setSheet({ kind: "bill" })}>
            Plan a bill
          </Button>
        </div>
      </div>

      <BudgetDialog sheet={sheet} onClose={() => setSheet(null)} h={h} today={today} money={money} full={full} me={me} onSave={save} />
    </div>
  );
}

/** A purchase that has its place, and the way back when that was the wrong one. */
function SortedRow({ p, line, money, onAgain }: { p: Purchase; line: string; money: Money; onAgain: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    setRefused(null);
    try {
      await onAgain();
    } catch (e) {
      setRefused(e instanceof Error && e.message ? e.message : "That wasn’t saved, so nothing has changed. Try again.");
      setBusy(false);
    }
  };
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-t border-border py-2.5 text-[15.500px]">
      <div className="min-w-0">
        <p className="font-medium [overflow-wrap:anywhere]">{p.shop}</p>
        <p className="text-[14px] leading-snug text-muted-foreground first-letter:uppercase">{line}</p>
      </div>
      <div className="text-end">
        <p className="font-medium tabular-nums">{money(p.amount)}</p>
        <Button size="sm" variant="ghost" className={cn("-me-3", QUIET)} loading={busy} aria-label={`Sort again: ${p.shop}`} onClick={run}>
          Sort again
        </Button>
      </div>
      {refused && (
        <p role="alert" className="col-span-2 mt-1 text-[14px] font-medium text-(--alarm)">
          {refused}
        </p>
      )}
    </li>
  );
}

/** One purchase at a time: every place it can come from, with what that does to the slices. */
function ToSort({ h, today, money, me, p, waiting, onSort, onDrop }: { h: Household; today: string; money: Money; me: string; p: Purchase; waiting: Purchase[]; onSort: (to: string, words: string) => Promise<void>; onDrop: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const joint = p.paidBy === "joint";
  const payer = h.people.find((x) => x.id === p.paidBy);
  const other = h.people.find((x) => x.id !== p.paidBy);
  const now = cut(h, today);
  const parts = split(p.amount, h.share);
  const part = payer?.id === h.people[0].id ? parts[1] : parts[0];
  const choices = joint
    ? [
        { to: LOAF, name: "The loaf", line: "It’s off it already, so nothing changes.", words: `${p.shop} stays with the loaf.`, enamel: null, fill: 1, off: false },
        ...h.pots.map((pot) => {
          const took = Math.min(pot.amount, p.amount);
          const after = cut(apply(h, { kind: "sort", id: p.id, to: pot.id }), today);
          // Bought today, it was only off today's slice; bought before, it has been off all of them.
          const then = after.safe < 0 ? `Then you’re ${money(-after.safe)} short.` : perDay(after) === perDay(now) ? `Today’s slice goes back to ${money(after.today.left)}.` : `${now.rest.length ? "A day goes" : "Today goes"} up to ${money(perDay(after))}.`;
          return {
            to: pot.id,
            name: pot.name,
            line: !took ? "Empty" : took < p.amount ? `Only has ${money(took)}. The loaf pays the other ${money(p.amount - took)}.` : `${then} The pot keeps ${money(pot.amount - took)}.`,
            words: `${took < p.amount ? `${money(took)} of it is` : "Paid"} from ${pot.name}. ${then}`,
            enamel: pot.enamel,
            fill: pot.goal ? pot.amount / pot.goal : pot.amount ? 1 : 0,
            off: !took,
          };
        }),
      ]
    : [
        { to: "split", name: "It was for both of us", line: `${other?.id === me ? "You owe" : `${other?.name} owes`} ${payer?.id === me ? "you" : payer?.name} ${money(part)} of it.`, words: `${p.shop} is shared: ${money(part)} is ${other?.id === me ? "yours" : `${other?.name}’s`}.`, enamel: null, fill: 1, off: false },
        { to: "own", name: payer?.id === me ? "It was just for me" : `It was just for ${payer?.name}`, line: "Then it’s nobody else’s business.", words: `${p.shop} stays private.`, enamel: null, fill: 1, off: false },
      ];
  const run = async (what: string, job: () => Promise<void>) => {
    if (busy) return;
    setBusy(what);
    setRefused(null);
    try {
      await job();
    } catch (e) {
      setRefused(e instanceof Error && e.message ? e.message : "That wasn’t saved, so it’s still here. Try again.");
      setBusy(null);
    }
  };
  return (
    <div className="mt-4">
      <div data-sorting="" tabIndex={-1} className="flex items-baseline justify-between gap-x-6 border-t-2 border-foreground pt-3 outline-none">
        <div className="min-w-0">
          <h3 className="text-[19px] leading-snug font-semibold [overflow-wrap:anywhere]">{p.shop}</h3>
          <p className="text-[15px] text-muted-foreground first-letter:uppercase">
            {dayWord(p.day, today, h.locale)}, {joint ? "with the joint card" : payer?.id === me ? "with your own card" : `with ${payer?.name}’s own card`}
          </p>
        </div>
        <p className={cn(DISPLAY, "flex-none text-[28px] leading-none tabular-nums")}>{money(p.amount)}</p>
      </div>
      <ul aria-label={`Where ${p.shop} comes from`} className="mt-4 grid gap-2 @min-[34rem]/bread:grid-cols-2">
        {choices.map((x) => (
          <li key={x.to} className="grid">
            <button
              type="button"
              disabled={x.off}
              aria-busy={busy === x.to || undefined}
              onClick={() => run(x.to, () => onSort(x.to, x.words))}
              className={cn(
                "grid min-h-[4.500rem] items-center gap-x-3 rounded-[min(10px,calc(var(--radius,1rem)*99))] bg-muted px-3.5 py-3 text-start transition-colors duration-(--su-dur-fast)",
                joint && "grid-cols-[2.500rem_minmax(0,1fr)]",
                x.off ? "text-muted-foreground" : "cursor-pointer hover:bg-[color-mix(in_srgb,var(--muted)_92%,var(--foreground))]",
                busy && busy !== x.to && "opacity-50",
                focusRing,
              )}
            >
              {joint &&
                (x.enamel ? (
                  <EnamelPot enamel={x.enamel} fill={x.fill} className="w-10" />
                ) : (
                  <svg viewBox="0 0 48 42" aria-hidden="true" className="w-10">
                    <path d="M14 2C5 2 1 5 1 12c0 4 3 5 4 8l-1 16q0 4 4 4h32q4 0 4-4l-1-16c1-3 4-4 4-8 0-7-4-10-13-10Z" fill="var(--crust)" />
                    <path d="M14 5C7 5 4 7 4 12c0 3 3 4 4 8L7 35q0 2 2 2h18q2 0 2-2l-1-15c1-4 4-5 4-8 0-5-3-7-10-7Z" fill="var(--crumb)" />
                  </svg>
                ))}
              <span className="min-w-0">
                <span className="block text-[16px] leading-snug font-semibold [overflow-wrap:anywhere]">{x.name}</span>
                <span className="block text-[14px] leading-snug text-muted-foreground">{busy === x.to ? "Writing it down…" : x.line}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {p.typed && (
        <Button size="sm" variant="ghost" className={cn("-ms-3 mt-1", QUIET)} loading={busy === "drop"} onClick={() => run("drop", onDrop)}>
          It was a mistake, take it out
        </Button>
      )}
      {refused && (
        <p role="alert" className="mt-3 text-[15px] font-medium text-(--alarm)">
          {refused}
        </p>
      )}
      {waiting.length > 0 && (
        <ul aria-label="Waiting" className="mt-5">
          {waiting.map((w) => (
            <li key={w.id} className="flex justify-between gap-x-6 border-t border-border py-2.5 text-[15.500px] text-muted-foreground">
              <span className="min-w-0 [overflow-wrap:anywhere]">{w.shop}</span>
              <span className="tabular-nums">{money(w.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
