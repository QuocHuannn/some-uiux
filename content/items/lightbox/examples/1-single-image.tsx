"use client";

/* eslint-disable @next/next/no-img-element -- demo image */
import { useState } from "react";
import { Lightbox, type LightboxImage } from "@/components/ui/some-uiux/lightbox/lightbox";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Single image with an action";

const TAKES: LightboxImage[] = [
  { id: "a", src: "/demo/workspace/team-offsite.webp", alt: "A team around a long table in a bright room, take 1", caption: "Take 1", description: "Prompt: cover for the offsite recap post · Image model 2" },
  { id: "b", src: "/demo/workspace/launch-cover.webp", alt: "Soft folds of violet fabric, take 2", caption: "Take 2", description: "Prompt: cover for the offsite recap post · Image model 2" },
];

export default function LightboxSingleExample() {
  const [index, setIndex] = useState<number | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-3 px-4 py-8">
      <div className="grid grid-cols-2 gap-2">
        {TAKES.map((t, n) => (
          <button
            key={t.id}
            type="button"
            aria-label={`Open ${t.alt}`}
            aria-haspopup="dialog"
            onClick={() => setIndex(n)}
            className="relative aspect-[3/2] overflow-hidden rounded-lg border bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <img src={t.src} alt="" className="size-full object-cover" />
            {chosen === t.id && <span className="absolute left-1.5 top-1.5 rounded-md bg-background/90 px-1.5 py-0.5 text-[11.5px] font-medium">Chosen</span>}
          </button>
        ))}
      </div>
      <p role="status" className="min-h-5 text-center text-[12.5px] text-muted-foreground">
        {chosen ? `${TAKES.find((t) => t.id === chosen)?.caption} set as the post cover.` : "Open a take to compare, then use one."}
      </p>
      <Lightbox
        images={TAKES}
        index={index}
        onIndexChange={setIndex}
        loop={false}
        thumbnails={false}
        actions={(img) => (
          <Button
            size="sm"
            onClick={() => {
              setChosen(img.id);
              setIndex(null);
            }}
          >
            Use this take
          </Button>
        )}
      />
    </div>
  );
}
