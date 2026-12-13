"use client";

import { useEffect, useRef, useState } from "react";
import { DatasetManager } from "@/components/ui/some-uiux/dataset-manager/dataset-manager";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";
import { DATASETS, TRACES } from "../demo";

export const title = "Dataset Manager";

export default function DatasetManagerExample() {
  const [run, setRun] = useState(0);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  const onImport = async () => {
    await new Promise((r) => setTimeout(r, 600));
    if (failRef.current) {
      setFail(false);
      throw new Error("The dataset store did not answer. Nothing was added; try again.");
    }
  };

  return (
    <>
      <DatasetManager key={run} defaultDatasets={DATASETS} traces={TRACES} onImport={onImport} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
            Fail the next import
          </Toggle>
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
