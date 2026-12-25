"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { Input } from "@/components/ui/some-uiux/input";
import { Popover } from "@/components/ui/some-uiux/popover";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { currencyInfo, displayOf, fromMinor, localeSymbols, parsePasted, positionAfter, sanitize, toMinor } from "@/components/ui/some-uiux/money-input/money-input-utils";
import { EMPTY_BILL, computeBill, type BillItem, type BillPerson, type BillResult, type BillValue } from "./split-bill-utils";

export * from "./split-bill-utils";

export interface SplitBillProps {
  /** The bill: people, lines, tax, tip and who paid. Pass it with onValueChange. */
  value?: BillValue;
  /** The bill at first, when the component keeps it. One that arrives after the page is taken up as long as nothing was changed. */
  defaultValue?: BillValue;
  onValueChange?: (value: BillValue, result: BillResult) => void;
  /** Where and when, over the lines. */
  title?: ReactNode;
  /** Names the bill for screen readers. */
  label: string;
  /** ISO 4217 code. Default "EUR". Amounts are in its minor units: cents, or yen. */
  currency?: string;
  locale?: string;
  /** Percentages offered for the tip. Default 0, 10 and 15. */
  tipOptions?: readonly number[];
  /** What the added charge is called. Default "Tax". */
  taxLabel?: string;
  /** Lets people add and take away lines and people. Default true. */
  editable?: boolean;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Plus = () => (
  <svg {...S}>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Cross = () => (
  <svg {...S}>
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);
const Arrow = () => (
  <svg {...S} className="size-4 flex-none text-muted-foreground">
    <path d="M2.75 8h10.5M9.25 4l4 4-4 4" />
  </svg>
);
const listed = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
/** The focus goes to the row beside one that is about to leave. */
const focusBeside = (el: Element) => {
  const row = el.closest("li");
  (row?.nextElementSibling?.querySelector("button") ?? row?.previousElementSibling?.querySelector("button"))?.focus({ preventScroll: true });
};
/** An id no other line or person has. */
const freshId = (prefix: string, taken: readonly { id: string }[]) => {
  let n = taken.length + 1;
  while (taken.some((t) => t.id === `${prefix}-${n}`)) n++;
  return `${prefix}-${n}`;
};

const MINUS = /^\s*[-\u2212]/;
/** A small amount field: digits and the decimal mark of the locale, settled to the currency when it is left. `signed` takes a minus, for a discount. */
function Amount({ value, onChange, currency, locale, label, className, signed = false }: { value: number | null; onChange: (minor: number | null) => void; currency: string; locale: string; label: string; className?: string; signed?: boolean }) {
  const info = currencyInfo(currency, locale);
  const symbols = localeSymbols(locale);
  const [draft, setDraft] = useState<{ text: string; minus: boolean } | null>(null);
  const shown = ((draft ? draft.minus : (value ?? 0) < 0) ? "-" : "") + displayOf(draft?.text ?? fromMinor(value, info.digits), symbols);
  const type = (text: string, minus: boolean) => {
    const minor = toMinor(text, info.digits);
    setDraft({ text, minus });
    onChange(minor && minus ? -minor : minor);
  };
  // Grouping marks come and go while typing: the caret stays behind the digit it was behind.
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current === null) return;
    const at = Math.max(shown.startsWith("-") ? 1 : 0, positionAfter(shown, caret.current, symbols.decimal));
    caret.current = null;
    input.current?.setSelectionRange(at, at);
  });
  return (
    <Input
      ref={input}
      inputMode={info.digits ? "decimal" : "numeric"}
      autoComplete="off"
      aria-label={label}
      placeholder={displayOf(fromMinor(0, info.digits), symbols)}
      className={cn("[&_input]:text-end [&_input]:tabular-nums", className)}
      prefix={info.position === "prefix" ? info.symbol : undefined}
      suffix={info.position === "suffix" ? info.symbol : undefined}
      value={shown}
      onChange={(e) => {
        const next = sanitize(e.target.value, e.target.selectionStart ?? e.target.value.length, info.digits, symbols);
        if (!next) return;
        caret.current = next.before;
        type(next.draft, signed && MINUS.test(e.target.value));
      }}
      onPaste={(e) => {
        const text = e.clipboardData.getData("text");
        const next = parsePasted(text, info.digits);
        if (next === null) return;
        e.preventDefault();
        type(next, signed && MINUS.test(text));
      }}
      onBlur={() => setDraft(null)}
      onFocus={(e) => e.target.select()}
    />
  );
}

