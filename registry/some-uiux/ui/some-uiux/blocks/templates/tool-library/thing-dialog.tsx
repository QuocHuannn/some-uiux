"use client";
/** @registry part-of="template-tool-library" */
/* One thing up close: what it does, how it travels, and the open days it can be had on. */
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import type { Library, Thing } from "./tool-library-data";
import { ThingArt } from "./things";
import { copiesOn, dayText, latestReturn, nextFree, type Shelf } from "./tool-library-utils";
import { PEGS } from "./wall";

export interface ThingDialogProps {
  library: Library;
  shelf: Shelf;
  ready: boolean;
  thing: Thing | null;
  open: boolean;
  days: readonly string[];
  day: string;
  bag: readonly string[];
  onDay: (day: string) => void;
  onBag: (thing: Thing, put: boolean) => void;
  onClose: () => void;
}

export function ThingDialog({ library: lib, shelf, ready, thing: t, open, days, day, bag, onDay, onBag, onClose }: ThingDialogProps) {
  if (!t) return null;
  const until = ready ? latestReturn(shelf, t, day) : null;
  const next = ready && !until ? nextFree(shelf, t, day) : null;
  const inBag = bag.includes(t.id);
  const others = bag.filter((id) => id !== t.id).length;
  // The day that is chosen is always among the days on show.
  const shown = days.includes(day) && days.indexOf(day) >= 8 ? [...days.slice(0, 7), day] : days.slice(0, 8);
  const left = ready ? copiesOn(shelf, t, day) : 0;
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      sheet
      size="lg"
      title={t.name}
      description={t.text}
      footer={
        inBag ? (
          <>
            <Button size="lg" variant="secondary" onClick={() => onBag(t, false)}>
              Take it out of the bag
            </Button>
            <Button size="lg" onClick={onClose}>
              Done
            </Button>
          </>
        ) : until ? (
          <Button size="lg" onClick={() => onBag(t, true)}>
            Put it in the bag
          </Button>
        ) : next ? (
          <Button size="lg" onClick={() => onDay(next)}>
            Choose {dayText(next, lib.locale)}
          </Button>
        ) : (
          <Button size="lg" variant="secondary" onClick={onClose}>
            Back to the wall
          </Button>
        )
      }
    >
      <div className={cn("relative h-44 rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-(--wall) p-5", PEGS)}>
        <span className="block h-full drop-shadow-[2px_6px_4px_rgb(0_0_0/0.28)]">
          <ThingArt art={t.art} out={ready && !until} />
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[14.5px] leading-relaxed">
        <dt className="font-semibold">Taking it</dt>
        <dd>{t.carry}</dd>
        <dt className="font-semibold">For up to</dt>
        <dd>
          {t.days} days{t.copies > 1 ? `. We have ${t.copies}.` : ""}
        </dd>
        {t.showing && (
          <>
            <dt className="font-semibold">First time</dt>
            <dd>{t.showing}</dd>
          </>
        )}
      </dl>
      <fieldset className="mt-5">
        <legend className="text-[14.5px] font-semibold">Pick it up on</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 min-[480px]:grid-cols-4">
          {shown.map((d) => {
            const free = ready && latestReturn(shelf, t, d) !== null;
            return (
              <label key={d} className={cn("relative cursor-pointer rounded-[min(6px,calc(var(--radius,1rem)*99))] border-2 px-3 py-2 text-[14px] leading-tight has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring", free ? "border-border has-checked:border-foreground has-checked:bg-muted" : "border-dashed border-(--shadow)/70 has-checked:border-solid has-checked:border-(--shadow)")}>
                <input type="radio" name="su-ss-pick" value={d} checked={d === day} onChange={() => onDay(d)} className="absolute size-px opacity-0" />
                <span className="block font-semibold">{dayText(d, lib.locale)}</span>
                <span className={cn("block text-[13px]", free ? "text-muted-foreground" : "text-destructive")}>{!ready ? "…" : free ? "On the hook" : "Out"}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p role="status" className="mt-3 min-h-[3em] text-[14.5px] leading-relaxed">
        {!ready
          ? "Looking at the wall."
          : until
            ? `${left > 1 ? `${left} on the hook` : "On the hook"} on ${dayText(day, lib.locale, { weekday: "long", day: "numeric", month: "long" })}. Bring it back by ${dayText(until, lib.locale, { weekday: "long", day: "numeric", month: "long" })}.`
            : next
              ? `Somebody has it on ${dayText(day, lib.locale, { weekday: "long", day: "numeric", month: "long" })}. It can go out again on ${dayText(next, lib.locale, { weekday: "long", day: "numeric", month: "long" })}.`
              : "It’s asked for as far ahead as we plan."}
        {others > 0 && ` The day counts for ${others === 1 ? "the other thing" : `the ${others} other things`} in your bag too.`}
      </p>
    </Dialog>
  );
}
