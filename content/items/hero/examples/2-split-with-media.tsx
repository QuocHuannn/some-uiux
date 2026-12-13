"use client";

import { HeroSplit } from "@/components/ui/some-uiux/blocks/marketing/hero-split";

export const title = "Split with media";
export const flush = true;

type Row = { who: string; what: string; state: string; tone: "ok" | "warn" | "bad"; amount: string };
const ROWS: Row[] = [
  { who: "Canvasly", what: "Annual seat", state: "Matched", tone: "ok", amount: "$144.00" },
  { who: "Ridely", what: "Airport ride", state: "Receipt missing", tone: "warn", amount: "$38.20" },
  { who: "Crumb", what: "Team lunch", state: "Over policy", tone: "bad", amount: "$86.50" },
  { who: "Cloud", what: "October usage", state: "Matched", tone: "ok", amount: "$1,204.19" },
  { who: "Skyway", what: "SFO to JFK", state: "Matched", tone: "ok", amount: "$412.80" },
  { who: "Rideshare", what: "Client dinner ride", state: "Receipt missing", tone: "warn", amount: "$24.10" },
  { who: "Harbor Inn", what: "Lisbon, 2 nights", state: "Matched", tone: "ok", amount: "$388.00" },
];
const DOT = { ok: "bg-emerald-500", warn: "bg-amber-500", bad: "bg-red-500" };

function Queue() {
  return (
    <div className="flex size-full bg-background text-left text-[13px]">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-4 border-b px-4 py-3">
          <span className="font-semibold">Review queue</span>
          <span className="text-muted-foreground tabular-nums">October · 7 items</span>
        </div>
        <ul className="flex flex-col">
          {ROWS.map((r) => (
            <li key={r.who} className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0">
              <span aria-hidden="true" className={`size-2 flex-none rounded-full ${DOT[r.tone]}`} />
              <span className="min-w-0 flex-1 truncate">
                <span className="font-semibold">{r.who}</span> <span className="text-muted-foreground">{r.what}</span>
              </span>
              <span className="hidden w-32 text-muted-foreground sm:block">{r.state}</span>
              <span className="w-20 text-right tabular-nums">{r.amount}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-center justify-between gap-4 border-t bg-muted/40 px-4 py-3">
          <span className="text-muted-foreground">
            3 need a look · <span className="text-foreground tabular-nums">$2,297.79</span>
          </span>
          <span className="rounded-lg border bg-background px-3 py-1 font-semibold">Export to Ledgerly</span>
        </div>
      </div>
    </div>
  );
}

export default function HeroSplitExample() {
  return (
    <HeroSplit
      as="h2"
      title="Receipts in, reconciled by morning"
      lead="Forward a receipt or snap a photo. By the next morning it is matched to the card charge and coded."
      primary={{ label: "Start a 14-day trial", href: "#/sign-up" }}
      secondary={{ label: "Watch a 2-minute tour", href: "#/tour" }}
      note="Free for up to 5 cardholders."
      media={<Queue />}
    />
  );
}
