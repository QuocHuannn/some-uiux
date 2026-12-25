"use client";
/** @registry part-of="template-parcel-tracking" */
/* What can be done with the parcel: another day, a neighbour, a collection point, or a search for it. Whatever is chosen shows in the drawing before it is sent. */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { CardInput, EMPTY_CARD_INPUT, type CardInputDetails, type CardInputHandle, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { PhoneInput } from "@/components/ui/some-uiux/phone-input/phone-input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import type { Courier, Instruction, MissingReport, Parcel } from "./parcel-tracking-data";
import { clockText, customsSum, dayText, dayWord, deliveryDays, fits, locked, neighbourProblem, percent, pointName, readyAt, stopsAhead, type Clock } from "./parcel-tracking-utils";
import { useFocusAfter } from "./use-focus-after";

export type Money = (minor: number) => string;
export const DISPLAY = "[font-family:var(--display)] font-bold tracking-[-0.025em]";
export const H2 = cn(DISPLAY, "text-[25px] leading-[1.15] text-balance @min-[44rem]/vans:text-[30px]");

const said = (e: unknown, otherwise: string) => (e instanceof Error && e.message ? e.message : otherwise);

/* ── The code on the label ── */

export function DoorCode({ courier: c, onVerify, why, hint }: { courier: Courier; onVerify: (code: string) => Promise<boolean>; /** What the code is for here. Default: the choices. */ why?: { text: string; go: string }; hint?: string }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const field = useRef<HTMLInputElement>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const typed = code.replace(/\s/g, "");
    if (typed.length !== c.door.length) {
      setError(`That’s ${typed.length || "no"} ${typed.length === 1 ? "character" : "characters"}. We need ${c.door.length}.`);
      field.current?.focus();
      return;
    }
    setBusy(true);
    try {
      if (!(await onVerify(typed))) {
        setError("That’s not what is on the label. Check the last part of the address.");
        setBusy(false);
        field.current?.focus();
      }
    } catch (err) {
      setError(said(err, "We couldn’t check that just now. Try once more."));
      setBusy(false);
    }
  };
  return (
    <form noValidate onSubmit={submit} className="mt-5 max-w-[26rem]">
      <p className="text-[16px] leading-relaxed">Anybody can look up a number. {why?.text ?? "To change something, show us you have the label."}</p>
      <FormField label={c.door.label} error={error} hint={hint ? `${c.door.hint} ${hint}` : c.door.hint} className="mt-5">
        <Input
          ref={field}
          size="lg"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(undefined);
          }}
          className="uppercase"
        />
      </FormField>
      <Button type="submit" size="lg" loading={busy} className="mt-3">
        {why?.go ?? "Unlock the choices"}
      </Button>
    </form>
  );
}

/* ── The choices ── */

export interface ActionsProps {
  courier: Courier;
  parcel: Parcel;
  now: Clock;
  onPreview: (i: Instruction | null) => void;
  /** Resolves when it is passed on; the page then says so. */
  onChange: (i: Instruction) => Promise<void>;
  onReport: (r: MissingReport) => Promise<void>;
}

type Choice = "day" | "neighbour" | "point" | "missing";

