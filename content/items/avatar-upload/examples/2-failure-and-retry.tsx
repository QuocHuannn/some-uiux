"use client";

/* eslint-disable @next/next/no-img-element -- demo thumbnails */
import { useRef, useState } from "react";
import { AvatarUpload, type AvatarUploadHandle } from "@/components/ui/some-uiux/avatar-upload/avatar-upload";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SAMPLES, fakeUpload, sampleFile } from "../demo";

export const title = "Upload failure and retry";

const NAMES = { long: "Maximiliana Oyelaran-Castellanos", short: "Ida Berg" };

export default function AvatarUploadFailureExample() {
  const attempts = useRef(0);
  const upload = useRef<AvatarUploadHandle>(null);
  const [mode, setMode] = useState("first");
  const [name, setName] = useState<keyof typeof NAMES>("long");
  const [log, setLog] = useState<string[]>([]);

  return (
    <>
      <div className="mx-auto w-full max-w-[460px] px-4 py-10">
        <AvatarUpload
          ref={upload}
          name={NAMES[name]}
          label={name === "long" ? "Photo shown on the shared workspace directory and on every review you sign" : "Photo"}
          onError={(e) => setLog((l) => [`${e.code}: ${e.message}`, ...l].slice(0, 3))}
          onUpload={(_image, ctx) => {
            attempts.current++;
            const fail = mode === "every" || attempts.current % 2 === 1;
            return fakeUpload(ctx, { ms: 2000, failAt: fail ? { at: 0.6, message: "The connection dropped at 60%. Your current photo is unchanged." } : undefined });
          }}
        />
        <div className="mt-5 flex items-center gap-2">
          <p className="text-[12.5px] text-muted-foreground">Or try a sample</p>
          {SAMPLES.map((s) => (
            <button
              key={s.name}
              type="button"
              aria-label={`Use the ${s.name} sample photo`}
              onClick={async () => upload.current?.selectFile(await sampleFile(s))}
              className={cn("size-7 overflow-hidden rounded-full shadow-[0_0_0_1px_var(--border)]", focusRing)}
            >
              <img src={s.url} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
        <div className="mt-5 rounded-[10px] bg-muted/60 px-3 py-2.5">
          <p className="text-[12px] font-medium text-foreground">onError log</p>
          {log.length ? (
            <ul className="mt-1 grid gap-0.5 font-mono text-[11.5px] leading-[18px] break-words text-muted-foreground">
              {log.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-[12px] text-muted-foreground">Pick a photo and save it. {mode === "first" ? "The first try fails, the retry goes through." : "Every try fails."}</p>
          )}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Failure">
            <SegmentedControl
              aria-label="Failure"
              size="sm"
              value={mode}
              onValueChange={(v) => {
                attempts.current = 0;
                setMode(v);
              }}
              options={[
                { value: "first", label: "First try" },
                { value: "every", label: "Every try" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Text">
            <SegmentedControl
              aria-label="Text"
              size="sm"
              value={name}
              onValueChange={(v) => setName(v as keyof typeof NAMES)}
              options={[
                { value: "long", label: "Long" },
                { value: "short", label: "Short" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
