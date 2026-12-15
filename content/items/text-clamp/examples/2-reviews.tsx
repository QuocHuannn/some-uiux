"use client";

import { useState } from "react";
import { TextClamp } from "@/components/ui/some-uiux/text-clamp/text-clamp";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Glide open in a list";

const LONG =
  "We moved our first-line support to the assistant in March. The first two weeks were rough: it answered refund questions it should have handed off, and the tone was too formal for our customers. After we tightened the handoff rules and gave it twenty real replies as examples, the handoff rate settled at about one in eight conversations. What surprised us most was the night shift: customers in other time zones now get a useful first answer in under a minute instead of waiting until morning. We still review every handed-off thread on Mondays, and the weekly digest makes that a thirty-minute job instead of half a day.";

const WEEKS = [
  "Week one was mostly cleanup: the old macros contradicted each other, so the assistant did too, and we spent three evenings merging forty of them into twelve.",
  "In week two we turned on handoffs for billing and account access only, which cut the queue for the human team by a third without a single complaint about being passed around.",
  "Week three brought the first real incident: a shipping partner changed its tracking format overnight, and the assistant kept quoting the old one until we updated the source page.",
  "By week four the reviewers had stopped rewriting replies and started tagging them instead, and the weekly digest turned those tags into a list of pages that needed an owner.",
  "Week five was the first one where night-shift tickets had a useful answer within a minute, which mattered most to our customers outside Europe.",
  "In week six we moved the remaining queues over, kept a person on call for the first two days, and wrote the playbook we now give every new team that wants to try it.",
];
const VERY_LONG = WEEKS.join(" ");

const REVIEWS = [
  { who: "Support lead, 40-person team", text: LONG, links: false },
  { who: "Founder, two-person shop", text: "Set up in an afternoon. Does what it says.", links: false },
  { who: "Operations manager", text: VERY_LONG, links: false },
  { who: "Head of customer experience", text: LONG, links: true },
];

export default function ReviewsExample() {
  const [lines, setLines] = useState("3");
  return (
    <>
      <ul className="mx-auto grid w-full max-w-[520px] gap-3 px-4 py-8 sm:px-6">
        {REVIEWS.map((r, i) => (
          <li key={i} className="rounded-xl border bg-card px-4 py-3.5">
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">{r.who}</p>
            <TextClamp lines={Number(lines)} fade={i % 2 === 0} moreLabel="Read more" textClassName="text-[13.5px] leading-relaxed text-foreground/90">
              {r.links ? (
                <>
                  What sold our leadership was the handoff note: when the assistant passes a thread to a person, it writes two lines on what the customer asked and what it already tried, so nobody starts from zero. Our agents now pick up a handed-off thread in under four minutes, and satisfaction on those threads went up instead of down. The setup notes are in our{" "}
                  <a href="#handbook" className="font-medium underline underline-offset-2 outline-none focus-visible:rounded-[3px] focus-visible:ring-2 focus-visible:ring-ring">
                    support handbook
                  </a>{" "}
                  and the{" "}
                  <a href="#digest" className="font-medium underline underline-offset-2 outline-none focus-visible:rounded-[3px] focus-visible:ring-2 focus-visible:ring-ring">
                    weekly digest template
                  </a>
                  .
                </>
              ) : (
                r.text
              )}
            </TextClamp>
          </li>
        ))}
      </ul>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Lines">
            <SegmentedControl
              aria-label="Lines"
              size="sm"
              value={lines}
              onValueChange={setLines}
              options={[
                { value: "2", label: "2" },
                { value: "3", label: "3" },
                { value: "5", label: "5" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
