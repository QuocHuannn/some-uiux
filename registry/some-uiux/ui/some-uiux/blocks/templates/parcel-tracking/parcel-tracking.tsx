"use client";
/** @registry name="template-parcel-tracking" type="block" title="Parcel Tracking" description="A regional courier's tracking page drawn as one cutaway of the whole company, where the white box is yours." */

/**
 * ParcelTrackingTemplate: the courier cut open from customs to your doorstep. The page stops at the room that has your
 * parcel, every other box in the van is a door before or after yours, each bay of the depot's shelf is a day, and a
 * choice shows as a dashed box where the parcel would go before it is sent.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { Button } from "@/components/ui/some-uiux/button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { Actions, CustomsBill, DISPLAY, DoorCode, H2 } from "./parcel-actions";
import { COURIER, DEMO_NOW, clockFrom, createDemoCourier, type Courier, type CourierApi, type Instruction, type Parcel } from "./parcel-tracking-data";
import { addDays, clockIn, clockText, dayText, dayWord, deliveryDays, locked, openFrom, readNumber, readyAt, redact, showNumber, stopsAhead, customsSum, vanWindow, type Clock, type NumberProblem } from "./parcel-tracking-utils";
import { SectionDrawing } from "./section-drawing";
import { useFocusAfter } from "./use-focus-after";

export { COURIER, DEMO_NOW, demoNumbers, demoParcels } from "./parcel-tracking-data";

export interface ParcelTrackingTemplateProps {
  /** The company, its rules and its collection points. Default: a made-up courier in Donegal. */
  courier?: Courier;
  /** Your system. Default: a demo depot in the browser that knows six numbers. */
  api?: CourierApi;
  /** Opens on a parcel that is already known, as from a link in a text message. */
  defaultParcel?: Parcel;
  /** Or looks this number up as the page opens. */
  defaultNumber?: string;
  /** The link proves who is reading: nobody is asked for the code on the label. */
  defaultTrusted?: boolean;
  /** Where the clock starts. Default the demo's Tuesday; with your own `api`, the visitor's clock, read after mount. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Sea mist, whitewash, brown card and a van the colour of raspberries. At night the hold and the windows are lit. */
