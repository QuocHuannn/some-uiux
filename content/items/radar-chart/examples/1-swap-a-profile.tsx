"use client";

import { useMemo, useState } from "react";
import { RadarChart, type RadarAxis, type RadarSeries } from "@/components/ui/some-uiux/radar-chart/radar-chart";
import { Button } from "@/components/ui/some-uiux/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Swap a profile";

const AXES: RadarAxis[] = [
  { key: "design", label: "System design" },
  { key: "craft", label: "Code quality" },
  { key: "product", label: "Product sense" },
  { key: "comms", label: "Communication" },
  { key: "mentor", label: "Mentoring" },
];
/** The hiring bar for the role: dashed and unfilled, so each candidate reads against it. */
const BAR: RadarSeries = { key: "bar", label: "Senior bar", values: [4, 4, 3.5, 3.5, 3], dashed: true };
/** Panel averages on a 1 to 5 rubric, invented for the demo. */
const CANDIDATES: RadarSeries[] = [
  { key: "rhea", label: "Rhea Okafor", values: [4.5, 4, 3, 4, 3.5] },
  { key: "jonas", label: "Jonas Petrov", values: [3.5, 4.5, 4, 3, 2.5] },
  { key: "mei", label: "Mei Tanaka", values: [4, 3.5, 4.5, 4.5, 4] },
  { key: "luis", label: "Luis Ferreira", values: [3, 3.5, 3.5, 4, 4.5] },
];
const half = (n: number) => n.toFixed(1);

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
      <path d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
    </svg>
  );
}

export default function RadarSwap() {
  const [index, setIndex] = useState(0);
  const [axis, setAxis] = useState<string | null>(null);
  const candidate = CANDIDATES[index]!;
  // A stable array: the chart morphs when the candidate changes, not on every hover that re-renders this card.
  const series = useMemo(() => [BAR, candidate], [candidate]);
  const step = (by: number) => setIndex((i) => (i + by + CANDIDATES.length) % CANDIDATES.length);
  const below = candidate.values.filter((v, i) => (v ?? 0) < (BAR.values[i] ?? 0)).length;
  return (
    <div className="w-full max-w-[640px]">
      <Card>
        <CardHeader>
          <CardTitle>Panel debrief</CardTitle>
          <CardDescription>Each finalist against the bar for the role, on the interview rubric (1 to 5). Step through them; the shape morphs in place.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" icon={<Chevron dir="left" />} aria-label="Previous candidate" onClick={() => step(-1)} />
            <div className="min-w-0 flex-1 text-center" aria-live="polite" aria-atomic="true">
              <p className="text-[13px] font-medium">{candidate.label}</p>
              <p className="text-[12px] text-muted-foreground">
                Finalist {index + 1} of {CANDIDATES.length} · {below === 0 ? "meets the bar on every skill" : `below the bar on ${below} ${below === 1 ? "skill" : "skills"}`}
              </p>
            </div>
            <Button variant="secondary" size="sm" icon={<Chevron dir="right" />} aria-label="Next candidate" onClick={() => step(1)} />
          </div>
          <div className="grid items-center gap-4 sm:grid-cols-[1fr_200px]">
            <RadarChart label={`${candidate.label} against the senior bar, rubric scores from 1 to 5`} axes={AXES} series={series} max={5} levels={5} format={half} height={300} activeAxis={axis} onActiveAxisChange={setAxis} />
            <div className="text-[12.5px]">
              <div aria-hidden="true" className="flex items-center gap-2 border-b border-border px-2 pb-1.5 text-[12px] text-muted-foreground">
                <span className="min-w-0 flex-1">Skill</span>
                <span className="w-12 truncate text-right font-medium text-foreground">{candidate.label.split(" ")[0]}</span>
                <span className="w-12 text-right">Bar</span>
              </div>
              <ul className="m-0 mt-1 grid list-none gap-0.5 p-0" aria-label={`Rubric scores, ${candidate.label} and the bar`} onPointerLeave={() => setAxis(null)}>
                {AXES.map((a, i) => {
                  const v = candidate.values[i] ?? 0;
                  const need = BAR.values[i] ?? 0;
                  return (
                    <li key={a.key} onPointerEnter={() => setAxis(a.key)} className={cn("flex items-center gap-2 rounded-[8px] px-2 py-1 transition-colors duration-(--su-dur-fast)", axis === a.key && "bg-muted")}>
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">{a.label}</span>
                      <span className={cn("w-12 text-right font-medium tabular-nums", v < need && "text-amber-700 dark:text-amber-400")}>
                        <span className="sr-only">{candidate.label} </span>
                        {half(v)}
                      </span>
                      <span className="w-12 text-right tabular-nums text-muted-foreground">
                        <span className="sr-only">, bar </span>
                        {half(need)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
