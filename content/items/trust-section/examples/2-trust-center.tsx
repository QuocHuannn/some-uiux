"use client";

import { useState } from "react";
import { TrustCenter } from "@/components/ui/some-uiux/trust-section/trust-section";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { AREAS, REGIONS, STANDARDS, SUBPROCESSORS } from "./_data";

export const title = "Trust center";
export const flush = true;

export default function TrustCenterExample() {
  const [outcome, setOutcome] = useState<"ok" | "error">("ok");
  const [key, setKey] = useState(0);
  return (
    <>
      <TrustCenter
        key={key}
        eyebrow="Trust center"
        title="Security, privacy and compliance"
        lead="What we're audited against, the controls behind it, where your data lives and who else touches it."
        standards={STANDARDS}
        areas={AREAS}
        regions={REGIONS}
        subprocessors={SUBPROCESSORS}
        subprocessorNote="We email workspace admins 30 days before adding a subprocessor."
        reportName="SOC 2 Type II report"
        contact={{ label: "security@example.com", href: "mailto:security@example.com" }}
        onRequestReport={() =>
          new Promise<void>((resolve, reject) =>
            setTimeout(() => (outcome === "ok" ? resolve() : reject(new Error("Use your work email: personal addresses can't sign the NDA."))), 900),
          )
        }
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Request">
            <SegmentedControl
              aria-label="Request outcome"
              size="sm"
              value={outcome}
              onValueChange={(v) => {
                setOutcome(v as "ok" | "error");
                setKey((k) => k + 1);
              }}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
