"use client";

import { ImageGeneration } from "@/components/ui/some-uiux/image-generation/image-generation";

export const title = "Picked, in a past turn";

export default function PickedExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-4">
      <ImageGeneration
        prompt="A stone bridge over a river at dusk, lamps lit, long exposure"
        status="done"
        aspectRatio="3 / 2"
        images={[
          { id: "a", src: "/demo/workspace/bridge-dusk.webp", alt: "A stone bridge over a river at dusk with its lamps lit" },
          { id: "b", src: "/demo/workspace/harbour-morning.webp", alt: "Boats moored along a harbour wall" },
        ]}
        value="a"
        submitted
      />
    </div>
  );
}
