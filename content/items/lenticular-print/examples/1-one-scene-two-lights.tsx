"use client";

import { LenticularPrint } from "@/components/ui/some-uiux/lenticular-print/lenticular-print";

export const title = "One scene, two lights";

export default function OneSceneTwoLightsExample() {
  return (
    <div className="mx-auto grid w-full max-w-[640px] items-center gap-6 py-4 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:gap-10">
      <LenticularPrint
        label="Exhibition card"
        defaultValue={0}
        interaction="hover"
        lenses={28}
        printClassName="aspect-[3/4] rounded-md"
        frames={[
          { src: "/demo/auth/glass-arches-light.webp", alt: "Three glass arches in pale daylight", label: "By day" },
          { src: "/demo/auth/glass-arches-dark.webp", alt: "The same three glass arches against the dark", label: "By night" },
        ]}
      />
      <div className="text-[15px] leading-6">
        <h3 className="text-xl leading-7 font-semibold tracking-[-0.01em] text-balance">Three arches, twice</h3>
        <p className="mt-2 text-pretty text-muted-foreground">The glass stays put and the light walks around it. The card you get at the door shows both rooms, depending on how you hold it.</p>
        <p className="mt-4 text-[13px] leading-5 text-muted-foreground">
          14 January to 2 March
          <br />
          Thursday to Sunday, 11:00 to 18:00
        </p>
      </div>
    </div>
  );
}
