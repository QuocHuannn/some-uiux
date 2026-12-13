"use client";

import { useState } from "react";
import { TwoFactorSetup } from "@/components/ui/some-uiux/two-factor-setup/two-factor-setup";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Two-factor setup";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SECRET = "JBSWY3DPEHPK3PXPKQ4G2MZT";
const CODES = ["7hq2-9xkd", "m4pz-2wfa", "c8tn-5ruy", "q1vb-6jle", "w3sg-8opc", "k9dm-4zhx", "r2fy-7nqa", "t6ue-1lbw", "p5xk-3cvd", "h8ja-0mso"];
const NEW_CODES = CODES.map((c) => c.split("").reverse().join(""));

export default function TwoFactorSetupExample() {
  const [start, setStart] = useState<"off" | "on">("off");
  const [enabled, setEnabled] = useState(false);
  const [left, setLeft] = useState(10);
  return (
    <>
      <div className="w-full max-w-[640px]">
        <TwoFactorSetup
          enabled={enabled}
          onEnabledChange={(on) => (setEnabled(on), setLeft(10))}
          enabledAt="2026-12-12T09:30:00Z"
          backupCodesLeft={left}
          onStart={async () => {
            await sleep(500);
            return { ok: true, secret: SECRET, uri: `otpauth://totp/Harbor:maya@harborlabs.dev?secret=${SECRET}&issuer=Harbor` };
          }}
          onVerify={async (code) => {
            await sleep(700);
            return code === "123456" ? { ok: true, backupCodes: CODES } : { ok: false, error: "That code isn't right. Codes change every 30 seconds; try 123456 in this demo." };
          }}
          onDisable={async (code, _signal, kind) => {
            await sleep(700);
            if (kind === "backup") {
              const known = [...CODES, ...NEW_CODES].map((c) => c.replace("-", "").toUpperCase());
              return known.includes(code) ? { ok: true } : { ok: false, error: "That backup code isn't right or was used already. Try 7HQ2-9XKD in this demo." };
            }
            return code === "123456" ? { ok: true } : { ok: false, error: "That code isn't right. Try 123456 in this demo." };
          }}
          onRegenerate={async () => {
            await sleep(700);
            setLeft(10);
            return { ok: true, backupCodes: NEW_CODES };
          }}
          filename="harbor-backup-codes"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Start">
            <SegmentedControl
              aria-label="Start"
              size="sm"
              value={start}
              onValueChange={(v) => {
                setStart(v as "off" | "on");
                setEnabled(v === "on");
                setLeft(v === "on" ? 2 : 10);
              }}
              options={[
                { value: "off", label: "Off" },
                { value: "on", label: "On, 2 codes left" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
