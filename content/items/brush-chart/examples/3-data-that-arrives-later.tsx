"use client";

import { useEffect, useState } from "react";
import { BrushChart, type BrushChartDatum } from "@/components/ui/some-uiux/brush-chart/brush-chart";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { RELEASE_NOTES, USERS } from "./data";

export const title = "Data that arrives later";

/** The chart mounts empty (a fetch in flight) and gets its data a second later: it opens on the whole series. */
export default function DataThatArrivesLaterExample() {
  const [data, setData] = useState<BrushChartDatum[]>([]);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setData(USERS), 1000);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <>
      <div className="grid gap-2">
        <BrushChart data={data} label="Daily active users" unit="users" annotations={data.length ? RELEASE_NOTES : []} height={200} overviewHeight={44} empty="Loading daily active users…" />
        <p className="m-0 text-[12.5px] text-muted-foreground" aria-live="polite">
          {data.length ? `${data.length} days loaded.` : "Loading…"}
        </p>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setData([]);
              setRun((r) => r + 1);
            }}
          >
            Load again
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