function Row({ title, line, open, off, onToggle, children }: { title: string; line: ReactNode; open: boolean; off?: boolean; onToggle: () => void; children?: ReactNode }) {
  const id = useId();
  return (
    <li className="border-t border-border last:border-b">
      <h3>
        <button
          type="button"
          aria-expanded={off ? undefined : open}
          aria-controls={off ? undefined : id}
          aria-disabled={off || undefined}
          onClick={off ? undefined : onToggle}
          className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-4 text-start", off ? "cursor-default" : "group cursor-pointer", focusRing)}
        >
          <span className="min-w-0">
            <span className={cn("block text-[17px] leading-snug font-semibold", off ? "text-muted-foreground" : "underline-offset-[5px] group-hover:underline")}>{title}</span>
            <span className="mt-0.5 block text-[14.500px] leading-snug text-muted-foreground">{line}</span>
          </span>
          {!off && (
            <svg viewBox="0 0 20 20" aria-hidden="true" className={cn("size-5 flex-none transition-transform duration-(--su-dur-base) motion-reduce:transition-none", open && "rotate-180")}>
              <path d="M4 7.500 10 13.500 16 7.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </h3>
      {!off && (
        <Fold open={open} className="-mx-1.5">
          <div id={id} className="px-1.5 pt-1 pb-6">
            {children}
          </div>
        </Fold>
      )}
    </li>
  );
}

export function Actions({ courier: c, parcel: p, now, onPreview, onChange, onReport }: ActionsProps) {
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter();
  const [open, setOpen] = useState<Choice | null>(null);
  const [day, setDay] = useState("");
  const [point, setPoint] = useState("");
  const [who, setWho] = useState({ name: "", line: "" });
  const [report, setReport] = useState<MissingReport>({ what: "gone", looked: false, phone: "", note: "" });
  const [phoneOk, setPhoneOk] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState<Choice | "door" | null>(null);
  const [refused, setRefused] = useState<string | null>(null);

  const lock = locked(p, c);
  /* The van can get too close while a form is open. It folds away then, and the focus goes to the sentence that says why. */
  useEffect(() => {
    if (lock !== "near" || !open) return;
    const held = document.activeElement;
    if (!held || held === document.body) root.current?.querySelector<HTMLElement>("[data-near]")?.focus({ preventScroll: true });
  }, [lock, open]);
  const usual = deliveryDays(now.day, p.until, c, 1)[0];
  const days = deliveryDays(now.day, p.until, c, 5).filter((d) => !(d === p.day && p.plan.kind !== "point" && p.place !== "van"));
  const wrong = neighbourProblem(who.name, who.line, p);
  const word = (d: string) => dayWord(d, now.day, c.locale);
  const long = (d: string) => dayText(d, c.locale);
  const points = c.points.map((at) => ({ at, ready: readyAt(p, at, now, c), room: fits(p, at) }));

  const show = (what: Choice) => {
    const next = open === what ? null : what;
    setOpen(next);
    setTried(false);
    setRefused(null);
    if (next === "day") {
      const first = days.includes(day) ? day : (days[0] ?? "");
      setDay(first);
      onPreview(first ? { kind: "day", day: first } : null);
    } else if (next === "point") {
      const first = points.find((x) => x.room && x.at.id === point) ?? points.find((x) => x.room);
      setPoint(first?.at.id ?? "");
      onPreview(first ? { kind: "point", point: first.at.id } : null);
    } else if (next === "neighbour") onPreview({ kind: "neighbour", ...who });
    else onPreview(null);
  };
  const send = async (what: Choice | "door", job: () => Promise<void>) => {
    if (busy) return;
    setBusy(what);
    setRefused(null);
    try {
      await job();
      setOpen(null);
      setTried(false);
      setWho({ name: "", line: "" });
    } catch (e) {
      setRefused(said(e, "We couldn’t reach the depot, so nothing has changed. Try again, or ring us."));
      focusAfter(() => root.current?.querySelector<HTMLElement>("[data-refused]"));
    } finally {
      setBusy(null);
    }
  };
  const type = (next: typeof who) => {
    setWho(next);
    onPreview({ kind: "neighbour", ...next });
  };
  const refusal = refused && (
    <p role="alert" tabIndex={-1} data-refused="" className="mt-4 max-w-[34rem] text-[15px] leading-relaxed font-medium text-(--alarm) outline-none">
      {refused}
    </p>
  );
  const phone = (
    <a href={c.phone.href} className={cn("rounded-sm font-semibold whitespace-nowrap underline underline-offset-4", focusRing)}>
      {c.phone.label}
    </a>
  );
  const done = lock === "done";
  /** The day the parcel would come without the last change; nothing to offer when it comes that day anyway. */
  const back = p.place === "van" ? now.day : usual;
  const moved = p.plan.kind !== "door" && !done && !p.collect && !!back && !(p.plan.kind === "day" && p.plan.day === back);
  const soonest = points.filter((x) => x.room && x.ready).sort((a, b) => `${a.ready?.day}${clockText(a.ready?.minute ?? 0)}`.localeCompare(`${b.ready?.day}${clockText(b.ready?.minute ?? 0)}`))[0];
  const ahead = stopsAhead(p);

  return (
    <div ref={root}>
      {lock === "near" && (
        <p data-near="" tabIndex={-1} className="mb-5 max-w-[36rem] text-[16px] leading-relaxed outline-none">
          {p.van?.driver ?? "The driver"} is {ahead === 0 ? "in your street" : ahead === 1 ? "one door from yours" : `${ahead} doors from yours`} and won’t look at the screen again, so {p.plan.kind === "door" ? "nothing can be changed now" : "it stays the way you asked"}. If it’s urgent, ring {phone}.
        </p>
      )}
      {moved && lock !== "near" && (
        <div className="mb-5">
          <Button variant="secondary" size="lg" loading={busy === "door"} onClick={() => send("door", () => onChange({ kind: "door" }))}>
            {p.plan.kind === "day" ? `Bring it ${/^to/.test(word(back)) ? word(back) : `on ${dayText(back, c.locale, { weekday: "long" })}`} after all` : "Bring it to my door after all"}
          </Button>
          {!open && refusal}
        </div>
      )}
      <ul>
        {!done && !p.collect && (
          <>
            <Row title="Bring it another day" line={lock ? "Too late for today’s round" : days.length > 1 ? `${dayText(days[0] ?? "", c.locale, { weekday: "long" })} to ${long(days.at(-1) ?? "")}` : days[0] ? long(days[0]) : "There’s no other day left before it goes back"} off={!!lock || !days.length} open={open === "day"} onToggle={() => show("day")}>
              <RadioGroup
                aria-label="Day"
                variant="card"
                className="max-w-[34rem]"
                value={day}
                onValueChange={(d) => {
                  setDay(d);
                  onPreview({ kind: "day", day: d });
                }}
                options={days.map((d) => ({ value: d, label: long(d), description: word(d) === "tomorrow" ? "Tomorrow" : undefined }))}
              />
              {c.delivery.closed.some((x) => x.day > now.day && x.day <= (days.at(-1) ?? "")) && (
                <p className="mt-3 text-[14.500px] text-muted-foreground">
                  {c.delivery.closed
                    .filter((x) => x.day > now.day && x.day <= (days.at(-1) ?? ""))
                    .map((x) => `No vans on ${long(x.day)}, ${x.why}.`)
                    .join(" ")}
                </p>
              )}
              <Button size="lg" className="mt-4" loading={busy === "day"} disabled={!day} onClick={() => send("day", () => onChange({ kind: "day", day }))}>
                {day ? `Bring it ${word(day) === "tomorrow" ? "tomorrow" : `on ${dayText(day, c.locale, { weekday: "long", day: "numeric" })}`}` : "Choose a day"}
              </Button>
              {open === "day" && refusal}
            </Row>
            <Row title="Leave it with a neighbour" line={p.signature ? "Not this one: the sender wants your own signature" : lock ? "Too late for today’s round" : "Somebody the driver can ask for by name"} off={!!lock || p.signature} open={open === "neighbour"} onToggle={() => show("neighbour")}>
              <form
                noValidate
                className="grid max-w-[34rem] grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-1 @min-[34rem]/vans:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setTried(true);
                  const bad = wrong.name ? "neighbour" : wrong.line ? "neighbour-door" : null;
                  if (bad) return e.currentTarget.querySelector<HTMLElement>(`[name="${bad}"]`)?.focus();
                  void send("neighbour", () => onChange({ kind: "neighbour", name: who.name.trim(), line: who.line.trim() }));
                }}
              >
                <FormField label="Their name" error={tried ? wrong.name : undefined} reserve>
                  <Input size="lg" name="neighbour" autoComplete="off" value={who.name} maxLength={60} onChange={(e) => type({ ...who, name: e.target.value })} />
                </FormField>
                <FormField label="Their door" hint={`Like yours: ${p.to.line}`} error={tried ? wrong.line : undefined} reserve>
                  <Input size="lg" name="neighbour-door" autoComplete="off" value={who.line} maxLength={80} onChange={(e) => type({ ...who, line: e.target.value })} />
                </FormField>
                <div className="min-w-0 pt-2 @min-[34rem]/vans:col-span-2">
                  <Button type="submit" size="lg" loading={busy === "neighbour"}>
                    {who.name.trim() && who.name.trim().length < 22 ? `Leave it with ${who.name.trim()}` : "Leave it with them"}
                  </Button>
                  <p className="mt-3 text-[14.500px] text-muted-foreground">If they’re out too, it goes back on the van and we ask you again.</p>
                </div>
              </form>
              {open === "neighbour" && refusal}
            </Row>
            <Row title="I’ll collect it" line={lock ? "Too late for today’s round" : soonest?.ready ? `From ${clockText(soonest.ready.minute)} ${word(soonest.ready.day)}, at ${pointName(soonest.at)}` : `${c.points.length} places to choose from`} off={!!lock} open={open === "point"} onToggle={() => show("point")}>
              <RadioGroup
                aria-label="Collection point"
                variant="card"
                className="max-w-[34rem]"
                value={point}
                onValueChange={(id) => {
                  setPoint(id);
                  onPreview({ kind: "point", point: id });
                }}
                options={points.map(({ at, ready, room }) => ({
                  value: at.id,
                  disabled: !room,
                  label: `${at.name}, ${at.away}`,
                  description: room ? `${at.line}. ${ready ? `From ${clockText(ready.minute)} ${word(ready.day)}, open until ${clockText(ready.until)}.` : "Ring first for the hours."}` : (at.note ?? "Yours is too big for this one."),
                }))}
              />
              <Button size="lg" className="mt-4" loading={busy === "point"} disabled={!point} onClick={() => send("point", () => onChange({ kind: "point", point }))}>
                I’ll collect it there
              </Button>
              <p className="mt-3 max-w-[34rem] text-[14.500px] text-muted-foreground">You get a code when it’s there. It keeps for {c.keeps} days.</p>
              {open === "point" && refusal}
            </Row>
          </>
        )}
        <Row
          title={done ? "It isn’t there, or something’s wrong" : "Report it missing"}
          line={p.search ? `${c.search.name} is already looking, reference ${p.search.ref}` : done ? `${c.search.name} looks for it and answers within ${c.search.days} working days` : p.collect ? `Ask at the counter first, then ring ${c.phone.label}` : p.place === "van" ? "Not missing yet: we know which shelf of the van it’s on" : p.place === "customs" ? "Not missing: customs has it in a cage" : "Not missing: it’s on our shelf"}
          off={!done || !!p.search}
          open={open === "missing"}
          onToggle={() => show("missing")}
        >
          <form
            noValidate
            className="grid max-w-[34rem] grid-cols-[minmax(0,1fr)] gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
              if (report.what === "gone" && !report.looked) return e.currentTarget.querySelector<HTMLElement>('input[type="checkbox"]')?.focus();
              if (!phoneOk) return e.currentTarget.querySelector<HTMLElement>('input[type="tel"]')?.focus();
              void send("missing", () => onReport(report));
            }}
          >
            <RadioGroup
              legend="What’s wrong?"
              value={report.what}
              onValueChange={(v) => setReport({ ...report, what: v as MissingReport["what"] })}
              options={[
                { value: "gone", label: "It isn’t there" },
                { value: "damaged", label: "It’s damaged, or something is missing from it" },
                { value: "wrong", label: "It’s somebody else’s parcel" },
              ]}
            />
            {report.what === "gone" && (
              <div>
                <Checkbox checked={report.looked} onChange={(e) => setReport({ ...report, looked: e.target.checked })} label={p.place === "neighbour" ? `I’ve asked ${p.handed?.to ?? "the neighbour"}` : "I’ve looked by the bins, in the shed and next door"} aria-invalid={tried && !report.looked ? true : undefined} />
                {tried && !report.looked && <p className="mt-1.5 text-[13.500px] text-(--alarm)">Do that first, please. Four in five turn up that way.</p>}
              </div>
            )}
            <FormField label="A number we can ring" error={tried && !phoneOk ? "We need a full number to ring you back" : undefined}>
              <PhoneInput
                size="lg"
                defaultCountry={c.locale.split("-")[1] ?? "IE"}
                value={report.phone}
                onValueChange={(v, info) => {
                  setReport({ ...report, phone: v });
                  setPhoneOk(info.complete);
                }}
              />
            </FormField>
            <FormField label="Anything that helps" optional>
              <Textarea rows={3} maxLength={500} value={report.note} onChange={(e) => setReport({ ...report, note: e.target.value })} />
            </FormField>
            <div>
              <Button type="submit" size="lg" loading={busy === "missing"}>
                {report.what === "gone" ? "Start looking" : "Tell us"}
              </Button>
              {open === "missing" && refusal}
            </div>
          </form>
        </Row>
      </ul>
    </div>
  );
}

