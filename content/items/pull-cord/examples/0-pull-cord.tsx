"use client";

import { useState } from "react";
import { PullCord } from "@/components/ui/some-uiux/pull-cord/pull-cord";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Pull Cord";

export default function PullCordExample() {
  const [open, setOpen] = useState(true);
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="pc-title" className="grid w-full max-w-md items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-6 sm:p-5">
        <div className="flex justify-center">
          <PullCord label="Lamp in the window: open for questions" checked={open} onCheckedChange={setOpen} className="w-36" />
        </div>
        <div className="grid gap-2">
          <h3 id="pc-title" className="text-[14px] font-medium">
            Lamp in the window
          </h3>
          <p className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium", open ? "bg-amber-500/12 text-amber-800 dark:text-amber-300" : "bg-muted text-muted-foreground")}>
            <span aria-hidden className={cn("size-1.5 rounded-full", open ? "bg-amber-500" : "bg-muted-foreground/60")} />
            {open ? "Open for questions" : "Heads down"}
          </p>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            {open ? "Teammates see you as free and can drop into your call room. Pull the cord when you need a quiet hour." : "Calls wait, and mentions collect in a digest you read when the lamp goes back on."}
          </p>
        </div>
      </section>
    </div>
  );
}
