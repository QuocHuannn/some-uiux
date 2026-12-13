"use client";

import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Segmented Control";
export const flush = true;

export default function SegmentedControlExample() {
  return (
    <div className="flex flex-col items-center gap-7 px-4 py-10">
      <SegmentedControl
        aria-label="Layout"
        options={[
          { value: "tree", label: "Tree" },
          { value: "horizontal", label: "Horizontal" },
          { value: "center", label: "Center" },
        ]}
        className="[&_button]:min-w-22"
      />
      <SegmentedControl
        aria-label="Time range"
        size="sm"
        options={[
          { value: "1m", label: "1m" },
          { value: "5m", label: "5m" },
          { value: "1h", label: "1h" },
        ]}
      />
    </div>
  );
}
