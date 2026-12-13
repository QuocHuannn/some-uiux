"use client";

import { useState } from "react";
import { ResetPassword, type ResetLinkState } from "@/components/ui/some-uiux/reset-password/reset-password";
import type { AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Reset password";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ResetPasswordExample() {
  const [link, setLink] = useState<ResetLinkState>("valid");
  const [save, setSave] = useState<"ok" | "expired" | "error">("ok");
  const [visit, setVisit] = useState(0);

  const submit = async (): Promise<AuthResult> => {
    await sleep(900);
    if (save === "expired") return { ok: false, kind: "expired", error: "Expired" };
    if (save === "error") return { ok: false, kind: "network", error: "We couldn't save your password. Check your connection and try again." };
    return { ok: true };
  };

  const restart = (next: ResetLinkState) => {
    setLink(next);
    setVisit((v) => v + 1);
  };

  return (
    <>
      <div className="flex flex-col items-center gap-3 py-6">
        <ResetPassword
          key={visit}
          link={link}
          account={{ email: "maya@harborlabs.dev", name: "Maya Okafor" }}
          onSubmit={submit}
          onRequestLink={() => {
            // Demo: a new link arrives and the page checks it.
            restart("checking");
            setTimeout(() => setLink("valid"), 1200);
          }}
          onContinue={() => restart("valid")}
          redirectAfterS={10}
          footer="Didn't ask to reset your password? You can ignore this page; nothing changes until you save."
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Link">
            <SegmentedControl
              aria-label="Link state"
              size="sm"
              value={link}
              onValueChange={(v) => restart(v as ResetLinkState)}
              options={[
                { value: "checking", label: "Checking" },
                { value: "valid", label: "Valid" },
                { value: "expired", label: "Expired" },
                { value: "used", label: "Used" },
                { value: "invalid", label: "Broken" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Save">
            <SegmentedControl
              aria-label="Save result"
              size="sm"
              value={save}
              onValueChange={(v) => setSave(v as "ok" | "expired" | "error")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "expired", label: "Expires" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
