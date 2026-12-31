"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ScoopCard } from "@/components/ui/some-uiux/scoop-card/scoop-card";
import { cn } from "@/lib/some-uiux/utils";

export const title = "The object leaves";

/** A struck coin: two rims, a milled edge and a sprig. Its colours are its own, the same in light and dark. */
function Coin() {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true">
      <defs>
        <linearGradient id="su-coin-face" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset="0.5" stopColor="#f1bf4e" />
          <stop offset="1" stopColor="#c98a1e" />
        </linearGradient>
        <linearGradient id="su-coin-rim" x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset="1" stopColor="#b87716" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="48" fill="url(#su-coin-rim)" />
      <circle cx="48" cy="48" r="44.5" fill="none" stroke="#8f5a0c" strokeOpacity="0.45" strokeWidth="5" strokeDasharray="1.4 2.1" />
      <circle cx="48" cy="48" r="39" fill="url(#su-coin-face)" />
      <circle cx="48" cy="48" r="35" fill="none" stroke="#a86a12" strokeOpacity="0.5" />
      <g fill="#a3650f" fillOpacity="0.85">
        <path d="M47 72c-1-14 0-27 3-41l2 .5c-3 13-4 26-3 40.5z" />
        {[
          [50, 34, -34],
          [48.5, 45, -28],
          [47.5, 56, -24],
        ].map(([x, y, a]) => (
          <g key={y}>
            <path transform={`translate(${x} ${y}) rotate(${a})`} d="M0 0c4-7 11-8 17-5-3 6-10 9-17 5z" />
            <path transform={`translate(${x} ${y + 3}) scale(-1 1) rotate(${a})`} d="M0 0c4-7 11-8 17-5-3 6-10 9-17 5z" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export default function TheObjectLeavesExample() {
  const [taken, setTaken] = useState(false);
  return (
    <div className="grid place-items-center px-2 pt-12 pb-10 sm:pt-16">
      <ScoopCard size={84} gap={8} fillet={16} radius={22} liftOn="none" lifted={false} object={taken ? null : <Coin />} className="w-full max-w-sm px-6 pt-[calc(var(--su-scoop-depth)+16px)] pb-6 text-center">
        {/* The words take up some of the room the coin leaves. */}
        <div className={cn("transition-transform duration-500 ease-out motion-reduce:transition-none", taken && "-translate-y-4")}>
          <h3 className="text-[17px] font-semibold tracking-tight">{taken ? "Ten visits, one coin" : "Your tenth visit"}</h3>
          <p className="mx-auto mt-1.5 max-w-[30ch] text-[14px] leading-relaxed text-muted-foreground">{taken ? "It is in your wallet. Show it at the counter for a free loaf." : "This one is on the bakery. Take the coin and swap it for any loaf."}</p>
        </div>
        <Button className="mt-5" size="lg" variant={taken ? "secondary" : "primary"} onClick={() => setTaken((t) => !t)}>
          {taken ? "Put it back" : "Take the coin"}
        </Button>
        <p role="status" className="sr-only">
          {taken ? "Coin added to your wallet" : ""}
        </p>
      </ScoopCard>
    </div>
  );
}
