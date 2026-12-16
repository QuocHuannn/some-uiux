"use client";

import { useState } from "react";
import { SpotlightGrid, type SpotlightGridCard } from "@/components/ui/some-uiux/spotlight-grid/spotlight-grid";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Your own cards";

const SHELF = ["Linen", "Oak", "Clay", "Moss", "Ink"];

/** Three plain cards: previews built from a few divs, details from ordinary markup. */
const CARDS: SpotlightGridCard[] = [
  {
    id: "swatches",
    title: "Swatches on request",
    blurb: "Pick up to five fabrics and we post them the same day.",
    preview: ({ playing }) => (
      <div className="flex h-full items-center gap-2">
        {SHELF.map((s, i) => (
          <span
            key={s}
            className={cn("h-16 flex-1 rounded-lg border bg-muted transition-transform duration-300 ease-out", playing && "-translate-y-2")}
            style={{ transitionDelay: playing ? `${i * 60}ms` : "0ms" }}
          />
        ))}
      </div>
    ),
    detail: () => (
      <ul className="grid grid-cols-2 gap-2 text-sm @lg:grid-cols-5">
        {SHELF.map((s) => (
          <li key={s} className="rounded-lg border p-3">
            {s}
          </li>
        ))}
      </ul>
    ),
  },
  {
    id: "delivery",
    title: "Two-hour delivery slots",
    blurb: "Choose a window at checkout and get a text when the van is close.",
    preview: ({ playing }) => (
      <div className="flex h-full items-center">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <span className={cn("block h-full origin-left rounded-full bg-foreground/70 transition-transform duration-700 ease-out", playing ? "scale-x-75" : "scale-x-10")} />
        </span>
      </div>
    ),
    detail: () => <p className="text-sm text-muted-foreground">Slots open seven days ahead, from 08:00 to 20:00.</p>,
  },
  {
    id: "returns",
    title: "Returns without a printer",
    blurb: "Show a code at any drop-off point; the refund starts when it is scanned.",
    preview: () => (
      <div className="flex h-full items-center justify-center">
        <span className="grid size-16 grid-cols-4 gap-0.5 rounded-md border p-1.5">
          {Array.from({ length: 16 }, (_, i) => (
            <span key={i} className={cn("rounded-[1px]", [0, 2, 5, 7, 8, 11, 13, 14].includes(i) ? "bg-foreground" : "bg-transparent")} />
          ))}
        </span>
      </div>
    ),
    detail: () => <p className="text-sm text-muted-foreground">Codes stay valid for 30 days from delivery.</p>,
  },
];

export default function SpotlightGridOwnCardsExample() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <SpotlightGrid className="mx-auto max-w-4xl" title="Small things that make ordering easy" description="" cards={CARDS} onOpenChange={setOpen} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onOpenChange">
            <span className="font-mono text-xs text-muted-foreground">{open ?? "null"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
