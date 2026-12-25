"use client";

import { useState } from "react";
import { VideoLightbox } from "@/components/ui/some-uiux/video-lightbox/video-lightbox";

export const title = "Before the first class";

const LESSONS = [
  { id: "bread", title: "What to bring for sourdough", note: "An apron, a jar with a lid, and a bag for the loaf you take home." },
  { id: "clay", title: "How the wheels work", note: "Cut your nails short. You will thank us by lunch." },
  { id: "print", title: "Choosing a picture for your block", note: "Bold shapes print best. Leave faces for your second visit." },
];
const films = (name: string) => [
  { src: `/demo/media/${name}.webm`, type: "video/webm; codecs=vp9" },
  { src: `/demo/media/${name}.mp4`, type: "video/mp4" },
];

/** Watched ones are ticked off when they reach the end, not when they are opened. */
export default function BeforeTheFirstClassExample() {
  const [seen, setSeen] = useState<string[]>([]);
  return (
    <div className="mx-auto w-full max-w-[860px] py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-[17px] font-semibold">Watch before you come</h3>
        <p role="status" className="text-[13.5px] text-muted-foreground tabular-nums">
          {seen.length} of {LESSONS.length} watched
        </p>
      </div>
      <ul className="mt-4 grid gap-x-4 gap-y-6 sm:grid-cols-3">
        {LESSONS.map((l) => (
          <li key={l.id} className="grid content-start gap-2">
            <VideoLightbox title={l.title} length="0:07" poster={`/demo/media/workshop-${l.id}-poster.webp`} src={films(`workshop-${l.id}`)} description={l.note} onEnded={() => setSeen((s) => (s.includes(l.id) ? s : [...s, l.id]))} />
            <p className="text-[13.5px] leading-relaxed text-pretty text-muted-foreground">
              {seen.includes(l.id) ? <span className="font-medium text-foreground">Watched. </span> : null}
              {l.note}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
