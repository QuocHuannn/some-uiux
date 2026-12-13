"use client";

import { useEffect, useRef, useState } from "react";
import { UploadQueue, useUploadQueue } from "@/components/ui/some-uiux/upload-queue/upload-queue";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { demoUpload } from "./demo-upload";

export const title = "Docked in an app";
export const flush = true;

const BATCH = [
  { name: "eval-set-support-v4.jsonl", size: 3_400_000 },
  { name: "eval-set-billing-v2.jsonl", size: 2_100_000 },
  { name: "product-docs-export.zip", size: 41_000_000 },
  { name: "pricing-page-screens.png", size: 4_800_000 },
  { name: "raw-chat-logs-november.jsonl", size: 15_500_000 },
  { name: "release-notes-2026.md", size: 220_000 },
  { name: "agent-traces-week-48.parquet", size: 28_000_000 },
  { name: "kickoff-recording.m4a", size: 12_600_000 },
];

export default function UploadQueueFloatingExample() {
  const [concurrency, setConcurrency] = useState(3);
  const [closed, setClosed] = useState(false);
  const queue = useUploadQueue({ upload: demoUpload, concurrency });
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    queue.add(BATCH);
  }, [queue]);

  return (
    <>
      <div className="relative flex min-h-[540px] w-full flex-col bg-muted/30">
        <div className="flex items-center justify-between gap-3 border-b bg-background px-4 py-3">
          <div className="min-w-0">
            <div className="truncate text-[13.5px] font-semibold">Knowledge base</div>
            <div className="truncate text-[12px] text-muted-foreground">Support agent · 214 sources</div>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setClosed(false);
              queue.add(BATCH);
            }}
          >
            Add 8 more
          </Button>
        </div>
        <div className="grid flex-1 place-items-center p-6 text-center text-[12.5px] text-muted-foreground">Keep working while files go up. The tray folds down to its header.</div>
        {!closed && (
          <div className="absolute inset-x-3 bottom-3 sm:left-auto sm:w-[360px]">
            <UploadQueue
              queue={queue}
              maxListHeight={232}
              onClose={() => {
                queue.clear();
                setClosed(true);
              }}
            />
          </div>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="At once">
            <SegmentedControl
              aria-label="Files sent at once"
              size="sm"
              value={String(concurrency)}
              onValueChange={(v) => setConcurrency(Number(v))}
              options={[
                { value: "1", label: "1" },
                { value: "3", label: "3" },
                { value: "5", label: "5" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
