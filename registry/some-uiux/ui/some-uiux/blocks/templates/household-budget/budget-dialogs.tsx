"use client";
/** @registry part-of="template-household-budget" */
/* The six things to do with the money. Each form shows the loaf as it would be, with the old one in outline, while you type. */
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { DatePicker } from "@/components/ui/some-uiux/date-picker";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { MoneyInput } from "@/components/ui/some-uiux/money-input/money-input";
import { ResponsiveDialog } from "@/components/ui/some-uiux/responsive-dialog/responsive-dialog";
import { Select } from "@/components/ui/some-uiux/select";
import type { Every, Household } from "./household-budget-data";
import { LOAF, addDays, apply, available, cut, dayText, dayWord, debt, dueBefore, moveProblem, nextLoaf, split, type Change, type Cut } from "./household-budget-utils";
import { Loaf } from "./loaf";

export type Money = (minor: number) => string;
export type Sheet = { kind: "add" } | { kind: "move"; from?: string; to?: string } | { kind: "bill" } | { kind: "size"; day?: string } | { kind: "settle" } | { kind: "payday" };

/** The size of an ordinary day after today; with none left, what is left of today. */
export const perDay = (c: Cut) => (c.rest.find((s) => !s.fixed) ?? c.rest[0])?.amount ?? c.today.left;

interface FormProps {
  h: Household;
  today: string;
  money: Money;
  full: number;
  me: string;
  /** Saves it. A rejection keeps the form open. */
  onSave: (c: Change, words: string) => Promise<void>;
}

/** Before and after, as a small loaf and a sentence. */
function Preview({ h, today, money, full, change, children }: Pick<FormProps, "h" | "today" | "money" | "full"> & { change: Change | null; children?: ReactNode }) {
  const was = useMemo(() => cut(h, today), [h, today]);
  const next = useMemo(() => (change ? cut(apply(h, change), today) : was), [h, change, today, was]);
  const [a, b] = [perDay(was), perDay(next)];
  const last = !next.rest.length;
  const todays = next.today.left !== was.today.left && !last;
  return (
    <div className="-mx-5 border-y border-border bg-(--linen) px-5 pt-3 pb-3 text-(--linen-ink)">
      <Loaf small cut={next} before={next.safe === was.safe ? undefined : was} today={today} locale={h.locale} money={money} full={full} className="h-[98px]" />
      <p role="status" className="mt-1 text-[14.500px] leading-snug text-balance">
        {next.safe < 0 ? (
          <strong className="font-semibold text-(--alarm)">{!change ? `You’re ${money(-next.safe)} short until payday.` : was.safe < 0 && next.safe > was.safe ? `Still ${money(-next.safe)} short until payday.` : `That’s ${money(-next.safe)} more than there is until payday.`}</strong>
        ) : a === b ? (
          todays ? (
            <>
              Today has <strong className="font-semibold">{money(next.today.left)}</strong> left. The other days stay at {money(a)}.
            </>
          ) : (
            <>
              {last ? "Today keeps" : "A day stays at"} {money(a)}.
            </>
          )
        ) : (
          <>
            {last ? "Today goes" : "A day goes"} from {money(a)} to <strong className="font-semibold">{money(b)}</strong>.
          </>
        )}{" "}
        {children}
      </p>
    </div>
  );
}

