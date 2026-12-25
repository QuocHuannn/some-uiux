"use client";

import { useState } from "react";
import { CheckboxGroup } from "@/components/ui/some-uiux/checkbox";
import { OutcomeButton } from "@/components/ui/some-uiux/outcome-button/outcome-button";

export const title = "Outcome Button";
export const flush = true;

const LISTS = [
  { value: "singers", label: "Singers", count: 46 },
  { value: "friends", label: "Friends of the choir", count: 168 },
  { value: "press", label: "Local papers", count: 5 },
];

const Plane = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
    <path d="M14 2 7.2 8.8M14 2l-4.3 12-2.5-5.2L2 6.3Z" />
  </svg>
);

export default function OutcomeButtonExample() {
  const [lists, setLists] = useState(["singers", "friends"]);
  const [sent, setSent] = useState("");
  const people = LISTS.filter((l) => lists.includes(l.value)).reduce((sum, l) => sum + l.count, 0);
  return (
    <div className="mx-auto w-full max-w-md px-3 py-6 sm:py-10">
      <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <h3 className="text-[16px] leading-snug font-semibold tracking-[-0.01em]">Carols by candlelight, 20 December</h3>
        <p className="mt-1 mb-4 text-[13px] leading-relaxed text-muted-foreground">Doors at 18:30, mulled wine in the porch, and please bring a torch for the walk home.</p>
        <CheckboxGroup
          legend="Who gets this?"
          value={lists}
          onValueChange={(v) => {
            setLists(v);
            setSent("");
          }}
          options={LISTS.map((l) => ({ value: l.value, label: l.label, description: `${l.count} people` }))}
        />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p role="status" className="min-w-0 text-[13px] text-muted-foreground">
            {sent || "Not sent yet"}
          </p>
          {/* Sent once: it stays focusable, says so, and a second press sends nothing. */}
          <OutcomeButton
            size="lg"
            align="end"
            icon={Plane}
            disabled={!people}
            aria-disabled={!!sent || undefined}
            className="aria-disabled:cursor-default aria-disabled:opacity-60"
            outcome={people ? `to ${people} people${sent ? "" : ", now"}` : "nobody picked"}
            onClick={() => !sent && setSent(`Sent to ${people} people.`)}
          >
            {sent ? "Sent" : "Send"}
          </OutcomeButton>
        </div>
      </div>
    </div>
  );
}
