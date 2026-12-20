"use client";

import { useState } from "react";
import { Foldable } from "@/components/ui/some-uiux/foldable/foldable";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Foldable";
export const flush = true;

function Sprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 104 C 40 80 58 56 96 22" stroke="oklch(0.45 0.07 140)" strokeWidth="2.4" />
      {[
        [38, 82, -38],
        [52, 66, 30],
        [62, 54, -42],
        [76, 40, 26],
        [86, 30, -36],
      ].map(([x, y, r]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="11" ry="4.6" transform={`rotate(${r} ${x} ${y})`} fill="oklch(0.62 0.09 140)" />
      ))}
      <circle cx="44" cy="92" r="9" fill="oklch(0.86 0.15 95)" />
      <circle cx="70" cy="62" r="7.5" fill="oklch(0.86 0.15 95)" />
      <circle cx="94" cy="28" r="6" fill="oklch(0.86 0.15 95)" />
    </svg>
  );
}

export default function FoldableExample() {
  const [coming, setComing] = useState(false);
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-12">
      <Foldable
        label="Invitation to the spring supper"
        cover={
          <div className="flex size-full flex-col items-center justify-between bg-[oklch(0.97_0.02_95)] p-5 text-center text-[oklch(0.3_0.04_140)]">
            <p className="text-[10.5px] font-semibold tracking-[0.2em] uppercase">You are invited</p>
            <Sprig className="size-[55%]" />
            <div>
              <p className="font-serif text-[22px] leading-tight">Spring supper</p>
              <p className="mt-1 text-[12px] opacity-75">Saturday, 18 April</p>
            </div>
          </div>
        }
        insideLeft={
          <div className="flex size-full flex-col justify-between bg-[oklch(0.95_0.025_95)] p-5 text-[oklch(0.3_0.04_140)]">
            <p className="font-serif text-[15px] leading-snug">Dear friends,</p>
            <p className="text-[13px] leading-[20px] text-pretty">The lemon tree finally gave us more fruit than we can eat. Come and help us with it: a long table in the garden, a few candles, and nothing fancy.</p>
            <p className="font-serif text-[14px]">Mira & Jonas</p>
          </div>
        }
        insideRight={
          <div className="flex size-full flex-col gap-3 bg-[oklch(0.97_0.02_95)] p-5 text-[oklch(0.3_0.04_140)]">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[12.5px]">
              <dt className="opacity-70">When</dt>
              <dd>From 18:30</dd>
              <dt className="opacity-70">Where</dt>
              <dd>14 Orchard Lane</dd>
              <dt className="opacity-70">Bring</dt>
              <dd>A jumper</dd>
            </dl>
            <p className="text-[12.5px] leading-[19px] text-pretty opacity-85">Lemon risotto, roast fennel and a tart that may or may not set.</p>
            <div className="mt-auto">
              <Button size="sm" variant={coming ? "secondary" : "primary"} onClick={() => setComing((c) => !c)} className="w-full">
                {coming ? "See you there" : "I'll be there"}
              </Button>
            </div>
          </div>
        }
      />
    </div>
  );
}