function Actions({ busy, refused, children, onClose }: { busy: boolean; refused: string | null; children: ReactNode; onClose: () => void }) {
  return (
    <div className="mt-5">
      {refused && (
        <p role="alert" className="mb-3 text-[14.500px] leading-snug font-medium text-(--alarm)">
          {refused}
        </p>
      )}
      <div className="flex flex-wrap gap-2 pb-3">
        <Button type="submit" size="lg" loading={busy} className="max-w-full min-w-0 flex-1">
          <span className="truncate">{children}</span>
        </Button>
        <Button size="lg" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/** What every form shares: one submit at a time, and what to say when it is refused. */
function useSave(save: FormProps["onSave"], close: () => void) {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const run = async (c: Change, words: string) => {
    if (busy) return;
    setBusy(true);
    setRefused(null);
    try {
      await save(c, words);
      close();
    } catch (e) {
      setRefused(e instanceof Error && e.message ? e.message : "That wasn’t saved, so nothing has changed. Try again.");
      setBusy(false);
    }
  };
  return { busy, refused, run };
}

const focusFirst = (form: HTMLFormElement) => requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

/* The date picker works in local days, the household in ISO ones. */
const toDate = (iso: string) => {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function MoneyField({ h, ...rest }: { h: Household; label: string; value: number | null; onValueChange: (v: number | null) => void; error?: string; max?: number }) {
  return <MoneyInput currency={h.currency} currencies={[h.currency]} locale={h.locale} quickAdd={[]} {...rest} />;
}

const places = (h: Household, money: Money) => [{ value: LOAF, label: `The loaf, ${money(available(h, LOAF))}` }, ...h.pots.map((p) => ({ value: p.id, label: `${p.name}, ${money(p.amount)}` }))];

function MoveForm({ h, today, money, full, onSave, onClose, from: f = LOAF, to: t }: FormProps & { onClose: () => void; from?: string; to?: string }) {
  const [from, setFrom] = useState(f);
  const [to, setTo] = useState(t ?? (f === LOAF ? (h.pots[0]?.id ?? LOAF) : LOAF));
  const [amount, setAmount] = useState<number | null>(null);
  const [tried, setTried] = useState(false);
  const { busy, refused, run } = useSave(onSave, onClose);
  const name = (id: string) => (id === LOAF ? "the loaf" : (h.pots.find((p) => p.id === id)?.name ?? ""));
  const problem = moveProblem(h, from, to, amount, money);
  const same = from === to;
  const change: Change | null = amount && !same && amount <= available(h, from) ? { kind: "move", from, to, amount } : null;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (problem || !amount) return focusFirst(e.currentTarget);
    void run({ kind: "move", from, to, amount }, `${money(amount)} moved from ${name(from)} to ${name(to)}.`);
  };
  return (
    <form noValidate onSubmit={submit}>
      <Preview h={h} today={today} money={money} full={full} change={change} />
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3">
        <div className="grid min-w-0 gap-3">
          <FormField label="From">
            <Select size="lg" value={from} onChange={(e) => setFrom(e.target.value)} options={places(h, money)} />
          </FormField>
          <FormField label="To" error={tried && same ? "Choose two different places" : undefined}>
            <Select size="lg" value={to} onChange={(e) => setTo(e.target.value)} options={places(h, money)} />
          </FormField>
        </div>
        <Button
          size="lg"
          variant="secondary"
          aria-label="Swap from and to"
          className="mb-7"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
          icon={
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 4v12m0 0-3-3m3 3 3-3M14 16V4m0 0-3 3m3-3 3 3" />
            </svg>
          }
        />
      </div>
      <div className="mt-4">
        <MoneyField h={h} label="Amount" value={amount} onValueChange={setAmount} error={tried && !same ? (problem ?? undefined) : undefined} />
      </div>
      <Actions busy={busy} refused={refused} onClose={onClose}>
        {change ? `Move ${money(change.kind === "move" ? change.amount : 0)}` : "Move it"}
      </Actions>
    </form>
  );
}

const EVERY: { value: Every; label: string }[] = [
  { value: "once", label: "Only once" },
  { value: "week", label: "Every week" },
  { value: "two weeks", label: "Every two weeks" },
  { value: "month", label: "Every month" },
  { value: "year", label: "Every year" },
];

function BillForm({ h, today, money, full, onSave, onClose }: FormProps & { onClose: () => void }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [due, setDue] = useState<string | null>(null);
  const [every, setEvery] = useState<Every>("month");
  const [tried, setTried] = useState(false);
  const { busy, refused, run } = useSave(onSave, onClose);
  const change = useMemo<Change | null>(() => (amount && due ? { kind: "bill", bill: { name: name.trim() || "Bill", amount, due, every } } : null), [amount, due, every, name]);
  const times = due ? dueBefore({ due, every }, h.pay.next).length : 0;
  const after = change ? nextLoaf(apply(h, change)) : null;
  const wrong = { name: name.trim() ? undefined : "What is it for?", amount: amount ? undefined : "How much is it?", due: due ? undefined : "When is it taken?" };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (wrong.name || !amount || !due) return focusFirst(e.currentTarget);
    void run({ kind: "bill", bill: { name: name.trim(), amount, due, every } }, `${name.trim()} is planned for ${dayWord(due, today, h.locale)}.`);
  };
  return (
    <form noValidate onSubmit={submit}>
      <Preview h={h} today={today} money={money} full={full} change={change}>
        {change && !times && after && `It comes off the next loaf, which starts at about ${money(after.perDay)} a day.`}
        {times > 1 && `It’s taken ${times} times before payday.`}
      </Preview>
      <div className="mt-4 grid gap-4">
        <FormField label="What for" error={tried ? wrong.name : undefined}>
          <Input size="lg" value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </FormField>
        <MoneyField h={h} label="Amount" value={amount} onValueChange={setAmount} error={tried ? wrong.amount : undefined} />
        <div className="grid gap-4 @min-[30rem]/bill:grid-cols-2">
          <FormField label="Taken on" error={tried ? wrong.due : undefined} hint={due ? dayText(due, h.locale) : undefined}>
            <DatePicker
              size="lg"
              locale={h.locale}
              quickPicks={false}
              min={toDate(today)}
              value={due ? toDate(due) : null}
              onValueChange={(d) => setDue(d ? toIso(d) : null)}
            />
          </FormField>
          <FormField label="How often">
            <Select size="lg" value={every} onChange={(e) => setEvery(e.target.value as Every)} options={EVERY} />
          </FormField>
        </div>
      </div>
      <Actions busy={busy} refused={refused} onClose={onClose}>
        Plan it
      </Actions>
    </form>
  );
}

function AddForm({ h, today, money, full, me, onSave, onClose }: FormProps & { onClose: () => void }) {
  const [shop, setShop] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [day, setDay] = useState<string | null>(today);
  const [paidBy, setPaidBy] = useState("joint");
  const [to, setTo] = useState(LOAF);
  const [tried, setTried] = useState(false);
  const { busy, refused, run } = useSave(onSave, onClose);
  const joint = paidBy === "joint";
  const payer = h.people.find((p) => p.id === paidBy);
  const change = useMemo<Change | null>(() => (amount && day ? { kind: "add", purchase: { day, shop: shop.trim() || "Something", amount, paidBy }, to: joint ? to : "split" } : null), [amount, day, joint, paidBy, shop, to]);
  const pot = joint ? h.pots.find((p) => p.id === to) : undefined;
  const from = day === today ? "today’s slice" : "the loaf";
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (!shop.trim() || !amount || !change) return focusFirst(e.currentTarget);
    void run(change, `${shop.trim()}, ${money(amount)}, is ${!joint ? "shared between you" : !pot?.amount ? `off ${from}` : pot.amount < amount ? `off ${from}, less ${money(pot.amount)} out of ${pot.name}` : `out of ${pot.name}`}.`);
  };
  const parts = split(amount ?? 0, h.share);
  return (
    <form noValidate onSubmit={submit}>
      <Preview h={h} today={today} money={money} full={full} change={change}>
        {joint ? (pot && amount && pot.amount < amount ? `${pot.name} only has ${money(pot.amount)}. ${from === "the loaf" ? "The loaf" : "Today’s slice"} pays the other ${money(amount - pot.amount)}.` : null) : amount ? `${payer?.name} paid, so ${h.people.find((p) => p.id !== paidBy)?.name} owes ${money(h.people[0].id === paidBy ? parts[1] : parts[0])} of it.` : null}
      </Preview>
      <div className="mt-4 grid gap-4">
        <MoneyField h={h} label="How much" value={amount} onValueChange={setAmount} error={tried && !amount ? "How much was it?" : undefined} />
        <FormField label="Where" error={tried && !shop.trim() ? "A shop, or what it was" : undefined}>
          <Input size="lg" value={shop} maxLength={60} autoComplete="off" onChange={(e) => setShop(e.target.value)} />
        </FormField>
        <div className="grid gap-4 @min-[30rem]/bill:grid-cols-2">
          <FormField label="Paid with">
            <Select size="lg" value={paidBy} onChange={(e) => setPaidBy(e.target.value)} options={[{ value: "joint", label: "The joint card" }, ...h.people.map((p) => ({ value: p.id, label: p.id === me ? "My own card" : `${p.name}’s own card` }))]} />
          </FormField>
          {joint && (
            <FormField label="Comes out of">
              <Select size="lg" value={to} onChange={(e) => setTo(e.target.value)} options={places(h, money)} />
            </FormField>
          )}
          <FormField label="When" error={tried && !day ? "Which day was it?" : undefined} hint={day ? undefined : "Today or before"}>
            <DatePicker size="lg" locale={h.locale} quickPicks={false} min={toDate(h.lastPay.day)} max={toDate(today)} value={day ? toDate(day) : null} onValueChange={(d) => setDay(d ? toIso(d) : null)} />
          </FormField>
        </div>
      </div>
      <Actions busy={busy} refused={refused} onClose={onClose}>
        Put it in
      </Actions>
    </form>
  );
}

