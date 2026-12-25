"use client";
/** @registry part-of="template-recipes" */
/* One dinner: its pans for this many people, what goes in, what you still have to buy, and every step before you begin. */
import { useId, useRef, useState, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DISPLAY, Say } from "./cook-mode";
import { Hob, type RingState } from "./pan";
import type { Kitchen, Recipe } from "./recipes-data";
import { amountFor, amountText, dishAt, minutesFor, minutesText, missingFrom, nameFor, panFor, panText, schedule, stepWords, tooMany, type Units } from "./recipes-utils";
import { useFocusAfter } from "./use-focus-after";

export function UnitSwitch({ units, onUnits, className }: { units: Units; onUnits: (u: Units) => void; className?: string }) {
  return (
    <SegmentedControl
      aria-label="Units"
      value={units}
      onValueChange={(v) => onUnits(v as Units)}
      options={[
        { value: "metric", label: "Metric" },
        { value: "us", label: "US" },
      ]}
      className={className}
    />
  );
}

export interface RecipePageProps {
  kitchen: Kitchen;
  recipe: Recipe;
  people: number;
  onPeople: (n: number) => void;
  units: Units;
  onUnits: (u: Units) => void;
  have: readonly string[];
  /** On the shopping list already, for this many people and these things. */
  listed?: { people: number; want: string[] };
  onList: (want: string[]) => void;
  onCook: () => void;
  /** Set while this dinner is being cooked. */
  cooking: boolean;
  /** The name of another dinner that is on the hob. */
  blockedBy?: string;
  /** "19:42": when it is ready if you start now. Null before the clock is read. */
  readyAt: string | null;
  title: Ref<HTMLHeadingElement>;
  onBack: () => void;
  onOpenList: () => void;
}

