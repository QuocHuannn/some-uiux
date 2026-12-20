"use client";

import { useRef, useState } from "react";
import { CaptureFlash, type CaptureFlashHandle } from "@/components/ui/some-uiux/capture-flash/capture-flash";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Save a receipt";
export const flush = true;

const LINES: [string, string][] = [
  ["Sourdough, whole loaf", "€6.80"],
  ["Oat flat white × 2", "€7.40"],
  ["Rhubarb galette", "€4.90"],
];

export default function ReceiptExample() {
  const shot = useRef<CaptureFlashHandle>(null);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-8">
      <CaptureFlash ref={shot} trigger={false} thumbScale={0.3} linger={5000} announcement="Receipt captured" onOpen={() => setSaved("Opened the receipt in your files.")} onCapture={() => setSaved(null)} className="w-full max-w-[340px] rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-baseline justify-between">
            <p className="text-sm font-semibold">Linden Street Bakery</p>
            <p className="text-xs text-muted-foreground">Order 2187</p>
          </div>
          <div className="border-t border-dashed border-border" />
          <ul className="flex flex-col gap-1.5 text-[13px]">
            {LINES.map(([item, price]) => (
              <li key={item} className="flex justify-between gap-3">
                <span className="text-muted-foreground">{item}</span>
                <span className="tabular-nums">{price}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-border pt-2 text-sm font-semibold">
            <span>Paid by card</span>
            <span className="tabular-nums">€19.10</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Fri 18 Dec, 08:42 · Counter 2</p>
        </div>
      </CaptureFlash>
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={() => shot.current?.capture()}>
          Save receipt as image
        </Button>
      </div>
      <p className="min-h-4 text-xs text-muted-foreground" aria-live="polite">
        {saved ?? ""}
      </p>
    </div>
  );
}
