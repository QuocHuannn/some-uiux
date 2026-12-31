"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { VeilReveal } from "@/components/ui/some-uiux/veil-reveal/veil-reveal";

export const title = "A private number";
export const flush = true;

/** Only the part that matters is under the cloth; the page covers it again when the letter is signed. */
export default function PrivateNumber() {
  const [open, setOpen] = useState(false);
  const [signed, setSigned] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[420px] px-3 py-8">
      <div className="rounded-2xl border bg-card p-6">
        <h3 className="text-[18px] font-semibold tracking-[-0.02em]">Your offer from Kestrel</h3>
        <p className="mt-1 text-[13.5px] leading-relaxed text-pretty text-muted-foreground">Product designer, Porto, from 2 March. Look when nobody reads over your shoulder.</p>
        <VeilReveal className="mt-6" label="Yearly salary" open={open} onOpenChange={setOpen} openLabel="Show the number" closeLabel="Cover it" gloss={0.35}>
          <div className="px-5 py-6 text-center">
            <p className="text-[12.5px] text-muted-foreground">Yearly salary</p>
            <p className="mt-0.5 text-[34px] leading-tight font-semibold tracking-[-0.035em] tabular-nums">€58,400</p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">and 28 days off</p>
          </div>
        </VeilReveal>
        <Button
          className="mt-4 w-full"
          variant={signed ? "secondary" : "primary"}
          onClick={() => {
            setSigned(!signed);
            setOpen(false);
          }}
        >
          {signed ? "Take the signature back" : "Sign the letter"}
        </Button>
      </div>
    </div>
  );
}
