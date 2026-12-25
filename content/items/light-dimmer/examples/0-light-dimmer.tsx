"use client";

import { LightDimmer } from "@/components/ui/some-uiux/light-dimmer/light-dimmer";

export const title = "Light Dimmer";

export default function LightDimmerExample() {
  return (
    <div className="mx-auto w-full max-w-[680px] py-2">
      <LightDimmer
        lit="/demo/rooms/dining-lit.webp"
        dark="/demo/rooms/dining-dark.webp"
        width={1400}
        height={931}
        alt="Round table with four chairs under a large paper lamp, a floor lamp in the corner and the night in the window"
        label="Dining room lamps"
        defaultValue={70}
        levels={[
          { label: "Homework", value: 100 },
          { label: "Dinner", value: 55 },
          { label: "Last one up", value: 15 },
        ]}
      />
    </div>
  );
}
