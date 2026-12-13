"use client";

import { useState } from "react";
import { GatewayIllustration } from "@/components/ui/some-uiux/gateway-illustration/gateway-illustration";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Gateway Illustration";
export const flush = true;

const PROVIDERS = [{ name: "Aster" }, { name: "Borealis" }, { name: "Cirrus" }, { name: "Delta" }];

const COPY = {
  endpoint: { title: "One endpoint, every model", body: "Point your app at one URL. Requests are spread across providers, so no single quota holds you back." },
  route: { title: "Fallback when a provider fails", body: "A rate limit or an outage on the primary sends the call to the next provider, without a code change." },
} as const;

export default function GatewayIllustrationExample() {
  const [variant, setVariant] = useState<"endpoint" | "route">("endpoint");
  const [count, setCount] = useState("4");
  const [speed, setSpeed] = useState("1");
  const [failover, setFailover] = useState(false);
  const [paused, setPaused] = useState(false);
  const copy = COPY[variant];

  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <div className="w-full max-w-[400px] overflow-hidden rounded-2xl border border-border bg-card dark:[background:color-mix(in_srgb,var(--card)_78%,#000)]">
          <div className="border-b border-border bg-muted/40 px-4 py-6">
            <GatewayIllustration variant={variant} providers={PROVIDERS.slice(0, Number(count))} failover={failover} speed={Number(speed)} paused={paused} />
          </div>
          <div className="px-5 pt-4 pb-5">
            <h3 className="text-[14.5px] font-semibold text-foreground">{copy.title}</h3>
            <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">{copy.body}</p>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl aria-label="Variant" size="sm" value={variant} onValueChange={(v) => setVariant(v as typeof variant)} options={[{ value: "endpoint", label: "Endpoint" }, { value: "route", label: "Route" }]} />
          </PanelRow>
          {variant === "endpoint" && (
            <PanelRow label="Providers">
              <SegmentedControl aria-label="Providers" size="sm" value={count} onValueChange={setCount} options={["2", "3", "4"].map((n) => ({ value: n, label: n }))} />
            </PanelRow>
          )}
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={setSpeed} options={[{ value: "0.5", label: "0.5×" }, { value: "1", label: "1×" }, { value: "2", label: "2×" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-1.5">
          {variant === "endpoint" && (
            <Button variant="secondary" size="sm" aria-pressed={failover} className={failover ? PRESSED : UNPRESSED} onClick={() => setFailover((f) => !f)}>
              Failover
            </Button>
          )}
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
