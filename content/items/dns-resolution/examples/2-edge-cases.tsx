"use client";

import { useState } from "react";
import { DnsResolution } from "@/components/ui/some-uiux/dns-resolution/dns-resolution";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("held");
  return (
    <>
      {kind === "held" && <DnsResolution className="mx-auto" paused />}
      {kind === "long" && (
        <DnsResolution
          className="mx-auto"
          title="A very long heading that has to wrap onto a second line on phones"
          domain="customer-portal.eu-north.internal-tools.longexample.museum"
          address="2001:db8:85a3::8a2e:370:7334"
          ttl={86400}
          nodes={{ resolver: { label: "Corporate recursive resolver" }, authority: { label: "Authoritative name server" } }}
        />
      )}
      {kind === "bare" && <DnsResolution className="mx-auto" controls={false} speed={2} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "held", label: "Held" },
                { value: "long", label: "Long names" },
                { value: "bare", label: "No controls, 2×" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
