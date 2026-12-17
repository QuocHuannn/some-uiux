"use client";

import { useState } from "react";
import { MorphLoader, type MorphLoaderShape, type MorphLoaderStatus } from "@/components/ui/some-uiux/morph-loader/morph-loader";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Every shape";
export const flush = true;

const SHAPES: { shape: MorphLoaderShape; name: string }[] = [
  { shape: "arc", name: "arc" },
  { shape: "orbit", name: "orbit" },
  { shape: "bars", name: "bars" },
  { shape: "plus", name: "plus" },
];

export default function EveryShapeExample() {
  const [status, setStatus] = useState<MorphLoaderStatus>("loading");
  return (
    <div className="grid justify-items-center gap-8 px-4 py-10 sm:py-14">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SHAPES.map(({ shape, name }) => (
          <li key={shape} className="grid w-28 justify-items-center gap-3 rounded-[12px] border border-border bg-card px-3 pt-5 pb-3">
            <MorphLoader shape={shape} status={status} size={32} announce={false} />
            <code className="font-mono text-[12px] text-muted-foreground">{name}</code>
          </li>
        ))}
      </ul>
      <SegmentedControl
        aria-label="State of every loader"
        size="sm"
        value={status}
        onValueChange={(v) => setStatus(v as MorphLoaderStatus)}
        options={[
          { value: "loading", label: "Loading" },
          { value: "done", label: "Done" },
          { value: "error", label: "Error" },
        ]}
      />
    </div>
  );
}
