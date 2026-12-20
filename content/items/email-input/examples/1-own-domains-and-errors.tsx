"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { COMMON_EMAIL_DOMAINS, EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Own domains and errors";
export const flush = true;

/** The company's own domains first, so "@fernhil" offers them before any public mailbox. */
const DOMAINS = ["fernhill.co", "fernhill.studio", ...COMMON_EMAIL_DOMAINS];
const SERVER = [
  { value: "ok", label: "Accepts it" },
  { value: "taken", label: "Already invited" },
];

export default function OwnDomainsExample() {
  const [server, setServer] = useState("ok");
  return (
    <div className="mx-auto grid w-full max-w-[400px] gap-5 px-4 py-10">
      <EmailInput label="Invite a teammate" domains={DOMAINS} defaultValue="mira.okafor@fernhil.co" hint="Company addresses and personal ones both work." />
      <EmailInput label="Billing contact" domains={DOMAINS} defaultValue="accounts@@fernhill.studio" />
      <EmailInput
        label="Backup admin"
        domains={DOMAINS}
        defaultValue="tomas.lind@fernhill.co"
        error={server === "taken" ? "Tomas already has a pending invite. Resend it from Members." : undefined}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Server">
            <SegmentedControl aria-label="Server answer" size="sm" options={SERVER} value={server} onValueChange={setServer} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
