"use client";

import { cn } from "@/lib/some-uiux/utils";
import { Annunciator } from "../../annunciator/annunciator";
import { Button } from "../../button";
import { ALARM, DOCKS, FIGURES, LAMPS, TODO } from "./back-office-content";
import { BackOfficeFrame, ScreenHeader } from "./back-office-frame";

/** The panel sits flat like the cards beside it, and its two buttons are quiet and round like the page's, so the page keeps one main button. */
const PANEL = "max-w-none shadow-none [&>div:first-child]:flex-1 [&>div:last-of-type_button]:h-8 [&>div:last-of-type_button]:rounded-[9px] [&>div:last-of-type_button]:bg-white/12 [&>div:last-of-type_button]:bg-none [&>div:last-of-type_button]:font-medium [&>div:last-of-type_button]:text-white/90 [&>div:last-of-type_button]:shadow-none";

/** The overview: what is wrong, what to do about it, and who is at the docks. The words are in back-office-content.ts. */
export function BackOfficePage() {
  return (
    <BackOfficeFrame active="overview">
      <ScreenHeader title="Wednesday, day shift" text="Chiller 2 is down. Room 4 is warming up." action={<Button>Book a delivery</Button>} />

      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <Annunciator lamps={LAMPS} label="Plant alarms" columns={4} className={PANEL} />
        <section aria-labelledby="todo" className="flex flex-col rounded-xl border bg-card">
          <h2 id="todo" className="font-heading px-4 pt-4 pb-1 text-[15px] font-semibold sm:px-5">
            To do
          </h2>
          <ul className="flex flex-1 flex-col divide-y px-4 pb-1 sm:px-5">
            {TODO.map((t) => (
              <li key={t.title} className="flex flex-1 items-center gap-4 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-medium">{t.title}</span>
                  <span className="block text-[12.5px] text-muted-foreground">{t.detail}</span>
                </span>
                <span className="flex-none font-mono text-[12.5px] tabular-nums">{t.due}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <dl className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card lg:grid-cols-4 [&>div]:-mr-px [&>div]:-mb-px [&>div]:border-r [&>div]:border-b">
        {FIGURES.map((f) => (
          <div key={f.label} className="flex min-w-0 flex-col gap-0.5 px-4 py-3 sm:px-5">
            <dt className="text-[12.5px] text-muted-foreground">{f.label}</dt>
            <dd className={cn("font-mono text-[22px] leading-8 font-medium tracking-[-0.03em] whitespace-nowrap tabular-nums", f.alarm && ALARM)}>{f.value}</dd>
            <dd className="text-[12.5px] text-muted-foreground">{f.note}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="docks" className="rounded-xl border bg-card">
        <h2 id="docks" className="font-heading px-4 pt-4 pb-1 text-[15px] font-semibold sm:px-5">
          At the docks
        </h2>
        <ul className="divide-y px-4 pb-1 sm:px-5">
          {DOCKS.map((d) => (
            <li key={d.time} className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-4 py-2 text-[13.5px] sm:grid-cols-[3.25rem_4rem_minmax(0,1fr)_minmax(0,1fr)_5.5rem_7rem]">
              <span className="font-mono text-[12.5px] tabular-nums">{d.time}</span>
              <span className="max-sm:hidden">{d.dock}</span>
              <span className="truncate font-medium">{d.haulier}</span>
              <span className="truncate text-muted-foreground max-sm:hidden">{d.load}</span>
              <span className="text-right text-muted-foreground tabular-nums max-sm:hidden">{d.pallets} pallets</span>
              <span className={cn("text-right", d.alarm && cn("font-medium", ALARM))}>{d.state}</span>
            </li>
          ))}
        </ul>
      </section>
    </BackOfficeFrame>
  );
}
