"use client";
/** @registry name="currency-swap" type="ui" title="Currency Swap" description="Exchange money between two of your currencies: type either amount and the other follows, turn the pair round and the figures cross over, and see the rate, the fee and a ring that counts down to the next rate. Asks your backend for each quote, drops late answers, checks the balance and sends the swap." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/swap-panel at dae24ee. */

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle, Odometer, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { convertDraft, currencyInfo, displayOf, fromMinor, localeSymbols, parsePasted, positionAfter, sanitize, toMinor, type CurrencyInfo } from "../money-input/money-input-utils";

export interface SwapCurrency {
  /** ISO 4217 code: "EUR". */
  code: string;
  /** What the person holds, in major units. Left out, there is no balance to check. */
  balance?: number;
}

export interface SwapQuote {
  /** How much of the second currency one unit of the first buys. */
  rate: number;
  /** Share of the amount paid that is kept as a fee: 0.004 for 0.4%. */
  fee?: number;
  /** Seconds the rate holds. A new one is asked for just before it runs out. */
  validFor?: number;
}

export interface SwapOrder {
  from: string;
  to: string;
  /** Amounts in major units. */
  pay: number;
  get: number;
  fee: number;
  rate: number;
}

export interface CurrencySwapLabels {
  pay: string;
  get: string;
  /** Names of the two currency pickers, for screen readers. */
  payCurrency: string;
  getCurrency: string;
  balance: (amount: string) => string;
  overBalance: (balance: string) => string;
  useAll: string;
  /** Name of the round button between the two amounts. */
  turn: (from: string, to: string) => string;
  /** Before the fee. */
  fee: string;
  newRateIn: (seconds: number) => string;
  gettingRate: string;
  rateFailed: string;
  retry: string;
  enterAmount: string;
  notEnough: (code: string) => string;
  tooSmall: string;
  tooLarge: string;
  swap: (pay: string) => string;
  /** Said once the typing stops. */
  result: (pay: string, get: string) => string;
  sending: string;
  done: (pay: string, get: string) => string;
  /** When `onSwap` throws without a message. */
  failed: string;
}

export interface CurrencySwapProps {
  /** Two or more. */
  currencies: readonly SwapCurrency[];
  /** Default: the first and the second currency. */
  defaultFrom?: string;
  defaultTo?: string;
  onPairChange?: (from: string, to: string) => void;
  /** The amount to pay at first, in major units. */
  defaultAmount?: number;
  /** Asks for a rate. Called for each new pair and again as a rate runs out; the signal aborts when the answer is no longer wanted. */
  getQuote: (from: string, to: string, signal: AbortSignal) => Promise<SwapQuote>;
  /** Sends the swap. Return a promise to show it working; throw to say it failed. */
  onSwap: (order: SwapOrder) => void | Promise<void>;
  /** Default "Swap currency". */
  title?: string;
  /** Formatting. Fixed by default, so server and client print the same. Default "en-US". */
  locale?: string;
  /** Every other word on the card, for another language. */
  labels?: Partial<CurrencySwapLabels>;
  className?: string;
}

type Side = "pay" | "get";
/** A quote, the pair it is for and when it runs out. */
type HeldQuote = SwapQuote & { key: string; until: number | null };
const LABELS: CurrencySwapLabels = {
  pay: "You pay",
  get: "You get",
  payCurrency: "Currency you pay in",
  getCurrency: "Currency you get",
  balance: (amount) => `Balance ${amount}`,
  overBalance: (balance) => `More than your ${balance}`,
  useAll: "Use all of it",
  turn: (from, to) => `Swap ${to} for ${from} instead`,
  fee: "Fee",
  newRateIn: (seconds) => `New rate in ${seconds} ${seconds === 1 ? "second" : "seconds"}`,
  gettingRate: "Getting a rate",
  rateFailed: "The rate did not load.",
  retry: "Try again",
  enterAmount: "Enter an amount",
  notEnough: (code) => `Not enough ${code}`,
  tooSmall: "Amount is too small",
  tooLarge: "Amount is too large",
  swap: (pay) => `Swap ${pay}`,
  result: (pay, get) => `You get ${get} for ${pay}`,
  sending: "Sending the swap",
  done: (pay, get) => `${pay} swapped for ${get}`,
  failed: "The swap did not go through. Nothing was taken.",
};
/** The fields take twelve digits before the decimal mark, and so does the amount worked out from them. */
const TOO_LARGE = 1e12;
const ranOut = (until: number | null) => until !== null && Date.now() >= until;
const LAP = 2 * Math.PI * 6;

