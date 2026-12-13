"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { OrderCard, type OrderLine } from "@/components/ui/some-uiux/order-card/order-card";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Order Card";

const ITEMS: OrderLine[] = [
  { id: "nb", name: "Dot grid notebook", description: "A5, linen cover", quantity: 3, unitPrice: 14, image: "/demo/workspace/notebook-flatlay.webp", imageAlt: "An open notebook on linen" },
  { id: "mug", name: "Stoneware mug", description: "Oat", quantity: 2, unitPrice: 18, image: "/demo/workspace/kitchen-table.webp", imageAlt: "A kitchen table with a mug" },
  { id: "lamp", name: "Clamp desk lamp", description: "Warm white", unitPrice: 64 },
  { id: "pens", name: "Fineliner set", description: "Six colours", unitPrice: 12 },
  { id: "tray", name: "Cable tray", description: "Under-desk, black", unitPrice: 29 },
];

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function OrderCardExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onSubmit = async () => {
    setLog("onSubmit()");
    if (send === "works") return;
    await wait(send === "slow" ? 1600 : 900);
    if (send === "fails") throw new Error("The card was declined. Nothing was charged.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Reorder the desk supplies for the new starters</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">Same as last time, plus a lamp and a cable tray. Nothing is bought until you place the order.</p>
        <OrderCard
          key={run}
          items={ITEMS}
          discount={{ label: "Team discount, 10%", amount: 18.3 }}
          shipping={{ label: "Shipping", amount: 0 }}
          tax={{ label: "Sales tax", amount: 14.18 }}
          note="Arrives Thursday at the office. Charged to the team card ending 4418."
          orderId="#4821"
          onSubmit={onSubmit}
          onCancel={() => setLog("onCancel()")}
          disabled={closed}
        />
        <p className="min-h-5 font-mono text-[12px] text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send">
            <SegmentedControl
              aria-label="Send"
              size="sm"
              value={send}
              onValueChange={(v) => setSend(v as Send)}
              options={[
                { value: "works", label: "At once" },
                { value: "slow", label: "Slow" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Card">
            <SegmentedControl
              aria-label="Card"
              size="sm"
              value={closed ? "closed" : "open"}
              onValueChange={(v) => setClosed(v === "closed")}
              options={[
                { value: "open", label: "Open" },
                { value: "closed", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRun((r) => r + 1);
              setLog("");
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
