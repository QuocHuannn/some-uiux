"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { HideOnScroll } from "@/components/ui/some-uiux/hide-on-scroll/hide-on-scroll";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Hide On Scroll";
export const flush = true;

const SIDES = [
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
];
const ON_OFF = [
  { value: "off", label: "Off" },
  { value: "on", label: "On" },
];

const ENTRIES = [
  ["Lock 14, 07:10", "Mist sat on the water so thick that the lock keeper's lamp looked like a second moon. Two herons waited on the far bank and did not move for the whole time it took the chamber to fill."],
  ["The long pound", "Four kilometres without a lock. The towpath narrows under the willows and the hedges are full of sloes, not ripe yet. A narrowboat called after somebody's grandmother passed at walking pace and the skipper waved with a mug."],
  ["Aqueduct", "The trough crosses the river twenty metres up. On one side there is a railing; on the other, nothing but a stone lip and the drop. I walked the railing side and counted forty-one arches below."],
  ["Lunch at the wharf", "Bread, a wedge of hard cheese and apples from the stall by the swing bridge. The old crane still stands at the wharf, painted green, with a plaque about the coal barges that used to tie up here."],
  ["Tunnel", "No towpath through the tunnel, so walkers go over the hill on the old horse path. At the top there is a ventilation shaft fenced off with iron, and you can hear engines echoing below."],
  ["Evening, Lock 22", "The light turned the water copper. A family of coots argued over a reed bed. I sat on the balance beam until the midges arrived, then walked the last mile to the inn."],
] as const;

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function HideOnScrollExample() {
  const [side, setSide] = useState<"top" | "bottom">("top");
  const [pinned, setPinned] = useState("off");
  const [large, setLarge] = useState(false);
  const [saved, setSaved] = useState(false);
  const host = useRef<HTMLDivElement>(null);

  const backToTop = () => {
    const region = host.current?.querySelector<HTMLElement>('[role="region"]');
    if (!region) return;
    region.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    // The button stays, but the reader's place is now the top: focus the region they are reading.
    region.focus({ preventScroll: true });
  };

  return (
    <div ref={host} className="mx-auto grid w-full max-w-[440px] gap-3 px-4 py-10">
      <HideOnScroll
        side={side}
        pinned={pinned === "on"}
        maxHeight={340}
        label="Canal walk journal"
        barLabel="Journal tools"
        bar={
          <>
            <p className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">Canal walk, day three</p>
            <Button size="sm" variant="ghost" aria-pressed={large} aria-label="Larger text" icon={<Glyph d="M2 12 5.5 4 9 12M3.3 9.2h4.4M10.5 12l2.2-5 2.2 5M11.3 10.4h2.8" />} onClick={() => setLarge((l) => !l)} />
            <Button size="sm" variant="ghost" aria-pressed={saved} aria-label="Bookmark this entry" icon={<Glyph d="M4 2.5h8v11L8 10.5l-4 3Z" />} className={saved ? "text-primary [&_path]:fill-current" : undefined} onClick={() => setSaved((s) => !s)} />
          </>
        }
      >
        <article className={large ? "grid gap-4 px-4 pt-2 pb-4 text-[16px] leading-7" : "grid gap-3 px-4 pt-2 pb-4 text-[13.5px] leading-6"}>
          {ENTRIES.map(([heading, body]) => (
            <section key={heading} className="grid gap-1">
              <h4 className="font-semibold">{heading}</h4>
              <p className="text-muted-foreground">{body}</p>
            </section>
          ))}
          <div>
            <Button size="sm" variant="secondary" onClick={backToTop}>
              Back to top
            </Button>
          </div>
        </article>
      </HideOnScroll>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Bar">
            <SegmentedControl aria-label="Bar" size="sm" options={SIDES} value={side} onValueChange={(v) => setSide(v as "top" | "bottom")} />
          </PanelRow>
          <PanelRow label="Pinned">
            <SegmentedControl aria-label="Pinned" size="sm" options={ON_OFF} value={pinned} onValueChange={setPinned} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
