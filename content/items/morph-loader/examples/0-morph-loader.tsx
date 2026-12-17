"use client";

import { useEffect, useRef, useState } from "react";
import { MorphLoader, type MorphLoaderShape, type MorphLoaderStatus } from "@/components/ui/some-uiux/morph-loader/morph-loader";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";

export const title = "Morph Loader";
export const flush = true;

type Stage = "idle" | "connect" | "upload" | "sent" | "failed";

const STEP: Record<Stage, { shape: MorphLoaderShape; status: MorphLoaderStatus; button: string; line: string }> = {
  idle: { shape: "orbit", status: "loading", button: "Send to readers", line: "9 edited chapters, 2 new maps" },
  connect: { shape: "orbit", status: "loading", button: "Connecting", line: "Opening a connection to the press" },
  upload: { shape: "bars", status: "loading", button: "Uploading", line: "Uploading 11 files" },
  sent: { shape: "bars", status: "done", button: "Sent", line: "Readers get the new edition tonight" },
  failed: { shape: "bars", status: "error", button: "Try again", line: "The upload stopped at file 7 of 11" },
};

export default function MorphLoaderExample() {
  const [stage, setStage] = useState<Stage>("idle");
  const [drop, setDrop] = useState(false);
  const [said, setSaid] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  const busy = stage === "connect" || stage === "upload";

  const send = () => {
    if (busy) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSaid("Sending to readers");
    setStage("connect");
    later(900, () => setStage("upload"));
    later(2600, () => {
      setStage(drop ? "failed" : "sent");
      setSaid(drop ? "Upload stopped at file 7 of 11. Try again." : "Sent. Readers get the new edition tonight.");
    });
    if (!drop) later(5200, () => setStage("idle"));
  };

  const step = STEP[stage];
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <div className="w-full max-w-[340px] rounded-[14px] border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <p className="text-[13px] font-medium text-foreground">Tidepool Field Guide, 3rd edition</p>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">{step.line}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <Checkbox size="sm" checked={drop} onChange={(e) => setDrop(e.currentTarget.checked)} label="Drop the connection" />
          <Button
            variant={stage === "failed" ? "secondary" : "primary"}
            size="sm"
            aria-disabled={busy || undefined}
            onClick={send}
            className={busy ? "min-w-34 cursor-progress" : "min-w-34"}
            icon={stage === "idle" ? undefined : <MorphLoader shape={step.shape} status={step.status} size={16} weight={2.4} announce={false} colored={false} />}
          >
            {step.button}
          </Button>
        </div>
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
