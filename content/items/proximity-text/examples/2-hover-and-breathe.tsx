"use client";

import { useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ProximityText } from "@/components/ui/some-uiux/proximity-text/proximity-text";
import { MarqueeToggle } from "@/components/ui/some-uiux/marquee/marquee";

export const title = "Hover and breathe";

const LINKS = ["Classes", "Timetable", "Teachers", "Visit"];

export default function ProximityHoverBreatheExample() {
  const [still, setStill] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-[620px] flex-col gap-10 px-5 py-12">
      <section aria-label="Breathing headline" className="flex flex-col items-start gap-3">
        <MarqueeToggle playing={!still} onToggle={() => setStill((s) => !s)} label="breathing headline" />
        <ProximityText as="h3" trigger="breathe" text="Breathe in, slowly let go" from={300} to={680} paused={still} className="text-[34px] leading-[1.1] sm:text-[46px]" />
        <p className="text-[13px] text-muted-foreground">The weight swells through the letters and eases back, about once every three seconds.</p>
      </section>
      <nav aria-label="Studio">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {LINKS.map((l) => (
            <li key={l}>
              <a href="#studio" className={cn("rounded-sm text-[22px] leading-tight tracking-tight", focusRing)}>
                <ProximityText text={l} trigger="hover" from={350} to={820} intro={false} />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-muted-foreground">Hover or Tab to a link: its letters thicken one after another, then thin the same way.</p>
      </nav>
    </div>
  );
}
