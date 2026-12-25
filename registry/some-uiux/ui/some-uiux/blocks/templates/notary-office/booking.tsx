"use client";
/** @registry part-of="template-notary-office" */
import { useRef, useState, type FormEvent, type ReactNode, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { addDays, dayIn } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import { PhoneInput } from "@/components/ui/some-uiux/phone-input/phone-input";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import type { Act, Busy, Office, Signer, Slot, Visit } from "./notary-office-data";
import { askFor, clock, firstDay, lastDay, latestDay, listOf, longDay, messageFor, mins, spell, startOf, startsOn, visitEvent, type Plan } from "./notary-office-utils";

export const H2 = "font-(family-name:--su-display) text-[25px] leading-[1.12] font-bold text-balance @min-[48rem]/desk:text-[32px]";

/** A calendar day as the date picker holds it: that day at midnight on the visitor's own clock. */
const toDate = (day: string) => {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* ── The day and the time ── */

export interface DiaryProps {
  office: Office;
  act: Act;
  plan: Plan;
  busy: readonly Busy[];
  now: Date;
  /** The last day it has to be finished, or "". */
  by: string;
  /** The day the visit had, when it is being moved. */
  had?: string;
  day: string | null;
  onDay: (day: string) => void;
  value: Slot | null;
  onPick: (slot: Slot) => void;
}

export function Diary({ office, act, plan, busy, now, by, had, day: picked, onDay, value, onPick }: DiaryProps) {
  const first = firstDay(office, act, now, had);
  const last = by && latestDay(office, act, by) < lastDay(office, now) ? latestDay(office, act, by) : lastDay(office, now);
  // A day that fell out of reach is not shown as chosen any more.
  const day = picked && picked >= first && picked <= last ? picked : null;
  const free = (d: string) => d >= first && d <= last && startsOn(office, d, plan.minutes, plan.needsStaff, busy, now).some((s) => s.state === "open");
  const next = (() => {
    for (let d = first; d <= last; d = addDays(d, 1)) if (free(d)) return d;
    return null;
  })();
  const starts = day ? startsOn(office, day, plan.minutes, plan.needsStaff, busy, now) : [];
  const staffed = starts.filter((s) => s.state === "staff").length;
  if (last >= first && !next)
    return (
      <p className="max-w-[52ch] text-[17px] leading-relaxed">
        Nothing is free {by ? "in time" : `until ${longDay(office, last)}`}. Ring {office.contact.phone}: people move their visits, and we keep a list.
      </p>
    );
  if (last < first)
    return (
      <p className="max-w-[52ch] text-[17px] leading-relaxed">
        That’s too soon. The first day we could sign is {longDay(office, first)}
        {act.done > 0 ? `, and it takes ${act.done} working ${act.done === 1 ? "day" : "days"} to finish after that` : ""}. Ring {office.contact.phone} and we’ll see what we can move.
      </p>
    );
  return (
    <div className="grid items-start gap-x-14 gap-y-8 @min-[48rem]/desk:grid-cols-[20rem_minmax(0,1fr)]">
      <Calendar
        mode="single"
        value={day ? { from: toDate(day), to: toDate(day) } : null}
        onValueChange={(v) => v.from && onDay(toDay(v.from))}
        today={toDate(dayIn(office.timeZone, now))}
        min={toDate(first)}
        max={toDate(last)}
        isDateDisabled={(d) => !free(toDay(d))}
        defaultMonth={toDate(day ?? next!)}
        locale={office.locale}
        className="w-full max-w-80"
      />
      <div className="min-w-0">
        {!day ? (
          <p className="max-w-[44ch] text-[17px] leading-relaxed">
            Pick a day. The first one with a free time is {longDay(office, next!)}
            {act.lead > 0 && !had && `, because we need ${act.lead} working days to write it`}. Struck out days are closed or full.
          </p>
        ) : (
          <>
            <h3 aria-live="polite" className="text-[19px] font-semibold">{longDay(office, day)}</h3>
            <p className="mt-1 text-[15px] text-muted-foreground">{spell(plan.minutes)} at the table. Times in {office.dated.split(",")[0]}.</p>
            <ul aria-label="Times" className="mt-5 grid grid-cols-3 gap-2 @min-[30rem]/desk:grid-cols-4">
              {starts
                .filter((s) => s.state !== "past")
                .map((s) => {
                  const on = value?.day === s.day && value.from === s.from;
                  return (
                    <li key={s.from}>
                      <button
                        type="button"
                        disabled={s.state !== "open"}
                        aria-pressed={on}
                        aria-label={s.state === "open" ? undefined : `${s.from}, ${s.state === "staff" ? `${office.staff?.name.split(" ")[0]} isn’t in` : "taken"}`}
                        onClick={() => onPick(s)}
                        className={cn(
                          "h-11 w-full rounded-[min(4px,calc(var(--radius,1rem)*99))] text-[16px] tabular-nums transition-colors duration-(--su-dur-fast)",
                          s.state !== "open" ? "text-muted-foreground line-through" : on ? "cursor-pointer bg-(--ink) font-semibold text-(--on-ink)" : "cursor-pointer font-medium shadow-[inset_0_0_0_1.5px_var(--input)] hover:bg-muted",
                          focusRing,
                        )}
                      >
                        {s.from}
                      </button>
                    </li>
                  );
                })}
            </ul>
            {plan.needsStaff && staffed > 0 && (
              <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed">
                {staffed === 1 ? "One time is" : `${staffed} times are`} struck out because {office.staff!.name.split(" ")[0]} isn’t in then to witness. Bring your own second witness and {staffed === 1 ? "it opens" : "they open"} up.
              </p>
            )}
            {!starts.some((s) => s.state === "open") && <p className="mt-4 text-[17px] leading-relaxed">Nothing is left on this day. Pick another one.</p>}
            {plan.coming.length > 1 && starts.some((s) => s.state === "open") && (
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                <CopyButton label="Copy the free times" value={askFor(office, act, day, starts.filter((s) => s.state === "open").map((s) => s.from), plan.minutes)} className="flex-none pointer-coarse:h-11" />
                <p className="text-[15px] leading-snug text-muted-foreground">To ask {plan.coming.length === 2 ? "the other one" : "the others"} first. Copying holds nothing.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ── The form ── */

export interface Draft {
  email: string;
  phone: string;
  whole: boolean;
  note: string;
}
export const EMPTY_DRAFT: Draft = { email: "", phone: "", whole: false, note: "" };

export interface DetailsProps {
  office: Office;
  act: Act;
  plan: Plan;
  slot: Slot;
  total: string;
  names: Record<string, string>;
  onName: (signer: Signer, name: string) => void;
  draft: Draft;
  onDraft: (next: Partial<Draft>) => void;
  /** Why the time that was picked cannot be booked any more. */
  lost: string | null;
  /** Up to the calendar again. */
  onDiary: () => void;
  title: Ref<HTMLHeadingElement>;
  /** Books it. Reject with an Error to keep the form and show its message. */
  onSend: () => Promise<void>;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function Details({ office, act, plan, slot, total, names, onName, draft: v, onDraft: set, lost, onDiary, title, onSend }: DetailsProps) {
  const form = useRef<HTMLFormElement>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const missing = plan.coming.filter((s) => !names[s.id]?.trim());
  const wrong = { email: EMAIL.test(v.email.trim()) ? undefined : "We send the confirmation here", phone: v.whole ? undefined : "All the digits, in case something moves" };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || lost) return;
    setTried(true);
    setProblem(null);
    const at = missing[0] ? `[name="name-${missing[0].id}"]` : wrong.email ? '[name="email"]' : wrong.phone ? 'input[type="tel"]' : null;
    if (at) return form.current?.querySelector<HTMLElement>(at)?.focus();
    setBusy(true);
    try {
      await onSend();
    } catch (err) {
      setProblem(err instanceof Error && err.message ? err.message : `It didn’t go through, and nothing is booked. What you typed is still here. Try again, or ring ${office.contact.phone}.`);
      setBusy(false);
    }
  };
  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby="details-title" className="grid gap-x-14 gap-y-8 @min-[60rem]/desk:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0">
        <h3 id="details-title" ref={title} tabIndex={-1} className="text-[21px] leading-snug font-semibold outline-none">
          Who’s coming at {slot.from} on {longDay(office, slot.day)}?
        </h3>
        <div className="mt-5 grid gap-x-6 gap-y-3 @min-[40rem]/desk:grid-cols-2">
          {plan.coming.map((s) => (
            <FormField key={s.id} label={s.id === "you" ? "Your full name" : s.tab} required error={tried && !names[s.id]?.trim() ? "As it stands on the ID" : undefined} hint={s.id === "you" ? "As it stands on your ID." : s.role}>
              <Input size="lg" readOnly={busy} name={`name-${s.id}`} autoComplete={s.id === "you" ? "name" : "off"} value={names[s.id] ?? ""} onChange={(e) => onName(s, e.target.value)} />
            </FormField>
          ))}
          <EmailInput size="lg" readOnly={busy} label={
              <>
                Your email <span aria-hidden="true" className="text-destructive">*</span>
              </>
            } name="email" autoComplete="email" value={v.email} onValueChange={(email) => set({ email })} error={tried ? wrong.email : undefined} hint="For the confirmation." aria-required />
          <FormField label="Your phone" required error={tried ? wrong.phone : undefined} hint="In case something moves.">
            <PhoneInput size="lg" readOnly={busy} value={v.phone} defaultCountry={office.contact.country} onValueChange={(phone, info) => set({ phone, whole: info.complete })} />
          </FormField>
          <FormField label="Anything we should know?" optional hint="A wheelchair, another language, somebody who is afraid of this. Leave out ID numbers." className="@min-[40rem]/desk:col-span-2">
            <Textarea readOnly={busy} name="note" rows={3} value={v.note} onChange={(e) => set({ note: e.target.value })} />
          </FormField>
        </div>
      </div>
      <div className="h-fit border-t-[3px] border-(--ink) pt-4">
        <p className="text-[17px] font-semibold">{act.title}</p>
        <p className="mt-1 text-[15px] leading-relaxed">
          {longDay(office, slot.day)}, {slot.from} to {clock(mins(slot.from) + plan.minutes)}. {act.transfer ? `About ${total} on top of the price, paid together with it.` : `About ${total} in all, paid when you’ve signed.`}
        </p>
        {lost && <Problem>{lost}</Problem>}
        {problem && !lost && <Problem>{problem}</Problem>}
        {/* One button for both, so the focus stays on it when the time goes while it is pressed. */}
        <Button type={lost ? "button" : "submit"} size="lg" loading={busy} onClick={lost ? onDiary : undefined} className="mt-5 h-12! w-full rounded-[min(4px,calc(var(--radius,1rem)*99))]!">
          {lost ? "Pick another time" : "Book this time"}
        </Button>
        <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">Nothing to pay now. Move or cancel it here for nothing until the visit starts.</p>
      </div>
    </form>
  );
}

export const Problem = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="mt-4 border-s-4 border-destructive ps-3 text-[15px] leading-relaxed font-medium text-destructive">
    {children}
  </p>
);

/* ── The visit ── */

export interface BookedProps {
  office: Office;
  act: Act;
  plan: Plan;
  visit: Visit;
  total: string;
  /** What is not ready yet, in words. */
  missing: string[];
  now: Date;
  title: Ref<HTMLHeadingElement>;
  onMove: () => void;
  onCancel: () => Promise<void>;
  onCancelled: () => void;
  onAgain: () => void;
  onSheet: () => void;
}

export function Booked({ office, act, plan, visit: v, total, missing, now, title, onMove, onCancel, onCancelled, onAgain, onSheet }: BookedProps) {
  const start = startOf(office, v.slot).getTime();
  const begun = now.getTime() >= start;
  const over = now.getTime() >= start + v.minutes * 60000;
  const tidy = "[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11";
  return (
    <div className="grid gap-x-14 gap-y-10 @min-[60rem]/desk:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">
        <h2 ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
          {over ? "That visit is behind you." : begun ? "It’s now. Come in." : `See you on ${longDay(office, v.slot.day)} at ${v.slot.from}.`}
        </h2>
        <p className="mt-4 max-w-[56ch] text-[17px] leading-relaxed">
          {act.title}, {spell(v.minutes).toLowerCase()}, about {total}. Your number is <span className="font-semibold select-all">{v.reference}</span>. We sent the same to <span className="break-words">{v.email}</span>.
        </p>
        {!begun && (
          <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed">
            {missing.length ? (
              <>
                Still to get ready: {listOf(missing)}.{" "}
                <button type="button" onClick={onSheet} className={cn("cursor-pointer font-semibold text-(--ink) underline underline-offset-4", focusRing)}>
                  Back to the list
                </button>
              </>
            ) : (
              "Everything on the list is ready. Leave it all unsigned."
            )}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {over ? (
            <Button size="lg" onClick={onAgain}>
              Something else to sign
            </Button>
          ) : (
            !begun && (
              <>
                <AddToCalendar event={visitEvent(office, act, plan, v)} variant="primary" size="lg" locale={office.locale} domain={office.contact.email.split("@")[1]} />
                <Button size="lg" variant="secondary" onClick={onMove}>
                  Another time
                </Button>
                <ConfirmPopover title="Cancel this visit?" description="It costs nothing. Your list stays here, so you can book again." confirmLabel="Cancel it" cancelLabel="Keep it" pendingLabel="Cancelling" doneLabel="Cancelled" errorTitle="Still booked" resultDuration={400} onConfirm={onCancel} onDone={onCancelled} className={tidy}>
                  Cancel
                </ConfirmPopover>
              </>
            )
          )}
        </div>
        <p className="mt-6 max-w-[56ch] text-[15px] leading-relaxed text-muted-foreground">Something else to sign as well? Ring <span className="whitespace-nowrap">{office.contact.phone}</span>, and we’ll do both at the same table.</p>
      </div>
      {!begun && (
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold">Tell the others</h3>
          <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">Copy a message with the time, the address and what that person brings.</p>
          <ul className="mt-3">
            {plan.coming.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 border-t border-border py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-medium">{v.names[s.id] || s.tab}</span>
                  <span className="block text-[14px] leading-snug text-muted-foreground">{s.role}</span>
                </span>
                <CopyButton label="Copy" value={() => messageFor(office, act, s, v.slot, v.names.you ?? "")} className="flex-none pointer-coarse:h-11" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
