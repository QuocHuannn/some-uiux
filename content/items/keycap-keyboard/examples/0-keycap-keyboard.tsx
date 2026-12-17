"use client";

import { useState } from "react";
import { KeycapKeyboard } from "@/components/ui/some-uiux/keycap-keyboard/keycap-keyboard";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Keycap Keyboard";
export const flush = true;

type Layout = "auto" | "full" | "letters";

export default function KeycapKeyboardExample() {
  const [layout, setLayout] = useState<Layout>("auto");
  const [capture, setCapture] = useState<"board" | "page">("board");
  return (
    <>
      <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:py-14">
        <KeycapKeyboard layout={layout} capture={capture} placeholder="Click a cap, or focus here and type" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as Layout)}
              options={[
                { value: "auto", label: "Fit the width" },
                { value: "full", label: "Full" },
                { value: "letters", label: "Letters" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Hears keys">
            <SegmentedControl
              aria-label="Hears keys"
              size="sm"
              value={capture}
              onValueChange={(v) => setCapture(v as "board" | "page")}
              options={[
                { value: "board", label: "When focused" },
                { value: "page", label: "Anywhere on the page" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
