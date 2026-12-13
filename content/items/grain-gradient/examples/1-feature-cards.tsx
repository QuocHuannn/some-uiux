"use client";

import { GrainGradient, type GrainShape } from "@/components/ui/some-uiux/grain-gradient/grain-gradient";

export const title = "Feature cards";

// One shape per card, the same theme colours, so a row of features reads as a set.
const FEATURES: { shape: GrainShape; title: string; body: string; colors: string[]; scale?: number }[] = [
  { shape: "truchet", title: "Traces", body: "Every step of every run, with inputs, outputs and timing.", colors: ["chart-1", "chart-3"], scale: 0.5 },
  { shape: "ripple", title: "Evals", body: "Score a prompt change on 500 cases before it ships.", colors: ["chart-5", "chart-4", "chart-1"] },
  { shape: "sphere", title: "Budgets", body: "Cap spend per agent, per team or per day.", colors: ["chart-4", "chart-5"] },
];

export default function FeatureCardsExample() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {FEATURES.map((f) => (
        <article key={f.title} className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <GrainGradient shape={f.shape} colors={f.colors} scale={f.scale} colorBack="card" strength={0.9} speed={0.8} className="h-36 bg-card" />
          <div className="grid gap-1 p-4">
            <h3 className="text-[15px] font-semibold">{f.title}</h3>
            <p className="text-[13px] leading-snug text-muted-foreground">{f.body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
