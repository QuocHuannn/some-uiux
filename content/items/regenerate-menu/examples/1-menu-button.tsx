"use client";

import { useState } from "react";
import { DEFAULT_STYLES, RegenerateMenu } from "@/components/ui/some-uiux/regenerate-menu/regenerate-menu";

export const title = "One menu button";
export const flush = true;

export default function RegenerateMenuButtonExample() {
  const [note, setNote] = useState("The reply was cut off by a network error.");
  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border bg-card px-5 py-3.5">
        <p className="text-[13.5px] text-muted-foreground">{note}</p>
        <RegenerateMenu
          variant="menu"
          label="Retry"
          className="-mr-1.5"
          onRegenerate={(r) =>
            new Promise((done) =>
              setTimeout(() => {
                setNote(r.kind === "style" ? `Retried: ${DEFAULT_STYLES.find((s) => s.id === r.style)?.label ?? r.style}. The new reply is below.` : "Retried. The new reply is below.");
                done(undefined);
              }, 1000),
            )
          }
        />
      </div>
    </div>
  );
}
