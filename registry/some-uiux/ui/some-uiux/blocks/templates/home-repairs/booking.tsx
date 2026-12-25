"use client";
/** @registry part-of="template-home-repairs" */
/* Photos, the diary with the bucket beside every visit, the form, and the visit once it is booked. */
import { useCallback, useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AddToCalendar } from "@/components/ui/some-uiux/add-to-calendar/add-to-calendar";
import { AttachmentFill, type FillAttachment } from "@/components/ui/some-uiux/attachment-fill/attachment-fill";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { dayIn, dayText } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import { PhoneInput } from "@/components/ui/some-uiux/phone-input/phone-input";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { MiniBucket } from "./bucket";
import { DISPLAY, H2, Rows, type Money } from "./estimate";
import type { Crew, DiarySlot, Drip, Problem, Range, Visit } from "./home-repairs-data";
import { areaProblem, freeUntil, levelAfter, litresOf, photosBy, rangeText, sameSlot, slotState, startOf, visitEvent, visitState, whenText } from "./home-repairs-utils";
import { useFocusAfter } from "./use-focus-after";

/* ── Photos ── */

const MOST = 6;
const HEAVY = 15 * 1024 * 1024;
type Upload = (file: File, onProgress: (share: number) => void) => Promise<void>;

export interface Photos {
  items: FillAttachment[];
  /** Files that were turned away, in a sentence. */
  refused: string | null;
  add: (files: File[]) => void;
  retry: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}
/** Keeps the pictures on the page while they go up. A failed one stays, with its file, until it is sent or removed. */
export function usePhotos(upload: Upload): Photos {
  const [items, setItems] = useState<FillAttachment[]>([]);
  const [refused, setRefused] = useState<string | null>(null);
  const files = useRef(new Map<string, { file: File; url: string }>());
  const count = useRef(0);
  const send = useRef(upload);
  useEffect(() => {
    send.current = upload;
  });
  useEffect(() => {
    const kept = files.current;
    return () => kept.forEach((f) => URL.revokeObjectURL(f.url));
  }, []);
  const patch = (id: string, next: Partial<FillAttachment>) => setItems((all) => all.map((x) => (x.id === id ? { ...x, ...next } : x)));
  const start = useCallback((id: string) => {
    const f = files.current.get(id);
    if (!f) return;
    patch(id, { status: "uploading", progress: 0, error: undefined });
    send.current(f.file, (share) => files.current.has(id) && patch(id, { progress: Math.min(0.99, share) })).then(
      () => patch(id, { status: "done", progress: 1 }),
      (e: unknown) => patch(id, { status: "failed", error: e instanceof Error && e.message ? e.message : "Not sent" }),
    );
  }, []);
  const add = (picked: File[]) => {
    const no: string[] = [];
    const room = MOST - files.current.size;
    const good = picked.filter((f) => {
      // Some systems hand over an iPhone's HEIC without a type.
      if (!f.type.startsWith("image/") && !/\.hei[cf]$/i.test(f.name)) no.push(`${f.name} isn’t a picture.`);
      else if (f.size > HEAVY) no.push(`${f.name} is over 15 MB.`);
      else return true;
      return false;
    });
    if (good.length > room) no.push(`Six pictures are enough, so ${good.length - room === 1 ? "one was" : `${good.length - room} were`} left out.`);
    setRefused(no.join(" ") || null);
    for (const file of good.slice(0, room)) {
      const id = `photo-${++count.current}`;
      const url = URL.createObjectURL(file);
      files.current.set(id, { file, url });
      setItems((all) => [...all, { id, name: file.name, src: url, progress: 0 }]);
      start(id);
    }
  };
  const remove = (id: string) => {
    const f = files.current.get(id);
    if (f) URL.revokeObjectURL(f.url);
    files.current.delete(id);
    setRefused(null);
    setItems((all) => all.filter((x) => x.id !== id));
  };
  const clear = () => {
    files.current.forEach((f) => URL.revokeObjectURL(f.url));
    files.current.clear();
    setItems([]);
    setRefused(null);
  };
  return { items, refused, add, retry: start, remove, clear };
}

