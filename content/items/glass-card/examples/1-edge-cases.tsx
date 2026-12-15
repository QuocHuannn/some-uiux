"use client";

import { GlassCard } from "@/components/ui/some-uiux/glass-card/glass-card";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Edge cases";
export const flush = true;

export default function GlassCardEdgeCases() {
  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-6 px-3 py-8 sm:grid-cols-2 sm:px-6">
      <div className="grid content-start gap-2">
        <p className="text-[12.5px] text-muted-foreground">Long title and subtitle, open from the start, a long detail that scrolls inside the panel.</p>
        <GlassCard
          defaultOpen
          image="/demo/workspace/market-stalls.webp"
          imageAlt=""
          title="Evening market tasting walk with a local cook and eight stalls"
          subtitle="Thursdays and Saturdays, meeting point by the clock tower on the square"
          aside="€42"
        >
          <p className="text-foreground/80">
            Eight stalls in two hours: grilled corn, two kinds of dumplings, fresh cheese, a fruit stand that opens only after dark, and a dessert you finish standing up. Vegetarian on request. Comfortable shoes help; the route has a few
            steps and one short climb. Small groups of up to ten.
          </p>
          <ol className="mt-3 grid list-decimal gap-1 ps-5 text-foreground/80">
            {["Corn grill by the fountain", "Dumpling twins, stall 4", "Fresh cheese from the hills", "The late-night fruit stand", "Sesame brittle to finish"].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <Button className="mt-3 w-full">Pick a date</Button>
        </GlassCard>
      </div>
      <div className="grid content-start gap-2">
        <p className="text-[12.5px] text-muted-foreground">No detail content: the header is plain text, the card does not open, and tilt is off.</p>
        <GlassCard tilt={0} image="/demo/workspace/harbour-morning.webp" imageAlt="Boats moored in a calm harbour at sunrise" title="Harbour, 06:40" subtitle="Shot on the morning ferry" />
      </div>
    </div>
  );
}
