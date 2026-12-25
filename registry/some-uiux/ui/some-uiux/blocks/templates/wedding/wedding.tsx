"use client";
/** @registry name="template-wedding" type="block" title="Wedding" description="A couple's site for their guests, where everyone who has said yes stands in one group photograph and the visitor's household is a hole in it." */

/**
 * WeddingTemplate: a group photograph with the visitor's household cut out of it. Finding the invitation puts their
 * shapes in the print, saying yes makes a person step in, and each event is another photograph in the clothes it asks
 * for. The same picture, cropped to one person, is the answer form. "Now" is read after mount and only decides whether
 * answers are still taken, on the venue's clock.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { AnswerForm, AnswerSent, DISPLAY, H2 } from "./answer";
import { Stays, Travel } from "./journey";
import { Picture, SCENE_DARK, SCENE_LIGHT } from "./picture";
import { HOUSEHOLDS, WEDDING, type Found, type Household, type Reply, type Wedding } from "./wedding-data";
import { useFocusAfter } from "./use-focus-after";
import { answerOf, answerWindow, canLookUp, comesTo, dayLabel, emptyReply, eventsOf, lookUp, nameOf, setAnswer, settle, todayAt } from "./wedding-utils";

export { HOUSEHOLDS, WEDDING } from "./wedding-data";

export interface WeddingTemplateProps {
  /** Everything on the page: names, events, travel, beds, notes, deadline. Default: a made-up wedding on an island. */
  wedding?: Wedding;
  /**
   * Finds an invitation by a full name or the code on the card, with the answer already given if there is one. Answer
   * "several" when a name is on two invitations, and never say who else is invited. Reject to show a retry.
   */
  onFind?: (query: string) => Promise<Found>;
  /** Saves the answer; called again when it is changed. Reject with an Error to keep the form and show its message. */
  onReply?: (household: Household, reply: Reply) => Promise<void>;
  /** Opens on an invitation that is already found, as from the link in an email. */
  defaultFound?: { household: Household; reply?: Reply | null };
  /** Freezes the clock, for tests and screenshots. Default the visitor's clock, read after mount. */
  now?: Date;
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* The lilac sky of a northern June night, aubergine ink and the red of a boathouse. After dark the print is lit by lamps. */
const LIGHT: PaletteVars = {
  "--background": "#fbf9ff",
  "--foreground": "#26183a",
  "--card": "#ffffff",
  "--card-foreground": "#26183a",
  "--popover": "#ffffff",
  "--popover-foreground": "#26183a",
  "--muted": "#e9e3f6",
  "--muted-foreground": "#584b6c",
  "--border": "rgb(38 24 58 / 0.16)",
  "--input": "rgb(38 24 58 / 0.28)",
  "--secondary": "#e9e3f6",
  "--secondary-foreground": "#26183a",
  "--accent": "#e9e3f6",
  "--accent-foreground": "#26183a",
  "--primary": "#bf3a20",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a8200f",
  "--ring": "#5b3fa8",
  "--alarm": "#a8200f",
  "--hole": "#fbf9ff",
  "--tint": "#ded5f3",
  "--tint-deep": "#d2c7ed",
  "--tint-muted": "#5d4d7c",
  "--rule": "rgb(38 24 58 / 0.24)",
  ...SCENE_LIGHT,
};
const DARK: PaletteVars = {
  "--background": "#150f22",
  "--foreground": "#f1ecfb",
  "--card": "#211834",
  "--card-foreground": "#f1ecfb",
  "--popover": "#291e40",
  "--popover-foreground": "#f1ecfb",
  "--muted": "#2c2144",
  "--muted-foreground": "#b5a8cf",
  "--border": "rgb(241 236 251 / 0.18)",
  "--input": "rgb(241 236 251 / 0.28)",
  "--secondary": "#2c2144",
  "--secondary-foreground": "#f1ecfb",
  "--accent": "#2c2144",
  "--accent-foreground": "#f1ecfb",
  "--primary": "#ff9172",
  "--primary-foreground": "#2a0f08",
  "--destructive": "#ff9b8a",
  "--ring": "#ffd98a",
  "--alarm": "#ff9b8a",
  "--hole": "#f1ecfb",
  "--tint": "#231938",
  "--tint-deep": "#352756",
  "--tint-muted": "#a596c4",
  "--rule": "rgb(241 236 251 / 0.22)",
  ...SCENE_DARK,
};
const CSS = `${paletteCss("wed", LIGHT, DARK)}
@keyframes su-wed-in{0%{transform:translateY(26px) scale(.96);opacity:0}45%{opacity:1}70%{transform:translateY(-5px)}100%{transform:none}}
@keyframes su-wed-stake{0%{transform:translateY(120px)}70%{transform:translateY(-6px)}100%{transform:none}}
.su-wed-in{animation:su-wed-in 460ms cubic-bezier(.3,.8,.4,1) both;transform-box:fill-box;transform-origin:50% 100%}
.su-wed-stake{animation:su-wed-stake 420ms cubic-bezier(.3,.8,.4,1) both}
:where(.dark) [data-palette="wed"]:not([data-theme="light"]) .su-wed-dim,[data-palette="wed"][data-theme="dark"] .su-wed-dim{filter:brightness(.86) saturate(.92)}
@media (prefers-reduced-motion:reduce){.su-wed-in,.su-wed-stake{animation:none}}`;

