"use client";

import { Marquee } from "@/components/ui/some-uiux/marquee/marquee";

export const title = "A three-column wall";

const COLUMNS = [
  { notes: ["Setup took ten minutes.", "Our designer approved it.", "Pasted it and it just fit.", "Clear props, no magic."], speed: "normal" as const },
  { notes: ["The docs show every state.", "The empty states are good.", "Small, quiet, fast.", "Reads well in review."], speed: "slow" as const },
  { notes: ["Keyboard paths all work.", "Dark mode is not an afterthought.", "No surprises in the bundle.", "Fixed our focus rings."], speed: "normal" as const },
];

export default function ThreeColumnWallExample() {
  return (
    <div className="grid grid-cols-3 gap-4 px-4 py-8">
      {COLUMNS.map((col, i) => (
        <Marquee key={i} vertical gap={16} speed={col.speed} reverse={i === 1} controls={false} label={`Reviews, column ${i + 1}`} className="h-[420px]">
          {col.notes.map((note) => (
            <div key={note} className="rounded-xl border bg-card px-4 py-3 text-[13px] leading-5 text-foreground">
              {note}
            </div>
          ))}
        </Marquee>
      ))}
    </div>
  );
}
