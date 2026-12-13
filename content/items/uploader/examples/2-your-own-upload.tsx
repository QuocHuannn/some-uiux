"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Uploader, simulateUpload, type UploadFn } from "@/components/ui/some-uiux/uploader/uploader";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Your own upload";
export const flush = true;

export default function UploaderOwnUpload() {
  const [flaky, setFlaky] = useState(false);
  const [run, setRun] = useState(0);

  // Swap this for your request: report progress, resolve when stored, reject with a message to fail the row.
  const upload: UploadFn = (file, onProgress, signal) =>
    simulateUpload(file, onProgress, signal, flaky && Math.random() < 0.5 ? { fail: "Upload interrupted, try again", failAt: 20 + Math.random() * 60 } : {});

  return (
    <>
      <div className="mx-auto w-full max-w-[520px] px-4 py-10">
        <h3 className="text-[15px] font-semibold text-foreground">Autumn menu photos</h3>
        <p className="mt-1 mb-4 text-[13px] text-muted-foreground">Copperleaf Bistro, job 22. Send the signed quote, the mood photos and the dish list by 9 Dec.</p>
        <Uploader key={run} maxSize={50 * 1024 * 1024} onUpload={upload} hint="Any file up to 50 MB. This demo only pretends to upload: your files stay in the browser." />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Server">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" aria-pressed={flaky} icon={flaky ? <Check className="-ml-0.5" /> : undefined} className={flaky ? PRESSED : UNPRESSED} onClick={() => setFlaky((v) => !v)}>
                Flaky server
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setRun((r) => r + 1)}>
                Start over
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