function SizeForm({ h, today, money, full, onSave, onClose, day: d }: FormProps & { onClose: () => void; day?: string }) {
  const now = cut(h, today);
  const saturday = now.rest.find((s) => new Date(`${s.day}T00:00:00Z`).getUTCDay() === 6);
  const [day, setDay] = useState(d ?? saturday?.day ?? now.rest[0]?.day ?? addDays(today, 1));
  const at = (iso: string) => now.rest.find((s) => s.day === iso)?.amount ?? 0;
  const [amount, setAmount] = useState<number | null>(h.sizes[day] ?? at(day));
  const [tried, setTried] = useState(false);
  const { busy, refused, run } = useSave(onSave, onClose);
  const most = Math.max(0, now.safe - now.today.left);
  const over = amount !== null && amount > most;
  const problem = amount === null ? "How thick?" : over ? `There’s ${money(most)} after today, for every day together` : null;
  const change: Change | null = amount !== null && !over ? { kind: "size", day, amount } : null;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (problem || amount === null) return focusFirst(e.currentTarget);
    void run({ kind: "size", day, amount }, `${dayText(day, h.locale, { weekday: "long" })} is cut to ${money(amount)}.`);
  };
  return (
    <form noValidate onSubmit={submit}>
      <Preview h={h} today={today} money={money} full={full} change={change}>
        {change && amount !== at(day) && `${dayText(day, h.locale, { weekday: "long" })} gets ${money(amount ?? 0)}.`}
      </Preview>
      <div className="mt-4 grid gap-4">
        <FormField label="Which day">
          <Select
            size="lg"
            value={day}
            onChange={(e) => {
              setDay(e.target.value);
              setAmount(h.sizes[e.target.value] ?? at(e.target.value));
            }}
            options={now.rest.map((s) => ({ value: s.day, label: `${dayText(s.day, h.locale)}${s.fixed ? ", cut to size" : ""}` }))}
          />
        </FormField>
        <MoneyField h={h} label="Its slice" value={amount} onValueChange={setAmount} error={tried || over ? (problem ?? undefined) : undefined} />
        {h.sizes[day] !== undefined && (
          <Button variant="secondary" size="lg" onClick={() => run({ kind: "size", day, amount: null }, `${dayText(day, h.locale, { weekday: "long" })} is like the other days again.`)}>
            Cut it like the other days
          </Button>
        )}
      </div>
      <Actions busy={busy} refused={refused} onClose={onClose}>
        Cut it
      </Actions>
    </form>
  );
}

