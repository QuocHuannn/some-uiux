"use client";

import { useState } from "react";
import { SocialPost } from "@/components/ui/some-uiux/social-post";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { Check } from "lucide-react";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Social Post";
export const flush = true;

// Invented networks on reserved .example domains: the card works for any network with a link to the original.
const NETWORKS = {
  murmur: { label: "Murmur", href: "https://murmur.example/@lena.ships/posts/48213" },
  driftwood: { label: "Driftwood", href: "https://driftwood.example/lena.ships/status/9031" },
} as const;

export default function SocialPostExample() {
  const [size, setSize] = useState<"default" | "compact">("default");
  const [network, setNetwork] = useState<keyof typeof NETWORKS>("murmur");
  const [verified, setVerified] = useState(true);
  const net = NETWORKS[network];
  return (
    <>
      <div className="flex min-h-[20rem] items-center justify-center px-4 py-10">
        <SocialPost
          className={size === "compact" ? "w-full max-w-[340px]" : "w-full max-w-[460px]"}
          size={size}
          name="Lena Fischer"
          handle="lena.ships"
          avatar="/demo/avatars/lena-fischer.svg"
          verified={verified}
          text={"Moved our nightly agent runs behind the approval card on Monday.\n\nNobody has asked “what did it do at 3am?” since. Best two hours of the sprint."}
          date="2026-11-24T09:12:00Z"
          href={net.href}
          source="site"
          footer={<span>on {net.label}</span>}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as "default" | "compact")}
              options={[
                { value: "default", label: "Default" },
                { value: "compact", label: "Compact" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Network">
            <SegmentedControl
              aria-label="Network"
              size="sm"
              value={network}
              onValueChange={(v) => setNetwork(v as keyof typeof NETWORKS)}
              options={[
                { value: "murmur", label: "Murmur" },
                { value: "driftwood", label: "Driftwood" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Name">
            <Button size="sm" variant="secondary" aria-pressed={verified} icon={verified ? <Check className="-ml-0.5" /> : undefined} className={verified ? PRESSED : UNPRESSED} onClick={() => setVerified((v) => !v)}>
              Verified
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
