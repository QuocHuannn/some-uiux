"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { TextMorph } from "@/components/ui/some-uiux/text-morph/text-morph";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Text Morph";

const STATUS = ["Queued", "Running", "Reviewing", "Merged"];
const PRICES = ["$24 a month", "$240 a year"];

export default function TextMorphExample() {
  const [copied, setCopied] = useState(false);
  const [following, setFollowing] = useState(false);
  const [billing, setBilling] = useState<"month" | "year">("month");
  const [status, setStatus] = useState(0);
  const [reserve, setReserve] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = () => {
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex flex-col items-center gap-6 py-10">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="secondary" onClick={copy}>
          <TextMorph text={copied ? "Copied" : "Copy"} values={reserve ? ["Copy", "Copied"] : undefined} align="center" />
        </Button>
        <Button onClick={() => setFollowing((f) => !f)}>
          <TextMorph text={following ? "Following" : "Follow"} values={reserve ? ["Follow", "Following"] : undefined} align="center" />
        </Button>
        <Button variant="secondary" onClick={() => setStatus((s) => (s + 1) % STATUS.length)}>
          Status: <TextMorph text={STATUS[status]} values={reserve ? STATUS : undefined} />
        </Button>
      </div>
      <p className="text-[28px] font-semibold tracking-tight tabular-nums">
        <TextMorph text={billing === "month" ? PRICES[0] : PRICES[1]} values={reserve ? PRICES : undefined} align="center" />
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Billing">
            <SegmentedControl
              aria-label="Billing"
              size="sm"
              value={billing}
              onValueChange={(v) => setBilling(v as typeof billing)}
              options={[
                { value: "month", label: "Monthly" },
                { value: "year", label: "Yearly" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Reserve width">
            <Switch aria-label="Reserve width" checked={reserve} onCheckedChange={setReserve} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
