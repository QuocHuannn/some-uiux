"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { DeleteAccount, type DeleteAccountStep } from "@/components/ui/some-uiux/delete-account/delete-account";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Delete account";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const NOW = "2026-12-12T09:00:00Z";

export default function DeleteAccountExample() {
  const [step, setStep] = useState<DeleteAccountStep>("review");
  const [owner, setOwner] = useState<"yes" | "no">("no");
  const [visit, setVisit] = useState(0);

  return (
    <>
      <div className="flex justify-center py-6">
        <DeleteAccount
          key={visit}
          step={step}
          onStepChange={setStep}
          now={NOW}
          // The date is known once the deletion is requested (or when the page opens on a scheduled account).
          scheduledFor={step === "scheduled" || step === "restored" ? "2027-01-11T09:00:00Z" : undefined}
          account={{ email: "maya@harborlabs.dev", name: "Maya Okafor" }}
          deletes={[
            { label: "Your profile and sign-in methods", detail: "Password, 2 passkeys, 3 API keys" },
            { label: "Agents you created", detail: "4 agents with 1,284 runs and their traces" },
            { label: "Prompts, datasets and eval results", detail: "36 prompts, 5 datasets" },
            { label: "Uploaded files", detail: "2.3 GB" },
          ]}
          keeps={["Invoices and payment records, kept 7 years for tax law", "Messages you posted in shared workspaces, shown as “Former member”"]}
          blockers={
            owner === "yes"
              ? [
                  {
                    id: "ws",
                    label: "You own the workspace Harbor Labs",
                    description: "6 other people use it. Make one of them owner, or delete the workspace.",
                    action: (
                      <a href="#transfer" onClick={(e) => (e.preventDefault(), setOwner("no"))} className={buttonClass("secondary", "sm")}>
                        Transfer ownership
                      </a>
                    ),
                  },
                ]
              : []
          }
          onExport={async () => {
            await sleep(1600);
            return { ok: true };
          }}
          onDelete={async () => {
            await sleep(1100);
            return { ok: true, scheduledFor: "2027-01-11T09:00:00Z" };
          }}
          onRestore={async () => {
            await sleep(900);
            return { ok: true };
          }}
          onSignOut={() => {}}
          onContinue={() => (setStep("review"), setVisit((v) => v + 1))}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Step">
            <SegmentedControl
              aria-label="Step"
              size="sm"
              value={step}
              onValueChange={(v) => setStep(v as DeleteAccountStep)}
              options={[
                { value: "review", label: "Review" },
                { value: "reason", label: "Reason" },
                { value: "confirm", label: "Confirm" },
                { value: "scheduled", label: "Scheduled" },
                { value: "restored", label: "Restored" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Owns a workspace">
            <SegmentedControl aria-label="Owns a workspace" size="sm" value={owner} onValueChange={(v) => (setOwner(v as "yes" | "no"), setStep("review"))} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