export function RecipePage({ kitchen: k, recipe: r, people, onPeople, units, onUnits, have, listed, onList, onCook, cooking, blockedBy, readyAt, title, onBack, onOpenList }: RecipePageProps) {
  const uid = useId();
  const missing = missingFrom(r, have, k.shelf);
  // Ticked by default: what the list already has, else what is missing. Any line can be added, and any left off.
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const wanted = r.ingredients.filter((i) => picked[i.id] ?? (listed ? listed.want.includes(i.id) : missing.includes(i))).map((i) => i.id);
  const total = minutesFor(r, people);
  const plan = schedule(r, people);
  const rings: Record<string, RingState> = Object.fromEntries(r.dishes.map((d) => [d.place, { recipe: r }]));
  const over = tooMany(r, people);
  const same = !!listed && listed.people === people && listed.want.length === wanted.length && wanted.every((w) => listed.want.includes(w));
  const pans = r.dishes.map((d) => {
    const f = panFor(d, people);
    return `${panText(d, people, units)}${d.piece ? ` with ${d.piece.per * people} ${d.piece.per * people === 1 ? d.piece.one : d.piece.many}${f.batches > 1 ? `, in ${f.batches} batches` : ""}` : ""}`;
  });
  const twins = pans.length === 2 && pans[0] === pans[1];
  const start = useRef<HTMLButtonElement>(null);
  const focusSoon = useFocusAfter();
  const wrap = "mx-auto max-w-[84rem] px-5 @min-[44rem]/rings:px-10";

  return (
    <article aria-labelledby="dish-title">
      <div className="bg-(--hob) text-(--hob-ink) [--ring:var(--hob-ink)]">
        <div className={cn(wrap, "grid items-center gap-x-12 gap-y-6 pt-2 pb-10 @min-[60rem]/rings:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]")}>
          <div className="min-w-0">
            <button type="button" onClick={onBack} className={cn("-ms-1 min-h-9 cursor-pointer rounded-md px-1 text-[15px] underline underline-offset-4", focusRing)}>
              All the dinners
            </button>
            <h1 id="dish-title" ref={title} tabIndex={-1} className={cn(DISPLAY, "mt-4 text-[36px] leading-[1.05] text-balance outline-none @min-[44rem]/rings:text-[52px]")}>
              {r.name}
            </h1>
            <p className="mt-4 max-w-[44ch] text-[17px] leading-relaxed">{r.line}</p>
            <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4">
              <div className="grid gap-1.5 text-[14px] font-semibold">
                <label htmlFor={`${uid}-count`} className="w-fit">
                  People
                </label>
                <NumberField id={`${uid}-count`} size="lg" value={people} min={1} max={Math.max(r.most, people)} onValueChange={(n) => onPeople(n ?? r.serves)} incrementLabel="One more person" decrementLabel="One person fewer" className="w-32 bg-background font-normal text-foreground" />
              </div>
              <p role="status" className="min-w-0 flex-1 basis-52 text-[16px] leading-snug">
                {over ? (
                  <>That’s too many for my pans. {r.most} is the most.</>
                ) : (
                  <>
                    <strong className="font-semibold">{minutesText(total)}</strong>
                    {readyAt && `, so ${readyAt} if you start now`}. You need {twins ? `${pans[0]!.replace(/^an? /, "two ")}s` : pans.join(" and ")}.
                  </>
                )}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              {blockedBy && !over ? (
                <ConfirmPopover size="md" tone="neutral" title={`Stop ${blockedBy} first?`} description="It’s still on the hob here. Starting this one ends it, with its timers." confirmLabel="Start this one" cancelLabel="Keep cooking that" pendingLabel="Starting" doneLabel="Started" resultDuration={0} onConfirm={() => undefined} onDone={onCook}>
                  Start cooking
                </ConfirmPopover>
              ) : (
              <button ref={start} type="button" disabled={over && !cooking} onClick={onCook} className={cn(DISPLAY, "h-14 cursor-pointer rounded-[min(14px,calc(var(--radius,1rem)*99))] bg-(--hob-ink) px-7 text-[18px] text-(--hob) disabled:cursor-default disabled:opacity-45", focusRing)}>
                {cooking ? "Back to cooking" : "Start cooking"}
              </button>
              )}
              {over && (
                <Button size="lg" variant="secondary" className="h-14 rounded-[min(14px,calc(var(--radius,1rem)*99))] px-6" onClick={() => {
                  onPeople(r.most);
                  focusSoon(() => start.current);
                }}>
                  Make it {r.most}
                </Button>
              )}
            </div>
          </div>
          <Hob kitchen={k} people={over ? r.most : people} rings={rings} className={k.rings.length > 1 ? undefined : "mx-auto w-full max-w-[26rem]"} />
        </div>
      </div>

      <div className={cn(wrap, "grid gap-x-16 gap-y-14 py-12 @min-[44rem]/rings:py-16 @min-[60rem]/rings:grid-cols-[23rem_minmax(0,1fr)]")}>
        <section aria-labelledby="in-title" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="in-title" className={cn(DISPLAY, "text-[25px] leading-tight")}>
              What goes in
            </h2>
            <UnitSwitch units={units} onUnits={onUnits} />
          </div>
          <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">Tick what you need to buy.</p>
          <ul className="mt-4">
            {r.ingredients.map((i) => {
              const n = amountFor(i, r.serves, people);
              const on = wanted.includes(i.id);
              return (
                <li key={i.id} className="border-t border-border last:border-b">
                  <label className="flex cursor-pointer items-baseline gap-3 py-2.5 text-[16px] leading-snug">
                    <input type="checkbox" checked={on} onChange={(e) => setPicked((p) => ({ ...p, [i.id]: e.target.checked }))} className={cn("size-[18px] flex-none translate-y-[3px] cursor-pointer accent-(--primary)", focusRing)} />
                    <span className="min-w-0">
                      <strong className="font-semibold tabular-nums">{amountText(i, n, units)}</strong> {nameFor(i, n)}
                      {(i.how || i.optional) && <span className="text-muted-foreground">{[i.how, i.optional && "if you have it"].filter(Boolean).map((x) => `, ${x}`).join("")}</span>}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <Button size="lg" variant={same ? "secondary" : "primary"} disabled={!wanted.length && !listed} className="mt-5 w-full" onClick={() => (same ? onOpenList() : onList(wanted))}>
            {same ? "See the shopping list" : !wanted.length ? (listed ? "Take it off the list" : "Nothing to buy") : `${listed ? "Change the list to" : "Put"} ${wanted.length} ${wanted.length === 1 ? "thing" : "things"}${listed ? "" : " on the list"}`}
          </Button>
          <p role="status" className="mt-2 min-h-5 text-[14px] text-muted-foreground">
            {same && `On your list, for ${people}.`}
            {listed && !same && wanted.length > 0 && `The list has this for ${listed.people}${listed.people === people ? ", with other things ticked" : ""}.`}
          </p>
        </section>

        <section aria-labelledby="how-title" className="min-w-0">
          <h2 id="how-title" className={cn(DISPLAY, "text-[25px] leading-tight")}>
            How it goes
          </h2>
          <ol className="mt-5">
            {r.steps.map((s, i) => {
              const p = plan[i]!;
              const ring = k.rings.find((x) => x.id === s.place);
              return (
                <li key={i} className="grid grid-cols-[3.75rem_minmax(0,1fr)] gap-x-4 border-t border-border py-5 @min-[44rem]/rings:grid-cols-[5.5rem_minmax(0,1fr)]">
                  <span className="pt-0.5 text-[14px] leading-snug text-muted-foreground tabular-nums">
                    {i === 0 ? "Start" : `${Math.round(p.from)} min`}
                    {ring && <span className="block">{ring.name}</span>}
                  </span>
                  <div className="min-w-0 max-w-[62ch]">
                    <p className="text-[17px] leading-relaxed">
                      <Say words={stepWords(r, s, people, units)} />
                    </p>
                    {(s.look || s.timer) && (
                      <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
                        {s.timer && `${p.batches > 1 ? `${p.batches} batches of ` : ""}${s.timer.minutes} minutes. `}
                        {s.look}
                      </p>
                    )}
                    {s.safe && (
                      <p className="mt-3 border-s-4 border-(--caution) ps-3.5 text-[15px] leading-relaxed">
                        <Say words={stepWords(r, s, people, units, s.safe)} />
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {r.later && (
            <p className="border-t border-border pt-5 text-[16px] leading-relaxed">
              <strong className="font-semibold">If there’s any left.</strong> {r.later}
            </p>
          )}
        </section>
      </div>
      {/* Where a pan stands is only a drawing; the sentence above says it. */}
      <p className="sr-only">
        {k.rings.map((x) => (dishAt(r, x.id) ? `${x.name}: ${dishAt(r, x.id)!.vessel === "pot" ? "pot" : "frying pan"}. ` : "")).join("")}
      </p>
    </article>
  );
}