export function SplitBill({ value, defaultValue = EMPTY_BILL, onValueChange, title, label, currency = "EUR", locale = "en-US", tipOptions = [0, 10, 15], taxLabel = "Tax", editable = true, className }: SplitBillProps) {
  const uid = useId();
  const [own, setOwn] = useState<{ bill: BillValue; from: BillValue; touched: boolean }>({ bill: defaultValue, from: defaultValue, touched: false });
  // A bill that comes in after the page (a photo that was still being read) takes the place of the empty one.
  if (value === undefined && !own.touched && own.from !== defaultValue) setOwn({ bill: defaultValue, from: defaultValue, touched: false });
  const bill = value ?? own.bill;
  const result = useMemo(() => computeBill(bill), [bill]);
  const change = (patch: Partial<BillValue>) => {
    const next = { ...bill, ...patch };
    if (value === undefined) setOwn((o) => ({ ...o, bill: next, touched: true }));
    onValueChange?.(next, computeBill(next));
  };

  const info = currencyInfo(currency, locale);
  const money = (minor: number) => info.full.format(minor / 10 ** info.digits);
  const people = bill.people;
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "";
  const setItem = (id: string, patch: Partial<BillItem>) => change({ items: bill.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  const percent = "percent" in bill.tip ? bill.tip.percent : null;
  const tipValue = percent === null || !tipOptions.includes(percent) ? "own" : String(percent);

  const items = useMotionList(bill.items as BillItem[], (i) => i.id);
  const openLines = bill.items.filter((i) => !people.some((p) => (i.shares[p.id] ?? 0) > 0));
  const untaken = result.open !== 0 || openLines.some((l) => l.amount);

  /* ── People ── */
  const [openPerson, setOpenPerson] = useState<string | null>(null);
  const [adding, setAdding] = useState("");
  const addPerson = () => {
    const name = adding.trim();
    if (!name) return;
    change({ people: [...people, { id: freshId("person", people), name }] });
    setAdding("");
  };
  const removePerson = (id: string) => {
    const without = <T,>(r: Readonly<Record<string, T>>) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== id));
    change({ people: people.filter((p) => p.id !== id), items: bill.items.map((i) => ({ ...i, shares: without(i.shares) })), paid: bill.paid === id ? null : bill.paid && typeof bill.paid === "object" ? without(bill.paid) : bill.paid });
    setOpenPerson(null);
  };

  /* ── A new line ── */
  const [line, setLine] = useState<{ name: string; amount: number | null }>({ name: "", amount: null });
  const lineName = useRef<HTMLInputElement>(null);
  const addLine = () => {
    if (!line.amount) return;
    change({ items: [...bill.items, { id: freshId("line", bill.items), name: line.name.trim() || "Something else", amount: line.amount, shares: {} }] });
    setLine({ name: "", amount: null });
    lineName.current?.focus();
  };
  const onEnter = (e: KeyboardEvent, run: () => void) => {
    // Safari ends a composition before the key arrives: only the key code still tells.
    if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    run();
  };

  const several = bill.paid !== null && typeof bill.paid === "object";
  const paidBy = typeof bill.paid === "string" ? bill.paid : null;
  const asText = () =>
    [
      ...people.map((p, i) => `${p.name}: ${money(result.people[i]!.total)}`),
      ...(result.open ? [`Nobody yet: ${money(result.open)}`] : []),
      `Total: ${money(result.total)}`,
      ...result.transfers.map((t) => `${nameOf(t.from)} gives ${nameOf(t.to)} ${money(t.amount)}`),
    ].join("\n");

  const sum = (name: ReactNode, amount: number, strong = false) => (
    <div className={cn("flex min-h-8 items-center justify-between gap-4", strong ? "text-[15px] font-semibold" : "text-[13.5px]")}>
      <span className={cn(!strong && "text-muted-foreground")}>{name}</span>
      <span className="tabular-nums">{money(amount)}</span>
    </div>
  );

  return (
    <section data-slot="split-bill" aria-label={label} className={cn("@container w-full min-w-0", className)}>
      <MotionStyle />
      <div className="grid items-start gap-4 @3xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* ── What was ordered ── */}
        <div className="min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-xs">
          <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border px-4 py-2.5">
            <h3 className="min-w-0 truncate text-[14px] font-semibold">{title ?? "The bill"}</h3>
            {openLines.length > 0 && people.length > 1 && (
              <Button variant="quiet" size="sm" className="underline decoration-border underline-offset-4" onClick={() => change({ items: bill.items.map((i) => (openLines.includes(i) ? { ...i, shares: Object.fromEntries(people.map((p) => [p.id, 1])) } : i)) })}>
                Share the rest
              </Button>
            )}
          </div>
          {items.length > 0 ? (
            <ul className="divide-y divide-border">
              {items.map((row) => (
                <RowShell key={row.key} row={row}>
                  <Line item={row.item} people={people} money={money} editable={editable} onShares={(shares) => setItem(row.item.id, { shares })} onRemove={() => change({ items: bill.items.filter((i) => i.id !== row.item.id) })} />
                </RowShell>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-10 text-center text-[13.5px] text-muted-foreground">Nothing on the bill yet.{editable && " Add the first line below."}</p>
          )}
          {editable && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
              <Input ref={lineName} aria-label="What it was" placeholder="Add a line" className="min-w-32 flex-1" value={line.name} onChange={(e) => setLine((l) => ({ ...l, name: e.target.value }))} onKeyDown={(e) => onEnter(e, addLine)} />
              <div onKeyDown={(e) => onEnter(e, addLine)}>
                <Amount signed label="Price" value={line.amount} onChange={(amount) => setLine((l) => ({ ...l, amount }))} currency={currency} locale={locale} className="w-32" />
              </div>
              <Button variant="secondary" aria-label="Add the line" disabled={!line.amount} onClick={addLine} icon={<Plus />} />
            </div>
          )}
          <div className="border-t border-border px-4 py-2.5">
            {sum("Lines", result.subtotal)}
            <div className="flex min-h-10 items-center justify-between gap-4 text-[13.5px]">
              <span className="text-muted-foreground">{taxLabel}</span>
              {editable ? <Amount label={taxLabel} value={bill.tax || null} onChange={(tax) => change({ tax: tax ?? 0 })} currency={currency} locale={locale} className="w-32" /> : <span className="tabular-nums">{money(result.tax)}</span>}
            </div>
            <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13.5px]">
              <span className="text-muted-foreground">Tip</span>
              <span className="flex flex-wrap items-center justify-end gap-2.5">
                <SegmentedControl
                  size="sm"
                  aria-label="Tip"
                  value={tipValue}
                  onValueChange={(v) => change({ tip: v === "own" ? { amount: result.tip } : { percent: Number(v) } })}
                  options={[...tipOptions.map((p) => ({ value: String(p), label: p ? `${p}%` : "None" })), { value: "own", label: "Other" }]}
                />
                {tipValue === "own" ? <Amount label="Tip amount" value={result.tip || null} onChange={(amount) => change({ tip: { amount: amount ?? 0 } })} currency={currency} locale={locale} className="w-32" /> : <span className="min-w-16 text-end tabular-nums">{money(result.tip)}</span>}
              </span>
            </div>
            <div className="mt-1.5 border-t border-border pt-1.5">{sum("Total", result.total, true)}</div>
          </div>
        </div>

        {/* ── Who has what ── */}
        <div className="grid min-w-0 gap-4">
          <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs">
            <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border py-2 ps-4 pe-2">
              <h3 className="text-[14px] font-semibold">Each</h3>
              <CopyButton variant="ghost" size="sm" label="Copy as text" value={asText} disabled={!people.length} />
            </div>
            {!people.length && <p className="px-4 py-8 text-center text-[13.5px] text-muted-foreground">Who was there? Add the first name.</p>}
            <ul className="divide-y divide-border">
              {people.map((p, i) => {
                const r = result.people[i]!;
                const open = openPerson === p.id;
                return (
                  <li key={p.id}>
                    <button type="button" aria-expanded={open} aria-controls={`${uid}-${p.id}`} onClick={() => setOpenPerson(open ? null : p.id)} className={cn("flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-start hover:bg-[color-mix(in_srgb,var(--muted)_45%,transparent)]", focusRing, "focus-visible:-outline-offset-2")}>
                      <Avatar label={p.name} src={p.avatar} size="sm" shape="circle" decorative />
                      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{p.name}</span>
                      <span className="text-[14px] font-semibold tabular-nums">{money(r.total)}</span>
                      <svg {...S} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) motion-reduce:transition-none", open && "rotate-180")}>
                        <path d="m4 6.25 4 4 4-4" />
                      </svg>
                    </button>
                    <div id={`${uid}-${p.id}`}>
                      <Fold open={open}>
                        <div className="ps-[52px] pe-[42px] pb-3 text-[13px] text-muted-foreground tabular-nums">
                          {r.items.map((x) => {
                            const item = bill.items.find((b) => b.id === x.id)!;
                            return (
                              <div key={x.id} className="flex justify-between gap-4 py-0.5">
                                <span className="min-w-0 truncate">{item.name}</span>
                                <span className="flex-none">{money(x.amount)}</span>
                              </div>
                            );
                          })}
                          {!r.items.length && <p className="py-0.5">Nothing taken yet.</p>}
                          {r.tax > 0 && (
                            <div className="flex justify-between gap-4 py-0.5">
                              <span>{taxLabel}</span>
                              <span>{money(r.tax)}</span>
                            </div>
                          )}
                          {r.tip > 0 && (
                            <div className="flex justify-between gap-4 py-0.5">
                              <span>Tip</span>
                              <span>{money(r.tip)}</span>
                            </div>
                          )}
                          {editable && (
                            <Button variant="quiet" size="sm" className="mt-1.5 underline decoration-border underline-offset-4" onClick={(e) => {
                              focusBeside(e.currentTarget);
                              removePerson(p.id);
                            }}>
                              {p.name} was not there
                            </Button>
                          )}
                        </div>
                      </Fold>
                    </div>
                  </li>
                );
              })}
              {untaken && (
                <li className="flex items-center gap-3 bg-amber-500/[0.07] px-4 py-2.5 text-[14px]">
                  <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-full border border-dashed border-amber-600/60 text-[12px] font-medium text-amber-700 dark:border-amber-400/60 dark:text-amber-300">
                    ?
                  </span>
                  <span className="min-w-0 flex-1">
                    Nobody yet
                    <span className="block truncate text-[12.5px] text-muted-foreground">{listed(openLines.map((l) => l.name))}</span>
                  </span>
                  <span className="me-[26px] font-semibold tabular-nums">{money(result.open)}</span>
                </li>
              )}
            </ul>
            {editable && (
              <div className="flex items-center gap-2 border-t border-border px-4 py-3">
                <Input aria-label="Name" placeholder="Add a person" autoComplete="off" className="min-w-0 flex-1" value={adding} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => onEnter(e, addPerson)} />
                <Button variant="secondary" aria-label="Add the person" disabled={!adding.trim()} onClick={addPerson} icon={<Plus />} />
              </div>
            )}
          </div>

          {people.length > 1 && result.total > 0 && (
            <div className="min-w-0 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs">
              <h3 id={`${uid}-paid`} className="text-[14px] font-semibold">
                Who paid?
              </h3>
              <div role="group" aria-labelledby={`${uid}-paid`} className="mt-3 flex flex-wrap gap-1.5">
                {people.map((p) => (
                  <Chip key={p.id} on={paidBy === p.id} onClick={() => change({ paid: paidBy === p.id ? null : p.id })}>
                    {p.name}
                  </Chip>
                ))}
                <Chip on={several} onClick={() => change({ paid: several ? null : paidBy ? { [paidBy]: result.total } : {} })}>
                  Several of us
                </Chip>
              </div>
              <Fold open={several}>
                <div className="mt-3 grid gap-2 px-0.5 pb-0.5">
                  {people.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-4 text-[13.5px]">
                      <span className="min-w-0 truncate">{p.name}</span>
                      <Amount
                        label={`Paid by ${p.name}`}
                        value={(typeof bill.paid === "object" && bill.paid?.[p.id]) || null}
                        onChange={(amount) => change({ paid: { ...(typeof bill.paid === "object" ? bill.paid : null), [p.id]: amount ?? 0 } })}
                        currency={currency}
                        locale={locale}
                        className="w-32 flex-none"
                      />
                    </div>
                  ))}
                </div>
              </Fold>
              <div role="status" className="mt-3 text-[13.5px]">
                {several && result.difference !== 0 ? (
                  <p className="text-amber-700 dark:text-amber-300">{result.difference < 0 ? `${money(-result.difference)} is still missing.` : `That is ${money(result.difference)} more than the bill.`}</p>
                ) : bill.paid === null ? (
                  <p className="text-muted-foreground">Then you see who owes whom.</p>
                ) : untaken ? (
                  <p className="text-muted-foreground">Give every line to somebody to see who owes whom.</p>
                ) : result.transfers.length ? (
                  <ul className="grid gap-2 border-t border-border pt-3">
                    {result.transfers.map((t) => (
                      <li key={`${t.from}-${t.to}`} className="flex items-center gap-2">
                        <span className="min-w-0 truncate font-medium">{nameOf(t.from)}</span>
                        <Arrow />
                        <span className="sr-only">gives</span>
                        <span className="min-w-0 flex-1 truncate font-medium">{nameOf(t.to)}</span>
                        <span className="flex-none font-semibold tabular-nums">{money(t.amount)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">All square. Nobody owes anything.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("h-7 max-w-full cursor-pointer truncate rounded-full px-3 text-[12.5px] font-medium shadow-[inset_0_0_0_1px_var(--border)] transition-colors duration-(--su-dur-fast) pointer-coarse:h-9", on ? "bg-foreground text-background shadow-none" : "text-muted-foreground hover:bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] hover:text-foreground", focusRing)}>
      {children}
    </button>
  );
}

/** One line of the bill with the people it can go to. */
function Line({ item, people, money, editable, onShares, onRemove }: { item: BillItem; people: readonly BillPerson[]; money: (minor: number) => string; editable: boolean; onShares: (shares: Record<string, number>) => void; onRemove: () => void }) {
  const on = people.filter((p) => (item.shares[p.id] ?? 0) > 0);
  const parts = on.reduce((n, p) => n + item.shares[p.id]!, 0);
  const even = on.every((p) => item.shares[p.id] === item.shares[on[0]!.id]);
  const set = (id: string, n: number) => {
    const next = { ...item.shares };
    if (n > 0) next[id] = n;
    else delete next[id];
    onShares(next);
  };
  const says = !on.length ? "Nobody yet" : on.length === 1 ? on[0]!.name : even ? `${on.length} people, about ${money(Math.round(item.amount / on.length))} each` : `${parts} parts`;
  return (
    <div className="px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-[14px] leading-snug font-medium [overflow-wrap:anywhere]">
            {item.quantity !== undefined && item.quantity > 1 && <span className="text-muted-foreground tabular-nums">{item.quantity} × </span>}
            {item.name}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12.5px]">
            <span className={on.length ? "text-muted-foreground" : "text-amber-700 dark:text-amber-300"}>{says}</span>
            {people.length > 1 && (
              <Popover
                align="start"
                aria-label={`Parts of ${item.name}`}
                className="w-60 p-3"
                trigger={
                  <button type="button" aria-label={`Uneven parts of ${item.name}`} className={cn("-my-1 cursor-pointer rounded-md px-1 py-1 text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground pointer-coarse:-my-2 pointer-coarse:py-2", focusRing)}>
                    Uneven
                  </button>
                }
              >
                <p className="mb-2 text-[12.5px] leading-snug text-muted-foreground">Who had more of it? Give them more parts.</p>
                <ul className="grid gap-1">
                  {people.map((p) => {
                    const n = item.shares[p.id] ?? 0;
                    return (
                      <li key={p.id} className="flex items-center gap-1 text-[13px]">
                        <span className="min-w-0 flex-1 truncate">{p.name}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Fewer parts for ${p.name}`}
                          aria-disabled={!n || undefined}
                          onClick={() => n && set(p.id, n - 1)}
                          className={cn(!n && "opacity-40")}
                          icon={
                            <svg {...S}>
                              <path d="M3.5 8h9" />
                            </svg>
                          }
                        />
                        <span role="status" className="w-5 text-center font-medium tabular-nums">
                          {n}
                        </span>
                        <Button variant="ghost" size="sm" aria-label={`More parts for ${p.name}`} onClick={() => set(p.id, Math.min(99, n + 1))} icon={<Plus />} />
                      </li>
                    );
                  })}
                </ul>
              </Popover>
            )}
          </span>
        </span>
        <span className="flex flex-none items-center gap-1">
          <span className="text-[14px] font-medium tabular-nums">{money(item.amount)}</span>
          {editable && <Button variant="ghost" size="xs" aria-label={`Take ${item.name} off the bill`} className="-me-1.5" onClick={(e) => {
            focusBeside(e.currentTarget);
            onRemove();
          }} icon={<Cross />} />}
        </span>
      </div>
      {people.length > 0 && (
        <div role="group" aria-label={`Who had ${item.name}?`} className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {people.map((p) => {
            const n = item.shares[p.id] ?? 0;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={n > 0}
                aria-label={n > 1 ? `${p.name}, ${n} parts` : p.name}
                title={p.name}
                onClick={() => set(p.id, n ? 0 : 1)}
                className={cn(
                  "relative flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-full py-1 ps-1 pe-2.5 text-[12.5px] font-medium transition-[background-color,box-shadow,color] duration-(--su-dur-fast) motion-reduce:transition-none pointer-coarse:h-10",
                  n ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_9%,transparent)] text-foreground shadow-[inset_0_0_0_1.5px_var(--su-accent,var(--primary))]" : "text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] hover:bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] hover:text-foreground",
                  focusRing,
                )}
              >
                <Avatar label={p.name} src={p.avatar} size="sm" shape="circle" decorative className={cn(!n && p.avatar && "opacity-60 grayscale")} />
                <span className="max-w-32 truncate">{p.name}</span>
                {n > 1 && <span className="tabular-nums">×{n}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SplitBill;
