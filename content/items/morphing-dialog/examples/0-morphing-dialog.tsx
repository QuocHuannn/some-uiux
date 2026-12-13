"use client";

import {
  MorphingDialog,
  MorphingDialogClose,
  MorphingDialogContent,
  MorphingDialogDescription,
  MorphingDialogImage,
  MorphingDialogSubtitle,
  MorphingDialogTitle,
  MorphingDialogTrigger,
} from "@/components/ui/some-uiux/morphing-dialog/morphing-dialog";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Morphing Dialog";
export const flush = true;

const PLACES = [
  {
    src: "/demo/workspace/harbour-morning.webp",
    alt: "Boats moored in a calm harbour in early light",
    title: "Harbour, 06:40",
    subtitle: "Field notes · 12 photos",
    body: ["Shot from the east pier before the ferries started. The water was flat enough to hold the reflections of the masts, and the light came in low and warm from behind the warehouses.", "Twelve frames, all at the same focal length, meant to be shown as a single strip."],
  },
  {
    src: "/demo/workspace/market-stalls.webp",
    alt: "Rows of market stalls under striped awnings",
    title: "Saturday market",
    subtitle: "Street study · 31 photos",
    body: ["A study of the awnings over the course of one morning, from the first stall going up at seven to the last crates leaving after two.", "Thirty-one photos in sequence; the edit keeps the colour of the canvas true and lets the faces stay soft."],
  },
  {
    src: "/demo/workspace/bridge-dusk.webp",
    alt: "A bridge lit up at dusk over dark water",
    title: "Bridge at dusk",
    subtitle: "Night walk · 8 photos",
    body: ["Eight long exposures from the north bank, taken in the twenty minutes between the street lights coming on and the sky going fully dark."],
  },
];

const Plus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

export default function MorphingDialogExample() {
  return (
    <div className="grid gap-4 px-4 py-12 sm:grid-cols-3 sm:px-8">
      {PLACES.map((p) => (
        <MorphingDialog key={p.src}>
          <MorphingDialogTrigger className="flex flex-col transition-[border-color,box-shadow] duration-(--su-dur-fast) hover:border-foreground/20 hover:shadow-sm">
            <MorphingDialogImage src={p.src} alt={p.alt} className="aspect-[4/3] w-full" />
            <span className="flex items-end justify-between gap-3 px-4 py-3">
              <span className="min-w-0">
                <MorphingDialogTitle className="text-[14px]">{p.title}</MorphingDialogTitle>
                <MorphingDialogSubtitle className="mt-0.5 text-[12.5px]">{p.subtitle}</MorphingDialogSubtitle>
              </span>
              <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-[7px] border text-muted-foreground">
                <Plus />
              </span>
            </span>
          </MorphingDialogTrigger>
          <MorphingDialogContent>
            <MorphingDialogImage src={p.src} alt={p.alt} className="aspect-[3/2] w-full" />
            <div className="p-6">
              <MorphingDialogTitle className="text-[22px]">{p.title}</MorphingDialogTitle>
              <MorphingDialogSubtitle className="mt-1 text-[13.5px]">{p.subtitle}</MorphingDialogSubtitle>
              <MorphingDialogDescription className="mt-4 flex flex-col gap-3">
                {p.body.map((t) => (
                  <p key={t.slice(0, 20)}>{t}</p>
                ))}
              </MorphingDialogDescription>
              <div className="mt-6 flex gap-2">
                <Button size="sm">Open album</Button>
                <Button size="sm" variant="secondary">
                  Share
                </Button>
              </div>
            </div>
            <MorphingDialogClose />
          </MorphingDialogContent>
        </MorphingDialog>
      ))}
    </div>
  );
}
