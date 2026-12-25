"use client";
/**
 * Wallet Card: one account split into pots, in a compact card. Tabs switch the pot; its balance rolls digit by digit,
 * a savings pot shows how far it is from its goal, and money arriving soon is noted under it. Eight weeks of money in
 * and out sit in a two-sided bar chart that a slider (or the pointer) scrubs week by week. Pay out, Move and Add money
 * open one inline form at a time; once `onAction` resolves the balances update, the new rows fold into the activity
 * and focus goes back to the action that opened the form.
 *
 * The card keeps its own copy of the data, so the preview works without a backend; pots or entries whose content
 * changes on the page replace it. A rejected `onAction` keeps the form open with the message. A submit that settles
 * after the form was closed is ignored.
 */

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, mergeRows, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Fold, MotionStyle, Odometer, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { MoneyInput } from "../money-input/money-input";
import { SegmentedControl } from "../segmented-control";
import { Select } from "../select";
import { SAMPLE_CARDS, SAMPLE_ENTRIES, SAMPLE_PAYOUT_ACCOUNTS, SAMPLE_POTS, type WalletAction, type WalletActionKind, type WalletEntry, type WalletPot } from "./wallet-card-data";

export type { WalletAction, WalletActionKind, WalletEntry, WalletPot, WalletWeek } from "./wallet-card-data";

