"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SlotText } from "@/components/ui/some-uiux/slot-text/slot-text";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Strings and edge cases";

const WORDS = {
  status: ["Queued", "Running", "Passed", "Shipped"],
  emoji: ["Ready 🟢", "Busy 🟡", "Down 🔴", "Team 👩🏽‍💻"],
  rtl: ["מוכן", "בתהליך", "تم", "قيد التشغيل"],
};
type WordSet = keyof typeof WORDS;

export default function SlotTextStrings() {
  const [count, setCount] = useState(999);
  const [set, setSet] = useState<WordSet>("status");
  const [index, setIndex] = useState(0);
  const words = WORDS[set];

  return (
    <>
      <div className="mx-auto grid w-full max-w-[440px] gap-8 px-5 py-10">
        <section className="grid gap-3">
          <h3 className="text-[12.5px] text-muted-foreground">Count: grows on the left, retargets mid spin</h3>
          <SlotText value={count} className="text-[36px] font-medium tracking-tight" />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCount((c) => c + 1)}>
              +1
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setCount((c) => c + 137)}>
              +137
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setCount((c) => Math.max(0, c - 999))}>
              −999
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setCount((c) => Math.min(c * 1000, 999_999_999))}>
              ×1,000
            </Button>
          </div>
        </section>
        <section className="grid gap-3">
          <h3 className="text-[12.5px] text-muted-foreground">Words: letters shuffle in their own case</h3>
          <SlotText value={words[index % words.length]!} announce className="text-[28px] font-medium tracking-tight" />
          <div>
            <Button variant="secondary" size="sm" onClick={() => setIndex((i) => i + 1)}>
              Next
            </Button>
          </div>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Words">
            <SegmentedControl
              aria-label="Words"
              size="sm"
              value={set}
              onValueChange={(v) => {
                setSet(v as WordSet);
                setIndex(0);
              }}
              options={[
                { value: "status", label: "Status" },
                { value: "emoji", label: "Emoji" },
                { value: "rtl", label: "RTL" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