function SettleForm({ h, today, money, me, onSave, onClose }: FormProps & { onClose: () => void }) {
  const d = debt(h);
  const [amount, setAmount] = useState<number | null>(d?.amount ?? null);
  const [tried, setTried] = useState(false);
  const { busy, refused, run } = useSave(onSave, onClose);
  if (!d) return <p className="py-6 text-[16px]">You’re even. There’s nothing to settle.</p>;
  const who = (id: string, name: string) => (id === me ? "you" : name);
  const over = amount !== null && amount > d.amount;
  const problem = !amount ? "How much?" : over ? `It’s only ${money(d.amount)}` : null;
  const rest = d.amount - (amount ?? 0);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (problem || !amount) return focusFirst(e.currentTarget);
    void run({ kind: "settle", from: d.from.id, to: d.to.id, amount, day: today }, rest ? `${money(amount)} settled, ${money(rest)} still open.` : "Settled. You’re even.");
  };
  return (
    <form noValidate onSubmit={submit}>
      <p className="mb-4 text-[15.500px] leading-relaxed">
        {d.from.id === me ? `Send it to ${d.to.name} from your own account, then write it down here.` : `When ${d.from.name}’s money has arrived in your own account, write it down here.`} The loaf stays as it is: this is between you two.
      </p>
      <MoneyField h={h} label={`From ${who(d.from.id, d.from.name)} to ${who(d.to.id, d.to.name)}`} value={amount} onValueChange={setAmount} error={tried || over ? (problem ?? undefined) : undefined} />
      {!problem && rest > 0 && (
        <p role="status" className="mt-2 text-[14.500px] text-muted-foreground">
          {money(rest)} stays open.
        </p>
      )}
      <Actions busy={busy} refused={refused} onClose={onClose}>
        {d.from.id === me ? "I’ve sent it" : "It’s arrived"}
      </Actions>
    </form>
  );
}

