"use client";

import { useState } from "react";
import { NumberTicker } from "@/components/ui/some-uiux/text-animation/number-ticker";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Number Ticker";

const START = { cost: 1.84, tokens: 128_400, success: 0.982 };

export default function NumberTickerExample() {
  const [run, setRun] = useState(START);

  return (
    <>
      <dl className="grid grid-cols-3 gap-6 pt-6 pb-[23px]">
        <div className="flex flex-col gap-[2px]">
          <dt className="text-[13px] text-muted-foreground">Run cost</dt>
          <dd className="text-[30px] leading-tight font-semibold tracking-[-0.02em] text-foreground">
            <NumberTicker value={run.cost} format={{ style: "currency", currency: "USD" }} locale="en-US" />
          </dd>
        </div>
        <div className="flex flex-col gap-[2px]">
          <dt className="text-[13px] text-muted-foreground">Tokens</dt>
          <dd className="text-[30px] leading-tight font-semibold tracking-[-0.02em] text-foreground">
            <NumberTicker value={run.tokens} locale="en-US" />
          </dd>
        </div>
        <div className="flex flex-col gap-[2px]">
          <dt className="text-[13px] text-muted-foreground">Success</dt>
          <dd className="text-[30px] leading-tight font-semibold tracking-[-0.02em] text-foreground">
            <NumberTicker value={run.success} format={{ style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }} locale="en-US" />
          </dd>
        </div>
      </dl>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setRun((r) => ({
                cost: Math.round((r.cost + 0.12 + Math.random() * 0.4) * 100) / 100,
                tokens: r.tokens + 1_000 * Math.round(4 + Math.random() * 12),
                success: Math.min(0.999, Math.max(0.9, r.success + (Math.random() - 0.4) * 0.01)),
              }))
            }
          >
            Add a step
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
