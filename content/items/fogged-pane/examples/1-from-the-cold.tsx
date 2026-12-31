"use client";

import { FoggedPane } from "@/components/ui/some-uiux/fogged-pane/fogged-pane";

export const title = "Wiped by dragging";
export const flush = true;

const HEART = { width: 100, height: 92, path: "M50 84 C20 62 6 42 10 24 C15 4 42 4 50 26 C58 4 85 4 90 24 C94 42 80 62 50 84" };

export default function FromTheColdExample() {
  return (
    <div className="mx-auto w-full max-w-[360px] px-5 py-8 sm:py-10">
      <h3 className="mb-4 text-[21px] leading-7 font-semibold tracking-[-0.02em]">
        Evenings in the courtyard
        <span className="mt-0.5 block text-[13.5px] leading-5 font-normal tracking-normal text-muted-foreground">Blankets and lamps from five</span>
      </h3>
      <FoggedPane label="Evenings in the courtyard" doodle={HEART} wipe="press" brush={26} refog={14} panelClassName="rounded-[24px] shadow-[0_1px_2px_rgb(0_0_0/.06),0_24px_48px_-28px_rgb(0_0_0/.45)]" clearLabel="Come in from the cold" fogLabel="Back to the window">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/rooms/courtyard-lit.webp" alt="Courtyard with an olive tree and small tables under a string of warm bulbs" className="aspect-[4/5] w-full object-cover object-[58%_50%]" />
      </FoggedPane>
    </div>
  );
}
