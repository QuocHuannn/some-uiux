"use client";
/** @registry part-of="template-tool-library" */
/* What somebody has: a slip for each thing with its date stamped on, and what can still be done about it. */
import { useRef, useState, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import type { Library, Loan, Member } from "./tool-library-data";
import { ThingArt } from "./things";
import { closesAt, dayText, dueEvent, handInDays, isOpenNow, lateFee, nextOpen, opensAt, phaseOf, renewal, type Clock, type Shelf } from "./tool-library-utils";
import { useFocusAfter } from "./use-focus-after";

export type Money = (n: number) => string;
export const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.03em] [word-spacing:0.09em]";
export const H2 = cn(DISPLAY, "text-[29px] leading-[1.1] text-balance @min-[44rem]/ss:text-[40px]");
const BROKEN = ["It stopped working", "A part snapped or is missing", "Blunt or worn out", "It hurt somebody"];

/** A date the way the counter stamps it. */
function DateStamp({ over, day, locale, tone, tilt }: { over: string; day: string; locale: string; tone: "red" | "blue" | "grey"; tilt: number }) {
  return (
    <span style={{ rotate: `${tilt}deg` }} className={cn("inline-flex flex-none flex-col items-center rounded-[5px] border-[2.5px] px-3 py-1.5 text-center font-(family-name:--display) font-bold uppercase", tone === "red" ? "border-(--ink-red) text-(--ink-red)" : tone === "blue" ? "border-(--ink-blue) text-(--ink-blue)" : "border-muted-foreground text-muted-foreground")}>
      <span className="text-[11px] leading-tight tracking-[0.08em]">{over}</span>
      <span className="text-[19px] leading-tight whitespace-nowrap">{dayText(day, locale, { day: "2-digit", month: "short" })}</span>
      <span className="text-[11px] leading-tight tracking-[0.08em]">{dayText(day, locale, { weekday: "long" })}</span>
    </span>
  );
}

export interface LoansProps {
  library: Library;
  member: Member;
  loans: readonly Loan[];
  shelf: Shelf;
  ready: boolean;
  now: Clock;
  money: Money;
  title: Ref<HTMLHeadingElement>;
  /** Said once, after things were put on hold. */
  notice: string | null;
  /** Saves it. A rejection leaves the slip as it was. */
  onSave: (next: Loan) => Promise<void>;
  onDrop: (loan: Loan) => Promise<void>;
  onDropped: (loan: Loan) => void;
  onSignOut: () => void;
}

