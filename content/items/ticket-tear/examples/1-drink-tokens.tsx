"use client";

import { useState } from "react";
import { TicketTear } from "@/components/ui/some-uiux/ticket-tear/ticket-tear";

export const title = "Drink tokens";

const TOKENS = [
  { id: "t1", drink: "Lemonade", stall: "Stall 3" },
  { id: "t2", drink: "Iced tea", stall: "Stall 3" },
  { id: "t3", drink: "Hot cocoa", stall: "Stall 7" },
];

export default function DrinkTokensExample() {
  const [used, setUsed] = useState<Record<string, boolean>>({});
  const left = TOKENS.filter((t) => !used[t.id]).length;

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-6">
      <p className="text-center text-sm text-muted-foreground" aria-live="polite">
        {left} of {TOKENS.length} tokens left
      </p>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-3">
        {TOKENS.map((t) => (
          <TicketTear
            key={t.id}
            stubHeight={56}
            label={`Redeem ${t.drink}`}
            tornLabel="Redeemed"
            undoLabel="Undo"
            stubClassName="bg-muted text-foreground"
            onTornChange={(torn) => setUsed((u) => ({ ...u, [t.id]: torn }))}
            stub={<div className="grid h-full place-items-center text-sm font-medium">Redeem</div>}
          >
            <div className="flex flex-col gap-1 p-4 pb-5">
              <span className="text-xs text-muted-foreground">{t.stall}</span>
              <span className="font-semibold">{t.drink}</span>
            </div>
          </TicketTear>
        ))}
      </div>
    </div>
  );
}
