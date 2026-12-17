"use client";

import { useEffect, useRef, useState } from "react";
import { ImageGeneration, type GeneratedImage, type ImageGenerationStatus } from "@/components/ui/some-uiux/image-generation/image-generation";

export const title = "Forming from a preview";
export const flush = true;

const IMAGES: GeneratedImage[] = [
  { id: "stalls", src: "/demo/workspace/market-stalls.webp", alt: "Covered market stalls with hanging lights" },
  { id: "bridge", src: "/demo/workspace/bridge-dusk.webp", alt: "A river bridge at dusk with the city lit behind it" },
];

/** How the sample job reports progress: uneven steps, the way a real backend sends them. */
const STEPS = [0.06, 0.14, 0.27, 0.33, 0.48, 0.55, 0.69, 0.78, 0.86, 0.94, 1];

export default function FormingFromAPreviewExample() {
  const [status, setStatus] = useState<ImageGenerationStatus>("generating");
  const [progress, setProgress] = useState(0);
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);

  // One simulated job per run: progress arrives in uneven steps, then the card turns into the results.
  useEffect(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = STEPS.map((p, i) => window.setTimeout(() => setProgress(p), 500 + i * 520));
    timers.current.push(window.setTimeout(() => setStatus("done"), 500 + STEPS.length * 520 + 300));
    return () => timers.current.forEach((t) => window.clearTimeout(t));
  }, [run]);

  return (
    <div className="grid place-items-center px-3 py-10 sm:py-14">
      <ImageGeneration
        prompt="Cover for the weekend city guide: the old market and the river at dusk"
        meta="1536 × 1024"
        aspectRatio="3 / 2"
        status={status}
        progress={status === "generating" ? progress : undefined}
        images={IMAGES}
        reveal
        onRegenerate={() => {
          setProgress(0);
          setStatus("generating");
          setRun((n) => n + 1);
        }}
        onSubmit={() => new Promise((r) => window.setTimeout(r, 600))}
      />
    </div>
  );
}
