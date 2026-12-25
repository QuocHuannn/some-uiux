"use client";
/** @registry name="template-tool-library" type="block" title="Tool Library" description="A neighbourhood lending library whose wall is a shadow board: things that are home hang on it, things that are out leave a red outline with the day they come back." */

/**
 * ToolLibraryTemplate: the catalogue is a shadow board. Say what you want to do and the things it takes stay lit; pick a
 * day and things leave the wall or come back to it. What you choose goes into one bag with one day to fetch it and one
 * to return it, and what you have at home hangs above the wall as date slips to renew, hand in or report broken.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { OpeningHours, OpenStatus } from "@/components/ui/some-uiux/opening-hours/opening-hours";
import { Select } from "@/components/ui/some-uiux/select";
import { Bag, type HoldRequest, type Joining } from "./bag";
import { DISPLAY, H2, Loans } from "./loans";
import { ThingDialog } from "./thing-dialog";
import { SHADOW_CSS, ThingArt } from "./things";
import { DEMO_START, SECOND_SHED, demoAccount, demoBookings, type Account, type Booking, type Library, type Loan, type Thing } from "./tool-library-data";
import { addDays, asHeld, clockIn, closesAt, dayText, latestReturn, nextFree, openDays, opensAt, pickDays, returnDays, search, type Clock, type Shelf } from "./tool-library-utils";
import { useFocusAfter } from "./use-focus-after";
import { PEGS, Wall } from "./wall";

export { SECOND_SHED } from "./tool-library-data";
export type { HoldRequest } from "./bag";

export interface ToolLibraryTemplateProps {
  /** Everything on the page. Default: a made-up shed with 24 things in Hobart. */
  library?: Library;
  /** What other people have and have asked for, between two days. Read again after something is put on hold. Reject to show a retry. Default: a made-up book. */
  getBookings?: (from: string, to: string) => Promise<Booking[]>;
  /** Opens the card for a number and an address. Reject with an Error when they don't belong together. */
  onSignIn?: (number: string, email: string) => Promise<Account>;
  /** Puts things on hold and returns the card with everything on it, a new one for somebody who joins. Reject with an Error to keep the bag. */
  onHold?: (request: HoldRequest) => Promise<Account>;
  /** Saves a slip: picked up, renewed, a promised day, broken, handed in. A rejection leaves it as it was. */
  onLoan?: (loan: Loan) => Promise<void>;
  /** Lets a thing go that was on hold, or clears the slip of one that nobody came for. A rejection leaves it. */
  onDrop?: (loan: Loan) => Promise<void>;
  /** Opens with this card, as from the link in a reminder. */
  defaultAccount?: Account;
  /** What somebody wants to do, by id. */
  defaultJob?: string;
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A white peg board with red paint on it, label tape and coloured things. At night the lamp is off and only the paint is warm. */
const LIGHT: PaletteVars = {
  "--background": "#ffffff",
  "--foreground": "#17191d",
  "--card": "#ffffff",
  "--card-foreground": "#17191d",
  "--popover": "#ffffff",
  "--popover-foreground": "#17191d",
  "--muted": "#e6eaed",
  "--muted-foreground": "#535a63",
  "--border": "rgb(23 25 29 / 0.17)",
  "--input": "rgb(23 25 29 / 0.36)",
  "--secondary": "#e6eaed",
  "--secondary-foreground": "#17191d",
  "--accent": "#e6eaed",
  "--accent-foreground": "#17191d",
  "--primary": "#17191d",
  "--primary-foreground": "#ffffff",
  "--destructive": "#b5210f",
  "--color-red-600": "#b5210f",
  "--ring": "#1f57c3",
  "--wall": "#eef0f1",
  "--hole": "#c3c8cc",
  "--hook": "#7d868f",
  "--shadow": "#e8321c",
  "--mine": "#2b62d6",
  "--tape": "#17191d",
  "--tape-ink": "#ffffff",
  "--tag": "#ffffff",
  "--tag-ink": "#17191d",
  "--out-tape": "#c1240f",
  "--mine-tape": "#1f4fb5",
  "--bench": "#dfe5e9",
  "--slip": "#ffffff",
  "--ink-red": "#c1240f",
  "--ink-blue": "#1f4fb5",
  "--t-steel": "#aab4bd",
  "--t-steel-lo": "#828d98",
  "--t-dark": "#2d3239",
  "--t-yellow": "#ffc21a",
  "--t-blue": "#2f7bd0",
  "--t-green": "#1f7a5c",
  "--t-leaf": "#54b388",
  "--t-wood": "#dba566",
  "--t-wood-lo": "#a87440",
  "--t-orange": "#f58a1f",
  "--t-white": "#ffffff",
  "--t-glow": "#c8ec4b",
};
const DARK: PaletteVars = {
  "--background": "#0f1012",
  "--foreground": "#f1efea",
  "--card": "#1c1e22",
  "--card-foreground": "#f1efea",
  "--popover": "#22252a",
  "--popover-foreground": "#f1efea",
  "--muted": "#292c32",
  "--muted-foreground": "#adb1b8",
  "--border": "rgb(241 239 234 / 0.17)",
  "--input": "rgb(241 239 234 / 0.34)",
  "--secondary": "#292c32",
  "--secondary-foreground": "#f1efea",
  "--accent": "#292c32",
  "--accent-foreground": "#f1efea",
  "--primary": "#f1efea",
  "--primary-foreground": "#17191d",
  "--destructive": "#ff9384",
  "--ring": "#8db6ff",
  "--wall": "#1d1f23",
  "--hole": "#0a0b0c",
  "--hook": "#8a929b",
  "--shadow": "#a52414",
  "--mine": "#2c57b4",
  "--tape": "#f1efea",
  "--tape-ink": "#17191d",
  "--tag": "#3a3e45",
  "--tag-ink": "#f1efea",
  "--out-tape": "#a52414",
  "--mine-tape": "#2650a8",
  "--bench": "#17191c",
  "--slip": "#24272c",
  "--ink-red": "#ff8d7c",
  "--ink-blue": "#9cc0ff",
  "--t-steel": "#a4aeb8",
  "--t-steel-lo": "#75808b",
  "--t-dark": "#555d67",
  "--t-yellow": "#f0b41c",
  "--t-blue": "#3f86d6",
  "--t-green": "#2b8d6c",
  "--t-leaf": "#5fb890",
  "--t-wood": "#cd9a5f",
  "--t-wood-lo": "#96683a",
  "--t-orange": "#e88325",
  "--t-white": "#e9ebec",
  "--t-glow": "#c8ec4b",
};
const CSS = `${paletteCss("second-shed", LIGHT, DARK)}${SHADOW_CSS}`;