function PaydayForm({ h, today, money, full, onSave, onClose }: FormProps & { onClose: () => void }) {
  const [amount, setAmount] = useState<number | null>(h.pay.amount);
  const [tried, setTried] = useState(false);
  const { busy, refused, run } = useSave(onSave, onClose);
  const change = useMemo<Change | null>(() => (amount ? { kind: "payday", amount, day: today } : null), [amount, today]);
  const until = change ? apply(h, change).pay.next : null;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (!change || !until) return focusFirst(e.currentTarget);
    void run(change, `The pay is in. The new loaf lasts until ${dayText(until, h.locale)}.`);
  };
  return (
    <form noValidate onSubmit={submit}>
      <Preview h={h} today={today} money={money} full={full} change={change}>
        {until && `It has to last until ${dayText(until, h.locale)}.`}
      </Preview>
      <div className="mt-4">
        <MoneyField h={h} label="How much came in" value={amount} onValueChange={setAmount} error={tried && !amount ? "How much was it?" : undefined} />
      </div>
      <p className="mt-3 text-[14.500px] leading-relaxed text-muted-foreground">Bills until then are taken off already. Anything for the pots you move yourself.</p>
      <Actions busy={busy} refused={refused} onClose={onClose}>
        Cut the new loaf
      </Actions>
    </form>
  );
}

export function BudgetDialog({ sheet, onClose, className, ...form }: FormProps & { sheet: Sheet | null; onClose: () => void; className?: string }) {
  /** The title of the last one stays while the dialog leaves. */
  const [shown, setShown] = useState<Sheet | null>(sheet);
  if (sheet && sheet !== shown) setShown(sheet);
  const props = { ...form, onClose };
  const title = { add: "Something bought", move: "Move money", bill: "Plan a bill", size: "Cut a day to size", settle: "Settle up", payday: "The pay is in" }[shown?.kind ?? "add"];
  return (
    <ResponsiveDialog open={!!sheet} onOpenChange={(open) => !open && onClose()} title={title} size="md" className={cn("text-[15px]", className)} bodyClassName="@container/bill px-5 pt-2 pb-2">
      {sheet?.kind === "add" && <AddForm {...props} />}
      {sheet?.kind === "move" && <MoveForm {...props} from={sheet.from} to={sheet.to} />}
      {sheet?.kind === "bill" && <BillForm {...props} />}
      {sheet?.kind === "size" && <SizeForm {...props} day={sheet.day} />}
      {sheet?.kind === "settle" && <SettleForm {...props} />}
      {sheet?.kind === "payday" && <PaydayForm {...props} />}
    </ResponsiveDialog>
  );
}
