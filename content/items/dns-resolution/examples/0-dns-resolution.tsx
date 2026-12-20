"use client";

import { useState } from "react";
import { DnsResolution } from "@/components/ui/some-uiux/dns-resolution/dns-resolution";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "DNS Resolution";

export default function DnsResolutionExample() {
  const [loop, setLoop] = useState(true);
  return (
    <>
      <DnsResolution className="mx-auto" loop={loop} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Repeat">
            <Switch checked={loop} onCheckedChange={setLoop} label="Start over after the cached lookup" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
