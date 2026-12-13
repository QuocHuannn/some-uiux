"use client";

import { GenUiFrame } from "@/components/ui/some-uiux/gen-ui-frame/gen-ui-frame";

export const title = "Unknown types and bad props";
export const flush = true;

const SPEC = {
  type: "stack",
  children: [
    { type: "text", text: "A spec can be wrong in ways the frame survives.", tone: "heading" },
    { type: "map", center: "52.52,13.40", children: [{ type: "stat", label: "Pins", value: 12 }] },
    { type: "stat", label: "Latency", value: "84 ms", trend: "sideways", onClick: "alert(1)" },
    { type: "text", text: "<img src=x onerror=alert(1)>" },
    { type: "button", label: "Go", action: "go", style: "position:fixed" },
  ],
};

export default function Example() {
  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[860px]">
        <GenUiFrame title="Unknown types and bad props" spec={SPEC} defaultShowSpec />
      </div>
    </div>
  );
}
