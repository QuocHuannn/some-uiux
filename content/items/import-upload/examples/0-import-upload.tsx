"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, UNPRESSED } from "@/components/docs/example-kit";
import { sampleFile } from "@/components/ui/some-uiux/blocks/crm/import-core/index";
import { ImportUpload } from "@/components/ui/some-uiux/blocks/crm/import-upload/import-upload";

export const title = "Import Upload";

export default function ImportUploadExample() {
  const [files] = useState(() => ({ tradeShow: sampleFile("tradeShow"), vietnamese: sampleFile("vietnameseOldFont") }));
  const [source, setSource] = useState<File | undefined>(files.tradeShow);
  // Read again mounts the block anew, so the same file is read from scratch.
  const [round, setRound] = useState(0);

  const sample = (
    <>
      No file at hand? Try{" "}
      <Button variant="quiet" size="sm" className="font-medium text-foreground" onClick={() => setSource(files.tradeShow)}>
        trade-show leads
      </Button>{" "}
      or{" "}
      <Button variant="quiet" size="sm" className="font-medium text-foreground" onClick={() => setSource(files.vietnamese)}>
        a Vietnamese customer list
      </Button>
    </>
  );

  return (
    <>
      <ImportUpload className="my-2" key={round} source={source} locale="vi" sample={sample} onClear={() => setSource(undefined)} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="secondary" size="sm" className={UNPRESSED} onClick={() => setSource(files.vietnamese)}>
            Vietnamese file
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setSource(undefined)}>
              Empty
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setRound((r) => r + 1)}>
              Read again
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