export function Loans({ library: lib, member, loans, shelf, ready, now, money, title, notice, onSave, onDrop, onDropped, onSignOut }: LoansProps) {
  const held = loans.filter((l) => l.state === "reserved" && phaseOf(lib, l, now) !== "missed");
  const owed = loans.reduce((a, l) => a + (l.owed ?? lateFee(lib, l, now).fee), 0);
  // Things that were put on hold together go into the calendar together.
  // Nothing more goes out while something is late, on hold or not.
  const late = loans.filter((l) => phaseOf(lib, l, now) === "late" && !l.broken).map((l) => lib.things.find((t) => t.id === l.thing)?.name.toLowerCase() ?? l.thing);
  const sets = [...new Set(held.map((l) => `${l.from} ${l.to}`))].map((k) => held.filter((l) => `${l.from} ${l.to}` === k));
  return (
    <section id="card" aria-labelledby="card-title" className="scroll-mt-4">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h2 id="card-title" ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
          {loans.some((l) => l.state !== "returned") ? "What you have" : "Nothing on your card"}
        </h2>
        <p className="text-[15px]">
          {member.name}, card {member.number}, {lib.tiers.find((t) => t.id === member.tier)?.name.toLowerCase()}.{" "}
          <button type="button" onClick={onSignOut} className="cursor-pointer rounded-sm font-medium underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
            Put the card away
          </button>
        </p>
      </div>
      <p role="status" className={cn("text-[17px] leading-relaxed", notice && "mt-3")}>
        {notice}
      </p>
      {owed > 0 && <p className="mt-3 text-[16px] leading-relaxed">You owe {money(owed)} for late days. Pay it at the counter when you’re next here.</p>}
      <ul className="mt-6 grid gap-5 @min-[72rem]/ss:grid-cols-2">
        {loans.map((l, i) => (
          <Slip key={l.id} library={lib} loan={l} shelf={shelf} ready={ready} now={now} money={money} late={late} tilt={[-2.4, 1.6, -1.2, 2.2][i % 4]!} onSave={onSave} onDrop={onDrop} onDropped={onDropped} />
        ))}
      </ul>
      {sets.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3 text-[15px]">
          {sets.map((set) => (
            <span key={set[0]!.id} className="flex items-center gap-3">
              <AddToCalendar event={dueEvent(lib, set)} size="lg" locale={lib.locale} domain={lib.contact.email.split("@")[1]} />
              {sets.length > 1 && dayText(set[0]!.from, lib.locale)}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

interface SlipProps extends Pick<LoansProps, "library" | "shelf" | "ready" | "now" | "money" | "onSave" | "onDrop" | "onDropped"> {
  loan: Loan;
  /** Names of what has to come back before anything else goes out. */
  late: readonly string[];
  tilt: number;
}

function Slip({ library: lib, loan: l, shelf, ready, now, money, late: owing, tilt, onSave, onDrop, onDropped }: SlipProps) {
  const thing = lib.things.find((t) => t.id === l.thing);
  const said = useRef<HTMLParagraphElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const focusSoon = useFocusAfter();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [report, setReport] = useState(false);
  const [what, setWhat] = useState("");
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  if (!thing) return null;
  const phase = phaseOf(lib, l, now);
  const open = isOpenNow(lib, now);
  const late = lateFee(lib, l, now);
  const more = renewal(shelf, l, now);
  const day = (d: string) => dayText(d, lib.locale, { weekday: "long", day: "numeric", month: "long" });
  const comes = handInDays(lib, now, 3);
  const upcoming = opensAt(lib, now.day) && now.minute < Number(opensAt(lib, now.day).slice(0, 2)) * 60 + Number(opensAt(lib, now.day).slice(3)) ? now.day : nextOpen(lib, now.day);
  const openAt = `${upcoming === now.day ? "today" : `on ${day(upcoming)}`} at ${opensAt(lib, upcoming)}`;

  const clear = async () => {
    if (busy) return;
    setBusy("clear");
    setFailed(false);
    try {
      await onDrop(l);
      return onDropped(l);
    } catch {
      setFailed(true);
    }
    setBusy(null);
    focusSoon(() => said.current);
  };
  const save = async (id: string, next: Loan) => {
    if (busy) return;
    setBusy(id);
    setFailed(false);
    try {
      await onSave(next);
      setReport(false);
    } catch {
      setFailed(true);
    }
    setBusy(null);
    // The button that was pressed may be gone, so the sentence that says how it is now takes over.
    focusSoon(() => said.current);
  };

  const text: ReactNode = l.broken && phase !== "returned" ? (
    <>
      You told us: {l.broken.what.charAt(0).toLowerCase() + l.broken.what.slice(1)}. Stop using it and bring it back as it is, with all the pieces, {phase === "late" ? "as soon as you can" : `by ${day(l.to)}`}. Wear costs you nothing{phase === "late" && ", and neither do the late days"}.
    </>
  ) : phase === "returned" ? (
    <>
      Back in the shed since {day(l.to)}. {l.broken ? "It’s on the mending shelf. Thank you for saying so." : "Thank you. It hangs on its hook again once somebody has looked it over."}
    </>
  ) : phase === "reserved" ? (
    <>On hold for {day(l.from)}, until we close at {closesAt(lib, l.from)}. Then it’s yours until {day(l.to)}.</>
  ) : phase === "today" ? (
    owing.length ? <>It’s on its hook until {closesAt(lib, l.from)}, but bring the {owing.join(" and the ")} back first. We don’t hand out more while something is late.</> : open ? <>It’s waiting on its hook until {closesAt(lib, l.from)}. Take it down, show it at the counter, and press the button.</> : <>We open at {opensAt(lib, l.from)}, and hold it for you until {closesAt(lib, l.from)}.</>
  ) : phase === "missed" ? (
    <>We kept it until {closesAt(lib, l.from)} on {day(l.from)}, then hung it back for the next person. Nothing to pay.</>
  ) : phase === "late" ? (
    <>
      It was due on {day(l.to)}. {late.fee ? `That’s ${late.days} open ${late.days === 1 ? "day" : "days"}, ${money(late.fee)} so far, never more than ${money(lib.late.most)}.` : `Bring it ${comes[0] === now.day ? "before we close today" : `on ${day(comes[0]!)}`} and there’s nothing to pay.`}{" "}
      {l.promised && comes.includes(l.promised) ? `You said it comes on ${day(l.promised)}. We’ll tell whoever is waiting for it.` : "It’s too late to renew it. When does it come?"}
    </>
  ) : phase === "due" ? (
    <>Due today, before we close at {closesAt(lib, l.to)}.</>
  ) : (
    <>Bring it back on any open day until {day(l.to)}, {closesAt(lib, l.to)}.</>
  );
  const why = "why" in more ? (more.why === "wanted" ? `You can’t keep it longer: somebody has asked for it from ${day(more.day)}.` : more.why === "often" ? "You’ve renewed it as often as we do." : more.why === "closed" ? "We aren’t open again in time to renew it." : null) : null;
  const home = phase === "out" || phase === "due" || phase === "late";

  return (
    <li className="relative min-w-0 rounded-[4px] bg-(--slip) p-5 shadow-[0_1px_0_var(--border),0_8px_18px_-10px_rgb(0_0_0/0.45)] @min-[44rem]/ss:p-6">
      <div className="flex items-start gap-4 @min-[30rem]/ss:gap-5">
        <span aria-hidden="true" className="hidden h-16 w-20 flex-none @min-[30rem]/ss:block">
          <ThingArt art={thing.art} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className={cn(DISPLAY, "text-[20px] leading-tight")}>{thing.name}</h3>
          <p className="mt-0.5 font-mono text-[12.5px] text-muted-foreground">
            {l.id}
            {l.renewed > 0 && `, renewed ${l.renewed === 1 ? "once" : "twice"}`}
          </p>
        </div>
        <DateStamp over={phase === "returned" ? "Returned" : phase === "reserved" || phase === "today" ? "Pick up" : phase === "missed" ? "Not taken" : "Due back"} day={phase === "reserved" || phase === "today" || phase === "missed" ? l.from : l.to} locale={lib.locale} tone={phase === "late" ? "red" : phase === "returned" || phase === "missed" ? "grey" : "blue"} tilt={tilt} />
      </div>
      <p ref={said} tabIndex={-1} className="mt-4 text-[15.5px] leading-relaxed outline-none">
        {text}
        {home && !l.broken && why && <span className="block text-muted-foreground">{why}</span>}
      </p>
      {failed && (
        <p role="alert" className="mt-2 text-[15px] leading-relaxed font-medium text-destructive">
          That didn’t get through, so nothing has changed. Try again in a moment.
        </p>
      )}
      {phase === "late" && !l.broken && !(l.promised && comes.includes(l.promised)) && (
        <div role="group" aria-label={`When does the ${thing.name.toLowerCase()} come?`} className="mt-3 flex flex-wrap gap-2">
          {comes.map((d) => (
            <Button key={d} size="lg" variant="secondary" loading={busy === d} onClick={() => save(d, { ...l, promised: d })}>
              {d === now.day ? "Today" : dayText(d, lib.locale)}
            </Button>
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2.5 empty:hidden">
        {phase === "today" && open && !owing.length && (
          <Button size="lg" loading={busy === "take"} onClick={() => save("take", { ...l, state: "out" })}>
            I’ve taken it down
          </Button>
        )}
        {(phase === "reserved" || phase === "today") && (
          <ConfirmPopover
            title="Let it go?"
            description="Somebody else can have it then. There’s nothing to pay."
            confirmLabel="Let it go"
            cancelLabel="Keep it"
            pendingLabel="Telling the shed"
            doneLabel="Gone"
            errorTitle="Still on hold"
            retryLabel="Try again"
            tone="neutral"
            resultDuration={400}
            onConfirm={() => onDrop(l)}
            onDone={() => onDropped(l)}
            className="[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11"
          >
            I don’t need it
          </ConfirmPopover>
        )}
        {phase === "missed" && (
          <Button size="lg" variant="secondary" loading={busy === "clear"} onClick={clear}>
            Clear this slip
          </Button>
        )}
        {(phase === "out" || phase === "due") && "to" in more && ready && (
          <Button size="lg" loading={busy === "renew"} onClick={() => save("renew", { ...l, to: more.to, renewed: l.renewed + 1 })}>
            Keep it until {dayText(more.to, lib.locale)}
          </Button>
        )}
        {home && open && (
          <Button size="lg" variant="secondary" loading={busy === "back"} onClick={() => save("back", { ...l, state: "returned", to: now.day, owed: late.fee || undefined })}>
            I’ve hung it back
          </Button>
        )}
        {home && !l.broken && !report && (
          <Button
            size="lg"
            variant="ghost"
            onClick={() => {
              setReport(true);
              focusSoon(() => form.current?.querySelector<HTMLElement>('[role=radio][tabindex="0"], [role=radio], input'));
            }}
          >
            Something’s wrong with it
          </Button>
        )}
      </div>
      {home && !open && <p className="mt-3 text-[14.5px] text-muted-foreground">The shed is shut now. It opens {openAt}.</p>}
      {report && !l.broken && (
        <form
          ref={form}
          noValidate
          aria-label={`What is wrong with the ${thing.name.toLowerCase()}`}
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!what) return focusSoon(() => form.current?.querySelector<HTMLElement>("[role=radio]"));
            save("report", { ...l, broken: { what, note: note.trim() } });
          }}
          className="mt-4 border-t border-border pt-4"
        >
          <RadioGroup legend="What happened?" size="md" value={what} onValueChange={setWhat} options={BROKEN.map((b) => ({ value: b, label: b }))} />
          {tried && !what && (
            <p role="alert" className="mt-2 text-[14px] text-destructive">
              Choose the one that comes closest.
            </p>
          )}
          {what === BROKEN[3] && <p className="mt-3 text-[15px] leading-relaxed font-medium">Look after them first. Then put it where nobody picks it up, and {lib.contact.phone ? `ring us on ${lib.contact.phone}` : `write to ${lib.contact.email}`}.</p>}
          <FormField label="Anything that helps whoever mends it" optional className="mt-4">
            <Textarea minRows={2} autosize value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} />
          </FormField>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <Button type="submit" size="lg" loading={busy === "report"}>
              Tell the shed
            </Button>
            <Button
              size="lg"
              variant="ghost"
              onClick={() => {
                setReport(false);
                focusSoon(() => said.current);
              }}
            >
              It’s fine after all
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}
