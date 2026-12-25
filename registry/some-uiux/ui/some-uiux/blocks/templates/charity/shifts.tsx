"use client";
/** @registry part-of="template-charity" */
/* The rota: every shift is a short line with a pair of pegs for each place. Bare pegs are free, and taking a place hangs something of yours there. */
import { useRef, useState, type FormEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { PhoneInput } from "@/components/ui/some-uiux/phone-input/phone-input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { Switch } from "@/components/ui/some-uiux/switch";
import type { Charity, Shift, Signup } from "./charity-data";
import { calendarFile, dayLabel, download, freeIn, freeOn, shiftState, signupProblem, type Clock } from "./charity-utils";
import { H2, H3 } from "./give";
import { useFocusAfter } from "./use-focus-after";
import { PegRow } from "./washing-line";

export interface RotaProps {
  charity: Charity;
  status: "loading" | "error" | "ready";
  shifts: Shift[];
  now: Clock | null;
  mine: Signup[];
  onRetry: () => void;
  /** Takes the places. Reject with an Error when somebody was faster; the rota is read again. */
  onSignup: (s: Signup) => Promise<void>;
  onCancel: (s: Signup) => Promise<void>;
  /** After the confirmation has closed: the place is free again. */
  onCancelled: (s: Signup) => void;
}

const FIRST = 5;

export function Rota({ charity: c, status, shifts, now, mine, onRetry, onSignup, onCancel, onCancelled }: RotaProps) {
  const root = useRef<HTMLElement>(null);
  const [onlyFree, setOnlyFree] = useState(false);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  /** Who is asking, kept from one shift to the next. */
  const [me, setMe] = useState({ name: "", phone: "", phoneOk: false });

  const roleName = (id: string) => c.shifts.roles.find((r) => r.id === id)?.name ?? id;
  const live = shifts.filter((s) => shiftState(s, now, c.shifts.closes) !== "gone");
  const fits = live.filter((s) => !onlyFree || shiftState(s, now, c.shifts.closes) === "open" || mine.some((m) => m.shift.id === s.id));
  const shown = all ? fits : fits.slice(0, FIRST);
  const focusAfter = useFocusAfter();
  const focus = (sel: string) => focusAfter(() => root.current?.querySelector<HTMLElement>(sel));

  return (
    <section ref={root} id="shifts" aria-labelledby="shifts-title" className="scroll-mt-4 bg-(--sheet)">
      <div className="mx-auto max-w-[84rem] px-5 py-16 @min-[44rem]/line:px-10 @min-[44rem]/line:py-20">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <div className="min-w-0">
            <h2 id="shifts-title" tabIndex={-1} className={cn(H2, "outline-none")}>
              {c.shifts.title}
            </h2>
            <p className="mt-4 max-w-[58ch] text-[16px] leading-relaxed">{c.shifts.lead}</p>
          </div>
          {live.length > 0 && <Switch checked={onlyFree} onCheckedChange={setOnlyFree} label="Only shifts with a place" />}
        </div>
        <p role="status" className="sr-only">
          {said}
        </p>

        {status === "loading" && (
          <div aria-busy="true" aria-label="Reading the rota" className="mt-10">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="grid gap-4 border-t border-(--rule) py-6 @min-[60rem]/line:grid-cols-[17rem_minmax(0,1fr)_10rem]">
                <Skeleton className="h-11 w-48" />
                <Skeleton className="h-14 w-full max-w-[18rem]" />
              </div>
            ))}
          </div>
        )}
        {status === "error" && (
          <div role="alert" className="mt-10 border-t border-(--rule) pt-6">
            <p className="max-w-[52ch] text-[16px] leading-relaxed">
              The rota wouldn’t open. {c.contact.name} has it on paper too:{" "}
              <a href={c.contact.phoneHref} className={cn("rounded-sm whitespace-nowrap underline underline-offset-4", focusRing)}>
                {c.contact.phone}
              </a>
              .
            </p>
            <Button
              className="mt-4"
              size="lg"
              variant="secondary"
              onClick={() => {
                onRetry();
                focus("#shifts-title");
              }}
            >
              Try again
            </Button>
          </div>
        )}
        {status === "ready" && !fits.length && (
          <div className="mt-10 border-t border-(--rule) pt-6">
            <p className="max-w-[52ch] text-[16px] leading-relaxed">{live.length ? `Every place is taken for the next three weeks. Turn the switch off to see the shifts, and ring ${c.contact.name} if you’d like to be a reserve.` : `No shifts are planned right now. ${c.contact.name} puts new ones up on the first of the month.`}</p>
          </div>
        )}

        {status === "ready" && fits.length > 0 && (
          <ul className="mt-10 border-b border-(--rule)">
            {shown.map((s, i) => {
              const state = shiftState(s, now, c.shifts.closes);
              const own = mine.find((m) => m.shift.id === s.id);
              // Stays open when somebody else fills the shift meanwhile, so what was typed and the reason stay in sight.
              const isOpen = open === s.id && !own;
              const places = c.shifts.roles.flatMap((r) => {
                const p = s.places[r.id] ?? { total: 0, taken: 0 };
                const ours = own?.role === r.id ? own.people : 0;
                return Array.from({ length: p.total }, (_, k) => ({ key: `${r.id}-${k}`, state: k < p.taken - ours ? ("taken" as const) : k < p.taken ? ("yours" as const) : ("free" as const) }));
              });
              const left = c.shifts.roles.map((r) => `${r.name}: ${freeIn(s, r.id) ? `${freeIn(s, r.id)} free` : "full"}`).join(", ");
              const day = dayLabel(s.day, c.locale, { weekday: "long", day: "numeric", month: "long" });
              return (
                <li key={s.id} data-shift={s.id} className="border-t border-(--rule) py-6">
                  <div className="grid items-center gap-x-10 gap-y-4 @min-[60rem]/line:grid-cols-[17rem_minmax(0,1fr)_12rem]">
                    <div className="min-w-0">
                      <h3 className={H3}>{day}</h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed">
                        <span className="font-semibold tabular-nums">
                          {s.start} to {s.end}
                        </span>
                        <br />
                        {s.place}
                      </p>
                    </div>
                    <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-1">
                      <PegRow places={places} fabrics={c.fabrics} seed={i + s.day.charCodeAt(9)} />
                      <p className="text-[15px] leading-relaxed">{own ? <strong className="font-semibold">{own.people === 1 ? "You’re on this one" : `${own.people} of you are on this one`}: {roleName(own.role).toLocaleLowerCase(c.locale)}.</strong> : left}</p>
                    </div>
                    <div className="@min-[60rem]/line:justify-self-end">
                      {own ? null : state === "open" || isOpen ? (
                        <Button
                          size="lg"
                          variant={isOpen ? "ghost" : "secondary"}
                          aria-expanded={isOpen}
                          aria-label={isOpen ? undefined : `Take a place, ${day}, ${s.start}`}
                          data-take=""
                          onClick={() => {
                            setOpen(isOpen ? null : s.id);
                            if (!isOpen) focus(`[data-shift="${s.id}"] form [role=radio][tabindex="0"], [data-shift="${s.id}"] form input:not([disabled])`);
                          }}
                        >
                          {isOpen ? "Close" : "Take a place"}
                        </Button>
                      ) : (
                        <p className="text-[15px] leading-relaxed text-(--sheet-muted)">
                          {state === "full" ? "Full. " : "Starts soon. "}
                          <a href={c.contact.phoneHref} className={cn("rounded-sm underline underline-offset-4", focusRing)}>
                            Ring {c.contact.name}
                          </a>
                        </p>
                      )}
                    </div>
                  </div>
                  {isOpen && (
                    <SignupForm
                      key={s.id}
                      charity={c}
                      shift={s}
                      mine={mine}
                      me={me}
                      onMe={setMe}
                      onSubmit={async (v) => {
                        // The form may have been open for a while.
                        if (now && ["gone", "shut"].includes(shiftState(s, now, c.shifts.closes))) throw new Error(`Sign-up for this shift has closed. Ring ${c.contact.name} on ${c.contact.phone}, there may still be room.`);
                        await onSignup(v);
                        setOpen(null);
                        setSaid(`You have a place on ${day} at ${s.start}.`);
                        focus(`[data-shift="${s.id}"] [data-kept]`);
                      }}
                    />
                  )}
                  {own && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 @min-[60rem]/line:ms-[19.5rem]">
                      <p tabIndex={-1} data-kept="" className="me-3 max-w-[44ch] text-[15px] leading-relaxed outline-none">
                        {c.shifts.bring} If something comes up, give the place back so somebody else can have it.
                      </p>
                      <Button size="lg" onClick={() => download(`shift-${s.day}.ics`, "text/calendar", calendarFile(c, own, roleName(own.role), new Date()))}>
                        Add to calendar
                      </Button>
                      <ConfirmPopover
                        tone="neutral"
                        title="Give the place back?"
                        description={`${day}, ${s.start}. Somebody else can take it straight away.`}
                        confirmLabel="Give it back"
                        cancelLabel="Keep it"
                        pendingLabel="One moment"
                        doneLabel="Done"
                        errorTitle="That didn’t work"
                        retryLabel="Try again"
                        resultDuration={400}
                        onConfirm={() => onCancel(own)}
                        onDone={() => {
                          onCancelled(own);
                          setSaid("The place is free again.");
                          focus(`[data-shift="${s.id}"] [data-take]`);
                        }}
                        className="[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11"
                      >
                        Give it back
                      </ConfirmPopover>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {status === "ready" && fits.length > FIRST && !all && (
          <Button
            size="lg"
            variant="secondary"
            className="mt-6"
            onClick={() => {
              const next = fits[FIRST];
              setAll(true);
              if (next) focus(`[data-shift="${next.id}"] :is(button, a)`);
            }}
          >
            Show {fits.length - FIRST} more
          </Button>
        )}
      </div>
    </section>
  );
}

function SignupForm({ charity: c, shift: s, mine, me, onMe, onSubmit }: { charity: Charity; shift: Shift; mine: Signup[]; me: { name: string; phone: string; phoneOk: boolean }; onMe: (me: { name: string; phone: string; phoneOk: boolean }) => void; onSubmit: (v: Signup) => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  const [chosen, setRole] = useState("");
  const [people, setPeople] = useState<number | null>(1);
  const focusAfter = useFocusAfter();
  const why = useRef<HTMLParagraphElement>(null);
  const { name, phone, phoneOk } = me;
  const [sure, setSure] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  // A role somebody else has just filled is no longer a choice.
  const role = c.shifts.roles.find((r) => r.id === chosen && freeIn(s, r.id));
  const free = role ? freeIn(s, role.id) : freeOn(s);
  const many = Math.max(1, Math.min(people ?? 1, role ? free : (people ?? 1)));
  const problem = role ? signupProblem(s, role.id, many, mine) : null;
  const errors = {
    role: role ? undefined : "Pick what you’d like to do",
    sure: role?.needs && !sure ? "We can’t let you drive without this" : undefined,
    name: name.trim() ? undefined : "We need a name for the rota",
    phone: phone && phoneOk ? undefined : "We ring if the van breaks down",
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (problem === "clash") return;
    const field = errors.role ? "input[type=radio]:not([disabled]), [role=radio]" : errors.sure ? "input[type=checkbox]" : errors.name ? '[name="helper"]' : errors.phone ? "input[type=tel]" : null;
    if (field || !role) return form.current?.querySelector<HTMLElement>(field ?? "input")?.focus();
    setBusy(true);
    try {
      await onSubmit({ shift: s, role: role.id, people: many, name: name.trim(), phone });
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : `That didn’t reach us. Try again, or ring ${c.contact.name}.`);
      setBusy(false);
      // The button may be gone with the last place; the reason is what comes next.
      focusAfter(() => why.current);
    }
  };

  return (
    <form ref={form} noValidate onSubmit={submit} aria-label="Take a place" className="mt-6 grid gap-x-10 gap-y-6 rounded-[min(4px,calc(var(--radius,1rem)*99))] bg-card p-5 @min-[44rem]/line:grid-cols-2 @min-[44rem]/line:p-7 @min-[60rem]/line:ms-[19.5rem]">
      <div className="min-w-0">
        <RadioGroup legend="What would you like to do?" value={role?.id ?? ""} onValueChange={setRole} options={c.shifts.roles.map((r) => ({ value: r.id, label: `${r.name} (${freeIn(s, r.id) ? `${freeIn(s, r.id)} free` : "full"})`, description: r.line, disabled: !freeIn(s, r.id) }))} />
        {tried && errors.role && free > 0 && <p className="mt-2 text-[13.500px] font-medium text-(--alarm)">{errors.role}</p>}
        {role?.needs && (
          <div className="mt-4">
            <Checkbox checked={sure} onChange={(e) => setSure(e.target.checked)} label={role.needs} />
            {tried && errors.sure && <p className="mt-2 text-[13.500px] font-medium text-(--alarm)">{errors.sure}</p>}
          </div>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-2">
        {role && free > 1 && (
          <FormField label="How many of you?" hint={`${free} places are free`}>
            <NumberField size="lg" min={1} max={free} value={many} onValueChange={setPeople} locale={c.locale} incrementLabel="One more" decrementLabel="One fewer" className="max-w-[9rem]" />
          </FormField>
        )}
        <FormField label="Your name" required error={tried ? errors.name : undefined}>
          <Input size="lg" name="helper" autoComplete="name" value={name} onChange={(e) => onMe({ ...me, name: e.target.value })} />
        </FormField>
        <FormField label="Phone" required error={tried ? errors.phone : undefined} hint="Only if the plan changes.">
          {(control) => (
            <PhoneInput
              {...control}
              size="lg"
              defaultCountry={c.contact.phoneCountry}
              preferredCountries={[c.contact.phoneCountry]}
              value={phone}
              onValueChange={(v, info) => onMe({ ...me, phone: v, phoneOk: info.complete })}
            />
          )}
        </FormField>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 @min-[44rem]/line:col-span-2">
        <Button type="submit" size="lg" loading={busy} disabled={problem === "clash" || !free}>
          {many > 1 ? `Take ${many} places` : "Take the place"}
        </Button>
        <p ref={why} tabIndex={-1} role="alert" className="outline-none max-w-[48ch] text-[14.500px] leading-relaxed font-medium text-(--alarm) empty:hidden">
          {refusal ?? (problem === "clash" ? "You’re already on the van at that time, on another shift." : null)}
        </p>
      </div>
    </form>
  );
}
