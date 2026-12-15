"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { QuantityMorph } from "@/components/ui/some-uiux/quantity-morph/quantity-morph";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Saving, failures and wide counts";

export default function QuantityMorphEdges() {
  const [saved, setSaved] = useState(1);
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [server, setServer] = useState("ok");
  const [labels, setLabels] = useState(9);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The cart saves each change; the control is disabled meanwhile and goes back to the saved quantity on a failure.
  const save = (next: number) => {
    setPending(next);
    setError(null);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setPending(null);
      if (server === "fail") setError(next);
      else setSaved(next);
    }, 700);
  };

  return (
    <>
      <div className="mx-auto grid w-full max-w-[420px] grid-cols-[minmax(0,1fr)] gap-3 px-3 py-8 sm:px-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium" title="Hand-thrown stoneware table lamp with a pleated linen shade in natural oat">
                Hand-thrown stoneware table lamp with a pleated linen shade in natural oat
              </p>
              <p className="text-[12.5px] text-muted-foreground" aria-live="polite">
                {pending !== null ? "Saving…" : error !== null ? "Couldn’t save. Your bag still has the last quantity." : saved === 0 ? "Not in your bag" : "Saved to your bag"}
              </p>
            </div>
            <QuantityMorph name="Stoneware table lamp" max={5} value={pending ?? saved} disabled={pending !== null} onValueChange={save} />
          </div>
          {error !== null && (
            <div className="mt-3 flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => save(error)}>
                Retry
              </Button>
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium">Address labels</p>
              <p className="text-[12.5px] text-muted-foreground">Sheets of 30, up to 99 per order</p>
            </div>
            <QuantityMorph name="Address labels" max={99} value={labels} onValueChange={setLabels} addLabel="Add sheets" />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Server">
            <SegmentedControl
              aria-label="Server"
              size="sm"
              value={server}
              onValueChange={setServer}
              options={[
                { value: "ok", label: "Saves" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
