"use client";

import { useRef } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { WaveText, type WaveTextHandle } from "@/components/ui/some-uiux/wave-text/wave-text";

export const title = "Flip links";

const LINKS = ["Menu", "Bookings", "Private dining", "Gift cards"];

function FlipLink({ label }: { label: string }) {
  const text = useRef<WaveTextHandle>(null);
  return (
    // Keyboard focus rolls the label too, through play().
    <a href="#bistro" onFocus={() => text.current?.play(0)} className={cn(focusRing, "inline-flex h-10 items-center rounded-full border bg-card px-4 text-[15px] font-medium text-foreground transition-colors hover:bg-muted")}>
      <WaveText ref={text} text={label} variant="flip" trigger="hover" stagger={28} />
    </a>
  );
}

export default function WaveTextFlipExample() {
  return (
    <nav aria-label="Bistro" className="flex flex-col items-center gap-4 px-5 py-12">
      <ul className="flex flex-wrap justify-center gap-2">
        {LINKS.map((l) => (
          <li key={l}>
            <FlipLink label={l} />
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted-foreground">Hover or Tab to a link: its letters roll over one after another.</p>
    </nav>
  );
}
