"use client";
/** @registry part-of="template-wedding" */
/* A household's answer: a small photograph for every person at every event, plates and allergies, then the answer as it stands. */
import { useId, useRef, useState, type FormEvent, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Frame } from "./picture";
import type { Guest, Household, Reply, Wedding, WeddingEvent } from "./wedding-data";
import { answerOf, calendarFile, clashes, comes, comesTo, dayLabel, dishesFor, eventsOf, gaps, nameOf, platedFor, setAll, setAnswer, type Gap } from "./wedding-utils";

export const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.02em]";
export const H2 = cn(DISPLAY, "text-[30px] leading-[1.1] text-balance @min-[44rem]/wed:text-[40px]");
const H3 = cn(DISPLAY, "text-[20px] leading-tight tracking-[-0.01em]");

const listOf = (names: string[], locale: string) => new Intl.ListFormat(locale, { type: "conjunction" }).format(names);

export interface AnswerFormProps {
  wedding: Wedding;
  household: Household;
  reply: Reply;
  onChange: (reply: Reply) => void;
  /** The event somebody is answering for, so the big picture can follow. */
  onEvent: (id: string) => void;
  /** Sends it. Reject with an Error to keep the form and show its message. */
  onSubmit: () => Promise<void>;
  /** Set when an earlier answer stands and can be kept. */
  onKeep?: () => void;
  title: Ref<HTMLHeadingElement>;
  until: string;
}

