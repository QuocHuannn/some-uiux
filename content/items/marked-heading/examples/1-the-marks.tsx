"use client";

import { MarkedHeading } from "@/components/ui/some-uiux/marked-heading";
import { INK } from "./_ink";

export const title = "The marks";
export const flush = true;

const LINES = ["Clip [any page]{select}", "Tag with [one word]{highlight}", "Share in [two clicks]{accent}", "Never [lose a source]{scribble}", "Reads [offline]{circle}"];

export default function TheMarksExample() {
  return (
    <div className={`grid gap-7 px-5 py-10 sm:px-10 ${INK}`}>
      {LINES.map((line) => (
        <MarkedHeading key={line} as="h3" className="text-[30px] font-semibold tracking-[-0.03em] sm:text-[36px]">
          {line}
        </MarkedHeading>
      ))}
    </div>
  );
}
