"use client";

import { CustomCursor } from "@/components/ui/some-uiux/custom-cursor";

export const title = "Opting out";

export default function OptingOutExample() {
  return (
    <CustomCursor className="rounded-xl">
      <div className="grid gap-3 p-6 sm:grid-cols-2">
        <div className="grid h-[96px] place-items-center rounded-xl border bg-card text-[13.5px] text-muted-foreground">Custom cursor here</div>
        <div data-cursor="native" className="grid h-[96px] place-items-center rounded-xl border border-dashed text-[13.5px] text-muted-foreground">
          System cursor here
        </div>
      </div>
    </CustomCursor>
  );
}
