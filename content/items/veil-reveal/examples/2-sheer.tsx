"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { VeilReveal } from "@/components/ui/some-uiux/veil-reveal/veil-reveal";

export const title = "Sheer";
export const flush = true;

const GUESTS = [
  { id: "aiko", name: "Aiko Tanaka", about: "Builds paper lamps", photo: "aiko-tanaka", color: "color-mix(in oklab, var(--chart-5) 55%, white)" },
  { id: "linh", name: "Linh Tran", about: "Records night trains", photo: "linh-tran", color: "color-mix(in oklab, var(--chart-4) 60%, white)" },
  { id: "tomas", name: "Tomas Ortega", about: "Draws city maps by hand", photo: "tomas-ortega", color: "color-mix(in oklab, var(--chart-3) 55%, white)" },
];

/** Thin cloth hints at what is under it, blurred until it is off. */
export default function Sheer() {
  const [met, setMet] = useState<Record<string, boolean>>({});
  const count = GUESTS.filter((g) => met[g.id]).length;
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-8">
      <div className="mb-6 flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h3 className="text-[18px] font-semibold tracking-[-0.02em]">Three guests on Thursday</h3>
        <Button variant="secondary" size="sm" onClick={() => setMet(count ? {} : Object.fromEntries(GUESTS.map((g) => [g.id, true])))}>
          {count ? "Cover them all" : "Meet them all"}
        </Button>
      </div>
      <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-3">
        {GUESTS.map((g, i) => (
          <li key={g.id}>
            <VeilReveal label={`Guest ${i + 1}`} sheer={0.55} color={g.color} open={!!met[g.id]} onOpenChange={(open) => setMet((m) => ({ ...m, [g.id]: open }))} openLabel={`Meet guest ${i + 1}`} closeLabel="Cover">
              <div className="p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/demo/avatars/${g.photo}.svg`} alt="" className="aspect-square w-full rounded-lg bg-muted" />
                <p className="mt-3 text-[15px] font-semibold tracking-[-0.01em]">{g.name}</p>
                <p className="text-[12.5px] text-muted-foreground">{g.about}</p>
              </div>
            </VeilReveal>
          </li>
        ))}
      </ul>
    </div>
  );
}