export function PhotoPicker({ crew: c, problem: p, photos, now }: { crew: Crew; problem: Problem; photos: Photos; now: Date | null }) {
  const by = now && photosBy(c, now);
  const sent = photos.items.filter((x) => x.status === "done").length;
  return (
    <div>
      <ul className="max-w-[52ch] list-disc space-y-1 ps-5 text-[16px] leading-relaxed">
        {p.shots.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <div className="mt-5">
        <AttachmentFill label="Your photos" attachments={photos.items} onAdd={photos.add} onRemove={photos.remove} onRetry={photos.retry} max={photos.items.length >= MOST ? MOST : undefined} size={92} />
      </div>
      {photos.refused && (
        <p role="alert" className="mt-3 max-w-[52ch] text-[15px] leading-relaxed font-medium text-(--alarm)">
          {photos.refused}
        </p>
      )}
      {by && (
        <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-muted-foreground">
          {sent ? "They go with your booking." : "Only take them where it’s dry and safe to stand."} Book now and one of us looks at them by {by.time} {by.day === dayIn(c.timeZone, now) ? "today" : `on ${dayText(by.day, c.locale, { weekday: "long" })}`}, or before we set off if that’s sooner, and rings if the price changes.
        </p>
      )}
    </div>
  );
}

/* ── The diary ── */

const WHY = { full: "Full", shut: "Too late", early: "Part not here yet", long: "Too short a day" } as const;

export interface DiaryProps {
  crew: Crew;
  problem: Problem;
  minutes: Range;
  /** Set when the bucket has something to say about this problem. */
  drip: Drip | null;
  status: "loading" | "error" | "ready";
  slots: readonly DiarySlot[];
  now: Date;
  value: DiarySlot | null;
  onPick: (s: DiarySlot) => void;
  onRetry: () => void;
  /** The visit that is being moved. */
  moving?: DiarySlot;
}

export function Diary({ crew: c, problem: p, minutes, drip, status, slots, now, value, onPick, onRetry, moving }: DiaryProps) {
  const [all, setAll] = useState(false);
  const later = useRef<HTMLDivElement>(null);
  const focusSoon = useFocusAfter();
  if (status === "loading")
    return (
      <div role="status" className="grid gap-3">
        <span className="text-[16px]">Reading the diary.</span>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 rounded-[min(6px,calc(var(--radius,1rem)*99))]" />
        ))}
      </div>
    );
  if (status === "error")
    return (
      <div role="alert" className="max-w-[52ch] text-[16px] leading-relaxed">
        <p>We can’t read our own diary just now. Your answers and photos are still here. Try again, or ring {c.contact.phone}.</p>
        <Button size="lg" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  const today = dayIn(c.timeZone, now);
  const state = (s: DiarySlot) => (sameSlot(s, moving) ? "shut" : slotState(c, s, now, p, minutes));
  const days = [...new Set(slots.map((s) => s.day))].map((day) => ({ day, slots: slots.filter((s) => s.day === day) })).filter((d) => d.slots.some((s) => state(s) !== "shut" || sameSlot(s, moving)));
  const open = slots.filter((s) => state(s) === "open");
  if (!open.length)
    return (
      <p className="max-w-[52ch] text-[17px] leading-relaxed">
        Nothing is free in the next two weeks. Ring {c.contact.phone}: people cancel, and we keep a list.
      </p>
    );
  const shown = all ? days : days.slice(0, 5);
  const litres = drip ? litresOf(drip.vessel) : 0;
  return (
    <div>
      {shown.map((d, at) => (
        <div key={d.day} ref={at === 5 ? later : undefined} className="grid gap-x-6 gap-y-2 border-t border-(--line) py-4 @min-[52rem]/tiles:grid-cols-[9.5rem_minmax(0,1fr)]">
          <h3 id={`day-${d.day}`} className={cn(DISPLAY, "text-[19px] leading-tight @min-[52rem]/tiles:pt-2.5")}>
            {d.day === today ? "Today" : dayText(d.day, c.locale, { weekday: "long" })}
            <span className="font-sans text-[15px] font-normal text-muted-foreground @min-[52rem]/tiles:block"> {dayText(d.day, c.locale, { day: "numeric", month: "long" })}</span>
          </h3>
          <ul aria-labelledby={`day-${d.day}`} className="grid grid-cols-2 gap-2 @min-[52rem]/tiles:grid-cols-4">
            {d.slots.map((s) => {
              const st = state(s);
              const on = sameSlot(s, value);
              const water = drip && levelAfter(drip.rate, litres, (startOf(s, c.timeZone).getTime() - now.getTime()) / 60000);
              const says = st !== "open" ? (sameSlot(s, moving) ? "Yours now" : WHY[st]) : water ? (water.emptied ? `Empty it ${water.emptied === 1 ? "once" : `${water.emptied} times`}` : "Before it’s full") : s.left === 1 ? "Last one" : "Free";
              return (
                <li key={s.from} className="min-w-0">
                  <button
                    type="button"
                    disabled={st !== "open"}
                    aria-pressed={on}
                    onClick={() => onPick(s)}
                    className={cn(
                      "flex h-full min-h-16 w-full items-center gap-2.5 rounded-[min(6px,calc(var(--radius,1rem)*99))] px-3 py-2 text-start transition-colors duration-(--su-dur-fast)",
                      st !== "open" ? "cursor-default bg-transparent text-muted-foreground" : on ? "cursor-pointer bg-foreground text-background" : "cursor-pointer bg-background shadow-[inset_0_0_0_1.5px_var(--line-strong)] hover:bg-muted",
                      focusRing,
                    )}
                  >
                    {st === "open" && water && <MiniBucket share={water.level / litres} over={water.emptied > 0} className="hidden @min-[26rem]/tiles:block" />}
                    <span className="min-w-0">
                      <span className={cn("block text-[16px] leading-tight font-semibold whitespace-nowrap tabular-nums", st !== "open" && "font-normal line-through decoration-1")}>
                        {s.from} to {s.to}
                      </span>
                      <span className="block text-[14px] leading-snug">{says}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {!all && days.length > 5 && (
        <Button size="lg" variant="secondary" className="mt-2" onClick={() => {
          setAll(true);
          focusSoon(() => later.current?.querySelector<HTMLElement>("button:not(:disabled)") ?? later.current?.parentElement?.querySelector<HTMLElement>("button:not(:disabled)"));
        }}>
          Later days
        </Button>
      )}
      {minutes[1] > c.longJob && <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-muted-foreground">This may take more than {c.longJob / 60} hours, so we only start it in the morning. An answer above can shorten it.</p>}
      {!!p.lead && <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-muted-foreground">We need {p.lead} working days to get the part.</p>}
    </div>
  );
}

/* ── The form ── */

export interface Person {
  name: string;
  phone: string;
  postcode: string;
  address: string;
  note: string;
}
/** What stands in the form so far. */
export interface Draft extends Person {
  /** The phone number has all its digits. */
  whole: boolean;
}
export const EMPTY_DRAFT: Draft = { name: "", phone: "", postcode: "", address: "", note: "", whole: false };
export interface DetailsProps {
  crew: Crew;
  slot: DiarySlot;
  price: Range;
  money: Money;
  now: Date;
  /** Kept by the page, so another problem or another time does not empty the form. */
  draft: Draft;
  onDraft: (next: Partial<Draft>) => void;
  waiting: boolean;
  /** Photos that failed to go up and will not come along. */
  unsent: number;
  /** Somebody else has the time now: nothing can be sent until another one is picked. */
  gone: boolean;
  title: Ref<HTMLHeadingElement>;
  /** Books it. Reject with an Error to keep the form and show its message. */
  onSend: (p: Person) => Promise<void>;
}

export function Details({ crew: c, slot, price, money, now, draft: v, onDraft: set, waiting, unsent, gone, title, onSend }: DetailsProps) {
  const form = useRef<HTMLFormElement>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [left, setLeft] = useState(false);
  const area = areaProblem(c, v.postcode);
  const late = now >= freeUntil(c, slot);
  const wrong = {
    postcode: area === "far" ? c.area.problem : area ? `All of it, like ${c.area.example}` : undefined,
    name: v.name.trim() ? undefined : "Whose bell do we ring?",
    phone: v.whole ? undefined : "We ring when we set off, so we need a full number",
    address: v.address.trim().length > 4 ? undefined : "House number and street",
  };
  const show: Partial<typeof wrong> = tried ? wrong : { postcode: left && area && area !== "empty" ? wrong.postcode : undefined };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || gone) return;
    setTried(true);
    setProblem(null);
    const first = (["postcode", "name", "phone", "address"] as const).find((k) => wrong[k]);
    if (first) return form.current?.querySelector<HTMLElement>(first === "phone" ? 'input[type="tel"]' : `[name="${first}"]`)?.focus();
    setBusy(true);
    try {
      await onSend({ phone: v.phone, name: v.name.trim(), address: v.address.trim(), postcode: v.postcode.trim().toUpperCase(), note: v.note.trim() });
    } catch (err) {
      setProblem(err instanceof Error && err.message ? err.message : `It didn’t go through, and nothing is booked. What you typed is still here. Try again, or ring ${c.contact.phone}.`);
      setBusy(false);
    }
  };
  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby="details-title" className="grid gap-x-16 gap-y-8 @min-[60rem]/tiles:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">
        <h2 id="details-title" ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
          {dayText(slot.day, c.locale, { weekday: "long" })}, between {slot.from} and {slot.to}
        </h2>
        <div className="mt-6 grid gap-x-6 gap-y-3 @min-[44rem]/tiles:grid-cols-2">
          <FormField label={c.area.label} required error={show.postcode} hint={c.area.text.split(":")[0]}>
            <Input size="lg" name="postcode" autoComplete="postal-code" autoCapitalize="characters" placeholder={c.area.example} value={v.postcode} onBlur={() => setLeft(true)} onChange={(e) => {
              setLeft(false);
              set({ postcode: e.target.value });
            }} />
          </FormField>
          <FormField label="House number and street" required error={show.address}>
            <Input size="lg" name="address" autoComplete="address-line1" value={v.address} onChange={(e) => set({ address: e.target.value })} />
          </FormField>
          <FormField label="Your name" required error={show.name}>
            <Input size="lg" name="name" autoComplete="name" value={v.name} onChange={(e) => set({ name: e.target.value })} />
          </FormField>
          <FormField label="Phone" required error={show.phone}>
            <PhoneInput size="lg" value={v.phone} defaultCountry={c.contact.country} onValueChange={(phone, info) => set({ phone, whole: info.complete })} />
          </FormField>
          <FormField label="Anything else?" optional hint="Parking, a dog, a baby who sleeps until ten." className="@min-[44rem]/tiles:col-span-2">
            <Textarea name="note" rows={3} value={v.note} onChange={(e) => set({ note: e.target.value })} />
          </FormField>
        </div>
      </div>
      <div className="h-fit border-t-4 border-foreground pt-4">
        <Rows rows={[
          { label: "Likely to cost", value: rangeText(price, money) },
          { label: "To pay today", value: "Nothing" },
        ]} />
        <p className="mt-3 text-[15px] leading-relaxed">{c.rates.promise}</p>
        {problem && (
          <p role="alert" className="mt-4 border-s-4 border-(--alarm) ps-3 text-[15px] leading-relaxed font-medium text-(--alarm)">
            {problem}
          </p>
        )}
        <Button type="submit" size="lg" loading={busy} disabled={waiting || gone} className="mt-5 h-12! w-full">
          {waiting ? "Photos are still going up" : gone ? "Pick another time first" : "Book this visit"}
        </Button>
        {unsent > 0 && <p className="mt-3 text-[15px] leading-relaxed">{unsent === 1 ? "One photo didn’t go up and won’t come along." : `${unsent} photos didn’t go up and won’t come along.`} Send again above, or book without.</p>}
        <p className={cn("mt-3 leading-relaxed", late ? "text-[15px]" : "text-[14px] text-muted-foreground")}>
          {late ? `This one is close: it’s past ${c.cancel.until} the day before, so cancelling costs ${money(c.cancel.fee)} from the moment you book, because ${c.cancel.why}.` : `Cancel or move it for nothing until ${c.cancel.until} the day before. After that a cancelled visit costs ${money(c.cancel.fee)}, because ${c.cancel.why}.`}
        </p>
      </div>
    </form>
  );
}

/* ── The visit ── */

export interface BookedProps {
  crew: Crew;
  visit: Visit;
  problem: Problem;
  money: Money;
  now: Date;
  title: Ref<HTMLHeadingElement>;
  onMove: () => void;
  onCancel: () => Promise<void>;
  onCancelled: () => void;
  onAgain: () => void;
}

export function Booked({ crew: c, visit: v, problem: p, money, now, title, onMove, onCancel, onCancelled, onAgain }: BookedProps) {
  const st = visitState(c, v, now);
  const day = dayText(v.slot.day, c.locale, { weekday: "long", day: "numeric", month: "long" });
  const free = freeUntil(c, v.slot);
  return (
    <div className="grid gap-x-16 gap-y-8 @min-[60rem]/tiles:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0">
        <h2 ref={title} tabIndex={-1} className={cn(H2, "outline-none")}>
          {v.cancelled ? "Cancelled. We won’t come." : st.over ? "We’ve been, or we should have." : `We’re coming on ${day}, between ${v.slot.from} and ${v.slot.to}.`}
        </h2>
        <p className="mt-4 max-w-[56ch] text-[17px] leading-relaxed">
          {v.cancelled
            ? v.cancelled.fee
              ? `It was later than ${c.cancel.until} the day before, so we’ll send a bill for ${money(v.cancelled.fee)}.`
              : "It cost you nothing. If it starts again, you know where we are."
            : st.over
              ? `If nobody came, ring ${c.contact.phone} and say so.`
              : `We ring you when we leave the job before yours. Somebody over 18 has to be in.`}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {v.cancelled || st.over ? (
            <Button size="lg" onClick={onAgain}>
              Something else is wrong
            </Button>
          ) : (
            <>
              <AddToCalendar event={visitEvent(c, v, p.label)} variant="primary" size="lg" locale={c.locale} domain={c.contact.email.split("@")[1]} />
              {!st.begun && !st.fee && (
                <Button size="lg" variant="secondary" onClick={onMove}>
                  Another time
                </Button>
              )}
              {!st.begun && (
                <ConfirmPopover title="Cancel this visit?" description={st.fee ? `It’s after ${c.cancel.until} the day before, so it costs ${money(st.fee)}: ${c.cancel.why}.` : "It costs nothing, and somebody else gets the time."} confirmLabel="Cancel it" cancelLabel="Keep it" pendingLabel="Cancelling" doneLabel="Cancelled" errorTitle="Still booked" resultDuration={400} onConfirm={onCancel} onDone={onCancelled} className="[&>button]:h-9 [&>button]:rounded-[min(10px,calc(var(--radius,1rem)*99))] [&>button]:px-4.5 [&>button]:text-sm pointer-coarse:[&>button]:h-11">
                  Cancel
                </ConfirmPopover>
              )}
            </>
          )}
        </div>
        {!v.cancelled && !st.begun && <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-muted-foreground">{st.fee ? `To move it now, ring ${c.contact.phone}. Cancelling costs ${money(st.fee)}.` : `Move or cancel it for nothing until ${whenText(free, c, now)}.`}</p>}
      </div>
      <div className="h-fit border-t-4 border-foreground pt-3">
        <Rows rows={[
          { label: "Booking", value: <span className="font-semibold select-all">{v.reference}</span> },
          { label: p.label, value: rangeText(v.price, money) },
          { label: "Photos", value: v.photos.length || "None" },
        ]} />
        <p className="border-t border-border pt-2.5 text-[15px] leading-relaxed">
          {v.name}, {v.address}, {v.postcode}. <span className="whitespace-nowrap">{v.phone}</span>
        </p>
      </div>
    </div>
  );
}
