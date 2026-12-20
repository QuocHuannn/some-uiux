"use client";

import type { ReactNode } from "react";
import { Timescale, type TimescaleMark } from "@/components/ui/some-uiux/timescale/timescale";

export const title = "Timescale";

const FOUNDED = 2011;

const Story = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="text-[13.5px] leading-[21px] text-muted-foreground">
    <p className="font-medium text-foreground">{title}</p>
    {children}
  </div>
);
const List = ({ items }: { items: string[] }) => (
  <ul className="mt-2 flex list-disc flex-col gap-1 ps-4 marker:text-border">
    {items.map((i) => (
      <li key={i}>{i}</li>
    ))}
  </ul>
);

const STORIES: Record<number, ReactNode> = {
  2011: <Story title="A wheel in a garage">Two potters share one wheel and a rented kiln slot on Thursdays.</Story>,
  2014: (
    <Story title="Our own kiln">
      <p className="mt-1">Bought second-hand from a school that was closing its art room. It took a week to move.</p>
    </Story>
  ),
  2016: (
    <Story title="The first evening classes">
      <List items={["Six people, Tuesday nights", "Waiting list by the second term", "A second wheel, then a third"]} />
    </Story>
  ),
  2019: (
    <Story title="Moved to the old print works">
      <p className="mt-1">Room for twelve wheels, a glaze lab and a shop window on the high street.</p>
    </Story>
  ),
  2021: <Story title="Closed for four months">Classes moved to boxes of clay posted to homes, with a video call each Sunday.</Story>,
  2023: (
    <Story title="Salt-fired range">
      <List items={["Forty pieces a firing", "Stocked by three cafés in town", "First apprentice"]} />
    </Story>
  ),
  2026: (
    <Story title="Open studio memberships">
      <p className="mt-1">Members get a shelf, kiln space and the keys on weekends.</p>
    </Story>
  ),
};

const MARKS: TimescaleMark[] = Array.from({ length: 2026 - FOUNDED + 1 }, (_, i) => {
  const year = FOUNDED + i;
  return { id: String(year), label: year, sub: i, content: STORIES[year] };
});

export default function TimescaleExample() {
  return (
    <div className="mx-auto w-full max-w-[760px] py-4">
      <p className="mb-4 text-[13px] text-muted-foreground">Drag, scroll or use the arrow keys to move along the years.</p>
      <Timescale label="Studio history, 2011 to 2026" heading={{ label: "Year", sub: "Age" }} marks={MARKS} current="2026" />
    </div>
  );
}
