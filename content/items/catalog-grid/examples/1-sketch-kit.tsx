"use client";

import type { ReactNode } from "react";
import { Bar, Box, Dot, Line, Sketch, Text } from "@/components/ui/some-uiux/blocks/catalog/sketch";

export const title = "Sketch kit";
export const flush = true;

const TILES: { key: string; art: ReactNode }[] = [
  {
    key: "buttons",
    art: (
      <>
        <Bar x={47} y={43} w={35} h={15} r={4} strong />
        <Box x={85} y={43} w={28} h={15} r={4} />
      </>
    ),
  },
  {
    key: "card",
    art: (
      <>
        <Box x={47} y={29} w={66} h={42} r={5} strong />
        <Text x={55} y={39} w={28} h={2.5} strong />
        <Text x={55} y={48} w={46} h={2.5} />
      </>
    ),
  },
  {
    key: "trend",
    art: (
      <>
        <Line d="M44 64L66 49L88 56L117 34" strong />
        <Dot x={117} y={34} r={3} strong />
      </>
    ),
  },
  {
    key: "linked",
    art: (
      <>
        <Box x={44} y={35} w={30} h={30} r={6} />
        <Box x={88} y={35} w={30} h={30} r={6} strong />
        <Line d="M74 50h14" />
      </>
    ),
  },
];

export default function CatalogSketchExample() {
  return (
    <div className="grid grid-cols-4 gap-4 px-8 py-10">
      {TILES.map((t) => (
        <div key={t.key} className="aspect-[16/10] overflow-hidden rounded-xl border bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))] text-foreground [&>svg]:size-full">
          <Sketch>{t.art}</Sketch>
        </div>
      ))}
    </div>
  );
}
