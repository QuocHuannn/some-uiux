"use client";

import { useState } from "react";
import { ShortcutKeys, useShortcuts } from "@/components/ui/some-uiux/keyboard-shortcuts/keyboard-shortcuts";
import { ShortcutRecorder } from "@/components/ui/some-uiux/shortcut-recorder/shortcut-recorder";

export const title = "Bound to an action";

export default function BoundExample() {
  const [keys, setKeys] = useState<string | null>("mod+alt+p");
  const [count, setCount] = useState(0);
  useShortcuts(keys ? [{ keys, handler: () => setCount((n) => n + 1), description: "Pin the current answer" }] : []);

  return (
    <div className="mx-auto grid w-full max-w-sm gap-4 p-5">
      <ShortcutRecorder label="Pin the current answer" value={keys} onValueChange={setKeys} defaultValue="mod+alt+p" description={
          <>
            Recorded shortcuts work with <code className="font-mono text-[11.5px]">useShortcuts</code> as they are.
          </>
        }
      />
      <div className="flex min-h-11 items-center justify-between gap-3 rounded-[10px] bg-muted/60 px-3 py-2 text-[13px] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]">
        <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-muted-foreground">
          {keys ? (
            <>
              Press <ShortcutKeys keys={keys} size="sm" /> anywhere on the page
            </>
          ) : (
            "No shortcut set"
          )}
        </span>
        <span role="status" className="flex-none font-medium tabular-nums">
          {count} {count === 1 ? "pin" : "pins"}
        </span>
      </div>
    </div>
  );
}
