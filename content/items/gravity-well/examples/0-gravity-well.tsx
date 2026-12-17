"use client";

import { useState } from "react";
import { GravityWell } from "@/components/ui/some-uiux/gravity-well/gravity-well";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Gravity Well";
export const flush = true;

const PHOTO = ["aiko-tanaka", "ana-costa", "ivo-brandt", "jonah-feld", "jonas-berg", "lena-fischer", "leo-duarte", "linh-tran", "mara-lindqvist", "maya-okafor", "priya-nair", "priya-raman", "sana-whitfield", "theo-lindqvist", "tomas-ortega"];
const NAMED = ["Rafa Quintero", "Odile Marchetti", "Kofi Asante", "Bea Lindgren", "Yusuf Demir", "Ilse Varga", "Nkechi Obi", "Hamish Reid", "Sora Ikeda", "Dalia Haddad", "Emil Strand", "Wren Calloway", "Tariq Saleh", "Mei Lin Ho", "Gus Abernathy"];
const TINT = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const titleCase = (slug: string) => slug.split("-").map((w) => w[0]!.toUpperCase() + w.slice(1)).join(" ");

/** Photos and initials, interleaved so the wall does not split into halves. */
const PEOPLE = Array.from({ length: 28 }, (_, i) => {
  const photo = i % 2 === 0 ? PHOTO[i / 2] : undefined;
  const name = photo ? titleCase(photo) : NAMED[(i - 1) / 2]!;
  return { name, photo, tint: TINT[(i * 3) % TINT.length]! };
});
const initials = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");

const COLS = { auto: undefined, "7": 7, "4": 4 } as const;
const PULL = { "0.6": 0.6, "1": 1, "1.4": 1.4 } as const;

export default function GravityWellExample() {
  const [cols, setCols] = useState<keyof typeof COLS>("auto");
  const [pull, setPull] = useState<keyof typeof PULL>("1");
  const [pick, setPick] = useState("");
  return (
    <>
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <div>
            <h3 className="text-[15px] font-semibold">Spring cohort</h3>
            <p className="text-[13px] text-muted-foreground">28 people, 5 cities. Tap anyone to pair up for a coffee chat.</p>
          </div>
          <p role="status" aria-live="polite" className="min-h-5 text-[13px] font-medium tabular-nums">
            {pick ? `Coffee chat: you and ${pick}` : ""}
          </p>
        </div>
        <GravityWell label="Spring cohort" columns={COLS[cols]} strength={PULL[pull]} onPulse={(_, i) => setPick(PEOPLE[i]?.name ?? "")}>
          {PEOPLE.map((p) =>
            p.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.name} src={`/demo/avatars/${p.photo}.svg`} alt={p.name} draggable={false} />
            ) : (
              <div key={p.name} role="img" aria-label={p.name} className="grid size-full place-items-center text-[15px] font-semibold text-foreground" style={{ background: `color-mix(in oklab, ${p.tint} 30%, var(--background))` }}>
                {initials(p.name)}
              </div>
            ),
          )}
        </GravityWell>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Columns">
            <SegmentedControl aria-label="Columns" size="sm" value={cols} onValueChange={(v) => setCols(v as typeof cols)} options={[{ value: "auto", label: "Fit" }, { value: "7", label: "7" }, { value: "4", label: "4" }]} />
          </PanelRow>
          <PanelRow label="Strength">
            <SegmentedControl aria-label="Strength" size="sm" value={pull} onValueChange={(v) => setPull(v as typeof pull)} options={[{ value: "0.6", label: "0.6" }, { value: "1", label: "1" }, { value: "1.4", label: "1.4" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
