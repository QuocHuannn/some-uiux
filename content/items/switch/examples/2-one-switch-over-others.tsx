"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn } from "@/lib/some-uiux/utils";

export const title = "One switch over others";
export const flush = true;

const RULES = [
  { id: "deposit", name: "Ask for a £10 deposit", note: "Taken off the bill, kept if they do not turn up." },
  { id: "stylist", name: "Let people choose their stylist", note: "Otherwise whoever is free takes them." },
  { id: "today", name: "Accept bookings for today", note: "Up to one hour before the slot." },
] as const;
type Rule = (typeof RULES)[number]["id"];

export default function OneSwitchOverOthersExample() {
  const [open, setOpen] = useState(true);
  const [rules, setRules] = useState<Record<Rule, boolean>>({ deposit: true, stylist: true, today: false });
  const summary = open
    ? `People can book ${rules.stylist ? "the stylist they like" : "the next free stylist"}, ${rules.today ? "today included" : "from tomorrow on"}, ${rules.deposit ? "with a £10 deposit" : "with nothing to pay up front"}.`
    : "The booking page shows your phone number instead of free times.";

  return (
    <div className="mx-auto w-full max-w-lg p-3 sm:py-8">
      <div className="rounded-2xl border bg-card">
        <div className="flex items-start gap-4 p-4">
          <label htmlFor="salon-open" className="min-w-0 flex-1 cursor-pointer text-[15px] font-semibold tracking-tight">
            Take bookings online
          </label>
          <Switch id="salon-open" tone="emerald" checked={open} onCheckedChange={setOpen} />
        </div>
        <p role="status" className="-mt-2 px-4 pb-4 text-[13px] leading-relaxed text-muted-foreground sm:min-h-14">
          {summary}
        </p>
        {/* The rules keep their own setting while the page is off, so turning it on again brings back the same rules. */}
        <fieldset disabled={!open} className="min-w-0 border-t">
          <legend className="sr-only">Rules for online bookings</legend>
          <ul className="divide-y">
            {RULES.map((r) => (
              <li key={r.id} className="flex items-start gap-4 px-4 py-3.5">
                <div className="min-w-0 flex-1 text-[13.5px]">
                  <label htmlFor={`salon-${r.id}`} className={cn("block font-medium", open ? "cursor-pointer" : "cursor-not-allowed text-muted-foreground")}>
                    {r.name}
                  </label>
                  <p id={`salon-${r.id}-note`} className="mt-0.5 text-[13px] text-muted-foreground">
                    {r.note}
                  </p>
                </div>
                <Switch id={`salon-${r.id}`} aria-describedby={`salon-${r.id}-note`} disabled={!open} checked={rules[r.id]} onCheckedChange={(on) => setRules((all) => ({ ...all, [r.id]: on }))} />
              </li>
            ))}
          </ul>
        </fieldset>
      </div>
    </div>
  );
}
