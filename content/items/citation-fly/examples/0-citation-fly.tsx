"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CitationFly, type FlySource } from "@/components/ui/some-uiux/citation-fly/citation-fly";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Citation Fly";

const TEXT =
  "Switching now is the better deal. Unused Team days turn into a credit on your first Business invoice [1], and Business costs $29 a seat billed yearly against $18 a month on Team [2]. The credit is applied once and does not carry into later invoices [3], so there is no reason to wait for the renewal [1, 3].";

const SOURCES: FlySource[] = [
  {
    id: "proration",
    title: "Seat billing and proration",
    domain: "help.fieldnotes.example",
    meta: "Updated 12 Nov",
    url: "https://help.fieldnotes.example/billing/proration",
    quote: "When you change plans mid-cycle, unused days on the old plan become a credit on the first invoice of the new plan.",
  },
  {
    id: "pricing",
    title: "Plans and prices",
    domain: "fieldnotes.example/pricing",
    url: "https://fieldnotes.example/pricing",
    quote: "Business is $29 per seat per month, billed yearly. Team is $18 per seat, billed monthly.",
  },
  {
    id: "march",
    title: "Billing notes, March",
    domain: "notes.fieldnotes.example",
    meta: "Internal",
    quote: "Seats removed mid-cycle are not refunded; the credit applies once and does not roll into later invoices.",
  },
];

export default function Example() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <>
      <div className="mx-auto w-full max-w-[820px] py-2">
        <CitationFly text={TEXT} sources={SOURCES} active={active} onActiveChange={setActive} />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={() => setActive(null)}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
