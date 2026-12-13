"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { UpgradeCard } from "@/components/ui/some-uiux/upgrade-gate/upgrade-gate";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Inline upsell";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function InlineUpsellExample() {
  const [shown, setShown] = useState(true);
  const [result, setResult] = useState<"ok" | "error">("ok");
  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-1 py-6 sm:px-0">
        {shown ? (
          <UpgradeCard
            eyebrow="Lower your token price"
            title="Save about $131 a month on Team"
            description="You used 41.2M tokens in the last 30 days, 40.7M past Starter's 500K. On Team your 3 seats pool 15M tokens and the rest costs $1.60 per 1M instead of $6.00: $162 last month instead of $293."
            plan={{
              name: "Team",
              description: "Pooled tokens, shared agents and spend limits.",
              price: "$40",
              per: "a seat / month",
              features: ["5M tokens per seat each month, pooled", "$1.60 per 1M tokens after that, not $6.00", "Spend limits per project", "90-day run history"],
            }}
            compareHref="#"
            onUpgrade={async () => {
              await wait(900);
              if (result === "error") return { ok: false, error: "Couldn't open checkout. Try again in a moment." };
              setShown(false);
              return { ok: true };
            }}
            onDismiss={() => setShown(false)}
          />
        ) : (
          <p role="status" className="rounded-2xl border border-dashed px-5 py-8 text-center text-[13px] text-muted-foreground">
            The upsell is hidden. It stays hidden for this person until savings change a lot.
          </p>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Upgrade">
            <SegmentedControl
              size="sm"
              aria-label="Upsell result"
              value={result}
              onValueChange={(v) => setResult(v as "ok" | "error")}
              options={[
                { value: "ok", label: "Opens checkout" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Card">
            <Button size="sm" variant="secondary" disabled={shown} onClick={() => setShown(true)}>
              Show again
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
