"use client";

import { useState } from "react";
import { PaperToss } from "@/components/ui/some-uiux/paper-toss/paper-toss";

export const title = "Paper Toss";
export const flush = true;

/** An old draft in a school fair's shared folder. File names are invented. */
export default function PaperTossExample() {
  const [inBin, setInBin] = useState(false);

  return (
    <div className="mx-auto grid w-full max-w-[420px] justify-items-center gap-4 px-4 py-10">
      <PaperToss fileName="bake-sale-poster-old.pdf" onDiscard={() => setInBin(true)} onRestore={() => setInBin(false)} />
      <p className="text-center text-[12px] text-muted-foreground">{inBin ? "Bin: 1 file. Emptied after 30 days." : "Bin: empty."}</p>
    </div>
  );
}
