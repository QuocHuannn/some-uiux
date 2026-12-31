"use client";

import { DepthPhoto } from "@/components/ui/some-uiux/depth-photo/depth-photo";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Workshop card";

const FACTS = [
  ["When", "Saturday, 9:00 to 13:00"],
  ["Where", "The mill kitchen, ground floor"],
  ["Places", "3 of 8 left"],
];

export default function WorkshopCardExample() {
  return (
    <article className="mx-auto grid w-full max-w-[640px] overflow-hidden rounded-2xl border bg-card sm:grid-cols-[1fr_1.1fr]">
      <DepthPhoto
        src="/demo/workshops/bread.webp"
        depthSrc="/demo/workshops/bread-depth.webp"
        alt="Three round loaves and a proving basket on a floured wooden table"
        focalPoint={[0.5, 0.7]}
        className="aspect-[4/3] rounded-none sm:aspect-auto sm:h-full sm:min-h-[22rem]"
      />
      <div className="flex flex-col p-5 sm:p-6">
        <h3 className="text-[21px] leading-tight font-semibold tracking-[-0.015em]">Sourdough from scratch</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">Mix, fold, shape and bake. You go home with two loaves and a jar of starter.</p>
        <dl className="mt-5 grid gap-2.5 text-[13.5px]">
          {FACTS.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-4 border-t pt-2.5">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="text-end font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <Button className="mt-6 self-start sm:mt-auto">Reserve a place</Button>
      </div>
    </article>
  );
}
