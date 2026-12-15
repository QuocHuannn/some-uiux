"use client";

import { useRef } from "react";
import { TocProgress, type TocProgressItem } from "@/components/ui/some-uiux/toc-progress/toc-progress";

export const title = "Very long contents";

/* A policy handbook: 30 headings over three levels, some long enough to wrap in the narrow column. */
const OUTLINE: [string, 1 | 2 | 3][] = [
  ["Scope of this handbook", 1],
  ["Who it applies to, including contractors, interns and staff on secondment from partner organisations", 2],
  ["What it does not cover", 2],
  ["Working hours", 1],
  ["Core hours", 2],
  ["Flexible days", 2],
  ["Swapping a flexible day with a teammate", 3],
  ["Overtime and time off in lieu", 2],
  ["Leave", 1],
  ["Annual leave", 2],
  ["Carrying unused days into the next year", 3],
  ["Public holidays observed in each office", 3],
  ["Sick leave", 2],
  ["Parental leave", 2],
  ["Returning gradually after a long absence, with a reduced schedule for the first eight weeks", 3],
  ["Unpaid leave", 2],
  ["Travel", 1],
  ["Booking", 2],
  ["Expenses", 2],
  ["Per diem rates", 3],
  ["Receipts", 3],
  ["Equipment", 1],
  ["Laptops and phones", 2],
  ["Home office allowance", 2],
  ["Security", 1],
  ["Passwords and keys", 2],
  ["Reporting a lost device", 2],
  ["Leaving the company", 1],
  ["Notice periods", 2],
  ["Returning equipment", 2],
];
const ITEMS: TocProgressItem[] = OUTLINE.map(([label, level], i) => ({ id: `toc-2-${i}`, label, level }));
const BODY = [
  "This section sets out the rule, who decides exceptions, and where to ask when something is unclear. Your manager can approve most exceptions; anything involving pay goes to the people team.",
  "Where a local law gives you more than this handbook does, the law applies. Where this handbook gives more, it applies instead.",
];

export default function TocProgressLongExample() {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div className="mx-auto w-full max-w-[820px] px-4 py-8">
      <div className="grid gap-3 sm:grid-cols-[240px_minmax(0,1fr)] sm:items-start sm:gap-5">
        <div className="rounded-[12px] border border-border bg-card px-4 py-3">
          <TocProgress items={ITEMS} scrollContainer={scroller} maxHeight={320} title="Handbook" />
        </div>
        <div ref={scroller} role="region" aria-label="Handbook" tabIndex={0} className="h-[440px] overflow-y-auto overscroll-contain rounded-[12px] border border-border bg-card px-5 py-6 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
          <article>
            {ITEMS.map((item, i) => {
              const H = item.level === 1 ? "h2" : item.level === 2 ? "h3" : "h4";
              return (
                <section key={item.id} className={item.level === 1 ? "mt-9 first:mt-0" : item.level === 2 ? "mt-6" : "mt-5"}>
                  <H
                    id={item.id}
                    className={
                      item.level === 1 ? "text-[16px] font-semibold tracking-tight text-foreground" : item.level === 2 ? "text-[14px] font-semibold text-foreground" : "text-[13.5px] font-medium text-foreground"
                    }
                  >
                    {item.label}
                  </H>
                  {BODY.slice(0, i % 3 === 2 ? 1 : 2).map((t, k) => (
                    <p key={k} className="mt-2 text-[13.5px] leading-[22px] text-muted-foreground">
                      {t}
                    </p>
                  ))}
                </section>
              );
            })}
          </article>
        </div>
      </div>
    </div>
  );
}
