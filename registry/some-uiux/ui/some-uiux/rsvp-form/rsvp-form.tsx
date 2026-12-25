"use client";
/** @registry name="rsvp-form" type="ui" title="RSVP Form" description="One person answers an invitation for the whole household, event by event: who comes to what, a plate for those who do, a name for the guest they bring. What is missing is pointed out where it is, and the answer can be read back and changed later." */

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { FormField } from "../form-field/form-field";
import { Input, Textarea } from "../input";
import { RadioGroup } from "../radio-group";
import { SegmentedControl } from "../segmented-control";
import { answerOf, askedTo, cleanReply, comesAtAll, comingTo, EMPTY_REPLY, gapsIn, nameOf, withAnswer, type RsvpEvent, type RsvpGap, type RsvpGuest, type RsvpReply } from "./rsvp-form-utils";

export type { RsvpAnswer, RsvpEvent, RsvpGuest, RsvpMeal, RsvpReply } from "./rsvp-form-utils";

export interface RsvpFormProps {
  title?: ReactNode;
  description?: ReactNode;
  guests?: readonly RsvpGuest[];
  events?: readonly RsvpEvent[];
  /** An answer they sent before. The form opens on it, with a way to change it. */
  defaultReply?: RsvpReply;
  /** False once it is too late to change: an earlier answer can only be read. Default true. */
  editable?: boolean;
  /** Saves the answer. Return the promise: when it rejects with an Error, its message is shown and nothing is lost. */
  onSubmit?: (reply: RsvpReply) => void | Promise<unknown>;
  /** The question about food. null leaves it out. */
  needsLabel?: string | null;
  /** The label of the note at the end. null leaves it out. */
  noteLabel?: string | null;
  /** Under the answer once it is sent: until when it can change, whom to ring. */
  after?: ReactNode;
  errorText?: string;
  /** For lists of names. Default "en-US". */
  locale?: string;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const GUESTS: readonly RsvpGuest[] = [
  { id: "ruth", name: "Ruth" },
  { id: "sam", name: "Sam" },
  { id: "nell", name: "Nell" },
];
const EVENTS: readonly RsvpEvent[] = [
  { id: "lunch", name: "Birthday lunch", when: "Saturday 8 May, 1 pm", where: "Orchard Hall", meals: [{ id: "pie", label: "Leek pie" }, { id: "trout", label: "Baked trout" }, { id: "small", label: "Small plate for a child" }] },
  { id: "walk", name: "Walk to the lighthouse", when: "Sunday 9 May, 10 am", where: "From the harbour steps", note: "Two miles, mostly flat. Bring a coat." },
];

export function RsvpForm(props: RsvpFormProps) {
  // The sample invitation shows when neither guests nor events are given.
  const data = orSample(props, { guests: GUESTS, events: EVENTS });
  return <RsvpFormView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function RsvpFormView({ data, sample }: { data: RsvpFormProps; sample: boolean }) {
  const {
    title = sample ? "Grandad is turning 80" : "Will you be there?",
    description = sample ? "Please answer for everybody at your address by 24 April." : undefined,
    guests = NONE,
    events = NONE,
    defaultReply,
    editable = true,
    onSubmit,
    needsLabel = "Anything they can’t eat",
    noteLabel = "A note to us",
    after = sample ? "You can change this until 24 April." : undefined,
    errorText = "That didn’t reach us. Your answers are still here.",
    locale = "en-US",
    headingLevel = 3,
    className,
  } = data;
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const Sub = `h${headingLevel + 1}` as "h3" | "h4" | "h5";
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [saved, setSaved] = useState<RsvpReply | null>(defaultReply ?? null);
  const [editing, setEditing] = useState(!defaultReply);
  const [sent, setSent] = useState(false);
  const [r, setReply] = useState<RsvpReply>(defaultReply ?? EMPTY_REPLY);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  // The answer and the form take each other's place, so the focus goes to the heading of what came.
  const was = useRef(editing);
  useEffect(() => {
    if (was.current === editing) return;
    was.current = editing;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest" });
  }, [editing]);

  const change = (next: RsvpReply) => {
    if (busy) return;
    setReply(next);
    setRefusal(null);
  };
  const list = (names: string[]) => new Intl.ListFormat(locale, { type: "conjunction" }).format(names);
  const guest = (gid: string) => guests.find((g) => g.id === gid);
  const total = events.reduce((n, e) => n + askedTo(e, guests).length, 0);
  const missing = gapsIn(r, events, guests);
  const answered = total - missing.filter((g) => g.kind === "answer").length;
  const has = (kind: RsvpGap["kind"], gid: string, event?: string) => tried && missing.some((g) => g.kind === kind && g.guest === gid && (!("event" in g) || g.event === event));

  const first = missing[0];
  const says = (() => {
    if (!first) return null;
    const who = guest(first.guest);
    const name = who ? nameOf(r, who) : "";
    if (first.kind === "name") return "Who are you bringing? We need a name for the list.";
    const event = events.find((e) => e.id === first.event)?.name ?? "";
    if (first.kind === "meal") return `${name} has no plate yet for ${event}.`;
    const n = total - answered;
    return n === 1 ? `One answer is still missing: ${name}, ${event}.` : `${n} answers are still missing, starting with ${name}, ${event}.`;
  })();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (first) {
      const at = "event" in first ? `${first.kind} ${first.guest} ${first.event}` : `name ${first.guest}`;
      const box = form.current?.querySelector<HTMLElement>(`[data-at="${CSS.escape(at)}"]`);
      box?.querySelector<HTMLElement>('[role=radio][tabindex="0"], input')?.focus({ preventScroll: true });
      box?.scrollIntoView({ block: "center" });
      return;
    }
    const out = cleanReply(r, events, guests);
    try {
      const result = onSubmit?.(out);
      if (result && typeof result.then === "function") {
        setBusy(true);
        await result;
      }
      setSaved(out);
      setSent(true);
      setReply(out);
      setEditing(false);
      setTried(false);
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : errorText);
    }
    setBusy(false);
  };

