"use client";

import { useState } from "react";
import { PixelWave } from "@/components/ui/some-uiux/pixel-wave/pixel-wave";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Pixel Wave";
export const flush = true;

export default function PixelWaveExample() {
  const [paid, setPaid] = useState(false);
  return (
    <div className="flex min-h-[22rem] items-center justify-center px-4 py-10">
      <PixelWave view={paid ? "paid" : "pay"} className="w-full max-w-[320px] rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
        {paid ? (
          <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                <path d="M3.5 8.5l3 3 6-7" />
              </svg>
            </span>
            <p className="text-[15px] font-semibold">Paid $48.00</p>
            <p className="text-[13px] text-muted-foreground">Receipt sent to ana@northwind.example</p>
            <Button variant="secondary" size="sm" onClick={() => setPaid(false)}>
              Start over
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 px-6 py-8">
            <div>
              <p className="text-[13px] text-muted-foreground">Team plan, monthly</p>
              <p className="text-[24px] font-semibold tracking-[-0.02em] tabular-nums">$48.00</p>
            </div>
            <p className="text-[13px] text-muted-foreground">Card ending 4242</p>
            <Button onClick={() => setPaid(true)}>Pay $48.00</Button>
          </div>
        )}
      </PixelWave>
    </div>
  );
}
