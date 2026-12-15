"use client";

import { useState } from "react";
import { StretchRefresh } from "@/components/ui/some-uiux/stretch-refresh/stretch-refresh";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { READINGS, wait, type Reading } from "./demo-data";
import { ReadingRow } from "./reading-row";

export const title = "Edge cases";

export default function StretchRefreshEdgeCases() {
  const [kind, setKind] = useState("empty");
  const [items, setItems] = useState<Reading[]>([]);

  return (
    <>
      <div className="mx-auto flex h-[320px] w-full max-w-[420px] flex-col">
        {kind === "empty" ? (
          <StretchRefresh
            key="empty"
            title="New sensors"
            subtitle="No sensors paired"
            items={items}
            getKey={(r) => r.id}
            renderItem={(r) => <ReadingRow reading={r} />}
            empty="No readings yet. Pull down to look for paired sensors."
            className="flex-1"
            onRefresh={async () => {
              await wait(900);
              setItems(READINGS.slice(0, 2));
              return "2 sensors found";
            }}
          />
        ) : kind === "slow" ? (
          <StretchRefresh key="slow" title="Cold storage archive" subtitle="Synced from the off-site hub, which answers slowly" items={READINGS} getKey={(r) => r.id} renderItem={(r) => <ReadingRow reading={r} />} className="flex-1" onRefresh={() => wait(4000).then(() => undefined)} />
        ) : (
          <StretchRefresh
            key="long"
            title="Readings from every greenhouse, polytunnel and outdoor bed on the north and south plots"
            subtitle="Last checked by the evening shift, before the new irrigation schedule started"
            items={READINGS.map((r) => ({ ...r, zone: `${r.zone}, along the far fence behind the compost bays` }))}
            getKey={(r) => r.id}
            renderItem={(r) => <ReadingRow reading={r} />}
            className="flex-1"
            onRefresh={() => wait(700).then(() => "Everything is current, nothing changed since the last check")}
          />
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Edge case"
              size="sm"
              value={kind}
              onValueChange={(v) => {
                setItems([]);
                setKind(v);
              }}
              options={[
                { value: "empty", label: "Empty list" },
                { value: "slow", label: "Slow refresh" },
                { value: "long", label: "Long text" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
