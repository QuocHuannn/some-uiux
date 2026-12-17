"use client";

import { useState } from "react";
import { ImageStudio, simulateImageStudio, type ImageStudioContext, type ImageStudioRequest } from "@/components/ui/some-uiux/image-studio/image-studio";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Image Studio";
export const flush = true;

/** The third variation stops at about 40% with an error the first time; Try again makes it. */
async function failingThird(request: ImageStudioRequest, context: ImageStudioContext) {
  if (request.index !== 2 || request.attempt > 1) return simulateImageStudio(request, context);
  const inner = new AbortController();
  context.signal.addEventListener("abort", () => inner.abort(context.signal.reason), { once: true });
  const { promise, reject } = Promise.withResolvers<never>();
  simulateImageStudio(request, {
    signal: inner.signal,
    onProgress: (p, preview) => {
      context.onProgress(p, preview);
      if (p >= 0.4 && !inner.signal.aborted) {
        inner.abort();
        reject(new Error("The sampler ran out of time on this one."));
      }
    },
  }).catch(() => {});
  context.signal.addEventListener("abort", () => reject(context.signal.reason), { once: true });
  return promise;
}

export default function ImageStudioExample() {
  const [fail, setFail] = useState(false);
  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <ImageStudio onGenerate={fail ? failingThird : undefined} autoGenerate />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next batch">
            <Switch checked={fail} onCheckedChange={setFail} label="The third image fails" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
