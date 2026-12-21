"use client";

import { useState } from "react";
import { ColorPicker, ColorPickerPanel, readableInk } from "@/components/ui/some-uiux/color-picker/color-picker";

export const title = "Hue wheel";

const INKS = ["#1c1917", "#7c2d12", "#b45309", "#4d7c0f", "#047857", "#0369a1", "#4338ca", "#86198f"];

export default function WheelExample() {
  const [ink, setInk] = useState("#7c2d12");
  const [paper, setPaper] = useState("#f5f0e6");

  return (
    <div className="grid gap-x-10 gap-y-7 px-[18px] pt-[17px] pb-5 sm:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[13px] font-medium">Ink</span>
        <div className="rounded-xl border bg-popover p-3">
          <ColorPickerPanel layout="wheel" value={ink} onValueChange={setInk} swatches={INKS} />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col items-start gap-1.5">
          <span className="text-[13px] font-medium">Paper</span>
          <ColorPicker layout="wheel" aria-label="Paper colour" value={paper} onValueChange={setPaper} />
          <p className="text-xs text-muted-foreground">The ring sets the hue; the square inside it sets how strong and how light the colour is. Arrow keys turn the ring a degree at a time, Shift ten.</p>
        </div>
        <div className="flex flex-col gap-2 rounded-xl border p-3">
          <span className="text-[12px] text-muted-foreground">Poster preview</span>
          <div className="grid min-h-28 place-items-center rounded-[10px] px-4 py-6 text-center" style={{ background: paper }}>
            <span className="text-[22px] leading-tight font-semibold tracking-[-0.01em]" style={{ color: ink }}>
              Letterpress night
            </span>
            <span className="mt-1 inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium" style={{ background: ink, color: readableInk(ink) }}>
              Thursday, 7pm
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
