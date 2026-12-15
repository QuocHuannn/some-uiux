"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ActionSwap, type ActionSwapState } from "@/components/ui/some-uiux/action-swap/action-swap";

export const title = "Several states";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Download = () => (
  <svg {...S}>
    <path d="M8 2.5v8M4.75 7.5 8 10.75l3.25-3.25M3 13.5h10" />
  </svg>
);
const Check = () => (
  <svg {...S} strokeWidth={1.75}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Remove = () => (
  <svg {...S}>
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8.5h6l.5-8.5" />
  </svg>
);

/** Install, a short confirmation that moves on by itself, then the way back: three states, one button. */
const INSTALL: ActionSwapState[] = [
  { id: "install", label: "Install", icon: <Download />, pendingLabel: "Removing" },
  { id: "installed", label: "Installed", icon: <Check />, tone: "success", holdFor: 1400, pendingLabel: "Installing" },
  { id: "remove", label: "Remove", icon: <Remove />, tone: "secondary" },
];
/** A long label at a narrow width: the button keeps its letters on one line and the row truncates the text beside it. */
const SYNC: ActionSwapState[] = [
  { id: "off", label: "Sync this workspace", tone: "secondary" },
  { id: "on", label: "Syncing every hour", tone: "warning" },
];

export default function SeveralStatesExample() {
  const [install, setInstall] = useState("install");
  const wait = () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    window.setTimeout(resolve, 1200);
    return promise;
  };
  return (
    <div className="mx-auto grid w-full max-w-md gap-4 p-4 sm:p-6">
      <div className="flex min-w-0 items-center gap-3 rounded-[14px] bg-card p-3 shadow-[0_0_0_1px_var(--border)]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium">Trace viewer extension</p>
          <p className="truncate text-[12.5px] text-muted-foreground">Adds span timelines to every run</p>
        </div>
        <ActionSwap states={INSTALL} value={install} onValueChange={setInstall} onAction={(next) => (next.id === "remove" ? undefined : wait())} />
      </div>
      <div className="flex min-w-0 items-center gap-3 rounded-[14px] bg-card p-3 shadow-[0_0_0_1px_var(--border)]">
        <p className="min-w-0 flex-1 truncate text-[13.5px] font-medium">Customer notes</p>
        <ActionSwap states={SYNC} size="sm" />
      </div>
      {/* Only offered once there is something to reset. */}
      {install !== "install" && (
        <Button variant="secondary" size="sm" className="justify-self-start" onClick={() => setInstall("install")}>
          Reset the extension
        </Button>
      )}
    </div>
  );
}
