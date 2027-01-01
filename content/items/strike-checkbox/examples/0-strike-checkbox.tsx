"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { StrikeCheckbox } from "@/components/ui/some-uiux/strike-checkbox/strike-checkbox";

export const title = "Strike Checkbox";
export const flush = true;

const STEPS = [
  { id: "meters", label: "Read the meters and take a photo of each" },
  { id: "holes", label: "Fill the nail holes in the hall, then paint over them with the tin under the sink" },
  { id: "bell", label: "Take our name off the bell" },
  { id: "post", label: "Send the post on to Lindenweg 8" },
  { id: "fridge", label: "Empty the fridge, leave its door open", description: "Otherwise it smells by Monday." },
  { id: "keys", label: "Hand over three keys and the one for the cellar" },
];

/** What is done stays in its place, as on paper: nothing jumps away under the finger. */
export default function StrikeCheckboxExample() {
  const [done, setDone] = useState<string[]>(["meters", "holes"]);
  const all = done.length === STEPS.length;
  return (
    <div className="mx-auto w-full max-w-[440px] px-4 py-6">
      <section aria-labelledby="flat-title" className="rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/.04),0_16px_36px_-24px_rgb(0_0_0/.3)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="flat-title" className="text-[17px] leading-tight font-semibold tracking-[-0.018em]">
              Before we hand back the flat
            </h3>
            <p className="mt-1 text-[13px] text-muted-foreground">Saturday at ten, with Mrs Adler</p>
          </div>
          <p role="status" className="pt-0.5 text-[13px] whitespace-nowrap text-muted-foreground tabular-nums">
            {all ? "All done" : `${done.length} of ${STEPS.length}`}
          </p>
        </div>
        <div aria-hidden="true" className="mt-3.5 h-1 overflow-hidden rounded-full bg-foreground/8">
          <div className="h-full origin-left rounded-full bg-[color:var(--su-brand,var(--chart-1))] transition-transform duration-500 ease-(--su-ease-out) motion-reduce:transition-none rtl:origin-right" style={{ transform: `scaleX(${done.length / STEPS.length})` }} />
        </div>
        <ul className="mt-4 grid gap-3">
          {STEPS.map((s) => (
            <li key={s.id}>
              <StrikeCheckbox label={s.label} description={s.description} checked={done.includes(s.id)} onCheckedChange={(on) => setDone((d) => (on ? [...d, s.id] : d.filter((x) => x !== s.id)))} />
            </li>
          ))}
        </ul>
        <Button variant="ghost" size="sm" className="-ms-2 mt-3" onClick={() => setDone([])}>
          Start over
        </Button>
      </section>
    </div>
  );
}