export interface WalletCardProps {
  pots?: WalletPot[];
  /** Newest first, across every pot. */
  entries?: WalletEntry[];
  /** ISO 4217 code for every amount. */
  currency?: string;
  /** Formatting locale. Fixed by default so the server and the browser print the same text. */
  locale?: string;
  defaultPotId?: string;
  /** A note under the balance about money on its way, such as "€1,240.00 from Marlow & Finch Legal on Friday". */
  incoming?: string;
  /** Bank accounts Pay out can send to. Without any there is no Pay out. */
  payoutAccounts?: string[];
  /** Cards Add money can charge. Without any there is no Add money. */
  cards?: string[];
  /** Most Add money takes at once, in cents. Default 500,000. */
  topUpLimit?: number;
  /** Runs an action. Resolve to apply it in the card; reject with an Error whose message is a full sentence. */
  onAction?: (action: WalletAction, signal: AbortSignal) => Promise<void>;
  /** Today's label for new activity rows. Default "Today". */
  todayLabel?: string;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ACTION_ICON: Record<WalletActionKind, ReactNode> = {
  payout: (
    <svg {...S}>
      <path d="M8 10.5V2.75M5 5.5l3-2.75 3 2.75M2.75 9.5v2.25c0 .83.67 1.5 1.5 1.5h7.5c.83 0 1.5-.67 1.5-1.5V9.5" />
    </svg>
  ),
  move: (
    <svg {...S}>
      <path d="M2.75 5.5h10.5L10.5 2.75M13.25 10.5H2.75l2.75 2.75" />
    </svg>
  ),
  topup: (
    <svg {...S}>
      <path d="M8 3.25v9.5M3.25 8h9.5" />
    </svg>
  ),
};
const ACTION_LABEL: Record<WalletActionKind, string> = { payout: "Pay out", move: "Move", topup: "Add money" };
const Eye = ({ off }: { off: boolean }) => (
  <svg {...S} className="size-4">
    <path d="M1.75 8s2.25-4.25 6.25-4.25S14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8Z" />
    <circle cx="8" cy="8" r="1.75" />
    {off && <path d="m2.75 2.75 10.5 10.5" />}
  </svg>
);

const Arrow = ({ down }: { down: boolean }) => (
  <svg {...S} className="size-4">
    {down ? <path d="M8 3v10M4.5 9.5 8 13l3.5-3.5" /> : <path d="M8 13V3M4.5 6.5 8 3l3.5 3.5" />}
  </svg>
);

const MASK = "••••";

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

const differ = (a: unknown, b: unknown) => a !== b && JSON.stringify(a) !== JSON.stringify(b);

export function WalletCard(props: WalletCardProps) {
  // The sample wallet shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { pots: SAMPLE_POTS, entries: SAMPLE_ENTRIES, incoming: "€1,240.00 from Marlow & Finch Legal on Friday", payoutAccounts: SAMPLE_PAYOUT_ACCOUNTS, cards: SAMPLE_CARDS });
  return <WalletCardView key={data === props ? "data" : "sample"} data={data} />;
}

function WalletCardView({ data }: { data: WalletCardProps }) {
  const {
    pots: initialPots = NONE,
    entries: initialEntries = NONE,
    currency = "EUR",
    locale = "en-IE",
    defaultPotId,
    incoming,
    payoutAccounts = NONE,
    cards = NONE,
    topUpLimit = 500000,
    onAction,
    todayLabel = "Today",
    className,
  } = data;
  const uid = useId();
  const [fmt] = useState(() => new Intl.NumberFormat(locale, { style: "currency", currency }));
  const money = (cents: number) => fmt.format(cents / 100);
  const signed = (cents: number) => `${cents > 0 ? "+" : cents < 0 ? "−" : ""}${money(Math.abs(cents))}`;

  const [pots, setPots] = useState(initialPots);
  const [entries, setEntries] = useState(initialEntries);
  // Pots and entries that come after mount, or change outside, replace the ones here. A pot that did not change keeps what was moved here.
  const [given, setGiven] = useState({ pots: initialPots, entries: initialEntries });
  if (given.pots !== initialPots || given.entries !== initialEntries) {
    setGiven({ pots: initialPots, entries: initialEntries });
    if (differ(given.pots, initialPots)) setPots(mergeRows(pots, given.pots, initialPots));
    if (differ(given.entries, initialEntries)) setEntries(initialEntries);
  }
  const latest = useRef(given);
  useEffect(() => {
    latest.current = given;
  }, [given]);
  const [pickedPot, setPotId] = useState("");
  const pot = pots.find((p) => p.id === pickedPot) ?? pots.find((p) => p.id === defaultPotId) ?? pots[0];
  const [hidden, setHidden] = useState(false);
  const [week, setWeek] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [more, setMore] = useState(false);
  const [say, setSay] = useState("");

  // The open form, its fields and its request. `attempt` drops results of a submit whose form was closed or replaced.
  const [action, setAction] = useState<WalletActionKind | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const attempt = useRef(0);
  const ctl = useRef<AbortController | null>(null);
  const actionBtns = useRef(new Map<WalletActionKind, HTMLButtonElement>());
  const amountRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  useEffect(() => () => ctl.current?.abort(), []);

  const mine = entries.filter((x) => x.potId === pot?.id && (filter === "all" || (filter === "in" ? x.amount > 0 : x.amount < 0)));
  const rows = useMotionList(more ? mine : mine.slice(0, 4), (x) => x.id);

  if (!pot) {
    return <section className={cn("w-full max-w-[480px] rounded-[14px] bg-card p-6 text-sm text-muted-foreground shadow-[0_0_0_1px_var(--border)]", className)}>No accounts yet.</section>;
  }

  const others = pots.filter((p) => p.id !== pot.id);
  // An action needs somewhere for the money to go or come from.
  const actions = (["payout", "move", "topup"] as const).filter((k) => (k === "topup" ? cards.length : k === "payout" ? payoutAccounts.length : others.length) > 0);
  const choices = action === "payout" ? payoutAccounts : action === "topup" ? cards : others.map((p) => p.id);
  const maxFor = action === "topup" ? topUpLimit : pot.balance;
  const selWeek = Math.min(week ?? pot.weeks.length - 1, pot.weeks.length - 1);
  const w = pot.weeks[selWeek];
  const peak = Math.max(1, ...pot.weeks.flatMap((x) => [x.in, x.out]));

  const close = (focusBack: boolean) => {
    const was = action;
    attempt.current++;
    ctl.current?.abort();
    setAction(null);
    setBusy(false);
    setProblem("");
    if (focusBack && was) actionBtns.current.get(was)?.focus();
  };
  const openAction = (kind: WalletActionKind) => {
    if (action === kind) return close(false);
    attempt.current++;
    ctl.current?.abort();
    setAction(kind);
    setAmount(null);
    setBusy(false);
    setProblem("");
    setTo(kind === "payout" ? (payoutAccounts[0] ?? "") : kind === "topup" ? (cards[0] ?? "") : (others[0]?.id ?? ""));
  };
  const switchPot = (id: string) => {
    if (busy) close(false);
    setPotId(id);
    setWeek(null);
    setMore(false);
    if (action === "move") setTo(pots.find((p) => p.id !== id)?.id ?? "");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!action || busy) return;
    if (!amount || amount <= 0) {
      setProblem("Enter an amount above zero.");
      amountRef.current?.focus();
      return;
    }
    if (amount > maxFor) {
      setProblem(action === "topup" ? `You can add up to ${money(topUpLimit)} at once.` : hidden ? `That is more than ${pot.name} holds.` : `${pot.name} has ${money(pot.balance)} available.`);
      amountRef.current?.focus();
      return;
    }
    if (!to) {
      setProblem(action === "move" ? "Choose a pot to move the money to." : "Choose where the money goes.");
      return;
    }
    const act: WalletAction = { kind: action, potId: pot.id, amount, to };
    const mine = ++attempt.current;
    const c = new AbortController();
    ctl.current = c;
    setBusy(true);
    setProblem("");
    try {
      await (onAction ? onAction(act, c.signal) : wait(800, c.signal));
    } catch (err) {
      if (mine !== attempt.current) return;
      setBusy(false);
      const msg = err instanceof Error && err.message ? err.message : "That didn't go through. Nothing moved.";
      setProblem(msg);
      setSay(msg);
      return;
    }
    if (mine !== attempt.current) return;
    const id = () => `n${nextId.current++}`;
    const target = pots.find((p) => p.id === to);
    const delta = act.kind === "topup" ? amount : -amount;
    // What the page changed while the action ran already has it: applied here too, it would count twice.
    const fresh = new Set(latest.current.pots.filter((p) => differ(p, given.pots.find((x) => x.id === p.id))).map((p) => p.id));
    setPots((ps) => ps.map((p) => (fresh.has(p.id) ? p : p.id === pot.id ? { ...p, balance: p.balance + delta } : act.kind === "move" && p.id === to ? { ...p, balance: p.balance + amount } : p)));
    const rows: WalletEntry[] =
      act.kind === "payout"
        ? [{ id: id(), potId: pot.id, at: todayLabel, title: "Paid out", detail: to, amount: -amount }]
        : act.kind === "topup"
          ? [{ id: id(), potId: pot.id, at: todayLabel, title: "Money added", detail: to, amount }]
          : [
              { id: id(), potId: pot.id, at: todayLabel, title: `To ${target?.name ?? "another pot"}`, amount: -amount },
              { id: id(), potId: to, at: todayLabel, title: `From ${pot.name}`, amount },
            ];
    if (!differ(latest.current.entries, given.entries)) setEntries((es) => [...rows, ...es]);
    setFilter("all");
    // With amounts hidden the announcement names no figures either.
    const sum = hidden ? "" : `${money(amount)} `;
    const done = act.kind === "payout" ? `Paid out ${sum}to ${to}.` : act.kind === "topup" ? `Added ${sum}from ${to}.` : `Moved ${sum}to ${target?.name ?? "the other pot"}.`;
    setSay(hidden ? done : `${done} ${pot.name} now has ${money(pot.balance + delta)}.`);
    setBusy(false);
    setAction(null);
    actionBtns.current.get(act.kind)?.focus();
  };
  const onFormKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    close(true);
  };

  const onChartPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((e.clientX - r.left) / r.width) * pot.weeks.length);
    setWeek(Math.min(pot.weeks.length - 1, Math.max(0, i)));
  };

  const goalPct = pot.goal ? Math.min(100, Math.round((pot.balance / pot.goal) * 100)) : 0;

  return (
    <section aria-labelledby={`${uid}-h`} className={cn("@container w-full max-w-[480px] overflow-hidden rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <h2 id={`${uid}-h`} className="sr-only">
        Wallet
      </h2>
      <div className="p-4 @sm:p-5">
        <div className="flex items-center gap-2">
          <div className="-mx-1 min-w-0 flex-1 overflow-x-auto px-1 py-1">
            <SegmentedControl
              size="sm"
              role="tablist"
              aria-label="Pots"
              value={pot.id}
              onValueChange={switchPot}
              options={pots.map((p) => ({ value: p.id, label: p.name, id: `${uid}-tab-${p.id}`, controls: `${uid}-panel` }))}
            />
          </div>
          <button
            type="button"
            aria-pressed={hidden}
            aria-label="Hide amounts"
            onClick={() => {
              setHidden((h) => !h);
              // The last result names amounts; drop it so hidden figures do not linger in the live region.
              setSay("");
            }}
            className={cn("grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:size-10", hidden && "bg-muted text-foreground", focusRing)}
          >
            <Eye off={hidden} />
          </button>
        </div>

        <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${pot.id}`} className="mt-4">
          <p className="text-[12.5px] text-muted-foreground">Balance</p>
          <p className="mt-0.5 text-[34px] leading-10 font-semibold tracking-tight tabular-nums @max-xs:text-[28px]">
            {hidden ? (
              <>
                <span aria-hidden="true">{MASK}</span>
                <span className="sr-only">Hidden</span>
              </>
            ) : (
              <Odometer value={pot.balance} format={(n) => money(n)} />
            )}
          </p>
          {pot.goal ? (
            <div className="mt-2">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${pot.name} goal`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goalPct} aria-valuetext={hidden ? `${goalPct}%` : `${goalPct}%, ${money(pot.balance)} of ${money(pot.goal)}`}>
                <div className="h-full origin-left rounded-full bg-primary transition-transform duration-[420ms] ease-(--su-ease-out) motion-reduce:transition-none" style={{ transform: `scaleX(${goalPct / 100})` }} />
              </div>
              <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                {goalPct}% of {hidden ? MASK : money(pot.goal)}
                {pot.balance < pot.goal && !hidden && <> · {money(pot.goal - pot.balance)} to go</>}
              </p>
            </div>
          ) : (
            incoming &&
            pot.id === pots[0]?.id && (
              <p className="mt-1 text-[12.5px] text-muted-foreground break-words">
                <span className={cn("font-medium", STATE_TEXT.finished)}>Arriving</span> {hidden ? MASK : incoming}
              </p>
            )
          )}

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-3 text-[12px] text-muted-foreground">
              <span>Last {pot.weeks.length} weeks</span>
              <span className="flex items-center gap-3" aria-hidden="true">
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-[2px] bg-(--chart-3)" /> In
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-[2px] bg-(--chart-2)" /> Out
                </span>
              </span>
            </div>
            <div className="relative mt-2 h-20" onPointerMove={onChartPointer} onPointerLeave={(e) => e.pointerType === "mouse" && setWeek(null)}>
              <div className="absolute inset-x-0 top-1/2 h-px bg-border" aria-hidden="true" />
              <div className="absolute inset-0 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${pot.weeks.length}, minmax(0, 1fr))` }} aria-hidden="true">
                {pot.weeks.map((x, i) => (
                  <div key={x.label} className={cn("relative transition-opacity duration-150", i === selWeek ? "opacity-100" : "opacity-45")}>
                    <span className="absolute inset-x-[18%] bottom-1/2 origin-bottom rounded-t-[3px] bg-(--chart-3) transition-[height] duration-300 ease-(--su-ease-out) motion-reduce:transition-none" style={{ height: `${(x.in / peak) * 48}%` }} />
                    <span className="absolute inset-x-[18%] top-1/2 origin-top rounded-b-[3px] bg-(--chart-2) transition-[height] duration-300 ease-(--su-ease-out) motion-reduce:transition-none" style={{ height: `${(x.out / peak) * 48}%` }} />
                  </div>
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={pot.weeks.length - 1}
                step={1}
                value={selWeek}
                onChange={(e) => setWeek(Number(e.target.value))}
                aria-label="Week"
                aria-valuetext={w ? `Week of ${w.label}: ${hidden ? "amounts hidden" : `${money(w.in)} in, ${money(w.out)} out`}` : undefined}
                className={cn("absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-[8px] bg-transparent opacity-0 focus-visible:opacity-100 [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:opacity-0", focusRing)}
              />
            </div>
            {w && (
              <p className="mt-2 flex flex-wrap gap-x-3 text-[12.5px] tabular-nums" aria-hidden="true">
                <span className="text-muted-foreground">Week of {w.label}</span>
                <span>In {hidden ? MASK : money(w.in)}</span>
                <span>Out {hidden ? MASK : money(w.out)}</span>
              </p>
            )}
          </div>

          {actions.length > 0 && <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))` }}>
            {actions.map((k) => (
              <Button
                key={k}
                ref={(el) => {
                  if (el) actionBtns.current.set(k, el);
                  else actionBtns.current.delete(k);
                }}
                variant="secondary"
                size="md"
                icon={ACTION_ICON[k]}
                aria-expanded={action === k}
                aria-controls={`${uid}-form`}
                onClick={() => openAction(k)}
                className={cn("min-w-0 px-2 @max-sm:h-auto @max-sm:flex-col @max-sm:gap-1 @max-sm:py-2 @max-sm:text-[12.5px]", action === k && "bg-muted shadow-[0_0_0_1px_var(--foreground)]")}
              >
                <span className="truncate">{ACTION_LABEL[k]}</span>
              </Button>
            ))}
          </div>}

          <div className="-mx-1">
            <Fold open={action !== null} ms={180}>
              {/* px-1 pb-1: room for focus rings inside the fold's clip. */}
              <form id={`${uid}-form`} onSubmit={submit} onKeyDown={onFormKey} aria-label={action ? ACTION_LABEL[action] : undefined} className="px-1 pt-3 pb-1" noValidate>
                {action && (
                  <div key={action} className="flex flex-col gap-3 rounded-[10px] bg-muted/50 p-3 shadow-[inset_0_0_0_1px_var(--border)] [animation:su-wallet-card-in_200ms_var(--su-ease-out)] motion-reduce:animate-none">
                    <MoneyInput
                      ref={amountRef}
                      label={action === "topup" ? `Amount to add to ${pot.name}` : `Amount from ${pot.name}`}
                      currency={currency}
                      currencies={[currency]}
                      locale={locale}
                      value={amount}
                      onValueChange={(v) => {
                        setAmount(v);
                        if (problem) setProblem("");
                      }}
                      max={maxFor}
                      quickAdd={[]}
                    />
                    <label className="flex flex-col gap-1.5 text-[12.5px] font-medium">
                      {action === "payout" ? "To bank account" : action === "move" ? "To pot" : "From card"}
                      <Select
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        options={choices.map((c) => ({ value: c, label: action === "move" ? (pots.find((p) => p.id === c)?.name ?? c) : c }))}
                      />
                    </label>
                    {problem && (
                      <p role="alert" className={cn("text-[12.5px] break-words", STATE_TEXT.failed)}>
                        {problem}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-2">
                      <Button type="button" variant="ghost" size="md" onClick={() => close(true)}>
                        Cancel
                      </Button>
                      <Button type="submit" size="md" loading={busy}>
                        {action === "payout" ? "Pay out" : action === "move" ? "Move money" : "Add money"}
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            </Fold>
          </div>
        </div>
      </div>

      {(data.entries || entries.length > 0) && <div className="border-t border-border px-4 pt-4 pb-3 @sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-medium">Activity</h3>
          <SegmentedControl
            size="sm"
            aria-label="Show"
            value={filter}
            onValueChange={(v) => {
              setFilter(v);
              setMore(false);
            }}
            options={[
              { value: "all", label: "All" },
              { value: "in", label: "In" },
              { value: "out", label: "Out" },
            ]}
          />
        </div>
        {mine.length === 0 ? (
          <p className="py-4 text-[13px] text-muted-foreground">{filter === "all" ? "Nothing here yet." : `No money ${filter === "in" ? "in" : "out"} in ${pot.name} yet.`}</p>
        ) : (
          <ul className="mt-1">
            {rows.map((row) => {
              const x = row.item;
              return (
                <RowShell key={row.key} row={row} className="border-b border-border last:border-b-0" innerClassName="flex items-center gap-3 py-2.5">
                  <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-muted text-[13px]", x.amount > 0 ? STATE_TEXT.finished : "text-muted-foreground")}>
                    <Arrow down={x.amount > 0} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] leading-5">{x.title}</span>
                    <span className="block truncate text-[12px] leading-4 text-muted-foreground">
                      {x.at}
                      {x.detail && ` · ${x.detail}`}
                    </span>
                  </span>
                  <span className={cn("shrink-0 text-[13.5px] font-medium tabular-nums", x.amount > 0 && STATE_TEXT.finished)}>
                    {hidden ? MASK : signed(x.amount)}
                    <span className="sr-only">{x.amount > 0 ? " in" : " out"}</span>
                  </span>
                </RowShell>
              );
            })}
          </ul>
        )}
        {mine.length > 4 && (
          <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className={cn("mt-1 rounded-[6px] text-[12.5px] font-medium text-muted-foreground hover:text-foreground", focusRing)}>
            {more ? "Show fewer" : `Show ${mine.length - 4} more`}
          </button>
        )}
      </div>}
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </section>
  );
}