const LIGHT: PaletteVars = {
  "--background": "#ffffff",
  "--foreground": "#1d1a24",
  "--card": "#ffffff",
  "--card-foreground": "#1d1a24",
  "--popover": "#ffffff",
  "--popover-foreground": "#1d1a24",
  "--muted": "#edf1f0",
  "--muted-foreground": "#55606a",
  "--border": "rgb(29 26 36 / 0.16)",
  "--input": "rgb(29 26 36 / 0.3)",
  "--secondary": "#edf1f0",
  "--secondary-foreground": "#1d1a24",
  "--accent": "#edf1f0",
  "--accent-foreground": "#1d1a24",
  "--primary": "#b3124a",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a8231b",
  "--ring": "#b3124a",
  "--alarm": "#a8231b",
  "--color-red-600": "#a8231b",
  "--sky": "#d3e2e2",
  "--sky-muted": "#3e4f54",
  "--rock": "#a9bcc0",
  "--scree": "#e4ebea",
  "--hill-far": "#9db7ae",
  "--hill": "#7f9f86",
  "--fleece": "#f7f5ef",
  "--sheep-face": "#2b2a2f",
  "--road": "#34363d",
  "--road-ink": "#ffffff",
  "--kerb": "#d9dcd8",
  "--steel": "#c5d0d2",
  "--steel-edge": "#8b9ba0",
  "--inside": "#f4f2ec",
  "--shelf": "#59656d",
  "--shelf-ink": "#ffffff",
  "--wire": "#8b9ba0",
  "--kraft-1": "#c99a62",
  "--kraft-2": "#b7844c",
  "--kraft-3": "#dab37e",
  "--kraft-4": "#a5744a",
  "--tape": "#8a5f36",
  "--paper": "#f7efe2",
  "--van": "#c81a56",
  "--van-ink": "#ffffff",
  "--van-line": "#a80f43",
  "--hold": "#2c1420",
  "--hold-shelf": "#6b3a50",
  "--glass": "#5d7f8c",
  "--driver": "#e6b595",
  "--driver-hair": "#4a2a1c",
  "--driver-coat": "#f2c230",
  "--lamp": "#ffe08a",
  "--tyre": "#1d1a24",
  "--hub": "#c9cfd2",
  "--shop": "#2d5c74",
  "--shop-ink": "#ffffff",
  "--awning": "#c81a56",
  "--counter": "#8c6a48",
  "--brass": "#e0b552",
  "--slate": "#59656d",
  "--wall": "#fbfaf6",
  "--wall-shade": "#d6d8d4",
  "--wall-ink": "#1d1a24",
  "--door-2": "#2f7a5c",
  "--ghost": "rgb(255 255 255 / 0.72)",
  "--box-edge": "#8f7a84",
  "--box-tape": "#c81a56",
  "--tag": "#1d1a24",
  "--tag-ink": "#ffffff",
};
const DARK: PaletteVars = {
  "--background": "#14161c",
  "--foreground": "#eeedf0",
  "--card": "#1c1f27",
  "--card-foreground": "#eeedf0",
  "--popover": "#22252e",
  "--popover-foreground": "#eeedf0",
  "--muted": "#262a34",
  "--muted-foreground": "#a6adb9",
  "--border": "rgb(238 237 240 / 0.17)",
  "--input": "rgb(238 237 240 / 0.3)",
  "--secondary": "#262a34",
  "--secondary-foreground": "#eeedf0",
  "--accent": "#262a34",
  "--accent-foreground": "#eeedf0",
  "--primary": "#ff8fb3",
  "--primary-foreground": "#2c0514",
  "--destructive": "#ff9d8f",
  "--ring": "#ff8fb3",
  "--alarm": "#ff9d8f",
  "--sky": "#0b1220",
  "--sky-muted": "#a9b8c9",
  "--rock": "#1c2838",
  "--scree": "#33445a",
  "--hill-far": "#142131",
  "--hill": "#0f1a24",
  "--fleece": "#7c8898",
  "--sheep-face": "#05080d",
  "--road": "#05070c",
  "--road-ink": "#e6ebf2",
  "--kerb": "#3a4352",
  "--steel": "#263241",
  "--steel-edge": "#45566b",
  "--inside": "#5a472f",
  "--shelf": "#241c14",
  "--shelf-ink": "#ffe3a8",
  "--wire": "#a08a62",
  "--kraft-1": "#c18f55",
  "--kraft-2": "#a97540",
  "--kraft-3": "#d3a86e",
  "--kraft-4": "#94643c",
  "--tape": "#6f4a28",
  "--paper": "#efe0c6",
  "--van": "#b9174e",
  "--van-ink": "#ffffff",
  "--van-line": "#ff7fa8",
  "--hold": "#4d3523",
  "--hold-shelf": "#26180f",
  "--glass": "#ffcf73",
  "--driver": "#a9724f",
  "--driver-hair": "#2b1a12",
  "--driver-coat": "#33302c",
  "--lamp": "#fff1b8",
  "--tyre": "#000000",
  "--hub": "#6d7785",
  "--shop": "#1d3b4d",
  "--shop-ink": "#fff3d6",
  "--awning": "#97123f",
  "--counter": "#3c2a1b",
  "--brass": "#e0b552",
  "--slate": "#1b232e",
  "--wall": "#3c4757",
  "--wall-shade": "#2b3442",
  "--wall-ink": "#ffe3a8",
  "--door-2": "#2a6a51",
  "--ghost": "rgb(20 22 28 / 0.6)",
  "--box-edge": "#ffffff",
  "--box-tape": "#c81a56",
  "--tag": "#ffffff",
  "--tag-ink": "#1d1a24",
};
const CSS = `@keyframes su-vans-turn{to{transform:rotate(360deg)}}
@keyframes su-vans-road{to{stroke-dashoffset:64}}
@keyframes su-vans-bob{0%,100%{transform:none}50%{transform:translateY(1px)}}
.su-vans-pane::-webkit-scrollbar{display:none}
.su-vans-wheel{animation:su-vans-turn 2.600s linear infinite}
.su-vans-road{animation:su-vans-road 1.900s linear infinite}
.su-vans-bob{animation:su-vans-bob 900ms ease-in-out infinite}
.su-vans-pane[data-still] :is(.su-vans-wheel,.su-vans-road,.su-vans-bob){animation-play-state:paused}
.su-vans-load{transition:opacity 500ms}
.su-vans-move{transition:transform 900ms cubic-bezier(.35,0,.2,1)}
@media (prefers-reduced-motion:reduce){.su-vans-wheel,.su-vans-road,.su-vans-bob{animation:none}.su-vans-load,.su-vans-move{transition:none}}`;

