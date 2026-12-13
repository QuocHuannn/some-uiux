"use client";

import { MeshGradient } from "@/components/ui/some-uiux/mesh-gradient/mesh-gradient";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Card covers";

// Three workspaces, each with its own palette and starting frame, so the covers differ but stay in the theme.
const SPACES = [
  { name: "Support triage", runs: "1,284 runs this week", status: "Live", colors: ["chart-1", "background", "chart-3"], frame: 0 },
  { name: "Contract review", runs: "312 runs this week", status: "Live", colors: ["chart-5", "chart-4", "background"], frame: 9000 },
  { name: "Research digest", runs: "48 runs this week", status: "Draft", colors: ["chart-3", "chart-1", "background", "chart-4"], frame: 21000 },
];

export default function CardCoversExample() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {SPACES.map((s) => (
        <article key={s.name} className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <MeshGradient colors={s.colors} frame={s.frame} strength={0.85} speed={0.35} distortion={0.9} swirl={0.3} className="h-28">
            <div className="flex h-full items-start justify-end p-3">
              <Badge variant="overlay" dot tone={s.status === "Live" ? "success" : "neutral"}>
                {s.status}
              </Badge>
            </div>
          </MeshGradient>
          <div className="grid gap-3 p-4">
            <div>
              <h3 className="text-[15px] font-semibold">{s.name}</h3>
              <p className="mt-0.5 text-[13px] text-muted-foreground">{s.runs}</p>
            </div>
            <Button variant="secondary" size="sm" className="justify-self-start">
              Open workspace
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}
