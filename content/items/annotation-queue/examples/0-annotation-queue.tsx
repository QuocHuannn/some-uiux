"use client";

import { useEffect, useRef, useState } from "react";
import { AnnotationQueue } from "@/components/ui/some-uiux/annotation-queue/annotation-queue";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";
import { CRITERIA, DATASETS, ITEMS, SESSION } from "../demo";

export const title = "Annotation Queue";

export default function AnnotationQueueExample() {
  const [run, setRun] = useState(0);
  const [session, setSession] = useState(true);
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  const onPush = async () => {
    await new Promise((r) => setTimeout(r, 700));
    if (failRef.current) {
      setFail(false);
      throw new Error("The dataset store did not answer. Your labels are kept; try again.");
    }
  };

  return (
    <>
      <AnnotationQueue key={`${run}-${session}`} items={ITEMS} criteria={CRITERIA} defaultAnnotations={session ? SESSION : {}} datasets={DATASETS} onPush={onPush} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={session} onPressedChange={setSession}>
              Session under way
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
              Fail the next push
            </Toggle>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
