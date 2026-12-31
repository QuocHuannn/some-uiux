"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PagePortal, PagePortalBack, PagePortalDoor, PagePortalWindow } from "@/components/ui/some-uiux/page-portal/page-portal";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Slow or failing";
export const flush = true;

type Net = "quick" | "slow" | "fails";
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((done, stop) => {
    const id = setTimeout(done, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(id);
      stop(signal.reason);
    });
  });

export default function SlowOrFailing() {
  const [path, setPath] = useState("/");
  const [net, setNet] = useState<Net>("slow");
  return (
    <>
      <div className="flex justify-center px-4 py-8">
        <PagePortal
          cover="stage"
          slowAfter={900}
          navigate={async (href, signal) => {
            await wait(net === "slow" ? 5000 : 400, signal);
            if (net === "fails" && href !== "/") throw new Error("503");
            setPath(href);
          }}
          className="h-[27rem] w-full max-w-[420px] rounded-3xl border bg-background"
        >
          {path === "/" ? (
            <div className="flex h-full flex-col items-center justify-center p-6">
              <PagePortalDoor href="/archive" label="The archive" className="w-full max-w-[260px] rounded-[28px] p-3 text-center">
                <PagePortalWindow world="hall" className="h-56 rounded-2xl" />
                <h2 className="mt-4 text-[18px] font-semibold">The archive</h2>
                <p className="mt-0.5 mb-2 text-[14px] text-muted-foreground">Every issue since the first</p>
              </PagePortalDoor>
            </div>
          ) : (
            <div className="flex h-full flex-col gap-6 p-7">
              <PagePortalBack href="/" label="The front page" className="self-start">
                Back
              </PagePortalBack>
              <h2 className="text-[40px] leading-none font-semibold tracking-tight">The archive</h2>
              <ol className="grid grid-cols-3 gap-2 text-[15px]">
                {Array.from({ length: 9 }, (_, i) => (
                  <li key={i} className="rounded-xl bg-muted px-3 py-4 font-medium tabular-nums">
                    No. {i + 1}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </PagePortal>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="The next page is">
            <SegmentedControl
              aria-label="The next page is"
              size="sm"
              value={net}
              onValueChange={(v) => setNet(v as Net)}
              options={[
                { value: "quick", label: "Quick" },
                { value: "slow", label: "Slow" },
                { value: "fails", label: "Failing" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
