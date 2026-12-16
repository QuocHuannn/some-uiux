"use client";

import { useRef, useState } from "react";
import { SettingsCommand, type SettingField, type SettingsGroup } from "@/components/ui/some-uiux/settings-command/settings-command";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own schema";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// The Ledger Weekly, a fictional local paper, configures its publishing desk with two groups and six settings.
const GROUPS: SettingsGroup[] = [
  { id: "desk", label: "Publishing desk" },
  { id: "readers", label: "Readers", description: "Comments and the newsletter." },
];
const FIELDS: SettingField[] = [
  { id: "embargo", group: "desk", label: "Hold stories until an editor approves", type: "toggle", terms: ["review", "approval", "draft"] },
  { id: "slot", group: "desk", label: "Morning edition goes live", type: "menu", options: ["05:00", "06:00", "07:00"].map((v) => ({ value: v, label: v })), terms: ["time", "schedule", "publish"] },
  { id: "byline", group: "desk", label: "Byline format", type: "choice", options: [{ value: "full", label: "Full name" }, { value: "initials", label: "Initials" }], terms: ["author", "credit"] },
  { id: "comments", group: "readers", label: "Comments on new stories", type: "toggle", terms: ["discussion", "moderation"] },
  { id: "letters", group: "readers", label: "Letters address", hint: "Shown under every opinion piece.", type: "text", placeholder: "letters@yourpaper.com", terms: ["email", "contact"], validate: (v) => (v.includes("@") ? null : "Add the full address, with the @.") },
  { id: "digest", group: "readers", label: "Newsletter day", type: "choice", options: [{ value: "thu", label: "Thursday" }, { value: "sat", label: "Saturday" }], terms: ["email", "weekly"] },
];

export default function SettingsCommandOwnSchema() {
  const [log, setLog] = useState("nothing saved yet; the first save fails on purpose");
  const tries = useRef(0);
  return (
    <>
      <SettingsCommand
        className="mx-auto h-[520px] max-w-[880px]"
        heading="Desk settings"
        groups={GROUPS}
        fields={FIELDS}
        saved={{ embargo: true, slot: "06:00", byline: "full", comments: false, letters: "letters@ledgerweekly.example", digest: "thu" }}
        pinned={["slot", "comments"]}
        onSave={async (_values, changed) => {
          await wait(800);
          tries.current += 1;
          if (tries.current === 1) throw new Error("The desk server did not answer. Your edits are still here.");
          setLog(`saved ${changed.join(", ")}`);
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onSave">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
