"use client";
/** @registry part-of="template-recipes" */
/* The shopping list: one line for each thing, whatever number of dinners it is for, in the order of a walk through a shop. */
import { useRef, useState, type FormEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { DISPLAY } from "./cook-mode";
import type { Aisle, Recipe } from "./recipes-data";
import { dropDish, EMPTY_BASKET, shoppingLines, type Basket, type Units } from "./recipes-utils";
import { useFocusAfter } from "./use-focus-after";

const AISLES: Aisle[] = ["Greengrocer", "Butcher and fish", "Fridge", "Shelves", "Freezer"];

export interface ShoppingListProps {
  recipes: readonly Recipe[];
  basket: Basket;
  onBasket: (next: (old: Basket) => Basket) => void;
  units: Units;
  kept: boolean;
  onOpen: (recipe: string) => void;
}

export function ShoppingList({ recipes, basket: b, onBasket, units, kept, onOpen }: ShoppingListProps) {
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const focusSoon = useFocusAfter();
  const lines = shoppingLines(b, recipes, units);
  const all = [...lines.map((l) => l.id), ...b.extras.map((x) => `+${x}`)];
  const left = all.filter((id) => !b.got.includes(id)).length;
  const tick = (id: string) => onBasket((o) => ({ ...o, got: o.got.includes(id) ? o.got.filter((g) => g !== id) : [...o.got, id] }));
  const add = (e: FormEvent) => {
    e.preventDefault();
    const words = typed.trim().replace(/\s+/g, " ");
    if (!words) return setNote("Type what you need first");
    if (b.extras.some((x) => x.toLowerCase() === words.toLowerCase())) return setNote(`${words} is on the list already`);
    onBasket((o) => ({ ...o, extras: [...o.extras, words] }));
    setTyped("");
    setNote(undefined);
  };
  const groups = [...AISLES.map((a) => ({ name: a as string, rows: lines.filter((l) => l.aisle === a).map((l) => ({ id: l.id, text: l.text, dishes: l.dishes })) })), { name: "Your own", rows: b.extras.map((x) => ({ id: `+${x}`, text: x, dishes: [] as string[] })) }].filter((g) => g.rows.length);
  const asText = () => groups.map((g) => `${g.name}\n${g.rows.filter((r) => !b.got.includes(r.id)).map((r) => `- ${r.text}`).join("\n")}`).filter((t) => t.includes("\n-")).join("\n\n").replaceAll("\u00a0", " ");

  return (
    <section id="list" aria-labelledby="list-title" className="scroll-mt-0 bg-(--paper) text-foreground">
      <div className="mx-auto max-w-[84rem] px-5 py-14 @min-[44rem]/rings:px-10 @min-[44rem]/rings:py-20">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="min-w-0">
            <h2 id="list-title" ref={heading} tabIndex={-1} className={cn(DISPLAY, "text-[30px] leading-tight outline-none @min-[44rem]/rings:text-[40px]")}>
              Shopping list
            </h2>
            <p role="status" className="mt-2 text-[16px] leading-relaxed text-muted-foreground">
              {!all.length ? "Empty. Open a dinner and tick what you haven’t got." : left ? `${left} of ${all.length} still to get.` : "You’ve got everything."} {all.length > 0 && !kept && "This browser won’t remember it, so copy it before you go."}
            </p>
          </div>
          {all.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton value={asText} label="Copy what’s left" disabled={!left} />
              <ConfirmPopover align="end" title="Empty the list?" description="Your own lines go too." confirmLabel="Empty it" cancelLabel="Keep it" pendingLabel="Emptying" doneLabel="Emptied" resultDuration={0} onConfirm={() => undefined} onDone={() => {
                onBasket(() => EMPTY_BASKET);
                focusSoon(() => heading.current);
              }}>
                Empty the list
              </ConfirmPopover>
            </div>
          )}
        </div>

        {b.dishes.length > 0 && (
          <ul aria-label="Dinners on the list" className="mt-6 flex flex-wrap gap-2">
            {b.dishes.map((d) => {
              const r = recipes.find((x) => x.id === d.recipe);
              return r ? (
                <li key={d.recipe} className="flex max-w-full items-center rounded-[min(10px,calc(var(--radius,1rem)*99))] bg-(--hob) text-[15px] text-(--hob-ink) [--ring:var(--hob-ink)]">
                  <button type="button" onClick={() => onOpen(r.id)} className={cn("min-h-10 min-w-0 cursor-pointer rounded-[min(10px,calc(var(--radius,1rem)*99))] py-1.5 ps-3.5 pe-2 text-start underline-offset-4 hover:underline", focusRing)}>
                    {r.name}, for {d.people}
                  </button>
                  <button
                    type="button"
                    aria-label={`Take ${r.name} off the list`}
                    onClick={() => {
                      onBasket((o) => dropDish(o, r.id));
                      focusSoon(() => heading.current);
                    }}
                    className={cn("grid size-10 flex-none cursor-pointer place-items-center rounded-[min(10px,calc(var(--radius,1rem)*99))]", focusRing)}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="m3 3 10 10M13 3 3 13" />
                    </svg>
                  </button>
                </li>
              ) : null;
            })}
          </ul>
        )}

        <div className="mt-8 columns-1 gap-x-14 @min-[44rem]/rings:columns-2 @min-[70rem]/rings:columns-3">
          {groups.map((g) => (
            <div key={g.name} className="mb-8 break-inside-avoid">
              <h3 className="border-b-2 border-foreground pb-2 text-[16px] font-semibold">{g.name}</h3>
              <ul>
                {g.rows.map((row) => {
                  const got = b.got.includes(row.id);
                  return (
                    <li key={row.id} className="border-b border-(--rule)">
                      <label className="flex cursor-pointer items-baseline gap-3 py-2.5 text-[16px] leading-snug">
                        <input type="checkbox" checked={got} onChange={() => tick(row.id)} className={cn("size-[18px] flex-none translate-y-[3px] cursor-pointer accent-(--primary)", focusRing)} />
                        <span className="min-w-0 break-words">
                          <span className={cn(got && "text-muted-foreground line-through")}>{row.text}</span>
                          {row.dishes.length > 1 && <span className="block text-[14px] text-muted-foreground">For {row.dishes.join("; ")}</span>}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* Its own margin: the last one in a column is cut off at the foot of it. */}
        <form onSubmit={add} noValidate className="mt-2 flex max-w-[30rem] items-end gap-2 @min-[44rem]/rings:mt-8">
          <FormField label="Something else" error={note} className="min-w-0 flex-1" reserve={false}>
            <Input size="lg" value={typed} maxLength={80} onChange={(e) => {
              setTyped(e.target.value);
              setNote(undefined);
            }} placeholder="Washing-up liquid" />
          </FormField>
          <Button type="submit" size="lg" variant="secondary" className={cn(note && "mb-7")}>
            Add
          </Button>
        </form>
      </div>
    </section>
  );
}
