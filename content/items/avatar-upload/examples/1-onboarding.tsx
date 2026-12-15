"use client";

import { useState } from "react";
import { AvatarUpload } from "@/components/ui/some-uiux/avatar-upload/avatar-upload";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { fakeUpload } from "../demo";

export const title = "Onboarding step";

const SIZES: Record<string, number> = { small: 64, default: 88, large: 120 };

export default function AvatarUploadOnboardingExample() {
  const [size, setSize] = useState("large");
  const [done, setDone] = useState(false);

  return (
    <>
      <div className="mx-auto w-full max-w-[440px] px-4 py-10">
        <div className="rounded-[14px] border border-border bg-card p-5 sm:p-6">
          <p className="text-[12px] font-medium text-muted-foreground tabular-nums">Step 2 of 3</p>
          <h3 className="mt-1 text-[16px] font-semibold tracking-tight text-foreground">Put a face to your name</h3>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">Teammates see it on comments, reviews and shared runs. You can change it later in settings.</p>
          <div className="mt-5">
            <AvatarUpload
              name="Tomás Ferreira"
              label="Your photo"
              size={SIZES[size]}
              maxSize={2 * 1024 * 1024}
              onUpload={async (_image, ctx) => {
                await fakeUpload(ctx, { ms: 1400 });
                setDone(true);
              }}
              onRemove={() => setDone(false)}
            />
          </div>
          <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm">
              Skip for now
            </Button>
            <Button size="sm" disabled={!done}>
              Continue
            </Button>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={setSize}
              options={[
                { value: "small", label: "64" },
                { value: "default", label: "88" },
                { value: "large", label: "120" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
