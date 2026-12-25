"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox, selectAllState, toggleAll } from "@/components/ui/some-uiux/checkbox";

export const title = "Part of an order";
export const flush = true;

const ITEMS = [
  { value: "boots", label: "Walking boots, size 42", note: "Worn indoors is fine", pence: 9400 },
  { value: "socks", label: "Wool socks, two pairs", note: "Both pairs go back together", pence: 1850 },
  { value: "flask", label: "Steel flask, 750 ml", note: "In its box", pence: 2399 },
  { value: "map", label: "Printed trail map", note: "Printed for you, so it cannot go back", pence: 1200, final: true },
];
const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;

export default function PartOfAnOrderExample() {
  const [picked, setPicked] = useState<string[]>(["boots", "flask"]);
  const [sent, setSent] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  // Items that cannot go back, or already are, do not count towards “everything”.
  const options = ITEMS.map((i) => ({ ...i, disabled: i.final || sent.includes(i.value) }));
  const all = selectAllState(picked, options);
  const left = options.some((o) => !o.disabled);
  const refund = ITEMS.filter((i) => picked.includes(i.value)).reduce((sum, i) => sum + i.pence, 0);
  const count = `${picked.length} ${picked.length === 1 ? "item" : "items"}`;

  const send = () => {
    if (!picked.length) return;
    setSent([...sent, ...picked]);
    setPicked([]);
    setSaid(`A return label for ${count} is in your email. ${pounds(refund)} comes back once the parcel reaches us.`);
  };

  return (
    <div className="mx-auto w-full max-w-lg p-3 sm:py-8">
      <fieldset className="min-w-0 rounded-2xl border bg-card">
        <legend className="sr-only">What are you sending back?</legend>
        <div className="flex items-center justify-between gap-4 border-b px-4 py-3">
          <Checkbox
            label="Everything that can go back"
            checked={all.checked}
            indeterminate={all.indeterminate}
            disabled={!left}
            onChange={() => {
              setPicked(toggleAll(picked, options));
              setSaid("");
            }}
          />
          <span className="text-[12.5px] whitespace-nowrap text-muted-foreground tabular-nums">{picked.length} chosen</span>
        </div>
        <ul className="divide-y">
          {options.map((o) => (
            <li key={o.value} className="flex items-start justify-between gap-4 px-4 py-3">
              <Checkbox
                className="min-w-0 flex-1"
                label={o.label}
                description={sent.includes(o.value) ? "On its way back" : o.note}
                disabled={o.disabled}
                checked={picked.includes(o.value)}
                onChange={(e) => {
                  setPicked(e.target.checked ? [...picked, o.value] : picked.filter((v) => v !== o.value));
                  setSaid("");
                }}
              />
              <span className="text-[13.5px] text-muted-foreground tabular-nums">{pounds(o.pence)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
          <p className="text-[13.5px]">
            Refund <span className="font-semibold tabular-nums">{pounds(refund)}</span>
          </p>
          <Button onClick={send} aria-disabled={!picked.length || undefined} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50">
            {picked.length ? `Return ${count}` : left ? "Choose what goes back" : "Nothing left to return"}
          </Button>
        </div>
      </fieldset>
      <p role="status" className="mt-3 min-h-10 px-1 text-[13px] leading-relaxed text-muted-foreground">
        {said}
      </p>
    </div>
  );
}
