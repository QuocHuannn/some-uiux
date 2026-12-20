"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TrashCountdown, type TrashItem } from "@/components/ui/some-uiux/trash-countdown/trash-countdown";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Trash Countdown";
export const flush = true;

const DAY = 86_400_000;
/** A small architecture studio's shared drive. Ages are offsets from when the example opened. */
const START: [string, string, number, string][] = [
  ["rev-c-elevations.pdf", "Projects / Mill House", 28.6, "a"],
  ["site-survey-raw.las", "Projects / Mill House / Survey", 26.9, "b"],
  ["client-notes-march.docx", "Clients / Okafor", 14, "c"],
  ["render-pass-04.exr", "Renders / Dusk", 3, "d"],
  ["fee-proposal-v2.xlsx", "Admin / Proposals", 0.2, "e"],
];
const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];

export default function TrashCountdownExample() {
  // Real dates are set after mount, so nothing reads the clock during render.
  const [items, setItems] = useState<TrashItem[]>(() => START.map(([name, location, , id]) => ({ id, name, location, deletedAt: 0 })));
  useEffect(() => {
    const now = Date.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the demo dates need the clock, which is read only after mount
    setItems(START.map(([name, location, age, id]) => ({ id, name, location, deletedAt: now - age * DAY })));
  }, []);
  const [outcome, setOutcome] = useState("ok");
  const later = (fn: () => void) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    window.setTimeout(() => {
      if (outcome === "fail") return reject(new Error("offline"));
      fn();
      resolve();
    }, 700);
    return promise;
  };
  return (
    <div className="mx-auto grid w-full max-w-[520px] justify-items-center px-4 py-10">
      <TrashCountdown items={items} onRestore={(id) => later(() => setItems((all) => all.filter((i) => i.id !== id)))} onEmpty={(ids) => later(() => setItems((all) => all.filter((i) => !ids.includes(i.id))))} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Server">
            <SegmentedControl aria-label="Server result" size="sm" options={OUTCOMES} value={outcome} onValueChange={setOutcome} />
          </PanelRow>
          <PanelRow label="Trash">
            <Button variant="secondary" size="sm" onClick={() => setItems((all) => [...all, { id: `n${all.length}-${Date.now()}`, name: `sketch-${all.length + 1}.png`, location: "Inbox", deletedAt: Date.now() }])}>
              Delete another file
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
