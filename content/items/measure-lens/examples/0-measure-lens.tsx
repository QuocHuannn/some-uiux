"use client";

import { MeasureLens } from "@/components/ui/some-uiux/measure-lens/measure-lens";

export const title = "Measure Lens";
export const flush = true;

/** A class listing for a community pottery studio, laid out to be measured. Copy is our own. */
export default function MeasureLensExample() {
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-2 px-4 py-10">
      <MeasureLens label="Class card layout">
        <article data-measure="Card" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
          <header data-measure="Header" className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] text-muted-foreground">Tuesdays · 6 weeks</p>
              <h3 className="text-[16px] font-semibold leading-snug tracking-tight text-foreground">Wheel throwing for beginners</h3>
            </div>
            <span data-measure="Price" className="rounded-lg bg-muted px-2 py-1 font-mono text-[13px] tabular-nums text-foreground">€180</span>
          </header>
          <ul data-measure="Tags" className="flex flex-wrap gap-1.5">
            {["Clay included", "8 seats", "Glaze night"].map((t) => (
              <li key={t} className="rounded-full border border-border px-2 py-0.5 text-[12px] text-muted-foreground">
                {t}
              </li>
            ))}
          </ul>
          <span data-measure="Button" className="grid h-9 place-items-center rounded-[10px] bg-primary px-4 text-[13px] font-medium text-primary-foreground">
            Reserve a seat
          </span>
        </article>
      </MeasureLens>
      <p className="px-1 text-[12px] text-muted-foreground">Drag across the card. Keyboard: Enter measures all, arrows step through.</p>
    </div>
  );
}