const WRAP = "mx-auto max-w-[86rem] px-5 @min-[44rem]/ss:px-10";
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const QUICK = 6;

function useClock(zone: string, fixed?: Date): Clock | null {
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
  const time = fixed ?? now;
  const { day, minute } = useMemo(() => (time ? clockIn(zone, time) : { day: "", minute: 0 }), [time, zone]);
  return useMemo(() => (day ? { day, minute } : null), [day, minute]);
}

export function ToolLibraryTemplate({ library: lib = SECOND_SHED, getBookings, onSignIn, onHold, onLoan, onDrop, defaultAccount, defaultJob, now: fixedNow, theme = "auto", className }: ToolLibraryTemplateProps) {
  const now = useClock(lib.timeZone, fixedNow);
  const today = now?.day ?? null;
  const root = useRef<HTMLDivElement>(null);
  const cardTitle = useRef<HTMLHeadingElement>(null);
  const bagTitle = useRef<HTMLHeadingElement>(null);
  const focusSoon = useFocusAfter();
  const money = useMemo(() => {
    const f = new Intl.NumberFormat(lib.locale, { style: "currency", currency: lib.currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
    return (n: number) => f.format(n);
  }, [lib.locale, lib.currency]);
  const go = useCallback((id: string) => requestAnimationFrame(() => root.current?.querySelector(`#${id}`)?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })), []);

  /* ── The book ── */
  const [turn, setTurn] = useState(0);
  const [read, setRead] = useState<{ status: "loading" | "error" | "ready"; bookings: Booking[] }>({ status: "loading", bookings: [] });
  const ask = useRef(getBookings);
  useLayoutEffect(() => {
    ask.current = getBookings;
  });
  useEffect(() => {
    if (!today) return;
    let stale = false;
    const to = addDays(today, lib.ahead + 30);
    const get = ask.current ?? ((a: string, z: string) => pause(400).then(() => demoBookings(lib, openDays(lib, DEMO_START, z), a)));
    get(today, to).then(
      (bookings) => !stale && setRead({ status: "ready", bookings }),
      // A wall that was read once is worth more than an error; a hold is checked again anyway.
      () => !stale && setRead((r) => (r.status === "ready" ? r : { status: "error", bookings: [] })),
    );
    return () => {
      stale = true;
    };
  }, [today, turn, lib]);
  const reload = () => setTurn((n) => n + 1);
  const ready = read.status === "ready";

  /* ── The card ── */
  const [account, setAccount] = useState<Account | null>(defaultAccount ?? null);
  /** The demo's card, for signing in again after it was put away. */
  const away = useRef<Account | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [signing, setSigning] = useState<"card" | "bag" | null>(null);
  const loans = useMemo(() => account?.loans ?? [], [account]);
  const setLoan = (next: Loan) => setAccount((a) => a && { ...a, loans: a.loans.map((l) => (l.id === next.id ? next : l)) });
  const held = useMemo(() => (now ? asHeld(lib, loans, now) : []), [lib, loans, now]);
  const shelf = useMemo<Shelf>(() => ({ lib, bookings: read.bookings, mine: held }), [lib, read.bookings, held]);

  /* ── What somebody is after ── */
  const [typed, setTyped] = useState("");
  const [jobId, setJobId] = useState<string | null>(defaultJob ?? null);
  const [picked, setPicked] = useState<string | null>(null);
  const [bag, setBag] = useState<string[]>([]);
  const [back, setBack] = useState<string | null>(null);
  const [buy, setBuy] = useState<string[]>([]);
  const [joining, setJoining] = useState<Joining>({ name: "", email: "", tier: "" });
  const [shown, setShown] = useState<Thing | null>(null);
  const [open, setOpen] = useState(false);

  const days = useMemo(() => (now ? pickDays(lib, now) : []), [lib, now]);
  // A day that is over while the page is open gives way to the next one.
  const day = picked && days.includes(picked) ? picked : (days[0] ?? "");
  const job = lib.jobs.find((j) => j.id === jobId) ?? null;
  const found = useMemo(() => search(lib, typed), [lib, typed]);
  const searching = typed.trim().length > 1;
  const none = searching && !found.things.length && !found.jobs.length;
  const lit = job ? new Set(job.things.map((t) => t.id)) : searching && !none ? new Set([...found.things.map((t) => t.id), ...found.jobs.flatMap((j) => j.things.map((t) => t.id))]) : null;
  const things = bag.map((id) => lib.things.find((t) => t.id === id)).filter((t): t is Thing => !!t);
  const own = new Set(held.filter((l) => l.state !== "returned" && l.from <= day && l.to >= day).map((l) => l.thing));
  const homeCount = ready && day ? lib.things.filter((t) => latestReturn(shelf, t, day) !== null).length : 0;
  const returns = day ? returnDays(shelf, things, day) : [];
  const clash = things.filter((t) => ready && day && latestReturn(shelf, t, day) === null).length;
  const missing = job ? job.things.filter((t) => !t.optional && !bag.includes(t.id)).map((t) => lib.things.find((x) => x.id === t.id)!).filter(Boolean) : [];

  const put = (ids: string[]) => {
    // From here on it is this day, and the page says so when the day is over.
    setPicked(day);
    setBag((b) => [...new Set([...b, ...ids])]);
  };
  const quick = days.slice(0, QUICK);

  const hold = async (request: HoldRequest) => {
    let next: Account;
    if (onHold) {
      try {
        next = await onHold(request);
      } catch (e) {
        // Somebody may have been quicker: the wall and the bag show it at once.
        reload();
        throw e;
      }
    } else {
      await pause(800);
      const n = Math.max(3419, ...loans.map((l) => Number(l.id.slice(2)) || 0)) + 1;
      next = {
        member: account?.member ?? { name: request.joining!.name, email: request.joining!.email, tier: request.joining!.tier, number: "2291" },
        loans: [...request.things.map((thing, i): Loan => ({ id: `L-${n + i}`, thing, from: request.from, to: request.to, state: "reserved", renewed: 0 })), ...loans],
      };
    }
    const count = request.things.length;
    setNotice(`${count === 1 ? "It’s" : count === 2 ? "Both are" : `All ${count} are`} on hold for you. Come on ${dayText(request.from, lib.locale, { weekday: "long", day: "numeric", month: "long" })}, between ${opensAt(lib, request.from)} and ${closesAt(lib, request.from)}${request.joining ? ", with something that has your address on it" : ""}.${request.total ? ` You pay ${money(request.total)} at the counter.` : ""}`);
    setAccount(next);
    setBag([]);
    setBuy([]);
    setBack(null);
    setJobId(null);
    setTyped("");
    reload();
    go("card");
    focusSoon(() => cardTitle.current);
  };

  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);

  return (
    <div
      ref={root}
      data-palette="second-shed"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/ss min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,'American_Typewriter',Rockwell,'Courier_New',ui-serif,serif)]", theme === "dark" && "dark", className)}
    >
      <style>{lib.paint ? `${CSS}[data-palette="second-shed"]{--shadow:${lib.paint.light};--out-tape:${lib.paint.light}}:where(.dark) [data-palette="second-shed"]:not([data-theme="light"]),[data-palette="second-shed"][data-theme="dark"]{--shadow:${lib.paint.dark};--out-tape:${lib.paint.dark}}` : CSS}</style>
      <MotionStyle />

      <header className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-10 gap-y-2.5 py-5")}>
        <p className={cn(DISPLAY, "text-[25px] leading-none")}>{lib.name}</p>
        <OpenStatus hours={lib.hours} holidays={lib.holidays} timeZone={lib.timeZone} now={fixedNow} locale={lib.locale} className="order-3 w-full text-[14.5px]! @min-[60rem]/ss:order-none @min-[60rem]/ss:w-auto" />
        <nav aria-label="Page" className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[15.5px]">
          <a href="#rules" className={link}>
            How it works
          </a>
          <a href="#visit" className={link}>
            Find us
          </a>
          {account ? (
            <a href="#card" className={cn(link, "font-semibold")}>
              Card {account.member.number}
            </a>
          ) : (
            <button type="button" onClick={() => setSigning("card")} className={cn(link, "cursor-pointer font-semibold")}>
              My card
            </button>
          )}
        </nav>
      </header>

      <main>
        {account && now && (
          <div className="border-t border-border bg-(--bench)">
            <div className={cn(WRAP, "py-10 @min-[60rem]/ss:py-12")}>
              <Loans
                library={lib}
                member={account.member}
                loans={loans}
                shelf={shelf}
                ready={ready}
                now={now}
                money={money}
                title={cardTitle}
                notice={notice}
                onSave={async (next) => {
                  if (onLoan) await onLoan(next);
                  else await pause(600);
                  setNotice(null);
                  setLoan(next);
                }}
                onDrop={async (l) => (onDrop ? onDrop(l) : pause(600))}
                onDropped={(l) => {
                  setNotice(null);
                  setAccount((a) => a && { ...a, loans: a.loans.filter((x) => x.id !== l.id) });
                  focusSoon(() => cardTitle.current);
                }}
                onSignOut={() => {
                  away.current = account;
                  setAccount(null);
                  setNotice(null);
                  focusSoon(() => root.current?.querySelector<HTMLElement>("#wall-title"));
                }}
              />
            </div>
          </div>
        )}

        <section aria-labelledby="wall-title" className={cn("border-t border-border bg-(--wall)", PEGS)}>
          <div className={cn(WRAP, "pt-9 pb-10 @min-[60rem]/ss:pt-11 @min-[60rem]/ss:pb-12")}>
            <div className="grid items-end gap-x-16 gap-y-6 @min-[60rem]/ss:grid-cols-[minmax(0,1fr)_27rem]">
              <div className="w-fit bg-(--wall) pe-4">
                <h1 id="wall-title" tabIndex={-1} className={cn(DISPLAY, "max-w-[11ch] text-[42px] leading-[1.02] text-balance outline-none @min-[44rem]/ss:max-w-[17ch] @min-[44rem]/ss:text-[62px]")}>
                  {lib.headline}
                </h1>
                <p className="mt-4 max-w-[50ch] text-[17px] leading-relaxed">{lib.lead}</p>
              </div>
              <div className="bg-(--wall)">
                <FormField label="A thing, or what it’s for" hint={none ? undefined : searching && !job ? `${lit?.size === 1 ? "One thing" : `${lit?.size ?? 0} things`} for that, lit on the wall.` : lib.tryHint} error={none ? `Nothing here for “${typed.trim()}”. Write to ${lib.contact.email}: half of the wall started with a question.` : undefined}>
                  <Input
                    size="lg"
                    type="search"
                    value={typed}
                    onChange={(e) => {
                      setTyped(e.target.value);
                      setJobId(null);
                    }}
                    autoComplete="off"
                  />
                </FormField>
              </div>
            </div>

            <div className="mt-6 w-fit max-w-full bg-(--wall)">
              <p id="jobs-label" className="mb-2 text-[15px] font-semibold">
                I want to
              </p>
              <ChipGroup
                label="I want to"
                multiple={false}
                options={lib.jobs.map((j) => ({ value: j.id, label: j.name }))}
                value={job ? [job.id] : []}
                onValueChange={(v) => {
                  setJobId(v[0] ?? null);
                  setTyped("");
                }}
              />
            </div>

            <fieldset className="mt-6 w-fit max-w-full bg-(--wall)">
              <legend className="mb-2 text-[15px] font-semibold">and pick it up on</legend>
              <div className="flex flex-wrap items-stretch gap-2">
                {(quick.length ? quick : Array.from({ length: QUICK }, () => "")).map((d, i) =>
                  d ? (
                    <label key={d} className="relative grid min-w-[5.2rem] cursor-pointer place-content-center rounded-[min(4px,calc(var(--radius,1rem)*99))] border-2 border-foreground/25 bg-background px-3 py-1.5 text-center leading-tight hover:border-foreground/60 has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring pointer-coarse:py-2">
                      <input type="radio" name="su-ss-day" value={d} checked={d === day} onChange={() => setPicked(d)} className="absolute size-px opacity-0" />
                      <span className="text-[15px] font-semibold">{d === today ? "Today" : dayText(d, lib.locale, { weekday: "short" })}</span>
                      <span className="text-[14px] tabular-nums">{dayText(d, lib.locale, { day: "numeric", month: "short" })}</span>
                    </label>
                  ) : (
                    <span key={i} className="h-[3.1rem] w-[5.2rem] animate-pulse rounded-[4px] bg-muted" />
                  ),
                )}
                {days.length > QUICK && (
                  <Select size="lg" aria-label="A later day" placeholder="Later" value={quick.includes(day) ? "" : day} onChange={(e) => setPicked(e.target.value)} options={days.slice(QUICK).map((d) => ({ value: d, label: dayText(d, lib.locale) }))} className="w-36! self-center" />
                )}
              </div>
            </fieldset>

            {job && (
              <div role="status" className="mt-7 grid gap-x-14 gap-y-5 rounded-[min(6px,calc(var(--radius,1rem)*99))] bg-background p-5 shadow-[0_0_0_1px_var(--border)] @min-[44rem]/ss:p-6 @min-[60rem]/ss:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="min-w-0">
                  <h2 className={cn(DISPLAY, "text-[25px] leading-tight")}>To {job.name}</h2>
                  <ul className="mt-3">
                    {job.things.map((need) => {
                      const t = lib.things.find((x) => x.id === need.id);
                      if (!t) return null;
                      const free = ready && day ? latestReturn(shelf, t, day) : null;
                      const next = ready && day && !free ? nextFree(shelf, t, day) : null;
                      return (
                        <li key={need.id} className="flex items-baseline justify-between gap-5 border-t border-border py-2 text-[16px] leading-snug first:border-0">
                          <span className="min-w-0">
                            <span className="font-semibold">{t.name}</span>
                            {need.optional && " if you like"}
                            <span className="block text-[14.5px] text-muted-foreground">{need.why}</span>
                          </span>
                          <span className={cn("flex-none text-end text-[14.5px]", !free && ready && "font-medium text-destructive")}>{!ready ? "…" : free ? (bag.includes(t.id) ? "In your bag" : "On the hook") : next ? `Back ${dayText(next, lib.locale)}` : "Out"}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="flex min-w-0 flex-col items-start gap-4 border-border @min-[60rem]/ss:border-s @min-[60rem]/ss:ps-8">
                  <p className="text-[15.5px] leading-relaxed">{job.tip}</p>
                  {job.buy.length > 0 && <p className="text-[14.5px] leading-relaxed text-muted-foreground">You use up {job.buy.map((b) => `${b.name.toLowerCase()} (${money(b.price)})`).join(" and ")}. Tick that in the bag and it’s waiting at the counter.</p>}
                  <Button
                    size="lg"
                    onClick={() => {
                      if (missing.length) put(missing.map((t) => t.id));
                      go("bag");
                      focusSoon(() => bagTitle.current);
                    }}
                    className="mt-auto"
                  >
                    {missing.length > 1 ? `Put ${missing.length < job.things.filter((t) => !t.optional).length ? `the other ${missing.length}` : missing.length === 2 ? "both" : `all ${missing.length}`} in the bag` : missing.length ? `Put the ${missing[0]!.name.toLowerCase()} in the bag` : "Look in the bag"}
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-9">
              {read.status === "error" ? (
                <div role="alert" className="grid min-h-72 place-content-center justify-items-center gap-4 rounded-[min(6px,calc(var(--radius,1rem)*99))] bg-background p-8 text-center shadow-[0_0_0_1px_var(--border)]">
                  <p className="max-w-[44ch] text-[17px] leading-relaxed">We can’t see the wall from here, so we don’t know what’s in. Try again, or {lib.contact.phone ? `ring ${lib.contact.phone} while we’re open` : `write to ${lib.contact.email}`}.</p>
                  <Button
                    size="lg"
                    onClick={() => {
                      setRead({ status: "loading", bookings: [] });
                      reload();
                      focusSoon(() => root.current?.querySelector<HTMLElement>("#wall-title"));
                    }}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <Wall
                  library={lib}
                  shelf={shelf}
                  ready={ready && !!day}
                  day={day}
                  lit={lit}
                  bag={bag}
                  own={own}
                  onOpen={(t) => {
                    setShown(t);
                    setOpen(true);
                  }}
                />
              )}
            </div>

            {ready && day && (
              <p role="status" className="mt-8 w-fit bg-(--wall) text-[15px]">
                {homeCount} of {lib.things.length} are on the wall on {dayText(day, lib.locale, { weekday: "long", day: "numeric", month: "long" })}.{lit && ` The ${lit.size === 1 ? "one" : lit.size} you’re after ${lit.size === 1 ? "is" : "are"} lit.`}
              </p>
            )}

            {things.length > 0 && (
              <div className="sticky bottom-3 z-5 mx-auto mt-5 flex w-full max-w-[34rem] items-center gap-4 rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-foreground py-2.5 ps-4 pe-2.5 text-background shadow-[0_10px_28px_rgb(0_0_0/0.4)] [--ring:var(--background)]">
                <span aria-hidden="true" className="hidden items-center gap-1.5 @min-[30rem]/ss:flex">
                  {things.slice(0, 3).map((t) => (
                    <span key={t.id} className="h-8 w-10">
                      <ThingArt art={t.art} />
                    </span>
                  ))}
                </span>
                <p className="min-w-0 flex-1 text-[14.5px] leading-snug">
                  <span className="block truncate font-semibold">{things.length === 1 ? things[0]!.name : `${things.length} things in your bag`}</span>
                  {clash ? `${clash === things.length ? "Not" : `${clash} not`} here on ${dayText(day, lib.locale)}` : `${dayText(day, lib.locale)} to ${dayText(back && returns.includes(back) ? back : (returns.at(-1) ?? day), lib.locale)}`}
                </p>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => {
                    go("bag");
                    focusSoon(() => bagTitle.current);
                  }}
                >
                  Open the bag
                </Button>
              </div>
            )}
          </div>
        </section>

        <div className={cn(WRAP, "py-14 @min-[60rem]/ss:py-16")}>
          {now && day ? (
            <Bag
              library={lib}
              shelf={shelf}
              held={held}
              loans={loans}
              now={now}
              things={ready ? things : []}
              days={days}
              day={day}
              lapsed={picked && picked !== day ? picked : null}
              back={back}
              job={job}
              buy={buy}
              member={account?.member ?? null}
              joining={joining}
              money={money}
              title={bagTitle}
              onDay={setPicked}
              onBack={setBack}
              onBuy={setBuy}
              onJoining={setJoining}
              onRemove={(id) => {
                setBag((b) => b.filter((x) => x !== id));
                focusSoon(() => bagTitle.current);
              }}
              onSignIn={() => setSigning("bag")}
              onHold={hold}
            />
          ) : (
            <div className="h-28" />
          )}
        </div>

        <section id="rules" aria-labelledby="rules-title" className="scroll-mt-2 border-t border-border bg-(--bench)">
          <div className={cn(WRAP, "py-14 @min-[60rem]/ss:py-18")}>
            <h2 id="rules-title" className={H2}>
              How it works
            </h2>
            <dl className="mt-8 grid gap-x-14 gap-y-7 text-[16px] leading-relaxed @min-[44rem]/ss:grid-cols-2 @min-[72rem]/ss:grid-cols-3">
              {lib.rules.map((r) => (
                <div key={r.q} className="min-w-0">
                  <dt className={cn(DISPLAY, "text-[19px]")}>{r.q}</dt>
                  <dd className="mt-1">{r.a}</dd>
                </div>
              ))}
            </dl>
            <h3 className={cn(DISPLAY, "mt-12 text-[25px]")}>A card for a year</h3>
            <ul className="mt-3 border-t-2 border-foreground">
              {lib.tiers.map((t) => (
                <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-8 gap-y-0.5 border-b border-border py-3 text-[16px] @min-[44rem]/ss:grid-cols-[16rem_minmax(0,1fr)_auto]">
                  <span className="font-semibold">{t.name}</span>
                  <span className="order-3 col-span-2 text-muted-foreground @min-[44rem]/ss:order-none @min-[44rem]/ss:col-span-1">
                    {t.atOnce} things at once. {t.note}
                  </span>
                  <span className="font-semibold tabular-nums">{money(t.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="visit" aria-labelledby="visit-title" className={cn(WRAP, "scroll-mt-2 py-14 @min-[60rem]/ss:py-18")}>
          <h2 id="visit-title" className={H2}>
            Find us
          </h2>
          <div className="mt-7 grid gap-x-16 gap-y-10 @min-[60rem]/ss:grid-cols-2">
            <div className="max-w-[52ch] text-[17px] leading-relaxed">
              <p className="font-semibold">{lib.address}</p>
              <p className="mt-1">{lib.ways}</p>
              <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                {lib.contact.phone && (
                  <a href={lib.contact.phoneHref} className={cn(link, "font-semibold")}>
                    {lib.contact.phone}
                  </a>
                )}
                <a href={`mailto:${lib.contact.email}`} className={cn(link, "wrap-anywhere")}>
                  {lib.contact.email}
                </a>
              </p>
            </div>
            <OpeningHours hours={lib.hours} holidays={lib.holidays} timeZone={lib.timeZone} now={fixedNow} locale={lib.locale} className="text-[15px]!" />
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className={cn(WRAP, "py-8 text-[15px]")}>
          <span className={cn(DISPLAY, "me-3 text-[19px]")}>{lib.name}</span>
          {lib.what}
        </div>
      </footer>

      <ThingDialog
        library={lib}
        shelf={shelf}
        ready={ready && !!day}
        thing={shown}
        open={open}
        days={days}
        day={day}
        bag={bag}
        onDay={setPicked}
        onBag={(t, on) => {
          if (on) put([t.id]);
          else setBag((b) => b.filter((x) => x !== t.id));
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
      <SignIn
        library={lib}
        open={!!signing}
        onClose={() => setSigning(null)}
        onSubmit={async (number, email) => {
          let next: Account;
          if (onSignIn) next = await onSignIn(number, email);
          else {
            await pause(600);
            const demo = away.current?.member.number === number ? away.current : now && demoAccount(openDays(lib, addDays(now.day, -60), addDays(now.day, -1)), pickDays(lib, now));
            if (!demo || number !== demo.member.number || email.toLowerCase() !== demo.member.email.toLowerCase()) throw new Error("That number and that address don’t belong together. The number is on the front of the card.");
            next = { ...demo, loans: demo.loans.filter((l) => lib.things.some((t) => t.id === l.thing)) };
          }
          setAccount(next);
          setSigning(null);
          // The button that opened this is gone with the card on the page: back to the bag, or on to the card.
          const inBag = signing === "bag";
          go(inBag ? "bag" : "card");
          focusSoon(() => (inBag ? bagTitle : cardTitle).current);
        }}
      />
    </div>
  );
}

function SignIn({ library: lib, open, onClose, onSubmit }: { library: Library; open: boolean; onClose: () => void; onSubmit: (number: string, email: string) => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (!number.trim()) return form.current?.querySelector<HTMLElement>('[name="card"]')?.focus();
    if (!email.trim()) return form.current?.querySelector<HTMLElement>('input[inputmode="email"]')?.focus();
    setBusy(true);
    try {
      await onSubmit(number.trim(), email.trim());
      setTried(false);
      setNumber("");
      setEmail("");
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "The shed didn’t answer. Try again in a moment.");
    }
    setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()} sheet title="Your card" description="See what you have, how long you can keep it, and what’s on hold.">
      <form ref={form} noValidate onSubmit={submit} className="grid gap-3 pb-3">
        <FormField label="Number on the card" error={tried && !number.trim() ? "Four digits, on the front." : undefined}>
          <Input size="lg" name="card" inputMode="numeric" autoComplete="off" aria-required value={number} onChange={(e) => setNumber(e.target.value)} />
        </FormField>
        <EmailInput size="lg" label="Email" autoComplete="email" aria-required value={email} onValueChange={setEmail} error={tried && !email.trim() ? "The one you gave us at the counter." : undefined} />
        {refusal && (
          <p role="alert" className="text-[15px] leading-relaxed font-medium text-destructive">
            {refusal}
          </p>
        )}
        {lib.signInHint && <p className="text-[14px] leading-relaxed text-muted-foreground">{lib.signInHint}</p>}
        <Button type="submit" size="lg" loading={busy} className="mt-1">
          Open it
        </Button>
      </form>
    </Dialog>
  );
}
