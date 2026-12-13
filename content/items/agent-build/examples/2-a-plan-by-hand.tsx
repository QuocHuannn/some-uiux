"use client";

import { AgentBuild, type BuildTask } from "@/components/ui/some-uiux/agent-build/agent-build";

export const title = "A plan by hand";

const IMG = "/demo/agents/notebook-flatlay.webp";

const card = (id: string, x: number, title: string, sub: string, srcTitle?: string, srcSub?: string): BuildTask[] => [
  { id, type: "box", x, y: 0, w: 220, h: 132, radius: 16 },
  { type: "image", x: x + 17, y: 17, w: 40, h: 40, src: IMG, radius: 10 },
  { type: "text", x: x + 17, y: 69, w: 120, h: 20, text: title, size: 14, weight: 600, lineHeight: 20, srcText: srcTitle },
  { type: "text", x: x + 17, y: 93, w: 120, h: 20, text: sub, size: 13, weight: 400, color: "rgb(115 115 115)", lineHeight: 20, srcText: srcSub },
];

/** Card two names its source (the first card) and the texts it retypes. */
const PLAN: BuildTask[] = [
  ...card("card", 0, "Weekly review", "Fridays at 4pm"),
  {
    type: "duplicate",
    from: "card",
    x: 244,
    y: 0,
    w: 220,
    h: 132,
    source: { x: 0, y: 0, w: 220, h: 132 },
    items: card("card-2", 244, "Launch check", "Tuesdays at 10am", "Weekly review", "Fridays at 4pm"),
  },
];

export default function AgentBuildPlanExample() {
  return (
    <AgentBuild
      plan={PLAN}
      target={
        <div className="flex w-[464px] gap-6">
          {[
            ["Weekly review", "Fridays at 4pm"],
            ["Launch check", "Tuesdays at 10am"],
          ].map(([t, s]) => (
            <div key={t} className="h-[132px] w-[220px] rounded-2xl border border-border bg-card p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" className="size-10 rounded-[10px] object-cover" src={IMG} />
              <div className="mt-3 text-[14px] leading-5 font-semibold">{t}</div>
              <div className="text-[13px] leading-5 text-muted-foreground">{s}</div>
            </div>
          ))}
        </div>
      }
    />
  );
}
