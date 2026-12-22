"use client";

import { useState } from "react";
import { PhotoReflow, type ReflowLayout } from "@/components/ui/some-uiux/photo-reflow/photo-reflow";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Driven by the page";

const WORKS = [
  { id: "boat", src: "/demo/marketing/template-studio-landing/boat.webp", alt: "Folded paper boat on dark water", width: 1000, height: 737, room: "Room 1", name: "Paper boat, open water", focus: [62, 60] as const },
  { id: "greenhouse", src: "/demo/marketing/template-studio-landing/greenhouse.webp", alt: "Lit greenhouse on a hill in fog", width: 1000, height: 650, room: "Room 1", name: "Night greenhouse" },
  { id: "fox", src: "/demo/marketing/template-studio-landing/fox.webp", alt: "Glazed ceramic fox on a green shelf", width: 1000, height: 1000, room: "Room 2", name: "Fox, tenmoku glaze", focus: [60, 22] as const },
  { id: "ridges", src: "/demo/marketing/template-studio-landing/ridges.webp", alt: "Folded ridges in pink and violet light", width: 778, height: 1000, room: "Room 3", name: "Ridges IV" },
];

/** The list and the wall are two views of one choice: no switch and no captions of the component's own. */
export default function DrivenByThePageExample() {
  const [lead, setLead] = useState("greenhouse");
  // Upright works lead a mosaic, wide ones a feature.
  const layout: ReflowLayout = lead === "ridges" || lead === "fox" ? "mosaic" : "feature";
  return (
    <div className="mx-auto grid w-full max-w-[860px] items-start gap-5 py-2 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8">
      <div>
        <h3 className="text-[15px] font-semibold">On the walls until March</h3>
        <ul className="mt-3 grid">
          {WORKS.map((w) => (
            <li key={w.id} className="border-t border-border last:border-b">
              <button
                type="button"
                aria-pressed={w.id === lead}
                onClick={() => setLead(w.id)}
                className={cn("grid w-full rounded-sm py-2 text-start text-[13px] leading-5 transition-colors", w.id === lead ? "text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
              >
                <span className={w.id === lead ? "font-medium" : undefined}>{w.name}</span>
                <span className="text-muted-foreground">{w.room}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <PhotoReflow label="Works in the show" photos={WORKS} layout={layout} lead={lead} onLeadChange={setLead} controls={false} captions={false} frameClassName="aspect-square @lg:aspect-[4/3]" />
    </div>
  );
}
