"use client";

import { useState } from "react";
import { Beeswarm, type BeeswarmCategory, type BeeswarmDatum } from "@/components/ui/some-uiux/beeswarm/beeswarm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Controlled brush";

const SUITES: BeeswarmCategory[] = [
  { key: "pass", label: "Shipped", color: "var(--chart-3)" },
  { key: "hold", label: "On hold", color: "var(--chart-2)" },
];
/** Eval scores (0 to 100) for 90 prompt variants. */
const VARIANTS: BeeswarmDatum[] = Array.from({ length: 90 }, (_, i) => {
  const score = Math.round(42 + ((i * 37) % 53) + ((i * 13) % 7) - (i % 11 === 0 ? 30 : 0));
  return { id: `v${i}`, label: `Prompt v${i + 1}`, category: score >= 70 ? "pass" : "hold", values: { score } };
});
const METRICS = [{ key: "score", label: "Eval score", format: (v: number) => `${Math.round(v)}` }];

export default function BeeswarmControlledBrush() {
  const [brush, setBrush] = useState<[number, number] | null>([60, 80]);
  const [picked, setPicked] = useState<BeeswarmDatum[]>(() => VARIANTS.filter((d) => d.values.score! >= 60 && d.values.score! <= 80));
  return (
    <div className="w-full max-w-[560px]">
      <Card>
        <CardHeader>
          <CardTitle>Prompt variants by eval score</CardTitle>
          <CardDescription>The selection is owned by the page: {brush ? `${Math.round(brush[0])} to ${Math.round(brush[1])}, ${picked.length} variants` : "nothing selected"}.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <Beeswarm
            data={VARIANTS}
            metrics={METRICS}
            metric="score"
            categories={SUITES}
            label="Prompt variants by eval score"
            height={180}
            brush={brush}
            onBrushChange={(range, selected) => {
              setBrush(range);
              setPicked(selected);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => { setBrush([70, 100]); setPicked(VARIANTS.filter((d) => d.values.score! >= 70)); }}>
              Select 70 and up
            </Button>
            <Button size="sm" variant="ghost" disabled={!brush} onClick={() => { setBrush(null); setPicked([]); }}>
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
