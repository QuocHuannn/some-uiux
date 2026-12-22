"use client";
/** @registry part-of="template-property-listings" */

/**
 * Compare: two or three saved homes on one pavement, then one table read across. Each row says which home does best
 * where "best" means something, and rows where nothing differs are set quieter.
 */
import type { ReactNode, RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { Facade } from "./facade";
import type { Agency, Home } from "./property-listings-data";
import { MOST_SIDE, ORDINARY, area, bedrooms, bedsLabel, floorLabel, headline, money, monthly } from "./property-listings-utils";

interface Row {
  label: string;
  cells: ReactNode[];
  /** The plain value of each cell, to tell whether anything differs. */
  keys: (string | number)[];
  /** Numbers to rank, and whether the smallest wins. */
  rank?: { values: (number | null)[]; least: boolean; word: string };
}

export interface CompareProps {
  agency: Agency;
  saved: Home[];
  side: Home[];
  onSide: (ids: string[]) => void;
  hrefOf: (h: Home) => string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  display: string;
}

export function Compare({ agency: a, saved, side, onSide, hrefOf, headingRef, display }: CompareProps) {
  const mixed = new Set(side.map((h) => h.deal)).size > 1;
  const bill = (h: Home, id: string) => monthly(h, ORDINARY, a.loan).find((p) => p.id === id)?.value ?? 0;
  const rows: Row[] = [
    {
      label: mixed ? "A month all in, or the price" : side[0]?.deal === "buy" ? "Asking price" : "A month, all in",
      cells: side.map((h) => <span key={h.id} className={cn(display, "text-[24px] leading-tight tabular-nums @min-[40rem]/pl:text-[32px]")}>{money(headline(h, a.loan), a)}</span>),
      keys: side.map((h) => headline(h, a.loan)),
      rank: mixed ? undefined : { values: side.map((h) => headline(h, a.loan)), least: true, word: "cheapest" },
    },
    { label: "Heating in it", cells: side.map((h) => `${money(bill(h, "heating"), a)}, class ${h.energy}`), keys: side.map((h) => bill(h, "heating")), rank: { values: side.map((h) => bill(h, "heating")), least: true, word: "least" } },
    { label: "Indoors", cells: side.map((h) => `${area(h)} m²`), keys: side.map(area), rank: { values: side.map(area), least: false, word: "largest" } },
    { label: "Rooms to sleep in", cells: side.map((h) => bedsLabel(bedrooms(h))), keys: side.map(bedrooms) },
    { label: "Outside", cells: side.map((h) => h.outside ?? "Nothing"), keys: side.map((h) => h.outside ?? "") },
    { label: "Where in the house", cells: side.map(floorLabel), keys: side.map(floorLabel) },
    { label: "When", cells: side.map((h) => h.free), keys: side.map((h) => h.free) },
    ...[...new Set(side.flatMap((h) => h.walks.map(([to]) => to)))].map((to): Row => {
      const values = side.map((h) => h.walks.find((w) => w[0] === to)?.[1] ?? null);
      return { label: `On foot, ${to.toLowerCase()}`, cells: values.map((v) => (v === null ? "Not measured" : `${v} min`)), keys: values.map(String), rank: { values, least: true, word: "nearest" } };
    }),
    ...a.needs.map((n): Row => ({ label: n.label, cells: side.map((h) => (h.needs.includes(n.id) ? "Yes" : "No")), keys: side.map((h) => String(h.needs.includes(n.id))) })),
    { label: "Before you travel for it", cells: side.map((h) => <span key={h.id} className="grid gap-2 text-pretty">{h.notes.map((x) => <span key={x}>{x}</span>)}</span>), keys: side.map((h) => h.id) },
  ];

  return (
    <div className="mx-auto max-w-[84rem] px-5 pt-3 pb-20 @min-[40rem]/pl:px-8">
      <a href="#homes" className={cn("rounded-[2px] py-1 text-[15px] underline-offset-4 hover:underline", focusRing)}>
        ← Back to the homes
      </a>
      <h1 ref={headingRef} tabIndex={-1} className={cn(display, "mt-6 rounded-[2px] text-[36px] leading-[1.05] text-balance outline-none @min-[40rem]/pl:text-[52px]")}>
        {side.length > 1 ? "Side by side" : "Pick two or three"}
      </h1>

      {(saved.length > 2 || (saved.length === 2 && side.length < 2)) && (
        <div className="mt-6">
          <ChipGroup label={`Saved homes to compare, up to ${MOST_SIDE}`} options={saved.map((h) => ({ value: h.id, label: h.title, disabled: side.length >= MOST_SIDE && !side.some((s) => s.id === h.id) }))} value={side.map((h) => h.id)} onValueChange={onSide} />
          <p className="mt-2 text-[14px] text-muted-foreground">{side.length >= MOST_SIDE ? "Three fit. Take one off to put another on." : `${side.length} of ${MOST_SIDE} chosen.`}</p>
        </div>
      )}

      {side.length < 2 ? (
        <div className="mt-8 max-w-[52ch] text-[17px] leading-relaxed">
          <p>{saved.length < 2 ? "Save at least two homes and they stand here next to each other, at the same scale, with the differences marked." : "Choose at least two of your saved homes above."}</p>
          {saved.length < 2 && (
            <a href="#homes" className={buttonClass("primary", "lg", false, "mt-6")}>
              Look at the homes
            </a>
          )}
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto [--m:7px] @min-[40rem]/pl:[--m:13px] @min-[64rem]/pl:[--m:18px]">
          <table className="w-full table-fixed border-collapse text-left text-[15px] @min-[40rem]/pl:text-[16px]">
            <caption className="sr-only">Saved homes side by side</caption>
            <thead>
              <tr className="align-bottom">
                {side.map((h) => (
                  <th key={h.id} scope="col" className="border-b-[6px] border-(--quay) px-1 pt-2 font-normal first:pl-0 @min-[40rem]/pl:px-4">
                    <Facade building={h.building} open detail className="mx-auto" />
                  </th>
                ))}
              </tr>
              <tr>
                {side.map((h) => (
                  <td key={h.id} className="px-2 pt-4 pb-6 align-top first:pl-0 @min-[40rem]/pl:px-4">
                    <a href={hrefOf(h)} className={cn(display, "rounded-[2px] text-[18px] leading-tight underline decoration-1 underline-offset-4 @min-[40rem]/pl:text-[24px]", focusRing)}>
                      {h.title}
                    </a>
                    <span className="mt-1 block text-muted-foreground">
                      {a.places.find((p) => p.id === h.place)?.name}, {h.deal === "rent" ? "to rent" : "for sale"}
                    </span>
                  </td>
                ))}
              </tr>
            </thead>
            {rows.map((r) => {
              const same = new Set(r.keys).size === 1;
              const numbers = r.rank?.values.filter((v): v is number => v !== null) ?? [];
              const best = r.rank && !same && numbers.length > 1 ? (r.rank.least ? Math.min(...numbers) : Math.max(...numbers)) : null;
              return (
                <tbody key={r.label} className={cn("border-t border-border", same && "text-muted-foreground")}>
                  <tr>
                    <th scope="rowgroup" colSpan={side.length} className="pt-3 text-[14px] font-normal text-muted-foreground">
                      {r.label}
                      {same && ": the same for all"}
                    </th>
                  </tr>
                  <tr>
                    {r.cells.map((c, i) => (
                      <td key={side[i]!.id} className={cn("px-2 pt-0.5 pb-4 align-top first:pl-0 @min-[40rem]/pl:px-4", best !== null && r.rank!.values[i] === best && "font-semibold")}>
                        {c}
                        {best !== null && r.rank!.values[i] === best && <span className="ml-0 block w-fit bg-(--sun) px-1.5 text-[13px] font-semibold text-[#2a1e00]">{r.rank!.word}</span>}
                      </td>
                    ))}
                  </tr>
                </tbody>
              );
            })}
          </table>
        </div>
      )}
    </div>
  );
}
