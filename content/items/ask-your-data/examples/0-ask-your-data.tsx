"use client";

import { useRef, useState } from "react";
import { AskYourData } from "@/components/ui/some-uiux/ask-your-data/ask-your-data";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { BAKERY_SOURCE, BAKERY_SUGGESTIONS, LOAVES_QUESTION, demoRunQuery, demoWriteSql } from "./demo-data";

export const title = "Ask Your Data";

export default function AskYourDataExample() {
  const [failure, setFailure] = useState("none");
  // Read when a step starts, so changing it never alters a run already going.
  const failRef = useRef("none");

  return (
    <>
      <AskYourData
        className="mx-auto"
        source={BAKERY_SOURCE}
        defaultQuestion={LOAVES_QUESTION}
        suggestions={BAKERY_SUGGESTIONS}
        writeSql={(q, ctx) => demoWriteSql(q, ctx, failRef.current === "sql")}
        runQuery={(sql, ctx) => demoRunQuery(sql, ctx, failRef.current === "query")}
        autoRun
        simulated
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next run">
            <SegmentedControl
              aria-label="Next run"
              size="sm"
              value={failure}
              onValueChange={(v) => {
                failRef.current = v;
                setFailure(v);
              }}
              options={[
                { value: "none", label: "Works" },
                { value: "sql", label: "SQL fails" },
                { value: "query", label: "Query fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