  const card = cn("@container w-full max-w-2xl rounded-2xl border bg-card p-4 text-card-foreground shadow-xs sm:p-6", className);
  const H = "text-[18px] leading-snug font-semibold tracking-[-0.012em] text-balance break-words outline-none";

  if (!editing && saved) {
    const nobody = !guests.some((g) => comesAtAll(saved, events, guests, g)) && !gapsIn(saved, events, guests).length;
    return (
      <section data-slot="rsvp-form" aria-labelledby={`${id}-s`} className={card}>
        <Heading ref={heading} id={`${id}-s`} tabIndex={-1} className={H}>
          {nobody ? "We’ll miss you" : sent ? "Sent. This is your answer" : "This is your answer"}
        </Heading>
        <ul className="mt-4 grid border-t">
          {events
            .filter((e) => askedTo(e, guests).length)
            .map((e) => {
              const yes = comingTo(saved, e, guests);
              const no = askedTo(e, guests).filter((g) => answerOf(saved, g.id, e.id) === "no");
              // An earlier answer can be older than an event, or than a guest.
              const open = askedTo(e, guests).filter((g) => !answerOf(saved, g.id, e.id));
              return (
                <li key={e.id} className="grid gap-x-6 gap-y-1 border-b py-3.5 @min-[34rem]:grid-cols-[13rem_minmax(0,1fr)]">
                  <div className="min-w-0">
                    <Sub className="text-[14px] leading-snug font-medium">{e.name}</Sub>
                    <p className="text-[13px] leading-snug text-muted-foreground">{e.when}</p>
                  </div>
                  <div className="min-w-0 text-[13.5px] leading-relaxed break-words">
                    <p>
                      {[
                        yes.length > 0 && `${list(yes.map((g) => nameOf(saved, g)))} ${yes.length === 1 ? "is" : "are"} coming.`,
                        no.length > 0 && (yes.length || open.length ? `${list(no.map((g) => nameOf(saved, g)))} can’t.` : "Nobody is coming."),
                        open.length > 0 && `No answer yet for ${list(open.map((g) => nameOf(saved, g)))}.`,
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    </p>
                    {!!e.meals?.length && yes.length > 0 && <p className="text-muted-foreground">{yes.map((g) => `${nameOf(saved, g)}: ${e.meals?.find((m) => m.id === saved.meals[g.id]?.[e.id])?.label ?? "no plate"}`).join(", ")}</p>}
                  </div>
                </li>
              );
            })}
        </ul>
        {(Object.keys(saved.needs).length > 0 || saved.note) && (
          <dl className="mt-3.5 grid gap-1.5 text-[13.5px] leading-relaxed">
            {guests
              .filter((g) => saved.needs[g.id])
              .map((g) => (
                <div key={g.id} className="break-words">
                  {/* The question comes along: "Nuts" alone could be a wish. */}
                  <dt className="inline text-muted-foreground">{needsLabel ? `${nameOf(saved, g)}, ${needsLabel.charAt(0).toLowerCase()}${needsLabel.slice(1)}: ` : `${nameOf(saved, g)}: `}</dt>
                  <dd className="inline">{saved.needs[g.id]}</dd>
                </div>
              ))}
            {saved.note && (
              <div className="break-words">
                <dt className="inline text-muted-foreground">Your note: </dt>
                <dd className="inline whitespace-pre-line">{saved.note}</dd>
              </div>
            )}
          </dl>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
          {editable && (
            <Button variant="secondary" size="lg" onClick={() => setEditing(true)}>
              Change the answer
            </Button>
          )}
          {after && <p className="min-w-0 flex-1 basis-52 text-[13px] leading-relaxed text-muted-foreground">{after}</p>}
        </div>
      </section>
    );
  }

  const coming = guests.filter((g) => comesAtAll(r, events, guests, g));
  return (
    <form ref={form} noValidate data-slot="rsvp-form" aria-labelledby={`${id}-t`} onSubmit={submit} className={card}>
      <MotionStyle />
      <Heading ref={heading} id={`${id}-t`} tabIndex={-1} className={H}>
        {title}
      </Heading>
      {description && <p className="mt-1 text-[13.5px] leading-relaxed text-pretty text-muted-foreground">{description}</p>}

      {events.map((e) => {
        const who = askedTo(e, guests);
        if (!who.length) return null;
        return (
          <section key={e.id} aria-labelledby={`${id}-${e.id}`} className="mt-5 border-t pt-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <Sub id={`${id}-${e.id}`} className="text-[15px] leading-snug font-semibold break-words">
                  {e.name}
                </Sub>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                  {e.when}
                  {e.where && `. ${e.where}`}
                </p>
                {e.note && <p className="text-[13px] leading-relaxed text-muted-foreground">{e.note}</p>}
              </div>
              {who.length > 1 && (
                <Button variant="secondary" aria-label={`All coming: ${e.name}`} onClick={() => change(withAnswer(r, who.map((g) => g.id), e.id, "yes"))}>
                  All coming
                </Button>
              )}
            </div>
            <ul className="mt-2.5 grid">
              {who.map((g) => {
                const a = answerOf(r, g.id, e.id);
                const name = nameOf(r, g);
                return (
                  <li key={g.id} className="py-1.5">
                    <div data-at={`answer ${g.id} ${e.id}`} className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[14px] leading-snug font-medium break-words">{name}</p>
                        {has("answer", g.id, e.id) && <p className={cn("text-[12.5px]", STATE_TEXT.failed)}>No answer yet</p>}
                      </div>
                      <SegmentedControl
                        aria-label={`${name}, ${e.name}`}
                        className="w-40 flex-none"
                        disabled={busy}
                        value={a ?? ""}
                        onValueChange={(v) => change(withAnswer(r, [g.id], e.id, v as "yes" | "no"))}
                        options={[
                          { value: "yes", label: "Coming" },
                          { value: "no", label: "Can’t" },
                        ]}
                      />
                    </div>
                    {!!e.meals?.length && (
                      <Fold open={a === "yes"} className="-mx-1">
                        <div data-at={`meal ${g.id} ${e.id}`} className="px-1 pt-2 pb-2.5">
                          <RadioGroup aria-label={`${name}, what to eat`} orientation="horizontal" value={r.meals[g.id]?.[e.id] ?? ""} onValueChange={(v) => change({ ...r, meals: { ...r.meals, [g.id]: { ...r.meals[g.id], [e.id]: v } } })} options={e.meals.map((m) => ({ value: m.id, label: m.label }))} />
                          {has("meal", g.id, e.id) && <p className={cn("mt-1.5 text-[12.5px]", STATE_TEXT.failed)}>Pick a plate for {name}</p>}
                        </div>
                      </Fold>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <Fold open={coming.length > 0 && (needsLabel !== null || coming.some((g) => g.open))} className="-mx-1.5">
        <div className="px-1.5">
          <section aria-label="About the people coming" className="mt-5 grid gap-x-4 gap-y-4 border-t pt-4 pb-1.5 @min-[34rem]:grid-cols-2">
            {coming.map((g) => (
              <div key={g.id} className="grid min-w-0 content-start gap-3">
                {g.open && (
                  <div data-at={`name ${g.id}`}>
                    <FormField label={`Name of ${g.name.charAt(0).toLowerCase()}${g.name.slice(1)}`} required reserve={false} error={has("name", g.id) ? "First name and surname" : undefined}>
                      <Input size="lg" autoComplete="off" readOnly={busy} value={r.names[g.id] ?? ""} onChange={(ev) => change({ ...r, names: { ...r.names, [g.id]: ev.target.value } })} />
                    </FormField>
                  </div>
                )}
                {needsLabel !== null && (
                  <FormField label={`${nameOf(r, g)}: ${needsLabel.charAt(0).toLowerCase()}${needsLabel.slice(1)}`} reserve={false}>
                    <Input size="lg" autoComplete="off" readOnly={busy} maxLength={200} value={r.needs[g.id] ?? ""} onChange={(ev) => change({ ...r, needs: { ...r.needs, [g.id]: ev.target.value } })} />
                  </FormField>
                )}
              </div>
            ))}
          </section>
        </div>
      </Fold>

      {noteLabel !== null && (
        <FormField label={noteLabel} optional reserve={false} className="mt-5 border-t pt-4">
          <Textarea rows={2} autoGrow readOnly={busy} value={r.note} onChange={(ev) => change({ ...r, note: ev.target.value })} />
        </FormField>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <Button type="submit" size="lg" loading={busy}>
          {refusal ? "Try again" : saved ? "Send the new answer" : "Send the answer"}
        </Button>
        {saved && (
          <Button
            variant="ghost"
            size="lg"
            aria-disabled={busy || undefined}
            onClick={() => {
              if (busy) return;
              setReply(saved);
              setTried(false);
              setRefusal(null);
              setEditing(false);
            }}
          >
            Keep the old one
          </Button>
        )}
        {refusal || (tried && says) ? (
          <p role="alert" className={cn("min-w-0 flex-1 basis-52 text-[13px] leading-snug", STATE_TEXT.failed)}>
            {refusal ?? says}
          </p>
        ) : (
          <p className="text-[13px] text-muted-foreground tabular-nums">
            {answered} of {total} answered
          </p>
        )}
      </div>
    </form>
  );
}

export default RsvpForm;