const Glyph = ({ info }: { info: CurrencyInfo }) => (
  <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-full bg-foreground/8 text-[12px] font-semibold dark:bg-foreground/14">
    {info.symbol.length > 2 ? info.code.charAt(0) : info.symbol}
  </span>
);

/** One amount and its currency. The side that is worked out rolls its digits over the input, which stays editable. */
function Row({
  id,
  currencyLabel,
  text,
  minor,
  rolls,
  info,
  options,
  symbols,
  invalid,
  describedBy,
  locked,
  faint,
  onDraft,
  onCurrency,
}: {
  id: string;
  currencyLabel: string;
  text: string;
  /** The amount in minor units when it is worked out, for the rolling digits. */
  minor: number | null;
  rolls: string;
  info: CurrencyInfo;
  options: readonly CurrencyInfo[];
  symbols: { group: string; decimal: string };
  invalid?: boolean;
  describedBy?: string;
  locked: boolean;
  /** Worked out from a stand-in rate. */
  faint: boolean;
  onDraft: (draft: string) => void;
  onCurrency: (code: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [, again] = useState(0);
  // Grouping rewrites the text, so the caret is put back after the same digit.
  useLayoutEffect(() => {
    const el = input.current;
    const at = caret.current;
    caret.current = null;
    if (!el || at === null || document.activeElement !== el) return;
    const p = positionAfter(el.value, at, symbols.decimal);
    el.setSelectionRange(p, p);
  });
  const read = (raw: string, at: number) => {
    const r = sanitize(raw, at, info.digits, symbols);
    if (!r) {
      // Refused (a third decimal, say): the old text stays, and so does the caret.
      caret.current = Math.max(0, raw.slice(0, at).replace(/\D/g, "").length + (raw.slice(0, at).includes(symbols.decimal) ? 1 : 0) - 1);
      again((n) => n + 1);
      return;
    }
    caret.current = r.before;
    onDraft(r.draft);
  };
  const rolling = minor !== null && !focused;
  const size = text.length > 13 ? "text-[18px]" : text.length > 10 ? "text-[22px]" : "text-[26px]";

  return (
    <div className="mt-1 flex items-center gap-3">
      <div className="relative min-w-0 flex-1">
        <input
          ref={input}
          id={id}
          type="text"
          inputMode={info.digits ? "decimal" : "numeric"}
          autoComplete="off"
          dir="ltr"
          placeholder="0"
          value={text}
          readOnly={locked}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => read(e.target.value, e.target.selectionStart ?? e.target.value.length)}
          onPaste={(e) => {
            const draft = parsePasted(e.clipboardData.getData("text"), info.digits);
            const el = e.currentTarget;
            // Pasting over everything takes any format; pasting into the middle is ordinary typing.
            if (!draft || locked || (el.value && (el.selectionStart !== 0 || el.selectionEnd !== el.value.length))) return;
            e.preventDefault();
            caret.current = draft.length;
            onDraft(draft);
          }}
          className={cn("block h-9 w-full bg-transparent font-semibold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/60 rtl:text-right", size, invalid && "text-destructive", rolling && "text-transparent selection:text-transparent")}
        />
        {rolling ? (
          <span aria-hidden="true" dir="ltr" className={cn("pointer-events-none absolute inset-0 flex h-9 items-center overflow-hidden font-semibold tracking-tight transition-opacity duration-(--su-dur) motion-reduce:transition-none rtl:justify-end", size, faint && "opacity-55")}>
            <Odometer key={rolls} value={minor} format={() => text} />
          </span>
        ) : null}
      </div>
      <span className="relative inline-flex h-9 flex-none items-center gap-2 rounded-full bg-card ps-1.5 pe-2.5 text-[13.5px] font-medium shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-focus-visible:outline-solid pointer-coarse:h-11">
        <Glyph info={info} />
        {info.code}
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 text-muted-foreground">
          <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
        </svg>
        <select aria-label={currencyLabel} value={info.code} disabled={locked} onChange={(e) => onCurrency(e.target.value)} className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full text-[16px] opacity-0 disabled:cursor-default">
          {options.map((o) => (
            <option key={o.code} value={o.code}>
              {o.code} · {o.name}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}

/**
 * CurrencySwap: the amount last typed is the exact one and the other is worked out from the quote, so a new rate moves
 * only the figure the person did not set.
 */
export function CurrencySwap({ currencies, defaultFrom, defaultTo, onPairChange, defaultAmount, getQuote, onSwap, title = "Swap currency", locale = "en-US", labels, className }: CurrencySwapProps) {
  const words = { ...LABELS, ...labels };
  const uid = useId();
  const [pair, setPair] = useState<{ from?: string; to?: string }>({ from: defaultFrom, to: defaultTo });
  // No pick yet, or a currency that leaves the list, gives way to one that is on it. The list can come after mount.
  const held = (code: string | undefined) => (currencies.some((c) => c.code === code) ? code : undefined);
  const from = held(pair.from) ?? currencies.find((c) => c.code !== pair.to)?.code ?? pair.from ?? "USD";
  const to = held(pair.to) ?? currencies.find((c) => c.code !== from)?.code ?? pair.to ?? "EUR";
  // The first pair stays when the list comes in another order.
  if (currencies.length > 1 && (pair.from === undefined || pair.to === undefined)) setPair({ from: pair.from ?? from, to: pair.to ?? to });
  const symbols = localeSymbols(locale);
  const infos = currencies.map((c) => currencyInfo(c.code, locale));
  const info: Record<Side, CurrencyInfo> = { pay: currencyInfo(from, locale), get: currencyInfo(to, locale) };

  const [exact, setExact] = useState<Side>("pay");
  const [draft, setDraft] = useState(() => (defaultAmount === undefined ? "" : fromMinor(Math.round(defaultAmount * 10 ** info.pay.digits), info.pay.digits)));

  /* ── The quote ── */
  const key = `${from}>${to}`;
  const [quote, setQuote] = useState<HeldQuote | null>(null);
  /** The quote of the swap on its way: the figures keep to it until the answer is in. */
  const [sent, setSent] = useState<HeldQuote | null>(null);
  const sending = sent !== null;
  const [failed, setFailed] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState(0);
  const latest = useRef(getQuote);
  useEffect(() => {
    latest.current = getQuote;
  });
  useEffect(() => {
    const ac = new AbortController();
    const ask = async () => {
      try {
        const q = await latest.current(from, to, ac.signal);
        if (ac.signal.aborted) return;
        if (!(q.rate > 0)) throw new Error("No rate");
        setQuote({ ...q, key, until: q.validFor ? Date.now() + q.validFor * 1000 : null });
        setLeft(q.validFor ?? 0);
        setFailed(null);
      } catch {
        if (ac.signal.aborted) return;
        // A rate that ran out is not used while the next one is missing.
        setQuote(null);
        setFailed(key);
      }
    };
    void ask();
    return () => ac.abort();
  }, [from, to, key, round]);
  const got = sent?.key === key ? sent : quote?.key === key && failed !== key ? quote : null;
  // A rate that ran out while the next one is still on its way only dims the figure: it cannot be sent.
  const live = got && (sending || got.until === null || left > 0) ? got : null;
  // Right after the pair turns round, the old rate backwards stands in for the figure until the new one is here.
  const [hint, setHint] = useState<{ key: string; rate: number; fee: number } | null>(null);
  const near = got ?? (hint?.key === key && failed !== key ? hint : null);

  /* ── Sending ── */
  const [note, setNote] = useState<{ tone: "done" | "bad"; text: string } | null>(null);
  const [said, setSaid] = useState("");
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Counts the rate down once a second, and asks for the next one a moment before it runs out. A hidden tab waits.
  const until = got?.until ?? null;
  useEffect(() => {
    if (until === null || sending) return;
    let asked = false;
    const tick = () => {
      const ms = until - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms > 1200 || asked || document.hidden) return;
      asked = true;
      setRound((n) => n + 1);
    };
    const now = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(now);
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [until, sending]);

  /* ── Both amounts, in minor units ── */
  const typed = toMinor(draft, info[exact].digits);
  const fee = Math.min(0.99, Math.max(0, near?.fee ?? 0));
  const major = (minor: number, side: Side) => minor / 10 ** info[side].digits;
  const minorOf = (amount: number, side: Side, round: (n: number) => number) => round(Number((amount * 10 ** info[side].digits).toFixed(4)));
  // Rounded against the person by less than one cent, as a bank does, so the order never promises too much.
  const rawPay = typed === null ? null : exact === "pay" ? typed : near ? minorOf(major(typed, "get") / near.rate / (1 - fee), "pay", Math.ceil) : null;
  const rawGet = typed === null ? null : exact === "get" ? typed : near ? minorOf(major(typed, "pay") * (1 - fee) * near.rate, "get", Math.floor) : null;
  const fits = (minor: number | null, side: Side) => minor === null || major(minor, side) < TOO_LARGE;
  const tooLarge = !fits(rawPay, "pay") || !fits(rawGet, "get");
  const pay = fits(rawPay, "pay") ? rawPay : null;
  const get = fits(rawGet, "get") ? rawGet : null;
  const minors: Record<Side, number | null> = { pay, get };
  const money = (minor: number, side: Side) => info[side].full.format(major(minor, side));
  const textOf = (side: Side) => (side === exact ? displayOf(draft, symbols) : minors[side] === null ? "" : displayOf(fromMinor(minors[side], info[side].digits), symbols));

  const balance = currencies.find((c) => c.code === from)?.balance;
  const balanceMinor = balance === undefined ? null : Math.floor(Number((balance * 10 ** info.pay.digits).toFixed(4)));
  const over = pay !== null && balanceMinor !== null && pay > balanceMinor;
  const ready = !!live && !!pay && !!get && !over && !tooLarge;

  // Says the result once the typing stops; a rate that only refreshes stays quiet.
  const result = ready ? words.result(money(pay, "pay"), money(get, "get")) : "";
  const speak = useRef(result);
  useEffect(() => {
    speak.current = result;
  });
  const [touched, setTouched] = useState(0);
  const hasRate = !!live;
  useEffect(() => {
    if (!touched) return;
    const t = setTimeout(() => {
      setSaid(speak.current);
      // Said once: a later rate has nothing to add until the next change.
      if (speak.current) setTouched(0);
    }, 800);
    return () => clearTimeout(t);
  }, [touched, hasRate]);

  const edit = (side: Side, next: string) => {
    setExact(side);
    setDraft(next);
    setNote(null);
    setTouched((n) => n + 1);
  };

  /* ── Changing the pair ── */
  const rows = useRef<Record<Side, HTMLDivElement | null>>({ pay: null, get: null });
  const [turns, setTurns] = useState(0);
  const flip = () => {
    if (sending) return;
    // The figures cross over with their currencies: what you would have got is now what you pay.
    const crossed = get === null ? convertDraft(draft, info.get.digits) : fromMinor(get, info.get.digits);
    if (got) setHint({ key: `${to}>${from}`, rate: 1 / got.rate, fee });
    setPair({ from: to, to: from });
    setExact("pay");
    setDraft(typed === null ? "" : crossed);
    setNote(null);
    setTurns((n) => n + 1);
    setTouched((n) => n + 1);
    onPairChange?.(to, from);
  };
  useLayoutEffect(() => {
    const { pay: a, get: b } = rows.current;
    if (!turns || !a || !b || prefersReducedMotion() || typeof a.animate !== "function") return;
    const gap = b.offsetTop - a.offsetTop;
    const runs = [
      a.animate([{ transform: `translateY(${gap}px)` }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide }),
      b.animate([{ transform: `translateY(${-gap}px)` }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide }),
    ];
    // The rows cross the words between them, which step aside meanwhile.
    for (const el of a.closest("section")?.querySelectorAll<HTMLElement>("[data-su-aside]") ?? []) runs.push(el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: MOTION.glide, easing: "linear" }));
    return () => runs.forEach((r) => r.cancel());
  }, [turns]);
  const change = (side: Side, code: string) => {
    if (code === (side === "pay" ? to : from)) return flip();
    const next = side === "pay" ? { from: code, to } : { from, to: code };
    setPair(next);
    if (side === exact) setDraft(convertDraft(draft, currencyInfo(code, locale).digits));
    setNote(null);
    setTouched((n) => n + 1);
    onPairChange?.(next.from, next.to);
  };

  const send = async () => {
    if (failed === key) {
      setFailed(null);
      setRound((n) => n + 1);
      return;
    }
    if (!ready || busy.current || !live) return;
    if (ranOut(live.until)) {
      // The countdown was held up (a sleeping laptop, a tab in the background): ask again instead of sending an old rate.
      setLeft(0);
      setRound((n) => n + 1);
      setSaid(words.gettingRate);
      return;
    }
    busy.current = true;
    const order: SwapOrder = { from, to, pay: major(pay, "pay"), get: major(get, "get"), rate: live.rate, fee: major(Math.round(pay * fee), "pay") };
    const done = words.done(money(pay, "pay"), money(get, "get"));
    setSent(live);
    setNote(null);
    setSaid(words.sending);
    try {
      await onSwap(order);
      if (!alive.current) return;
      setSaid("");
      setNote({ tone: "done", text: done });
      setExact("pay");
      setDraft("");
    } catch (e) {
      if (!alive.current) return;
      setSaid("");
      setNote({ tone: "bad", text: e instanceof Error && e.message ? e.message : words.failed });
    } finally {
      busy.current = false;
      if (alive.current) setSent(null);
    }
  };

  const rate = (n: number) => new Intl.NumberFormat(locale, { numberingSystem: "latn", ...(n < 0.01 ? { maximumSignificantDigits: 4 } : n >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 4, maximumFractionDigits: 4 }) }).format(n);
  const percent = new Intl.NumberFormat(locale, { numberingSystem: "latn", style: "percent", maximumFractionDigits: 2 });
  const span = live?.validFor ?? 0;
  const label = failed === key ? words.retry : typed === null || typed === 0 ? words.enterAmount : tooLarge ? words.tooLarge : over ? words.notEnough(from) : !live ? words.gettingRate : !ready ? words.tooSmall : words.swap(money(pay, "pay"));
  const waiting = sending || (!live && failed !== key);
  const row = (side: Side) => ({
    id: `${uid}-${side}`,
    currencyLabel: side === "pay" ? words.payCurrency : words.getCurrency,
    text: textOf(side),
    minor: side === exact ? null : minors[side],
    rolls: key,
    info: info[side],
    options: infos,
    symbols,
    locked: sending,
    faint: !live,
    onDraft: (d: string) => edit(side, d),
    onCurrency: (code: string) => change(side, code),
  });
  const plate = "rounded-lg bg-muted/60 px-3.5 pt-3 pb-3 shadow-[inset_0_0_0_1px_transparent] transition-shadow duration-(--su-dur) has-[input:focus-visible]:shadow-[inset_0_0_0_1.5px_var(--ring)] motion-reduce:transition-none";

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("w-full rounded-xl border border-border bg-card p-4 text-card-foreground", className)}>
      <MotionStyle />
      <h3 id={`${uid}-title`} className="mb-3 text-[14px] font-medium">
        {title}
      </h3>
      <div className="relative grid gap-1.5">
        <div className={cn(plate, over && "shadow-[inset_0_0_0_1.5px_var(--destructive)]")}>
          <div className="flex min-h-5 items-center justify-between gap-3 text-[12.5px] leading-5 text-muted-foreground">
            <label htmlFor={`${uid}-pay`}>{words.pay}</label>
            {balanceMinor !== null ? (
              <bdi id={`${uid}-balance`} className={cn("tabular-nums", over && "text-destructive")}>
                {(over ? words.overBalance : words.balance)(money(balanceMinor, "pay"))}
              </bdi>
            ) : null}
          </div>
          <div
            ref={(el) => {
              rows.current.pay = el;
            }}
            className="relative z-1"
          >
            <Row {...row("pay")} invalid={over} describedBy={balanceMinor !== null ? `${uid}-balance` : undefined} />
          </div>
          {balanceMinor ? (
            <button type="button" data-su-aside="" aria-disabled={sending || undefined} onClick={() => !sending && edit("pay", fromMinor(balanceMinor, info.pay.digits))} className={cn("mt-0.5 -ms-1 cursor-pointer rounded px-1 text-[12.5px] leading-5 font-medium text-muted-foreground underline decoration-foreground/25 underline-offset-3 hover:text-foreground pointer-coarse:py-1.5", focusRing)}>
              {words.useAll}
            </button>
          ) : null}
        </div>

        <div className="relative z-2 -my-4 grid h-8 place-items-center">
          <button
            type="button"
            aria-label={words.turn(from, to)}
            aria-disabled={sending || undefined}
            onClick={flip}
            className={cn("grid size-8 cursor-pointer place-items-center rounded-full bg-card text-muted-foreground shadow-[0_0_0_1px_var(--border),0_0_0_4px_var(--card),0_1px_2px_rgb(0_0_0/0.05)] transition-colors duration-(--su-dur-fast) before:absolute before:size-11 before:rounded-full hover:text-foreground", focusRing, "focus-visible:outline-offset-4!")}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4 transition-[rotate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ rotate: `${turns * 180}deg` }}>
              <path d="M5.25 13V3.25M2.75 5.75l2.5-2.5 2.5 2.5M10.75 3v9.75M8.25 10.25l2.5 2.5 2.5-2.5" />
            </svg>
          </button>
        </div>

        <div className={plate}>
          <div className="text-[12.5px] leading-5 text-muted-foreground">
            <label data-su-aside="" htmlFor={`${uid}-get`}>{words.get}</label>
          </div>
          <div
            ref={(el) => {
              rows.current.get = el;
            }}
          >
            <Row {...row("get")} />
          </div>
        </div>
      </div>

      <div className="mt-3 flex min-h-5 items-center justify-between gap-3 px-0.5 text-[12.5px] leading-5 text-muted-foreground">
        {live ? (
          <>
            <span className="flex min-w-0 items-center gap-2">
              {span ? (
                <svg viewBox="0 0 16 16" role="img" aria-label={words.newRateIn(left)} className="size-4 flex-none -rotate-90" fill="none" strokeWidth="2">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" className="text-foreground/14" />
                  <circle cx="8" cy="8" r="6" stroke="var(--su-accent, var(--primary))" strokeDasharray={LAP} strokeDashoffset={LAP * (1 - Math.min(1, left / span))} className={cn(left < span && "transition-[stroke-dashoffset] duration-1000 ease-linear", "motion-reduce:transition-none")} />
                </svg>
              ) : null}
              <bdi className="tabular-nums">
                1 {from} = <Odometer key={key} value={live.rate} format={rate} /> {to}
              </bdi>
            </span>
            {live.fee ? (
              <span className="flex-none">
                {words.fee}{" "}
                <bdi className="tabular-nums">
                  {percent.format(fee)}
                  {pay ? `, ${money(Math.round(pay * fee), "pay")}` : ""}
                </bdi>
              </span>
            ) : null}
          </>
        ) : failed === key ? (
          <span role="alert" className="text-destructive">
            {words.rateFailed}
          </span>
        ) : (
          <span>{words.gettingRate}…</span>
        )}
      </div>

      <Button size="lg" loading={waiting} aria-disabled={(!waiting && !ready && failed !== key) || undefined} onClick={send} className="mt-3 w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:active:scale-100">
        <bdi>{label}</bdi>
      </Button>
      <p role={note?.tone === "bad" ? "alert" : "status"} className={cn("text-[13px] leading-5", note ? "mt-3 flex items-start gap-2" : "sr-only", note?.tone === "bad" && "text-destructive")}>
        {note?.tone === "done" ? (
          <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 size-4 flex-none text-emerald-600 dark:text-emerald-400">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        ) : null}
        {note?.text ?? ""}
      </p>
      <p role="status" className="sr-only">
        {said}
      </p>
    </section>
  );
}

export default CurrencySwap;
