"use client";
/* eslint-disable @next/next/no-img-element -- demo portraits are data URLs */

import { useRef, useState } from "react";
import { AvatarUpload, type AvatarUploadHandle } from "@/components/ui/some-uiux/avatar-upload/avatar-upload";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SAMPLES, fakeUpload, sampleFile } from "../demo";

export const title = "Dither progress";

export default function AvatarUploadDitherExample() {
  const upload = useRef<AvatarUploadHandle>(null);
  const [speed, setSpeed] = useState("slow");
  const [style, setStyle] = useState<"dither" | "ring">("dither");

  return (
    <>
      <div className="mx-auto w-full max-w-[440px] px-4 py-10">
        <div className="rounded-[14px] border border-border bg-card p-5 sm:p-6">
          <h3 className="text-[15px] font-semibold text-foreground">Studio badge</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Printed on your door pass. Pick a portrait below or your own photo; nothing leaves the browser.</p>
          <div className="mt-5">
            <AvatarUpload
              ref={upload}
              name="Ines Moreau"
              label="Badge photo"
              size={120}
              progressStyle={style}
              onUpload={(_image, ctx) => fakeUpload(ctx, { ms: speed === "slow" ? 6000 : 2200 })}
            />
          </div>
          <div className="mt-6 border-t border-border pt-5">
            <p className="text-[12.5px] text-muted-foreground">Demo portraits</p>
            <div className="mt-2 flex gap-2">
              {SAMPLES.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  aria-label={`Use the ${s.name} sample photo`}
                  onClick={async () => upload.current?.selectFile(await sampleFile(s))}
                  className={cn("size-9 overflow-hidden rounded-full shadow-[0_0_0_1px_var(--border)] transition-transform hover:scale-105 motion-reduce:transition-none", focusRing)}
                >
                  <img src={s.url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Progress">
            <SegmentedControl
              aria-label="Progress"
              size="sm"
              value={style}
              onValueChange={(v) => setStyle(v as "dither" | "ring")}
              options={[
                { value: "dither", label: "Dither" },
                { value: "ring", label: "Ring" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Upload">
            <SegmentedControl
              aria-label="Upload"
              size="sm"
              value={speed}
              onValueChange={setSpeed}
              options={[
                { value: "slow", label: "Slow" },
                { value: "normal", label: "Normal" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
