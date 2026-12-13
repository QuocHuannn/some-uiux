"use client";

import { HandNote } from "@/components/ui/some-uiux/marked-heading";
import { INK } from "./_ink";

export const title = "A note on its own";
export const flush = true;

export default function ANoteOnItsOwnExample() {
  return (
    <div className={`px-5 py-10 sm:px-10 ${INK}`}>
      <div className="grid h-[100px] place-items-center rounded-2xl border border-dashed text-[13.5px] text-muted-foreground">Upload area</div>
      <HandNote corner="bottom-right">Drop files here to start</HandNote>
    </div>
  );
}
