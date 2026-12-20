"use client";

import { PathMarquee } from "@/components/ui/some-uiux/path-marquee/path-marquee";

export const title = "Oval with depth";

const LAMPS = [
  { name: "Lattice", src: "/demo/commerce-app/lattice.webp" },
  { name: "Coral", src: "/demo/commerce-app/coral.webp" },
  { name: "Pebble", src: "/demo/commerce-app/pebble.webp" },
  { name: "Halo", src: "/demo/commerce-app/halo.webp" },
  { name: "Dune", src: "/demo/commerce-app/dune.webp" },
  { name: "Tide", src: "/demo/commerce-app/tide.webp" },
  { name: "Moth", src: "/demo/commerce-app/moth.webp" },
];

export default function PathMarqueeOvalExample() {
  return (
    <div className="px-4 py-10 sm:px-10">
      <div className="mx-auto max-w-2xl">
        <p className="text-center text-[13px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Autumn lamp edit</p>
        <PathMarquee shape="oval" rotate={false} depth speed={34} gap={18} list label="Autumn lamp edit" controlsLabel="lamp carousel" controls="start" className="mt-4">
          {LAMPS.map((l) => (
            <figure key={l.name} className="m-0 flex w-[68px] flex-col sm:w-[92px] items-center gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.src} alt={`${l.name} lamp`} width={92} height={92} className="size-[68px] rounded-2xl sm:size-[92px] border bg-muted object-cover shadow-sm" draggable={false} />
              <figcaption className="text-[12px] font-medium text-foreground">{l.name}</figcaption>
            </figure>
          ))}
        </PathMarquee>
      </div>
    </div>
  );
}