/* ── Customs ── */

export function CustomsBill({ courier: c, parcel: p, money, onPay }: { courier: Courier; parcel: Parcel; money: Money; onPay: (total: number, card: CardInputDetails) => Promise<void> }) {
  const card = useRef<CardInputHandle>(null);
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [details, setDetails] = useState<CardInputDetails | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const held = p.customs;
  if (!held) return null;
  const sum = customsSum(held.goods, held.postage, c);
  const rows: [string, string, string?][] = [
    [held.what, money(held.goods), "What the sender wrote on the form"],
    ["Postage", money(held.postage)],
    ...(sum.duty ? ([["Duty", money(sum.duty), `${percent(c.customs.dutyRate)} of the goods, because they’re over ${money(c.customs.dutyFrom)}`]] as [string, string, string][]) : []),
    [c.customs.taxName, money(sum.tax), `${percent(c.customs.taxRate)} of ${money(held.goods + held.postage + sum.duty)}`],
    ["Our fee for the paperwork", money(sum.fee)],
  ];
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefused(null);
    if (!details?.complete) return card.current?.focus();
    setBusy(true);
    try {
      await onPay(sum.total, details);
    } catch (err) {
      setRefused(said(err, "We couldn’t reach the card company. Nothing has been taken."));
      setBusy(false);
      requestAnimationFrame(() => card.current?.focus("number"));
    }
  };
  return (
    <form noValidate onSubmit={submit} aria-label="Pay customs" className="max-w-[34rem]">
      <dl className="mt-5 text-[16px]">
        {rows.map(([k, v, why], i) => (
          <div key={k} className={cn("grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 border-t border-border py-2.5", i < 2 && "text-muted-foreground")}>
            <dt>
              {k}
              {why && <span className="block text-[14px] leading-snug text-muted-foreground">{why}</span>}
            </dt>
            <dd className="tabular-nums">{i < 2 ? `(${v})` : v}</dd>
          </div>
        ))}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 border-t-2 border-foreground py-3 text-[18px] font-semibold">
          <dt>To pay</dt>
          <dd className="tabular-nums">{money(sum.total)}</dd>
        </div>
      </dl>
      <p className="mt-1 mb-6 text-[14.500px] leading-relaxed text-muted-foreground">
        The figures in brackets are what it’s worth, not part of what you pay. Is one of them wrong? Ring{" "}
        <a href={c.phone.href} className={cn("rounded-sm font-semibold whitespace-nowrap text-foreground underline underline-offset-4", focusRing)}>
          {c.phone.label}
        </a>{" "}
        before you pay.
      </p>
      <CardInput
        ref={card}
        size="lg"
        label="Card"
        value={value}
        onChange={(v, d) => {
          setValue(v);
          setDetails(d);
          setRefused(null);
        }}
        showErrors={tried}
      />
      {c.demo?.card && <p className="mt-2 text-[14px] text-muted-foreground">{c.demo.card}</p>}
      {refused && (
        <p role="alert" className="mt-4 text-[15px] leading-relaxed font-medium text-(--alarm)">
          {refused}
        </p>
      )}
      <Button type="submit" size="lg" loading={busy} className="mt-5 w-full @min-[34rem]/vans:w-auto">
        Pay {money(sum.total)} and let it go
      </Button>
    </form>
  );
}