const WRAP = "mx-auto max-w-[78rem] px-5 @min-[44rem]/vans:px-10";

/** The time on the page: the demo's from the first render, a visitor's after mount. */
function useNow(read: () => number, first: number | null): number | null {
  const [now, setNow] = useState(first);
  useEffect(() => {
    const tick = () => setNow(read());
    const soon = requestAnimationFrame(tick);
    const every = setInterval(tick, 20000);
    return () => {
      cancelAnimationFrame(soon);
      clearInterval(every);
    };
  }, [read]);
  return now;
}

const PROBLEMS: Record<Exclude<NumberProblem, "typo">, (digits: number, c: Courier) => string> = {
  empty: () => "Put in the number from your text or your card",
  letters: (_, c) => `Our numbers are ${c.prefix} and nine digits. A number with other letters in it belongs to another courier`,
  short: (n, c) => `That’s ${n} of nine digits after the ${c.prefix}`,
  long: (n) => `That’s ${n} digits, and there should be nine`,
};

/** What the page says about a parcel: one short sentence that is the answer, and what follows from it. */
function tell(p: Parcel, now: Clock, c: Courier, money: (n: number) => string): { title: string; text: string } {
  const word = (d: string) => dayWord(d, now.day, c.locale);
  const on = (d: string) => (word(d).includes(" ") ? `on ${dayText(d, c.locale, { weekday: "long" })}` : word(d));
  const point = c.points.find((x) => x.id === (p.collect?.point ?? (p.plan.kind === "point" ? p.plan.point : "")));
  const when = (iso: string) => {
    const t = clockIn(c.timeZone, new Date(iso));
    return `${word(t.day)} at ${clockText(t.minute)}`;
  };
  if (p.search) return { title: `${c.search.name} is looking for it.`, text: `Your reference is ${p.search.ref}. You’ll hear from us by ${dayText(p.search.answerBy, c.locale)}, whatever we find. If it turns up first, ring ${c.phone.label} and we’ll stop.` };
  if (p.customs) {
    const total = money(customsSum(p.customs.goods, p.customs.postage, c).total);
    return { title: `Customs has it. ${total} sets it free.`, text: `${p.from} sent it from ${p.customs.from}, so there’s tax to pay before it can come any further. Pay today and it can be with you ${word(p.day)}.` };
  }
  if (p.handed) {
    const mine = p.place === "door";
    return { title: mine ? "It’s at your door." : `${p.plan.kind === "neighbour" ? p.plan.name : "Your neighbour"} has it.`, text: `Left ${when(p.handed.at)}${mine ? "" : ` with ${p.handed.to}`}. ${p.handed.note}` };
  }
  if (p.collect && point) {
    const open = openFrom(point, now);
    const hours = !open ? "" : open.day === now.day && open.minute === now.minute ? `Open now, until ${clockText(open.until)}.` : `Open ${on(open.day)} from ${clockText(open.minute)}.`;
    return { title: `It’s waiting at ${point.name}.`, text: `${p.collect.code ? `Show the code ${p.collect.code}.` : "You need a code at the counter, and you get it below."} ${hours} It keeps until ${dayText(p.collect.until, c.locale)}, then goes back.` };
  }
  if (p.van && p.place === "van") {
    const n = stopsAhead(p);
    const w = vanWindow(p, now, c.van.perStop);
    const between = w ? `between ${clockText(w[0])} and ${clockText(w[1])}` : "today";
    const doors = n === 0 ? "You’re next." : n === 1 ? "One door before yours." : `${n} doors before yours.`;
    if (p.plan.kind === "day") return { title: `It stays on the van, and comes ${on(p.plan.day)}.`, text: `${p.van.driver} drives past you today and puts it back on the shelf tonight.` };
    if (p.plan.kind === "neighbour") return { title: `${p.plan.name} takes it ${w ? `around ${clockText(w[0])}` : "today"}.`, text: `${p.van.driver} goes to ${p.plan.line} instead of yours, ${between}. We’ll text you when it’s handed over.` };
    if (p.plan.kind === "point" && point) {
      const ready = readyAt(p, point, now, c);
      return { title: point.depot ? "It goes back to the depot for you." : `It’s on its way to ${point.name}.`, text: ready ? `You can collect it from ${clockText(ready.minute)} ${word(ready.day)}, until ${clockText(ready.until)}. The code comes by text.` : "The code comes by text when it’s there." };
    }
    return { title: doors, text: `Van ${p.van.no} has it, with ${p.van.driver} driving, and should be with you ${between}.` };
  }
  const missed = p.missed && p.plan.kind === "door" ? p.missed : null;
  if (missed) return { title: `We missed you ${when(missed.at)}.`, text: `${missed.note} It’s back on the shelf and comes again ${on(p.day)}, unless you’d like something else.` };
  if (p.plan.kind === "neighbour") return { title: `It goes to ${p.plan.name} ${on(p.day)}.`, text: `Until then it’s on the shelf at the depot. The driver asks for ${p.plan.name} at ${p.plan.line}.` };
  if (p.plan.kind === "point" && point) {
    const ready = readyAt(p, point, now, c);
    const from = ready && `You can collect it from ${clockText(ready.minute)}${point.depot ? ` ${word(ready.day)}` : ""}, until ${clockText(ready.until)}.`;
    if (point.depot) return { title: "It stays on the shelf for you.", text: `${from ?? "Ring us before you set off."} We’re at ${point.line}. The code comes by text.` };
    return { title: `It goes to ${point.name} ${on(ready?.day ?? p.day)}.`, text: from ? `${from} The code comes by text.` : "The code comes by text when it’s there." };
  }
  return { title: `It’s on the shelf for ${on(p.day).replace(/^on /, "")}.`, text: `The vans leave at ${c.delivery.hours[0]} ${word(p.day).includes(" ") ? `on ${word(p.day)}` : word(p.day)}. From then on you’ll see here how many doors come before yours.` };
}

