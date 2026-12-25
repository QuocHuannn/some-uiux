"use client";
/** @registry part-of="template-fitness-studio" */
/* One paper held up close: what the class is, the tab or the pencil list, a pass when there is none, and the punched card at the end. */
import { useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { downloadCalendarFile } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import type { Occupancy, Pass, PassKind, Spot, Studio } from "./fitness-studio-data";
import { Drawing, PunchCard, Tabs } from "./flyer";
import { addDaysIso, cancelKind, classEvent, clock, dayLabel, freeUntil, nowIn, timeOf, type Now, type Session, type SessionState } from "./fitness-studio-utils";

/** The kit's tokens as they read on coloured paper: black ink, white fields, in the light and at night. */
export const ON_PAPER =
  "[color-scheme:light] [--color-amber-400:#4d2b00] [--color-amber-700:#4d2b00] [--color-emerald-400:#083a20] [--color-red-300:#5e0b03] [--color-red-400:#5e0b03] [--color-red-600:#5e0b03] [--color-red-700:#5e0b03] [--accent-foreground:var(--ink)] [--accent:rgb(20_20_20/0.09)] [--background:#fff] [--border:rgb(20_20_20/0.38)] [--card-foreground:var(--ink)] [--card:#fff] [--destructive:#8f1408] [--foreground:var(--ink)] [--input:rgb(20_20_20/0.5)] [--muted-foreground:var(--ink-soft)] [--muted:#e6e6e3] [--popover-foreground:var(--ink)] [--popover:#fff] [--primary-foreground:#fff] [--primary:var(--ink)] [--ring:var(--ink)] [--secondary-foreground:var(--ink)] [--secondary:#fff] text-(--ink)";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** "until Thursday 6:30 am" as a sentence about giving a place back. */
export function giveBackLine(s: Studio, x: Session, waiting: number, now: Now): string {
  const cost = cancelKind(x, waiting, s.rules, now);
  if (cost === "free") {
    const until = nowIn(s.timeZone, new Date(freeUntil(x, s.rules)));
    const day = until.day === now.day ? "today" : until.day === addDaysIso(now.day, 1) ? "tomorrow" : dayLabel(until.day, s.locale, { weekday: "long" });
    return `Free to give back until ${day}, ${clock(timeOf(until.minute), s.hour12)}.`;
  }
  return cost === "passed-on" ? "It is late to give this one back, but somebody is waiting, so you would get the class back." : `Less than ${s.rules.freeHours} hours to go, so giving it back uses up the class.`;
}

export interface PaperProps {
  studio: Studio;
  session: Session;
  when: string;
  occupancy: Occupancy | undefined;
  state: SessionState;
  torn: ReadonlySet<number>;
  spot: Spot | undefined;
  now: Now;
  /** What is in the way, or what went wrong. */
  problem: string | null;
  busy: boolean;
  onTake: (tab: number | null) => void;
  onCancel: () => Promise<void>;
  /** Asks for the places again, when they are not known. */
  onCount: () => void;
  onDone: () => void;
}

export function PaperView({ studio: s, session: x, when, occupancy, state, torn, spot, now, problem, busy, onTake, onCancel, onCount, onDone }: PaperProps) {
  const kind = s.kinds.find((k) => k.id === x.kind)!;
  const left = Math.max(0, x.places - torn.size);
  const waiting = occupancy?.waiting ?? 0;
  // Without a count nobody can say there is a place, so none is offered.
  const unknown = !occupancy && !spot && state !== "started";
  const open = !unknown && !spot && state === "free";
  return (
    <div>
      <div className="flex gap-5">
        <div className="min-w-0 flex-1 text-[15.5px] leading-relaxed">
          <p>{kind.text}</p>
          <p className="mt-3">
            {x.minutes} minutes with {x.coach}. {kind.bring}
          </p>
        </div>
        <Drawing picture={kind.picture} className="size-24 flex-none @min-[44rem]/gym:size-32" />
      </div>
      <p role="status" className="mt-4 border-t-2 border-(--ink) pt-3 text-[15.5px] leading-relaxed font-semibold">
        {unknown ? "The tabs are not counted yet, so we cannot say if there is a place." : spot?.state === "in" ? "You are in." : spot ? `You are number ${spot.place ?? 1} on the pencil list. We email you if a tab comes back.` : state === "started" ? "This one has started." : state === "free" ? `${left} ${left === 1 ? "tab" : "tabs"} left of ${x.places}.` : state === "full" ? `No tabs left. ${waiting === 0 ? "Nobody is waiting yet." : `${waiting} waiting.`}` : `Full, and the pencil list closed ${s.rules.listClosesHours} hours before the start.`}
        {(spot?.state === "in" || open) && <span className="block font-normal">{giveBackLine(s, x, waiting, now)}</span>}
        {!spot && state === "full" && <span className="block font-normal">Write your name under it. If somebody gives a tab back you are in, and only then does it cost you a class.</span>}
      </p>
      {problem && (
        <p role="alert" className="mt-3 bg-(--ink) px-4 py-3 text-[14.5px] leading-relaxed text-white">
          {problem}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {unknown && (
          <Button data-autofocus size="lg" onClick={onCount}>
            Count again
          </Button>
        )}
        {open && (
          <Button data-autofocus size="lg" loading={busy} onClick={() => onTake(null)}>
            Take a spot
          </Button>
        )}
        {!spot && state === "full" && (
          <Button data-autofocus size="lg" loading={busy} onClick={() => onTake(null)}>
            Write my name
          </Button>
        )}
        {spot?.state === "in" && (
          <Button size="lg" onClick={() => downloadCalendarFile(classEvent(s, x))}>
            Add to calendar
          </Button>
        )}
        {spot && state !== "started" && <GiveBack studio={s} session={x} when={when} spot={spot} waiting={waiting} now={now} onCancel={onCancel} />}
        <Button size="lg" variant="ghost" onClick={onDone}>
          Close
        </Button>
      </div>
      {open ? (
        <Tabs id={x.id} places={x.places} torn={torn} text={`${dayLabel(x.day, s.locale, { weekday: "short" })} ${clock(x.time, s.hour12)}`} onTear={busy ? undefined : onTake} className="mt-6 -mb-5 [--tab-h:104px] [--tab-type:11px]" />
      ) : (
        <PencilList id={x.id} waiting={state === "full" ? waiting : 0} me={spot?.state === "waiting" ? (spot.place ?? 1) : null} />
      )}
    </div>
  );
}

/** The names under a full paper. Other people are a scribble. */
function PencilList({ id, waiting, me }: { id: string; waiting: number; me: number | null }) {
  const lines = Math.max(waiting, me ?? 0);
  if (!lines) return null;
  return (
    <ol aria-hidden="true" className="mt-5 grid gap-1 font-[Bradley_Hand,Segoe_Print,Marker_Felt,cursive] text-[17px] text-(--ink-soft)">
      {Array.from({ length: Math.min(lines, 6) }, (_, i) => (
        <li key={i} className="flex items-center gap-3 border-b border-(--ink)/25 pb-0.5">
          {i + 1}.
          {me === i + 1 ? (
            <span className="font-bold text-(--ink)">you</span>
          ) : (
            <svg viewBox="0 0 120 16" className="h-4 w-28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d={`M3 ${10 - (i % 2) * 2}c4-9 7-7 6-1s6 4 8-1 5 6 9 0 5-7 6 1 8 2 9-3 6 8 ${11 + ((id.length + i) % 3) * 6} 0 6-6 8 1 9 1 13-2`} />
            </svg>
          )}
        </li>
      ))}
    </ol>
  );
}

export function GiveBack({ studio: s, session: x, when, spot, waiting, now, align = "start", onCancel }: { studio: Studio; session: Session; when: string; spot: Spot; waiting: number; now: Now; align?: "start" | "end"; onCancel: () => Promise<void> }) {
  const kind = s.kinds.find((k) => k.id === x.kind)!;
  const cost = cancelKind(x, waiting, s.rules, now);
  if (spot.state === "waiting")
    return (
      <ConfirmPopover title="Rub your name out?" description={`You lose your place on the list for ${kind.name}, ${when}. It has not cost you anything.`} confirmLabel="Rub it out" cancelLabel="Keep it" pendingLabel="Rubbing" doneLabel="Gone" errorTitle="Still there" tone="neutral" align={align} resultDuration={400} onConfirm={onCancel} className={LARGE}>
        Rub my name out
      </ConfirmPopover>
    );
  return (
    <ConfirmPopover
      title={cost === "spent" ? "Give it back anyway?" : "Stick the tab back?"}
      description={cost === "free" ? `${kind.name}, ${when}. The class goes back on your pass.` : cost === "passed-on" ? `${kind.name}, ${when}. It is late, but somebody is waiting for it, so the class goes back on your pass.` : `${kind.name}, ${when}. There are less than ${s.rules.freeHours} hours to go and nobody is waiting, so the class is used up.`}
      confirmLabel={cost === "spent" ? "Give it up" : "Stick it back"}
      cancelLabel="Keep it"
      pendingLabel="Sticking"
      doneLabel="Given back"
      errorTitle="It did not stick"
      tone="neutral"
      align={align}
      resultDuration={400}
      onConfirm={onCancel}
      className={LARGE}
    >
      Give it back
    </ConfirmPopover>
  );
}
const LARGE = "[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11";

export interface PassFormProps {
  studio: Studio;
  /** The class it is for, when there is one. */
  session: Session | null;
  /** The class is full: the pass is for the list. */
  list: boolean;
  today: string;
  who: { name: string; email: string };
  first: string | null;
  /** Why the passes they have will not do. */
  reason: string;
  money: (n: number) => string;
  onBuy: (kind: PassKind, who: { name: string; email: string }) => Promise<void>;
}
export function PassForm({ studio: s, session: x, list, today, who, first, reason, money, onBuy }: PassFormProps) {
  const form = useRef<HTMLFormElement>(null);
  // A pass bought today has to last until the class.
  const works = s.passes.filter((p) => !x || addDaysIso(today, p.days - 1) >= x.day);
  const [picked, setPicked] = useState(first ?? works[0]?.id ?? "");
  const [name, setName] = useState(who.name);
  const [email, setEmail] = useState(who.email);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const kind = works.find((p) => p.id === picked) ?? works[0];
  const wrong = { name: name.trim() ? undefined : "What should we call you?", email: !email ? "The receipt goes here." : EMAIL.test(email) ? undefined : "This address is not complete." };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !kind) return;
    setTried(true);
    setRefusal(null);
    if (wrong.name || wrong.email) {
      form.current?.querySelector<HTMLElement>(wrong.name ? 'input[name="name"]' : 'input[name="email"]')?.focus();
      return;
    }
    setBusy(true);
    try {
      await onBuy(kind, { name: name.trim(), email });
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "The payment did not go through. Nothing was taken.");
      setBusy(false);
    }
  };
  if (!kind) return null;
  return (
    <form ref={form} noValidate onSubmit={submit}>
      <p className="mb-4 text-[15px] leading-relaxed">{reason}</p>
      <RadioGroup aria-label="Passes" variant="card" value={kind.id} onValueChange={setPicked} options={works.map((p) => ({ value: p.id, label: <span className="flex justify-between gap-4 text-[15px] font-semibold"><span>{p.name}</span><span className="tabular-nums">{money(p.price)}</span></span>, description: p.line }))} className="[&_[role=radio]>span:last-child]:flex-1" />
      <div className="mt-5 grid gap-x-4 gap-y-2 @min-[44rem]/gym:grid-cols-2">
        <FormField label="Your name" error={tried ? wrong.name : undefined}>
          <Input size="lg" name="name" aria-required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <EmailInput size="lg" name="email" label="Email" aria-required autoComplete="email" value={email} onValueChange={setEmail} error={tried ? wrong.email : undefined} />
      </div>
      {refusal && (
        <p role="alert" className="mt-2 bg-(--ink) px-4 py-3 text-[14.5px] leading-relaxed text-white">
          {refusal}
        </p>
      )}
      <Button type="submit" size="lg" loading={busy} className="mt-3 h-11! w-full">
        Pay {money(kind.price)}
        {x ? (list ? " and write my name" : " and take the spot") : ""}
      </Button>
    </form>
  );
}

