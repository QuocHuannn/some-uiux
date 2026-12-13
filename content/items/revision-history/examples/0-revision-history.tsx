"use client";

import { useRef, useState, useEffect } from "react";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { RevisionHistory } from "@/components/ui/some-uiux/blocks/content/revision-history";
import { NOW, REVISIONS, sleep } from "../demo";

export const title = "Revision History";

export default function RevisionHistoryExample() {
  const [currentId, setCurrentId] = useState("r5");
  const [base, setBase] = useState<string>("previous");
  const [selectedId, setSelectedId] = useState("r6");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  const onRestore = async (id: string) => {
    await sleep(800);
    if (failRef.current) {
      setFail(false);
      throw new Error("The save failed. Check your connection and try again.");
    }
    setCurrentId(id);
  };

  return (
    <>
      <RevisionHistory
        className="h-[34rem]"
        revisions={REVISIONS}
        now={NOW}
        currentId={currentId}
        onRestore={onRestore}
        base={base}
        onBaseChange={setBase}
        selectedId={selectedId}
        onSelectedChange={setSelectedId}
        showAutosaves={show}
        onShowAutosavesChange={setShow}
        loading={loading}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Compare with">
            <SegmentedControl
              aria-label="Compare with"
              size="sm"
              value={base === "current" ? "current" : "previous"}
              onValueChange={setBase}
              options={[
                { value: "previous", label: "Previous" },
                { value: "current", label: "Current" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={show} onPressedChange={setShow}>
              Show autosaves
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={loading} onPressedChange={setLoading}>
              Loading
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
              Fail the next restore
            </Toggle>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setCurrentId("r5");
              setBase("previous");
              setSelectedId("r6");
              setShow(false);
              setLoading(false);
              setFail(false);
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
