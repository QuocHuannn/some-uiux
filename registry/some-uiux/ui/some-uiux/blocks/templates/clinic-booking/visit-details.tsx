"use client";
/** @registry part-of="template-clinic-booking" */
/* The last step and what comes after it: who is coming, and the visit once it is booked, to move, cancel or keep. */
import { useId, useRef, useState, type FormEvent, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { PhoneInput } from "@/components/ui/some-uiux/phone-input/phone-input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { Appointment, ClinicWords, Practice, Service } from "./clinic-booking-data";
import { calendarFile, clock, dayLabel, type Seat } from "./clinic-booking-utils";

export interface VisitFormProps {
  practice: Practice;
  words: ClinicWords;
  service: Service;
  seat: Seat | null;
  kind: string;
  onKindChange: (kind: string) => void;
  price: (n: number) => string;
  beside: string | null;
  /** Whose clock the times are on, for a visitor in another time zone. */
  zone: string | null;
  heading: string;
  /** Books it. Reject with an Error to keep the form and show its message. */
  onSubmit: (visit: Appointment) => Promise<void>;
  onNeedSeat: () => void;
}

export function VisitForm({ practice: p, words: w, service, seat, kind, onKindChange, price, beside, zone, heading, onSubmit, onNeedSeat }: VisitFormProps) {
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const [animal, setAnimal] = useState("");
  const [owner, setOwner] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneOk, setPhoneOk] = useState(false);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  const wrong = {
    animal: animal.trim() ? undefined : w.needAnimal,
    owner: owner.trim() ? undefined : w.needOwner,
    phone: phone && phoneOk ? undefined : phone ? w.shortPhone : w.needPhone,
  };
  const errors: Partial<typeof wrong> = tried ? wrong : {};
  const who = p.people.find((x) => x.id === seat?.who);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    const field = wrong.animal ? "animal" : wrong.owner ? "owner" : wrong.phone ? "phone" : null;
    if (field) {
      form.current?.querySelector<HTMLElement>(field === "phone" ? 'input[type="tel"]' : `input[name="${field}"]`)?.focus();
      return;
    }
    if (!seat) {
      onNeedSeat();
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ day: seat.day, time: clock(seat.at), minutes: service.minutes, who: seat.who, service: service.id, kind, animal: animal.trim(), owner: owner.trim(), phone, note: note.trim() });
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : w.refused(p.phone));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={form} noValidate onSubmit={submit} aria-label={w.youTitle} className="grid gap-x-16 gap-y-10 @min-[60rem]/vet:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">
        <h2 className={heading}>{w.youTitle}</h2>
        <div className="mt-8 grid gap-x-6 gap-y-3 @min-[44rem]/vet:grid-cols-2">
          {p.kinds.length > 1 && (
            <div className="min-w-0 @min-[44rem]/vet:col-span-2">
              <p className="mb-2 text-[13px] font-medium">{w.bringing}</p>
              <SegmentedControl aria-label={w.bringing} value={kind} onValueChange={onKindChange} options={p.kinds.map((k) => ({ value: k.id, label: k.label }))} className="max-w-[28rem]" />
            </div>
          )}
          <FormField label={w.animalName} required error={errors.animal} className="mt-3">
            <Input size="lg" name="animal" autoComplete="off" value={animal} onChange={(e) => setAnimal(e.target.value)} />
          </FormField>
          <FormField label={w.ownerName} required error={errors.owner} className="@min-[44rem]/vet:mt-3">
            <Input size="lg" name="owner" autoComplete="name" value={owner} onChange={(e) => setOwner(e.target.value)} />
          </FormField>
          <FormField label={w.phone} required error={errors.phone} hint={w.phoneHint}>
            {(control) => (
              <PhoneInput
                {...control}
                size="lg"
                defaultCountry={p.phoneCountry}
                preferredCountries={[p.phoneCountry]}
                value={phone}
                onValueChange={(v, info) => {
                  setPhone(v);
                  setPhoneOk(info.complete);
                }}
              />
            )}
          </FormField>
          <FormField label={w.note} optional reserve={false}>
            <Textarea id={`${uid}-note`} rows={2} autoGrow maxLength={300} placeholder={w.notePlaceholder} value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
        </div>
      </div>

      <div className="h-fit border-t-4 border-foreground pt-5 @min-[60rem]/vet:mt-2">
        {seat ? (
          <>
            <p className="text-[14px] text-muted-foreground">{dayLabel(seat.day, p.locale)}</p>
            <p className="font-(family-name:--display) text-[56px] leading-none font-bold tracking-[-0.03em] tabular-nums">{clock(seat.at)}</p>
            <dl className="mt-5 grid gap-2 text-[15px]">
              <div className="flex justify-between gap-6">
                <dt>{service.name}</dt>
                <dd className="tabular-nums">{price(service.price)}</dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt>{w.withWho(who?.name ?? "")}</dt>
                <dd className="tabular-nums">{w.length(service.minutes)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[15px] text-muted-foreground first-letter:uppercase">{beside}</p>
            {zone && <p className="mt-1 text-[15px] text-muted-foreground">{zone}</p>}
          </>
        ) : (
          <p className="text-[16px] leading-relaxed">{w.noSeat}</p>
        )}
        {refusal && (
          <p role="alert" className="mt-4 text-[14px] leading-relaxed text-(--alarm)">
            {refusal}
          </p>
        )}
        <Button type="submit" size="lg" loading={busy} className="mt-6 w-full">
          {seat ? w.book : w.chooseSeat}
        </Button>
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{p.payment}</p>
      </div>
    </form>
  );
}

