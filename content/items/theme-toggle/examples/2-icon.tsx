"use client";

import { useState } from "react";
import { SunMoonIcon } from "@/components/ui/some-uiux/theme-toggle";

export const title = "Icon";
export const flush = true;

export default function IconExample() {
  const [dark, setDark] = useState(false);
  return (
    <div className="flex items-center justify-center gap-6 px-4 py-12">
      <button
        type="button"
        onClick={() => setDark((d) => !d)}
        aria-label={dark ? "Show the sun" : "Show the moon"}
        className="grid size-16 cursor-pointer place-items-center rounded-[16px] border bg-card"
      >
        <SunMoonIcon dark={dark} className="size-7" />
      </button>
      <p className="max-w-[220px] text-[13.5px] leading-relaxed text-muted-foreground">The rays turn away, the core grows, and a mask slides in for the crescent. 280ms.</p>
    </div>
  );
}