export function AnswerForm({ wedding: w, household: h, reply: r, onChange, onEvent, onSubmit, onKeep, title, until }: AnswerFormProps) {
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  const events = eventsOf(w, h);
  const missing = gaps(w, h, r);
  const has = (kind: Gap["kind"], guest?: string, event?: string) => tried && missing.some((g) => g.kind === kind && (!("guest" in g) || g.guest === guest) && (!("event" in g) || g.event === event));
  const coming = h.guests.filter((g) => comes(r, h, g.id));
  const answered = h.guests.length * events.length - missing.filter((g) => g.kind === "answer").length;
  const total = h.guests.length * events.length;
  const set = (g: Guest, e: WeddingEvent, a: "yes" | "no") => {
    onChange(setAnswer(r, g.id, e.id, a));
    onEvent(e.id);
  };
  const needsOf = (g: Guest) => r.needs[g.id] ?? { tags: [], other: "" };

  /** What is still missing, in words that say where. */
  const first = missing[0];
  const guestName = (id: string) => nameOf(r, h.guests.find((g) => g.id === id) ?? { id, name: id, short: id, look: h.guests[0]!.look });
  const tabOf = (id: string) => events.find((e) => e.id === id)?.tab ?? id;
  const says = !first
    ? null
    : first.kind === "answer"
      ? `${total - answered === 1 ? "One answer is" : `${total - answered} answers are`} still missing, starting with ${guestName(first.guest)} on ${tabOf(first.event)}.`
      : first.kind === "alone"
        ? `${guestName(first.guest)} needs one of the grown-ups on ${tabOf(first.event)}.`
        : first.kind === "name"
          ? "Who are you bringing? We need a name for the table."
          : first.kind === "dish"
            ? `${guestName(first.guest)} has no plate yet.`
            : "We need an email address to send your answer back to you.";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefusal(null);
    if (first) {
      if ("event" in first) onEvent(first.event);
      const at = first.kind === "email" ? "email" : "event" in first ? `answer-${first.guest}-${first.event}` : `${first.kind}-${first.guest}`;
      const box = form.current?.querySelector<HTMLElement>(`[data-at="${CSS.escape(at)}"]`);
      const field = box?.querySelector<HTMLElement>('input:checked, [role=radio][tabindex="0"], input');
      field?.focus({ preventScroll: true });
      box?.scrollIntoView({ block: "center" });
      return;
    }
    setBusy(true);
    try {
      await onSubmit();
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : `That didn’t reach us. Your answers are still here: try again, or ring ${w.contact.name} on ${w.contact.phone}.`);
      setBusy(false);
    }
  };

  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby={`${uid}-title`}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="min-w-0">
          <h2 ref={title} id={`${uid}-title`} tabIndex={-1} className={cn(H2, "max-w-[22ch] break-words outline-none")}>
            {h.guests.length === 1 ? `Will you come, ${nameOf(r, h.guests[0]!)}?` : `${listOf(h.guests.map((g) => (g.open ? "your guest" : g.short)), w.locale)}: who’s coming?`}
          </h2>
          <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-muted-foreground">{until}</p>
        </div>
        {total > 1 && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="lg" onClick={() => onChange(setAll(r, h, "yes"))}>
              {h.guests.length > 1 ? "All of us, to everything" : "To everything"}
            </Button>
            <Button type="button" variant="ghost" size="lg" onClick={() => onChange(setAll(r, h, "no"))}>
              {h.guests.length > 1 ? "None of us can come" : "I can’t come"}
            </Button>
          </div>
        )}
      </div>

      <div className="mt-10 grid gap-12 @min-[60rem]/wed:gap-10">
        {events.map((e) => (
          <section key={e.id} aria-labelledby={`${uid}-${e.id}`} className="grid gap-x-10 gap-y-5 border-t border-border pt-6 @min-[60rem]/wed:grid-cols-[19rem_minmax(0,1fr)]">
            <div className="min-w-0">
              <h3 id={`${uid}-${e.id}`} className={H3}>
                {e.name}
              </h3>
              <p className="mt-1.5 text-[15px] font-medium">
                {dayLabel(e.day, w.locale)}, {e.start}
              </p>
              <p className="text-[15px] text-muted-foreground">{e.place}</p>
              <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed">{e.wear}</p>
            </div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 @min-[34rem]/wed:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] @min-[76rem]/wed:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
              {h.guests.map((g) => {
                const a = answerOf(r, g.id, e.id);
                const wrong = has("answer", g.id, e.id) ? "No answer yet" : has("alone", g.id, e.id) ? "Needs a grown-up here" : null;
                return (
                  <li key={g.id} data-at={`answer-${g.id}-${e.id}`} className="min-w-0">
                    <div className={cn("overflow-hidden rounded-[3px]", wrong && "outline-2 outline-offset-2 outline-(--alarm)")}>
                      <Frame scene={e.scene} dress={e.dress} look={g.look} answer={a} className="aspect-[23/22]" />
                    </div>
                    <p className="mt-2.5 truncate text-[15px] font-semibold">{nameOf(r, g)}</p>
                    <SegmentedControl
                      aria-label={`${nameOf(r, g)}, ${e.tab}`}
                      value={a ?? ""}
                      onValueChange={(v) => set(g, e, v as "yes" | "no")}
                      options={[
                        { value: "yes", label: "Coming" },
                        { value: "no", label: "Can’t" },
                      ]}
                      className="mt-1.5 w-full"
                    />
                    {wrong && <p className="mt-1.5 text-[13.500px] font-medium text-(--alarm)">{wrong}</p>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {coming.length > 0 && (
        <section aria-labelledby={`${uid}-food`} className="mt-14 border-t border-border pt-6">
          <h3 id={`${uid}-food`} className={cn(DISPLAY, "text-[26px] leading-tight")}>
            What do we cook?
          </h3>
          <div className="mt-6 grid gap-10">
            {coming.map((g) => {
              const plated = platedFor(w, h, r, g);
              const need = needsOf(g);
              const name = nameOf(r, g);
              const dish = plated?.dishes?.find((d) => d.id === r.dishes[g.id]);
              const clash = plated ? clashes(w, dish, need.tags) : [];
              return (
                <div key={g.id} role="group" aria-label={name} className="grid gap-x-10 gap-y-5 border-t border-border pt-6 first:border-0 first:pt-0 @min-[44rem]/wed:grid-cols-2 @min-[60rem]/wed:grid-cols-[19rem_minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="min-w-0 @min-[44rem]/wed:col-span-2 @min-[60rem]/wed:col-span-1">
                    <h4 className={cn(H3, "break-words")}>{name}</h4>
                    {g.open && (
                      <div data-at={`name-${g.id}`} className="mt-3 max-w-[19rem]">
                        <FormField label="Their name" required error={has("name", g.id) ? "First name and surname, for the table" : undefined}>
                          <Input size="lg" autoComplete="off" value={r.names[g.id] ?? ""} onChange={(ev) => onChange({ ...r, names: { ...r.names, [g.id]: ev.target.value } })} />
                        </FormField>
                      </div>
                    )}
                  </div>
                  <div data-at={`dish-${g.id}`} className="min-w-0">
                    {plated ? (
                      <>
                        <RadioGroup
                          legend={`${plated.tab}’s plate`}
                          value={r.dishes[g.id] ?? ""}
                          onValueChange={(v) => onChange({ ...r, dishes: { ...r.dishes, [g.id]: v } })}
                          options={dishesFor(plated, g).map((d) => ({ value: d.id, label: d.name, description: d.line }))}
                        />
                        {has("dish", g.id) && <p className="mt-2 text-[13.500px] font-medium text-(--alarm)">Pick a plate for {name}</p>}
                      </>
                    ) : (
                      <p className="max-w-[36ch] text-[15px] leading-relaxed text-muted-foreground">No plate to choose. Tell us what to keep out of the food and we’ll do the rest.</p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="mb-2.5 text-[13.500px] font-medium">Can’t or won’t eat</p>
                    <ChipGroup label={`${name} can’t or won’t eat`} options={w.needs.map((n) => ({ value: n.id, label: n.label }))} value={need.tags} onValueChange={(tags) => onChange({ ...r, needs: { ...r.needs, [g.id]: { ...need, tags } } })} />
                    <Input aria-label={`Anything else ${name} can’t eat`} placeholder="Anything else, and how serious it is" maxLength={160} value={need.other} onChange={(ev) => onChange({ ...r, needs: { ...r.needs, [g.id]: { ...need, other: ev.target.value } } })} className="mt-3" />
                    <p role="status" className="empty:hidden mt-3 text-[14px] leading-relaxed">
                      {clash.length > 0 && dish ? `${dish.name} doesn’t suit that (${clash.join(", ").toLocaleLowerCase(w.locale)}). Pick another plate, or leave it and the kitchen will change it for ${name}.` : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section aria-label="Send" className="mt-14 grid gap-x-10 gap-y-4 border-t border-border pt-6 @min-[60rem]/wed:grid-cols-[19rem_minmax(0,1fr)_minmax(0,1fr)]">
        <h3 className={cn(H3, "@max-[60rem]/wed:mb-1")}>Where do we send a copy?</h3>
        <div data-at="email" className="min-w-0">
          <EmailInput size="lg" label={
            <>
              Email
              <span aria-hidden="true" className="ms-0.5 text-(--alarm)">
                *
              </span>
            </>
          } required value={r.email} onValueChange={(email) => onChange({ ...r, email })} hint="Your answer, and one message if a plan changes." error={has("email") ? "We need an address that works" : undefined} />
        </div>
        <FormField label="A note to us" optional reserve={false}>
          <Textarea rows={2} autoGrow maxLength={400} placeholder="A cot, a wheelchair, a song" value={r.note} onChange={(ev) => onChange({ ...r, note: ev.target.value })} />
        </FormField>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 @min-[60rem]/wed:col-span-2 @min-[60rem]/wed:col-start-2">
          <Button type="submit" size="lg" loading={busy}>
            {onKeep ? "Send the new answer" : h.guests.length === 1 ? "Send my answer" : "Send our answer"}
          </Button>
          {onKeep && (
            <Button type="button" size="lg" variant="ghost" disabled={busy} onClick={onKeep}>
              Keep the old one
            </Button>
          )}
          <p role="alert" className={cn("max-w-[52ch] text-[14.500px] leading-relaxed empty:hidden", "text-(--alarm)")}>
            {refusal ?? (tried ? says : null)}
          </p>
          {!tried && (
            <p className="text-[14.500px] text-muted-foreground tabular-nums">
              {answered} of {total} answered
            </p>
          )}
        </div>
      </section>
    </form>
  );
}

export interface AnswerSentProps {
  wedding: Wedding;
  household: Household;
  reply: Reply;
  open: boolean;
  until: string;
  /** Just sent, as opposed to found. */
  fresh: boolean;
  onChange: () => void;
  title: Ref<HTMLHeadingElement>;
}

/** The answer as it stands: who comes to what, what they eat, and the way to change it. */
export function AnswerSent({ wedding: w, household: h, reply: r, open, until, fresh, onChange, title }: AnswerSentProps) {
  const events = eventsOf(w, h);
  const nobody = !h.guests.some((g) => comes(r, h, g.id));
  const save = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(w, h, r, new Date())], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${w.names.join("-and-").toLowerCase()}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="min-w-0">
          <h2 ref={title} tabIndex={-1} className={cn(H2, "max-w-[24ch] outline-none")}>
            {nobody ? w.missed : fresh ? "You’re in the picture." : "This is what you told us."}
          </h2>
          <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-muted-foreground">
            {fresh && `A copy is on its way to ${r.email}. `}
            {until}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {open && (
            <Button size="lg" variant={nobody || !fresh ? "primary" : "secondary"} onClick={onChange}>
              {h.guests.length === 1 ? "Change my answer" : "Change our answer"}
            </Button>
          )}
          {!nobody && (
            <Button size="lg" variant={fresh || !open ? "primary" : "secondary"} onClick={save}>
              Add to calendar
            </Button>
          )}
          {!open && (
            <a href={w.contact.phoneHref} className={cn("inline-flex h-9 items-center rounded-[min(10px,calc(var(--radius,1rem)*99))] px-3 text-sm font-medium underline underline-offset-4 pointer-coarse:h-11", focusRing)}>
              Ring {w.contact.phone}
            </a>
          )}
        </div>
      </div>
      <div className={cn("mt-10 grid gap-x-8 gap-y-10", events.length > 2 ? "@min-[60rem]/wed:grid-cols-3" : events.length === 2 && "@min-[60rem]/wed:grid-cols-2")}>
        {events.map((e) => {
          const who = comesTo(r, h, e.id);
          const not = h.guests.filter((g) => !who.includes(g));
          return (
            <section key={e.id} aria-label={e.name} className="min-w-0 border-t border-border pt-5">
              <div className="flex gap-2">
                {h.guests.map((g) => (
                  <Frame key={g.id} scene={e.scene} dress={e.dress} look={g.look} answer={answerOf(r, g.id, e.id)} className="aspect-[23/22] min-w-0 max-w-[7rem] flex-1 rounded-[3px]" />
                ))}
              </div>
              <h3 className={cn(H3, "mt-4")}>{e.name}</h3>
              <p className="mt-1 text-[15px] font-medium">
                {dayLabel(e.day, w.locale)}, {e.start}
              </p>
              <p className="mt-2 text-[15px] leading-relaxed break-words">
                {h.guests.length === 1 ? (who.length ? "You’re coming." : "You can’t make it.") : who.length ? `${listOf(who.map((g) => nameOf(r, g)), w.locale)} ${who.length === 1 ? "is" : "are"} coming.` : "None of you can make it."}
                {who.length > 0 && not.length > 0 && ` ${listOf(not.map((g) => nameOf(r, g)), w.locale)} can’t.`}
              </p>
              {e.dishes && who.length > 0 && (
                <ul className="mt-3 grid gap-1 text-[15px]">
                  {who.map((g) => (
                    <li key={g.id} className="flex min-w-0 justify-between gap-4">
                      <span className="min-w-0 truncate text-muted-foreground">{nameOf(r, g)}</span>
                      <span className="text-end">{e.dishes?.find((d) => d.id === r.dishes[g.id])?.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      {(Object.keys(r.needs).length > 0 || r.note) && (
        <dl className="mt-10 grid grid-cols-[auto_minmax(0,1fr)] gap-x-8 gap-y-2 border-t border-border pt-5 text-[15px]">
          {h.guests.map((g) => {
            const n = r.needs[g.id];
            if (!n) return null;
            return (
              <div key={g.id} className="contents">
                <dt className="text-muted-foreground">Food for {nameOf(r, g)}</dt>
                <dd className="min-w-0 break-words">{[...w.needs.filter((x) => n.tags.includes(x.id)).map((x) => x.label), n.other].filter(Boolean).join(", ")}</dd>
              </div>
            );
          })}
          {r.note && (
            <div className="contents">
              <dt className="text-muted-foreground">Your note</dt>
              <dd className="min-w-0 break-words">{r.note}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}
