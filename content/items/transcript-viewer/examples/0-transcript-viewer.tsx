"use client";

import { TranscriptViewer } from "@/components/ui/some-uiux/transcript-viewer/transcript-viewer";
import { seededPeaks } from "@/components/ui/some-uiux/waveform/waveform";
import { CALL } from "./demo-transcript";

export const title = "Transcript Viewer";
export const flush = true;

const PEAKS = seededPeaks(160, 12);

export default function TranscriptViewerExample() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-10 sm:px-8">
      <TranscriptViewer
        words={CALL}
        peaks={PEAKS}
        header={
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[13.5px] font-medium">Support call · Maya Okafor</h3>
            <span className="flex-none text-[12px] text-muted-foreground">Today, 10:42</span>
          </div>
        }
      />
      <p className="mt-3 text-center text-[12.5px] text-muted-foreground">No audio file here: a silent clock plays the transcript at its own pace.</p>
    </div>
  );
}
