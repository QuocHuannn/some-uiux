"use client";

import { useState } from "react";
import { WalletStack, type WalletStackCard } from "@/components/ui/some-uiux/wallet-stack/wallet-stack";
import { sampleWalletCards } from "@/components/ui/some-uiux/wallet-stack/wallet-stack-data";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Wallet Stack";
export const flush = true;

export default function WalletStackExample() {
  const [count, setCount] = useState<"3" | "2" | "1">("3");
  const [opened, setOpened] = useState<WalletStackCard | null>(null);
  const cards = sampleWalletCards.slice(0, Number(count));
  return (
    <>
      <div className="px-4 py-10 sm:py-12">
        <WalletStack cards={cards} label="Amara's wallet" currency="EUR" locale="en-IE" onOpenChange={setOpened} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Cards">
            <SegmentedControl
              aria-label="Cards"
              size="sm"
              value={count}
              onValueChange={(v) => setCount(v as "3" | "2" | "1")}
              options={[
                { value: "3", label: "Three" },
                { value: "2", label: "Two" },
                { value: "1", label: "One" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Open">
            <span className="text-[13px] text-muted-foreground">{opened ? `${opened.issuer}, ${opened.product}` : "None"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