export function ParcelTrackingTemplate({ courier: c = COURIER, api, defaultParcel, defaultNumber, defaultTrusted = false, now: fixed, theme = "auto", className }: ParcelTrackingTemplateProps) {
  const palette = `vans${useId().replace(/[^\w-]/g, "")}`;
  const start = fixed?.getTime() ?? (api ? null : Date.parse(DEMO_NOW));
  const [read] = useState(() => (start === null ? () => Date.now() : clockFrom(start)));
  const [demo] = useState(() => (api ? null : createDemoCourier(c, clockFrom(start ?? Date.parse(DEMO_NOW)))));
  const desk = api ?? demo;
  const t = useNow(read, start);
  const now = useMemo(() => (t === null ? null : clockIn(c.timeZone, t)), [t, c.timeZone]);
  const money = useMemo(() => {
    const full = new Intl.NumberFormat(c.locale, { style: "currency", currency: c.currency, currencyDisplay: "narrowSymbol" });
    const unit = 10 ** (full.resolvedOptions().maximumFractionDigits ?? 2);
    return (minor: number) => full.format(minor / unit);
  }, [c.locale, c.currency]);

  const [parcel, setParcel] = useState<Parcel | null>(defaultParcel ?? null);
  const [trusted, setTrusted] = useState(defaultTrusted);
  const [preview, setPreview] = useState<Instruction | null>(null);
  const [text, setText] = useState(defaultNumber ? showNumber(defaultNumber) : "");
  const [asking, setAsking] = useState(!!defaultNumber && !defaultParcel);
  const [error, setError] = useState<string | null>(null);
  const [unseen, setUnseen] = useState<string | null>(null);
  const [news, setNews] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const focusAfter = useFocusAfter();
  /** Only the latest question may answer. */
  const turn = useRef(0);

  const look = useCallback(
    async (number: string) => {
      if (!desk) return;
      const mine = ++turn.current;
      setAsking(true);
      setError(null);
      setUnseen(null);
      try {
        const found = await desk.find(number);
        if (mine !== turn.current) return;
        if (found) {
          setParcel(found);
          setPreview(null);
          focusAfter(() => title.current);
        } else {
          setUnseen(number);
          focusAfter(() => field.current);
        }
      } catch {
        if (mine !== turn.current) return;
        setError("We couldn’t reach the depot. Your number is still here, so just try again");
        focusAfter(() => field.current);
      }
      setAsking(false);
    },
    [desk, focusAfter],
  );
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !defaultNumber || defaultParcel) return;
    opened.current = true;
    const soon = requestAnimationFrame(() => void look(defaultNumber));
    return () => {
      cancelAnimationFrame(soon);
      opened.current = false;
    };
  }, [defaultNumber, defaultParcel, look]);

  /* While it is on the van, the count of doors is read again every half minute. */
  const riding = parcel?.place === "van" ? parcel.number : null;
  useEffect(() => {
    if (!riding || !desk) return;
    const every = setInterval(() => {
      if (document.hidden) return;
      const mine = turn.current;
      desk.find(riding).then(
        (p) => p && mine === turn.current && setParcel(p),
        () => undefined,
      );
    }, 30000);
    return () => clearInterval(every);
  }, [riding, desk]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (asking) return;
    const got = readNumber(text, c.prefix);
    setUnseen(null);
    if ("problem" in got) {
      setError(got.problem === "typo" ? "One digit is off. The last one checks the others, and these don’t add up" : PROBLEMS[got.problem](got.digits, c));
      field.current?.focus();
      return;
    }
    setText(showNumber(got.number));
    void look(got.number);
  };
  const again = () => {
    turn.current++;
    setParcel(null);
    setTrusted(false);
    setPreview(null);
    setNews("");
    setText("");
    setError(null);
    focusAfter(() => field.current);
  };
  const passed = (next: Parcel, words: string) => {
    turn.current++;
    setParcel(next);
    setPreview(null);
    setNews(words);
    title.current?.scrollIntoView({ block: "center", behavior: "auto" });
    focusAfter(() => title.current);
  };

  const today = now?.day ?? null;
  const days = useMemo(() => (today ? deliveryDays(today, addDays(today, 14), c, 5) : []), [today, c]);
  /** Without the code on the label the page keeps the address and the neighbour to itself. */
  const open = useMemo(() => (parcel && !trusted ? redact(parcel) : parcel), [parcel, trusted]);
  const says = open && now ? tell(open, now, c, money) : null;
  /** What is being looked at stops counting once the van is too close to change it. */
  const looked = parcel && locked(parcel, c) ? null : preview;
  const link = cn("rounded-sm underline underline-offset-4", focusRing);
  const heading = cn(DISPLAY, "max-w-[17ch] text-[36px] leading-[1.05] tracking-[-0.035em] text-balance outline-none [overflow-wrap:anywhere] @min-[44rem]/vans:text-[52px] @min-[70rem]/vans:text-[60px]");
  const groups = useMemo(() => {
    const out: { day: string; items: { at: string; time: string; text: string }[] }[] = [];
    for (const e of open?.events ?? []) {
      const w = clockIn(c.timeZone, new Date(e.at));
      const last = out.at(-1);
      const item = { at: e.at, time: clockText(w.minute), text: e.text };
      if (last?.day === w.day) last.items.push(item);
      else out.push({ day: w.day, items: [item] });
    }
    return out;
  }, [open, c.timeZone]);

  return (
    <div
      data-palette={palette}
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/vans min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,'Trebuchet_MS','Lucida_Grande','Fira_Sans',sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{paletteCss(palette, { ...LIGHT, ...c.livery?.light }, { ...DARK, ...c.livery?.dark }) + CSS}</style>
      <MotionStyle />
      <div className="bg-(--sky)">
        <header className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4")}>
          <p className={cn(DISPLAY, "flex min-w-0 items-center gap-2.5 text-[20px] leading-none")}>
            <svg viewBox="0 0 34 22" aria-hidden="true" className="h-[22px] w-[34px] flex-none">
              <path d="M2 2h20v15H2ZM22 6h5l5 6v5H22Z" fill="var(--van)" />
              <circle cx="9" cy="18" r="3.500" fill="var(--foreground)" />
              <circle cx="25" cy="18" r="3.500" fill="var(--foreground)" />
            </svg>
            {c.name}
          </p>
          <div className="flex items-center gap-5 text-[15px]">
            {parcel ? (
              <button type="button" onClick={again} className={cn(link, "cursor-pointer py-1 font-medium")}>
                Another number
              </button>
            ) : (
              <a href={c.phone.href} className={cn(link, "py-1 font-medium")}>
                {c.phone.label}
              </a>
            )}
          </div>
        </header>

        <div className={cn(WRAP, "grid gap-x-16 gap-y-5 pt-6 pb-7 @min-[64rem]/vans:grid-cols-[minmax(0,1fr)_25rem] @min-[64rem]/vans:items-end @min-[64rem]/vans:pt-10")}>
          {parcel && says ? (
            <>
              <div className="min-w-0">
                <p className="mb-3 text-[15px] font-medium text-(--sky-muted)">
                  <span className="tabular-nums">{showNumber(parcel.number)}</span> from {parcel.from}
                </p>
                <h1 ref={title} tabIndex={-1} className={heading}>
                  {says.title}
                </h1>
              </div>
              <div className="min-w-0">
                <p className="max-w-[44ch] text-[17px] leading-relaxed [overflow-wrap:anywhere]">{says.text}</p>
              </div>
            </>
          ) : (
            <>
              <h1 ref={title} tabIndex={-1} className={heading}>
                {c.headline}
              </h1>
              <form noValidate onSubmit={submit} className="min-w-0">
                <p className="mb-5 max-w-[46ch] text-[16px] leading-relaxed">{c.lead}</p>
                <FormField label="Tracking number" error={error ?? undefined}>
                  <Input
                    ref={field}
                    size="lg"
                    name="number"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder={`${c.prefix} 0000 0000 0`}
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      setError(null);
                    }}
                    onPaste={(e) => {
                      // A whole text message can be pasted: the number is picked out of it.
                      const found = e.clipboardData.getData("text").match(new RegExp(`${c.prefix}[\\s.-]*(?:\\d[\\s.-]*){9}`, "i"))?.[0];
                      const got = found ? readNumber(found, c.prefix) : null;
                      if (!got || "problem" in got) return;
                      e.preventDefault();
                      setText(showNumber(got.number));
                      setError(null);
                    }}
                    className="tabular-nums"
                  />
                </FormField>
                <Button type="submit" size="lg" loading={asking} className="mt-3 w-full @min-[34rem]/vans:w-auto">
                  {asking ? "Looking on the shelves" : "Find my box"}
                </Button>
                {unseen && (
                  <div role="alert" className="mt-5 max-w-[46ch] border-t-2 border-foreground pt-3 text-[15px] leading-relaxed">
                    <p className="font-semibold">{showNumber(unseen)} is one of our numbers, but we’ve never had it in our hands.</p>
                    <p className="mt-1">Shops print the label before we collect. If they say it’s sent, look again when the vans are back, after {c.delivery.hours[1]}. Two days on and still nothing? Ask the shop: it’s most likely still with them.</p>
                  </div>
                )}
                {c.demo?.numbers && !asking && (
                  <div className="mt-5 text-[14.500px]">
                    <p className="text-(--sky-muted)">This is a demo. Try one of these:</p>
                    <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      {c.demo.numbers.map(({ label, number }) => (
                        <li key={number}>
                          <button
                            type="button"
                            onClick={() => {
                              setText(showNumber(number));
                              void look(number);
                            }}
                            className={cn(link, "cursor-pointer py-1")}
                          >
                            {label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </form>
            </>
          )}
        </div>
        <p role="status" className="sr-only">
          {asking ? "Looking for your parcel" : news}
        </p>
      </div>

      <main>
        <div>
        {/* On a phone the drawing stays in view while a choice is open, so every press is seen to do something. */}
        <SectionDrawing courier={c} parcel={open} preview={looked} days={days} label={says ? `${says.title} ${says.text}` : "The company cut open: customs, the depot, a van, a shop and two houses, full of brown boxes."} className={cn("z-20 h-[250px] @min-[64rem]/vans:h-[clamp(280px,29cqw,410px)]", looked && "@max-[64rem]/vans:[@media(min-height:38rem)]:sticky @max-[64rem]/vans:top-0")} />
        {parcel && now && (
          <div className={cn(WRAP, "grid gap-x-16 gap-y-14 py-12 @min-[44rem]/vans:py-16 @min-[64rem]/vans:grid-cols-[minmax(0,1fr)_25rem]")}>
            <section aria-labelledby={`${palette}-do`} className="min-w-0">
              <h2 id={`${palette}-do`} className={H2}>
                {parcel.search ? "While we’re looking" : parcel.customs ? "What there is to pay" : parcel.handed ? "Is something wrong?" : parcel.collect ? "What you need" : parcel.plan.kind === "door" ? "Not going to be in?" : "Changed your mind?"}
              </h2>
              {parcel.customs ? (
                <CustomsBill courier={c} parcel={parcel} money={money} onPay={async (total, card) => {
                    if (desk) passed(await desk.release(parcel, total, card), "Paid. Your parcel is out of customs.");
                  }} />
              ) : !trusted ? (
                <DoorCode
                  courier={c}
                  why={
                    parcel.collect
                      ? { text: "To see the code for the counter, show us you have the label.", go: "Show me the code" }
                      : parcel.handed
                        ? { text: "To see who took it, or to say it isn’t there, show us you have the label.", go: "Show me" }
                        : undefined
                  }
                  hint={c.demo?.code ? `In this demo it’s ${c.demo.code}.` : undefined}
                  onVerify={async (code) => {
                    const ok = desk ? await desk.verify(parcel, code) : false;
                    if (ok && desk) {
                      // What `find` kept back without the code can come with it now.
                      const mine = ++turn.current;
                      const full = await desk.find(parcel.number);
                      if (mine !== turn.current) return true;
                      if (full) setParcel(full);
                      setTrusted(true);
                      setNews("Unlocked.");
                      focusAfter(() => document.getElementById(`${palette}-choices`));
                    }
                    return ok;
                  }}
                />
              ) : (
                <div id={`${palette}-choices`} tabIndex={-1} className="mt-5 outline-none @max-[64rem]/vans:[&_:is(a,button,input,textarea,label)]:scroll-mt-[17rem]">
                  {parcel.collect && <CollectNote courier={c} parcel={parcel} />}
                  <Actions
                    key={parcel.number}
                    courier={c}
                    parcel={parcel}
                    now={now}
                    onPreview={setPreview}
                    onChange={async (plan) => {
                      if (desk) passed(await desk.change(parcel, plan), "Passed on to the depot.");
                    }}
                    onReport={async (r) => {
                      if (desk) passed(await desk.report(parcel, r), "We’ve got your report.");
                    }}
                  />
                </div>
              )}
            </section>
            <section aria-labelledby={`${palette}-far`} className="min-w-0">
              <h2 id={`${palette}-far`} className={H2}>
                How it got here
              </h2>
              <ol className="mt-5">
                {groups.map((g) => (
                  <li key={g.day} className="border-t border-border py-3">
                    <h3 className="text-[15px] font-semibold first-letter:uppercase">{dayWord(g.day, now.day, c.locale)}</h3>
                    <ol className="mt-1">
                      {g.items.map((e) => (
                        <li key={e.at + e.text} className="grid grid-cols-[3.500rem_minmax(0,1fr)] py-1 text-[15px] leading-snug">
                          <time dateTime={e.at} className="text-muted-foreground tabular-nums">
                            {e.time}
                          </time>
                          <span className="min-w-0 [overflow-wrap:anywhere]">{e.text}</span>
                        </li>
                      ))}
                    </ol>
                  </li>
                ))}
              </ol>
              <p className="border-t border-border pt-3 text-[15px] leading-relaxed text-muted-foreground">
                {trusted ? `For ${parcel.to.name}, ${parcel.to.line}, ${parcel.to.town}.` : `For an address in ${parcel.to.town}.`} {parcel.size[0]?.toUpperCase()}
                {parcel.size.slice(1)} parcel{parcel.signature ? ", to be signed for" : ""}.{!parcel.handed && !parcel.search && (parcel.collect || parcel.plan.kind !== "point") && ` Goes back to the sender after ${dayText(parcel.collect?.until ?? parcel.until, c.locale, { day: "numeric", month: "long" })}.`}
              </p>
            </section>
          </div>
        )}
        </div>

        <section aria-labelledby={`${palette}-ask`} className={cn(parcel && "border-t border-border")}>
          <div className={cn(WRAP, "grid gap-x-16 gap-y-8 py-12 @min-[44rem]/vans:py-16 @min-[64rem]/vans:grid-cols-[minmax(0,1fr)_25rem]")}>
            <div className="min-w-0">
              <h2 id={`${palette}-ask`} className={H2}>
                What people ask {c.search.name}
              </h2>
              <Accordion className="mt-5">
                {c.answers.map((a, i) => (
                  <AccordionItem key={a.q} value={`a${i}`}>
                    <AccordionTrigger>{a.q}</AccordionTrigger>
                    <AccordionContent>{a.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
            <div className="text-[16px] leading-relaxed">
              <h2 className={H2}>Ring us</h2>
              <p className="mt-5">
                <a href={c.phone.href} className={cn(link, DISPLAY, "text-[28px] no-underline hover:underline")}>
                  {c.phone.label}
                </a>
              </p>
              <p className="mt-2">{c.phone.hours}. {c.phone.note}</p>
              <p className="mt-4 text-muted-foreground">
                The vans are out {c.delivery.hours.join(" to ")}.{" "}
                {c.delivery.closed
                  .filter((x) => !today || x.day >= today)
                  .map((x) => `None on ${dayText(x.day, c.locale)}, ${x.why}.`)
                  .join(" ")}
              </p>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-border">
        <p className={cn(WRAP, "py-8 text-[14.500px] text-muted-foreground")}>
          <span className={cn(DISPLAY, "me-3 text-[17px] text-foreground")}>{c.name}</span>
          {c.what}
        </p>
      </footer>
    </div>
  );
}

function CollectNote({ courier: c, parcel: p }: { courier: Courier; parcel: Parcel }) {
  const at = c.points.find((x) => x.id === p.collect?.point);
  if (!at || !p.collect) return null;
  return (
    <div className="mb-8 max-w-[34rem]">
      <p className={cn(DISPLAY, "text-[64px] leading-none tracking-normal tabular-nums")}>
        <span className="sr-only">Your code is </span>
        {p.collect.code}
      </p>
      <p className="mt-3 text-[16px] leading-relaxed">
        Say this code at the counter. Somebody else can fetch it for you: the code is all they need. {at.name} is at {at.line}, {at.away}.
      </p>
    </div>
  );
}
