"use client";

import { useState } from "react";
import { IconCloud } from "@/components/ui/some-uiux/icon-cloud/icon-cloud";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { TOOLS } from "./tools";

export const title = "Icon Cloud";

export default function IconCloudExample() {
  const [drift, setDrift] = useState(true);
  const [picked, setPicked] = useState<string | null>(null);
  const tool = TOOLS.find((t) => t.id === picked);

  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <IconCloud items={TOOLS} selected={picked} onSelect={setPicked} speed={drift ? 12 : 0} label="Tools" />
      <p aria-live="polite" className="min-h-10 max-w-[320px] text-center text-[13px] leading-5 text-muted-foreground">
        {tool ? (
          <>
            <span className="font-medium text-foreground">{tool.label}</span>
            <br />
            {tool.note}
          </>
        ) : (
          `${TOOLS.length} tools. Pick one to see what the agent can do.`
        )}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Drift">
            <Switch aria-label="Drift" checked={drift} onCheckedChange={setDrift} />
          </PanelRow>
        </PanelControls>
        <p className="text-center text-[12px] text-muted-foreground">Drag to turn it, hover to steer, Tab in and use the arrow keys</p>
      </ExamplePanel>
    </div>
  );
}
