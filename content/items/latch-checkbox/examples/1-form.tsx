"use client";

import { useState } from "react";
import { LatchCheckbox } from "@/components/ui/some-uiux/latch-checkbox/latch-checkbox";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "In a form";

export default function LatchCheckboxFormExample() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <form
        aria-labelledby="latch-form"
        className="grid w-full max-w-sm gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
        onSubmit={(e) => {
          e.preventDefault();
          const picked = new FormData(e.currentTarget).getAll("loan");
          setSent(picked.length ? `Requested: ${picked.join(", ")}` : "Nothing requested");
        }}
      >
        <h3 id="latch-form" className="text-[14px] font-medium">
          Borrow from the tool library
        </h3>
        <LatchCheckbox name="loan" value="tile cutter" label="Tile cutter" defaultChecked />
        <LatchCheckbox name="loan" value="pressure washer" label="Pressure washer" />
        <LatchCheckbox name="loan" value="ladder" label="Six-metre ladder" description="Out until Thursday." disabled />
        <LatchCheckbox name="loan" value="sander" label="Belt sander" />
        <div className="flex items-center gap-3 pt-1">
          <Button type="submit" size="sm">
            Request
          </Button>
          <p aria-live="polite" className="text-[12.5px] text-muted-foreground">
            {sent}
          </p>
        </div>
      </form>
    </div>
  );
}