const WRAP = "mx-auto max-w-[90rem] px-5 @min-[44rem]/wed:px-10";
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** The clock, from after the first paint; null before it. Ticks every half minute. */
function useClock(fixed?: Date): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (fixed) return;
    const read = () => setNow(new Date());
    const first = requestAnimationFrame(read);
    const every = setInterval(read, 30000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
    };
  }, [fixed]);
  return fixed ?? now;
}

export function WeddingTemplate({ wedding: w = WEDDING, onFind, onReply, defaultFound, now: fixedNow, theme = "auto", className }: WeddingTemplateProps) {
  const now = useClock(fixedNow);
  const answers = now ? answerWindow(w, now) : null;
  const today = now ? todayAt(w.timeZone, now) : null;
  /** The demo's server: what was sent on this page is found again. */
  const sentHere = useRef(new Map<string, Reply>());
  /** Answers filled in but not sent, by code, for somebody who leaves the invitation and comes back to it. */
  const unsent = useRef(new Map<string, Reply>());
  const [kept, setKept] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const hello = useRef<HTMLParagraphElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const [household, setHousehold] = useState<Household | null>(defaultFound?.household ?? null);
  const [sent, setSent] = useState<Reply | null>(defaultFound?.reply ?? null);
  const [draft, setDraft] = useState<Reply>(defaultFound?.reply ?? emptyReply());
  const [editing, setEditing] = useState(!defaultFound?.reply);
  const [fresh, setFresh] = useState(false);
  const [eventId, setEvent] = useState((defaultFound ? eventsOf(w, defaultFound.household)[0] : w.events.find((e) => e.dishes))?.id ?? w.events[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });

  const mine = household ? eventsOf(w, household) : w.events;
  const event = mine.find((e) => e.id === eventId) ?? mine[0] ?? w.events[0]!;
  const open = answers?.open ?? true;
  const form = editing && open;
  const reply = form ? draft : (sent ?? emptyReply());
  const inPicture = event.coming + (household ? comesTo(reply, household, event.id).length : 0);

  const deadline = dayLabel(w.deadline, w.locale);
  const left = !answers || !answers.open ? "" : answers.daysLeft === 0 ? " That’s today." : answers.daysLeft === 1 ? " That’s tomorrow." : answers.daysLeft < 60 ? ` ${answers.daysLeft} days left.` : "";
  const until = open ? (sent && !form ? `You can change it until midnight on ${deadline}, ${w.clock}.${left}` : `Answer by midnight on ${deadline}, ${w.clock}. You can change it until then.${left}`) : `Answers closed on ${deadline}, because the kitchen has ordered. If something has changed, ring ${w.contact.name}.`;

  const focusSoon = useFocusAfter();
  const toAnswer = () => {
    requestAnimationFrame(() => root.current?.querySelector("#answer")?.scrollIntoView({ block: "start" }));
    focusSoon(() => title.current);
  };

  const find = async (e: FormEvent) => {
    e.preventDefault();
    if (search.busy) return;
    if (!canLookUp(query)) {
      setSearch({ busy: false, error: query.trim() ? "First name and surname, please, or the code on the back of the card." : "Type your name, or the code on the back of the card." });
      field.current?.focus();
      return;
    }
    setSearch({ busy: true, error: null });
    let found: Found | null = null;
    try {
      if (onFind) found = await onFind(query.trim());
      else {
        await pause(700);
        found = lookUp(HOUSEHOLDS, query);
        if (found.status === "found") found = { ...found, reply: sentHere.current.get(found.household.code) };
      }
    } catch {
      found = null;
    }
    if (found?.status !== "found") {
      setSearch({ busy: false, error: !found ? "We couldn’t open the guest list just now. Try again in a moment." : found.status === "several" ? "Two of our guests have that name. Use the code on the back of your card and we’ll know which one you are." : `We don’t have that name. Try it as it is on the envelope, use the code on the card, or ring ${w.contact.name} on ${w.contact.phone}.` });
      focusSoon(() => field.current);
      return;
    }
    setSearch({ busy: false, error: null });
    const mid = unsent.current.get(found.household.code);
    setHousehold(found.household);
    setSent(found.reply ?? null);
    setDraft(mid ?? found.reply ?? emptyReply());
    setEditing(!found.reply || !!mid);
    setKept(!!mid);
    setFresh(false);
    setEvent((id) => (found.household.events.includes(id) ? id : (found.household.events[0] ?? id)));
    focusSoon(() => hello.current);
  };

  const leave = () => {
    if (household && form && draft !== sent && JSON.stringify(draft) !== JSON.stringify(emptyReply())) unsent.current.set(household.code, draft);
    setHousehold(null);
    setSent(null);
    setDraft(emptyReply());
    setQuery("");
    focusSoon(() => field.current);
  };

  const send = async () => {
    if (!household) return;
    // The page may have been open since yesterday.
    if (!answerWindow(w, fixedNow ?? new Date()).open) throw new Error(`Answers closed at midnight. Ring ${w.contact.name} on ${w.contact.phone} and we’ll sort it out.`);
    const next = settle(w, household, draft);
    if (onReply) await onReply(household, next);
    else await pause(900);
    sentHere.current.set(household.code, next);
    unsent.current.delete(household.code);
    setKept(false);
    setSent(next);
    setDraft(next);
    setEditing(false);
    setFresh(true);
    toAnswer();
  };

  const party = household?.guests.map((g) => ({ id: g.id, name: nameOf(reply, g), look: g.look, answer: answerOf(reply, g.id, event.id) })) ?? null;
  const press = (id: string) => setDraft((d) => setAnswer(d, id, event.id, answerOf(d, id, event.id) === "yes" ? "no" : "yes"));
  const names = household ? new Intl.ListFormat(w.locale, { type: "conjunction" }).format(household.guests.filter((g) => !g.open).map((g) => g.short)) : "";
  const count = household?.guests.length ?? 0;
  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);
  const travelEvents = useMemo(() => mine.filter((e) => w.travel.days.some((d) => d.event === e.id)), [mine, w.travel.days]);
  const travelEvent = travelEvents.find((e) => e.id === event.id) ?? travelEvents[0];

  return (
    <div
      ref={root}
      data-palette="wed"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/wed min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,Superclarendon,'Bookman_Old_Style','URW_Bookman',Rockwell,Georgia,serif)]", theme === "dark" && "dark", className)}
    >
      <style>{CSS}</style>
      <MotionStyle />
      <header className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 py-5")}>
        <p className={cn(DISPLAY, "text-[21px] leading-none")}>{w.names.join(" & ")}</p>
        <nav aria-label="Page" className="flex flex-wrap gap-x-3.5 gap-y-1 text-[14px] @min-[30rem]/wed:gap-x-6 @min-[30rem]/wed:text-[15px]">
          <a href={household ? "#answer" : "#find"} className={link}>
            Your answer
          </a>
          <a href="#travel" className={link}>
            Getting there
          </a>
          <a href="#stay" className={link}>
            Staying
          </a>
          <a href="#notes" className={link}>
            Good to know
          </a>
        </nav>
      </header>

      <main>
        <section aria-labelledby="wed-title">
          <div className={cn(WRAP, "grid gap-x-16 gap-y-8 pt-6 pb-9 @min-[60rem]/wed:grid-cols-[minmax(0,1fr)_25rem] @min-[60rem]/wed:items-end @min-[60rem]/wed:pt-8")}>
            <div className="min-w-0">
              <p className="mb-3 text-[16px] font-medium">{w.when}</p>
              <h1 id="wed-title" className={cn(DISPLAY, "max-w-[17ch] text-[38px] leading-[1.04] tracking-[-0.03em] text-balance @min-[44rem]/wed:text-[56px] @min-[80rem]/wed:text-[64px]")}>
                {w.headline}
              </h1>
            </div>
            <div id="find" className="min-w-0 scroll-mt-6">
              {household ? (
                <>
                  <p ref={hello} tabIndex={-1} className={cn(DISPLAY, "text-[24px] leading-tight break-words outline-none")}>
                    Hello {names}.
                  </p>
                  <p className="mt-2 text-[16px] leading-relaxed">
                    {!open ? (sent ? "Your answer is below." : "We never heard from you, and answers are closed.") : sent && !form ? "We have your answer. It’s below, and you can still change it." : kept ? "What you filled in is still here, but it hasn’t been sent." : !party?.some((p) => !p.answer) ? "Nothing is sent yet. Finish your answer below." : count === 1 ? "The white shape is you. Say yes and you’re in." : "The white shapes are you. Say yes and you’re in."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <a href="#answer" className={buttonClass("primary", "lg")}>
                      {form ? (count === 1 ? "Answer" : `Answer for the ${count} of you`) : sent ? "See your answer" : "What to do now"}
                    </a>
                    <Button size="lg" variant="ghost" onClick={leave}>
                      That’s not {count === 1 ? "me" : "us"}
                    </Button>
                  </div>
                </>
              ) : (
                <form noValidate onSubmit={find}>
                  <p className="mb-4 text-[16px] leading-relaxed">{w.lead}</p>
                  <FormField label="Your full name, or the code on the card" error={search.error ?? undefined} hint={w.hint}>
                    <Input ref={field} size="lg" autoComplete="name" value={query} onChange={(e) => setQuery(e.target.value)} />
                  </FormField>
                  <Button type="submit" size="lg" loading={search.busy} className="mt-2">
                    Find our invitation
                  </Button>
                </form>
              )}
            </div>
          </div>
          <Picture key={event.id} scene={event.scene} dress={event.dress} others={event.coming} couple={w.couple} places={party} you="You" onPress={form && household ? press : undefined} className="h-[400px] @min-[44rem]/wed:h-[480px] @min-[90rem]/wed:h-[540px]" />
          <div className={cn(WRAP, "grid gap-x-12 gap-y-4 py-6 @min-[60rem]/wed:grid-cols-[auto_minmax(0,1fr)_minmax(0,24rem)]")}>
            {mine.length > 1 && (
              <div>
                <SegmentedControl aria-label="Which photograph" value={event.id} onValueChange={setEvent} options={mine.map((e) => ({ value: e.id, label: e.tab }))} />
              </div>
            )}
            <div className="min-w-0">
              <h2 className={cn(DISPLAY, "text-[21px] leading-tight tracking-[-0.01em]")}>{event.name}</h2>
              <p className="mt-1 text-[15px] leading-relaxed">
                {dayLabel(event.day, w.locale)}, {event.start}. {event.place}. <AnimatedNumber value={inPicture} locale={w.locale} className="font-semibold" /> guests in the picture.
              </p>
              <p className="mt-1 max-w-[60ch] text-[15px] leading-relaxed text-muted-foreground">{event.about}</p>
            </div>
            <div className="min-w-0 text-[15px] leading-relaxed">
              <p className="font-semibold">What to wear</p>
              <p>{event.wear}</p>
            </div>
          </div>
        </section>

        {household && (
          <section id="answer" aria-label="Your answer" className="scroll-mt-4 border-t border-border">
            <div className={cn(WRAP, "py-14 @min-[44rem]/wed:py-16")}>
              {form ? (
                <AnswerForm
                  key={household.code}
                  wedding={w}
                  household={household}
                  reply={draft}
                  onChange={setDraft}
                  onEvent={setEvent}
                  onSubmit={send}
                  onKeep={
                    sent
                      ? () => {
                          unsent.current.delete(household.code);
                          setKept(false);
                          setDraft(sent);
                          setEditing(false);
                          setFresh(false);
                          toAnswer();
                        }
                      : undefined
                  }
                  title={title}
                  until={until}
                />
              ) : sent ? (
                <AnswerSent
                  wedding={w}
                  household={household}
                  reply={sent}
                  open={open}
                  until={until}
                  fresh={fresh}
                  title={title}
                  onChange={() => {
                    setDraft(sent);
                    setEditing(true);
                    toAnswer();
                  }}
                />
              ) : (
                <>
                  <h2 ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
                    It’s too late to answer here.
                  </h2>
                  <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed">{until}</p>
                  <a href={w.contact.phoneHref} className={buttonClass("primary", "lg", false, "mt-6")}>
                    Ring {w.contact.phone}
                  </a>
                </>
              )}
            </div>
          </section>
        )}

        {travelEvent && <Travel wedding={w} events={travelEvents} event={travelEvent} onEvent={setEvent} />}
        <Stays wedding={w} today={today} />

        <section id="notes" aria-labelledby="notes-title" className={cn(WRAP, "scroll-mt-4 pb-20")}>
          <div className="grid gap-x-16 gap-y-8 border-t border-border pt-14 @min-[70rem]/wed:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
            <h2 id="notes-title" className={H2}>
              Good to know
            </h2>
            <dl className="grid gap-x-12 gap-y-7 @min-[44rem]/wed:grid-cols-2">
              {w.notes.map((n) => (
                <div key={n.title}>
                  <dt className={cn(DISPLAY, "text-[19px] leading-tight tracking-[-0.01em]")}>{n.title}</dt>
                  <dd className="mt-1.5 max-w-[46ch] text-[15px] leading-relaxed">{n.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="bg-(--tint)">
        <div className={cn(WRAP, "flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 py-10 text-[15px]")}>
          <p>
            Something not here? Ask {w.contact.name}, not the two of us.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={w.contact.phoneHref} className={link}>
              {w.contact.phone}
            </a>
            <a href={`mailto:${w.contact.email}`} className={cn(link, "break-all")}>
              {w.contact.email}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
