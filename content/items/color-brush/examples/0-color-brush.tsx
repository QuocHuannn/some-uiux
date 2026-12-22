"use client";

import { ColorBrush } from "@/components/ui/some-uiux/color-brush/color-brush";

export const title = "Colour Brush";

export default function ColorBrushExample() {
  return (
    <div className="mx-auto w-full max-w-[640px] py-2">
      <ColorBrush src="/demo/workspace/market-stalls.webp" alt="Saturday market with crates of vegetables under a striped awning" width={1200} height={800} />
    </div>
  );
}
