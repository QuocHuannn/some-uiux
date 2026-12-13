"use client";

import { useState } from "react";
import { IconCloud } from "@/components/ui/some-uiux/icon-cloud/icon-cloud";
import { Button } from "@/components/ui/some-uiux/button";
import { TOOLS } from "./tools";

export const title = "In an integrations section";
export const flush = true;

export default function IntegrationsExample() {
  const [picked, setPicked] = useState("calendar");
  const tool = TOOLS.find((t) => t.id === picked) ?? TOOLS[0];

  return (
    <section className="mx-auto grid max-w-[960px] items-center gap-8 px-6 py-12 md:grid-cols-[1fr_1fr] md:gap-12 md:py-16">
      <div>
        <p className="text-[13px] font-medium text-muted-foreground">Integrations</p>
        <h2 className="mt-2 text-[28px] leading-tight font-semibold tracking-tight text-balance">Connect the tools your team already uses</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {TOOLS.length} connectors, each with its own permissions. The agent only gets the actions you switch on.
        </p>
        <div aria-live="polite" className="mt-6 rounded-xl border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-[14px] font-medium [&_svg]:size-4">
            <span aria-hidden="true" className="contents">{tool.icon}</span>
            {tool.label}
          </p>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{tool.note}</p>
        </div>
        <div className="mt-6">
          <Button variant="secondary">Browse all connectors</Button>
        </div>
      </div>
      <IconCloud items={TOOLS} selected={picked} onSelect={setPicked} label="Connectors" className="max-w-[400px]" />
    </section>
  );
}
