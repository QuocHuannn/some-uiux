"use client";

import { useRef, useState } from "react";
import { StretchRefresh } from "@/components/ui/some-uiux/stretch-refresh/stretch-refresh";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { INCOMING, READINGS, wait } from "./demo-data";
import { ReadingRow } from "./reading-row";

export const title = "Stretch Refresh";

export default function StretchRefreshExample() {
  const [items, setItems] = useState(READINGS);
  const [checked, setChecked] = useState("Checked 6 min ago");
  const [next, setNext] = useState("data");
  const batch = useRef(0);
  const [round, setRound] = useState(0);

  const refresh = async () => {
    await wait(1100);
    if (next === "fail") throw new Error("Hub offline");
    const fresh = next === "data" ? INCOMING[batch.current] : undefined;
    setChecked("Checked just now");
    if (!fresh) return;
    batch.current += 1;
    setItems((prev) => [...fresh, ...prev]);
    return fresh.length === 1 ? "1 new reading" : `${fresh.length} new readings`;
  };

  return (
    <>
      <div className="mx-auto flex h-[440px] w-full max-w-[420px] flex-col">
        <StretchRefresh key={round} title="Greenhouse sensors" subtitle={checked} items={items} getKey={(r) => r.id} renderItem={(r) => <ReadingRow reading={r} />} onRefresh={refresh} className="flex-1" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next refresh">
            <SegmentedControl
              aria-label="Next refresh"
              size="sm"
              value={next}
              onValueChange={setNext}
              options={[
                { value: "data", label: "New readings" },
                { value: "none", label: "Nothing new" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Feed">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                batch.current = 0;
                setItems(READINGS);
                setChecked("Checked 6 min ago");
                setRound((n) => n + 1);
              }}
            >
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