export interface BookedVisitProps {
  practice: Practice;
  words: ClinicWords;
  visit: Appointment;
  reference: string;
  price: (n: number) => string;
  title: Ref<HTMLHeadingElement>;
  heading: string;
  zone: string | null;
  /** Its time has come or gone: nothing left to move or cancel. */
  past: boolean;
  onMove: () => void;
  onAgain: () => void;
  onCancel: () => Promise<void>;
  onCancelled: () => void;
}

export function BookedVisit({ practice: p, words: w, visit: v, reference, price, title, heading, zone, past, onMove, onAgain, onCancel, onCancelled }: BookedVisitProps) {
  const who = p.people.find((x) => x.id === v.who);
  const service = p.services.find((x) => x.id === v.service);
  const kind = p.kinds.find((x) => x.id === v.kind);
  const day = dayLabel(v.day, p.locale);

  const save = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(p, v, reference, w.reference, new Date())], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${v.animal.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}-${v.day}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="grid gap-x-16 gap-y-10 @min-[60rem]/vet:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">
        <h1 ref={title} tabIndex={-1} className={cn(heading, "max-w-[24ch] break-words outline-none")}>
          {past ? w.pastTitle(v.animal, day, v.time) : w.bookedTitle(v.animal, day, v.time)}
        </h1>
        <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed text-pretty">{past ? w.pastText(p.phone) : w.bookedLead(who?.name ?? "", v.minutes, price(service?.price ?? 0))}</p>
        {zone && <p className="mt-2 text-[15px] text-muted-foreground">{zone}</p>}
        {past ? (
          <Button size="lg" className="mt-7" onClick={onAgain}>
            {w.again}
          </Button>
        ) : (
          <div className="mt-7 flex flex-wrap gap-3">
          <Button size="lg" onClick={onMove}>
            {w.changeSeat}
          </Button>
          <Button size="lg" variant="secondary" onClick={save}>
            {w.addCalendar}
          </Button>
          <ConfirmPopover
            title={w.cancelTitle}
            description={w.cancelText(day, v.time)}
            confirmLabel={w.cancelConfirm}
            cancelLabel={w.cancelKeep}
            pendingLabel={w.cancelling}
            doneLabel={w.cancelled}
            errorTitle={w.cancelFailed}
            retryLabel={w.retry}
            resultDuration={500}
            onConfirm={onCancel}
            onDone={onCancelled}
            className="[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11"
          >
            {w.cancel}
          </ConfirmPopover>
        </div>
        )}
        <dl className="mt-9 grid max-w-[36rem] grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-5 @min-[30rem]/vet:grid-cols-[auto_minmax(0,1fr)] @min-[30rem]/vet:gap-x-8 gap-y-2 border-t border-border pt-5 text-[15px]">
          {[
            [w.reference, reference],
            [service?.name ?? "", price(service?.price ?? 0)],
            [w.ownerName, v.owner],
            [w.phone, v.phone],
            ...(v.note ? [[w.note, v.note]] : []),
          ].map(([k, x]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="min-w-0 break-words">{x}</dd>
            </div>
          ))}
        </dl>
      </div>
      {!past && (
        <div className="h-fit border-t-4 border-foreground pt-5 @min-[60rem]/vet:mt-2">
          <h2 className="font-(family-name:--display) text-[22px] font-bold tracking-[-0.01em]">{w.bringTitle}</h2>
          <ul className="mt-4 grid gap-3 text-[15px] leading-relaxed">
            {[...(kind?.bring ?? []), ...p.bring].map((line) => (
              <li key={line} className="border-t border-border pt-3 first:border-0 first:pt-0">
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-border pt-4 text-[15px] leading-relaxed">
            {p.address.join(", ")}.{" "}
            <a href="#find" className={cn("rounded-sm underline underline-offset-4", focusRing)}>
              {w.findTitle}
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
