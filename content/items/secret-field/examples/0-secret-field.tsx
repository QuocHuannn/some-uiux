"use client";

import { useState, type ReactNode } from "react";
import { SecretField, type SecretFieldSize, type RevealMode } from "@/components/ui/some-uiux/secret-field/secret-field";
import { Badge } from "@/components/ui/some-uiux/badge";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Secret Field";

const KEYS = [
  { label: "Production", badge: "Live", used: "Used 2 min ago", value: "sk_live_9c1e7a4d6b0f38f2" },
  { label: "Staging and CI", badge: "Test", used: "Used 41 min ago", value: "sk_test_51d8e0a3f7c6b2a9" },
  { label: "Webhook signing secret", badge: undefined, used: undefined, value: "whk_7a2f90c4e1b8d15e" },
] as const;

function KeyRow({ label, badge, used, children }: { label: string; badge?: ReactNode; used?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] font-medium text-foreground">
          {label}
          {badge}
        </div>
        {used && <span className="text-[12px] text-muted-foreground">{used}</span>}
      </div>
      {children}
    </div>
  );
}

export default function SecretFieldExample() {
  const [revealMode, setRevealMode] = useState<RevealMode>("hold");
  const [size, setSize] = useState<SecretFieldSize>("md");
  const [log, setLog] = useState<string[]>([]);
  const audit = (label: string) => ({
    onReveal: (cause: "hold" | "toggle") => setLog((l) => [`${label} revealed (${cause === "hold" ? "held" : "toggled"})`, ...l].slice(0, 3)),
    onCopy: () => setLog((l) => [`${label} copied`, ...l].slice(0, 3)),
  });

  return (
    <>
      <div className="flex w-full flex-col px-[58px] pt-10 pb-[46px]">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
          <div className="text-[15px] font-semibold text-foreground">Inference API</div>
          <div className="mt-1 text-[13px] text-muted-foreground">Keys for the Relaybox workspace. Every reveal is written to the audit log.</div>
          <div className="mt-4 flex flex-col gap-4">
            <KeyRow
              label={KEYS[0].label}
              badge={
                <Badge tone="success" size="sm">
                  {KEYS[0].badge}
                </Badge>
              }
              used={KEYS[0].used}
            >
              <SecretField
                value={KEYS[0].value}
                label={KEYS[0].label}
                revealMode={revealMode}
                size={size}
                {...audit(KEYS[0].label)}
                actions={
                  <button
                    type="button"
                    className="rounded-[7px] px-2 py-1 font-sans text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Rotate
                  </button>
                }
              />
            </KeyRow>
            <KeyRow
              label={KEYS[1].label}
              badge={
                <Badge tone="neutral" size="sm">
                  {KEYS[1].badge}
                </Badge>
              }
              used={KEYS[1].used}
            >
              <SecretField value={KEYS[1].value} label={KEYS[1].label} revealMode={revealMode} size={size} {...audit(KEYS[1].label)} />
            </KeyRow>
            <KeyRow label={KEYS[2].label}>
              <SecretField value={KEYS[2].value} label={KEYS[2].label} revealMode={revealMode} size={size} {...audit(KEYS[2].label)} />
            </KeyRow>
          </div>
          <div className="mt-4 border-t border-border pt-3">
            <div className="text-[12px] text-muted-foreground">Audit log</div>
            {log.length ? (
              <ul className="mt-1 flex flex-col gap-0.5 text-[13px] text-foreground">
                {log.map((line, i) => (
                  <li key={`${log.length - i}`}>{line}</li>
                ))}
              </ul>
            ) : (
              <div className="mt-1 text-[13px] text-muted-foreground">No reveals yet. Hold the eye or copy a key.</div>
            )}
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reveal">
            <SegmentedControl
              aria-label="Reveal"
              size="sm"
              value={revealMode}
              onValueChange={(v) => setRevealMode(v as RevealMode)}
              options={[
                { value: "hold", label: "Hold" },
                { value: "toggle", label: "Toggle" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as SecretFieldSize)}
              options={[
                { value: "sm", label: "Sm" },
                { value: "md", label: "Md" },
                { value: "lg", label: "Lg" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