export function DoneView({ studio: s, session: x, when, spot, pass, now, waiting, onDone }: { studio: Studio; session: Session | null; when: string; spot: Spot | undefined; pass: Pass | undefined; now: Now; waiting: number; onDone: () => void }) {
  return (
    <div>
      <p className="text-[16px] leading-relaxed">
        {!x ? "The card is in your pocket. Tear a tab off anything on the wall." : spot?.state === "waiting" ? `You are number ${spot.place ?? 1}. We email you the moment a tab comes back, and the class is only counted then.` : `${when}. Be there ten minutes before. ${giveBackLine(s, x, waiting, now)}`}
      </p>
      {pass && (
        <PunchCard pass={pass} className="mt-5">
          <p className="mt-3 text-[14.5px]">{passLine(s, pass)}</p>
        </PunchCard>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button data-autofocus size="lg" onClick={onDone}>
          Done
        </Button>
        {x && spot?.state === "in" && (
          <Button size="lg" variant="secondary" onClick={() => downloadCalendarFile(classEvent(s, x))}>
            Add to calendar
          </Button>
        )}
      </div>
    </div>
  );
}

export const passLine = (s: Studio, p: Pass) => `${p.left === null ? "As many classes as you like" : p.left === 0 ? "Used up" : `${p.left} of ${p.classes} left`}, until ${dayLabel(p.until, s.locale, { day: "numeric", month: "long" })}.`;
export const paperDialog = cn(ON_PAPER, "rounded-none! border-0! bg-(--paper)! font-sans wrap-break-word [&_h2]:font-(family-name:--display) [&_h2]:text-[26px] [&_h2]:leading-[1.05] [&_h2]:font-black [&_h2]:wrap-anywhere [&_h2]:tracking-[-0.045em]");
