"use client";

import { useState } from "react";
import { GiftUnwrap } from "@/components/ui/some-uiux/gift-unwrap/gift-unwrap";
import { Switch } from "@/components/ui/some-uiux/switch";

export const title = "Not before the day";
export const flush = true;

/** The page decides whether it opens: too early, and the bow pulls itself tight again. */
export default function NotBeforeTheDay() {
  const [today, setToday] = useState(false);
  const [open, setOpen] = useState(false);
  const [early, setEarly] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[460px] px-4 pt-6 pb-6">
      <GiftUnwrap
        label="Linh's birthday present"
        tag="Linh, 12 May"
        paper="color-mix(in oklab, var(--chart-4) 13%, white)"
        ribbon="color-mix(in oklab, var(--chart-5) 88%, black)"
        pattern="sprigs"
        patternColor="color-mix(in oklab, var(--chart-3) 52%, white)"
        open={open}
        onOpenChange={(next) => {
          if (next && !today) return setEarly(true);
          setEarly(false);
          setOpen(next);
        }}
      >
        <figure className="w-[300px] max-w-full rounded-[6px] bg-white p-3 pb-0 text-neutral-900 shadow-[0_0_0_1px_rgb(0_0_0/.08),0_20px_44px_-18px_rgb(0_0_0/.45)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/demo/paintings/cat.webp" alt="Crayon drawing of a cat" className="aspect-[4/3] w-full rounded-[3px] bg-neutral-100 object-cover" />
          <figcaption className="px-1 py-3.5 text-[14px] leading-snug text-pretty">
            <span className="font-semibold">She moves in on Saturday.</span> Her name is up to you.
          </figcaption>
        </figure>
      </GiftUnwrap>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p role="status" className="text-[13px] text-muted-foreground">
          {early && !today ? "Not yet. It is for the 12th of May." : today ? "Happy birthday, Linh." : "It is the 3rd of May."}
        </p>
        <Switch label="It is the day" checked={today} onCheckedChange={setToday} />
      </div>
    </div>
  );
}
