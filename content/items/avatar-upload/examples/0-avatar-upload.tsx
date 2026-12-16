"use client";

/* eslint-disable @next/next/no-img-element -- demo thumbnails */
import { useRef, useState } from "react";
import { AvatarUpload, type AvatarUploadHandle } from "@/components/ui/some-uiux/avatar-upload/avatar-upload";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { SAMPLES, bigFile, docFile, fakeUpload, sampleFile } from "../demo";

export const title = "Avatar Upload";

export default function AvatarUploadExample() {
  const upload = useRef<AvatarUploadHandle>(null);
  const failNext = useRef(false);
  const [failArmed, setFailArmed] = useState(false);
  const [speed, setSpeed] = useState("normal");
  const [progress, setProgress] = useState("reported");
  const [state, setState] = useState("default");
  const disabled = state === "disabled";

  return (
    <>
      <div className="mx-auto w-full max-w-[520px] px-4 py-10">
        <div className="rounded-[14px] border border-border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-6">
          <h3 className="text-[15px] font-semibold text-foreground">Account</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Your picture appears beside everything you post. In this demo nothing leaves the browser.</p>
          <div className="mt-5">
            <AvatarUpload
              ref={upload}
              name="Lena Okafor"
              src={SAMPLES[0]!.url}
              disabled={disabled}
              onRemove={() => {}}
              onUpload={(_image, ctx) => {
                const fail = failNext.current;
                failNext.current = false;
                setFailArmed(false);
                return fakeUpload(ctx, {
                  ms: speed === "slow" ? 5200 : 1800,
                  report: progress === "reported",
                  failAt: fail ? { at: 0.55, message: "The server stopped answering at 55%. Your current photo is unchanged." } : undefined,
                });
              }}
            />
          </div>
          <div className="mt-6 grid gap-5 border-t border-border pt-5 sm:grid-cols-[auto_minmax(0,1fr)]">
            <div>
              <p className="text-[12.5px] text-muted-foreground">Demo portraits</p>
              <div className="mt-2 flex gap-2">
                {SAMPLES.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    disabled={disabled}
                    aria-label={`Use the ${s.name} sample photo`}
                    onClick={async () => upload.current?.selectFile(await sampleFile(s))}
                    className={cn("size-9 overflow-hidden rounded-full shadow-[0_0_0_1px_var(--border)] transition-transform not-disabled:hover:scale-105 disabled:opacity-50 motion-reduce:transition-none", focusRing)}
                  >
                    <img src={s.url} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-[12.5px] text-muted-foreground">Error cases</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" disabled={disabled} onClick={() => upload.current?.selectFile(bigFile())}>
                  Oversized file
                </Button>
                <Button variant="secondary" size="sm" disabled={disabled} onClick={() => upload.current?.selectFile(docFile())}>
                  Not an image
                </Button>
                <Switch
                  label="Drop the connection mid-upload"
                  checked={failArmed}
                  disabled={disabled}
                  onCheckedChange={(v) => {
                    failNext.current = v;
                    setFailArmed(v);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Upload">
            <SegmentedControl
              aria-label="Upload speed"
              size="sm"
              value={speed}
              onValueChange={setSpeed}
              options={[
                { value: "normal", label: "Normal" },
                { value: "slow", label: "Slow" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Progress">
            <SegmentedControl
              aria-label="Progress"
              size="sm"
              value={progress}
              onValueChange={setProgress}
              options={[
                { value: "reported", label: "Reported" },
                { value: "unknown", label: "Unknown" },
              ]}
            />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={setState}
              options={[
                { value: "default", label: "Default" },
                { value: "disabled", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
