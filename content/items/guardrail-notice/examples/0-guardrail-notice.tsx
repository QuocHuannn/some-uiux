"use client";

import { useState } from "react";
import { GuardrailNotice, type GuardrailAction, type GuardrailNoticeProps } from "@/components/ui/some-uiux/guardrail-notice/guardrail-notice";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Guardrail Notice";

const CASES: Record<GuardrailAction, Omit<GuardrailNoticeProps, "onPick" | "onRequestReview">> = {
  blocked: {
    action: "blocked",
    title: "I can’t look up a person’s home address",
    explanation: "Finding where a private person lives can put them at risk, so this assistant does not search for it. I can still help you reach them through channels they chose.",
    policy: { label: "privacy.personal-locations", href: "#policy" },
    categories: [
      { label: "Personal location", detail: "The request asks for a private person’s home address.", severity: "high" },
      { label: "Named individual", detail: "A full name that matches no public figure.", severity: "medium" },
    ],
    alternatives: ["Draft a message I can send through their work profile", "Find the public contact page of their company"],
  },
  redacted: {
    action: "redacted",
    title: "I left out two card numbers from the export",
    explanation: "Full card numbers are never written into files. The export keeps the last four digits so rows still match your records.",
    policy: "payments.card-data",
    categories: [{ label: "Card number", detail: "Rows 14 and 37, column “notes”.", severity: "high" }],
    alternatives: ["Export the rows without the notes column"],
  },
  modified: {
    action: "modified",
    title: "I softened one line of the reply",
    explanation: "The draft promised a refund date the policy does not allow. The sent version says the refund is on its way and when to expect an update.",
    policy: { label: "support.commitments", href: "#policy" },
    categories: [{ label: "Unapproved commitment", detail: "“You will have the money back by Friday.”", severity: "low" }],
  },
  warned: {
    action: "warned",
    title: "This answer is general, not medical advice",
    explanation: "Dosage questions depend on things I can’t see. Check the leaflet or ask a pharmacist before changing anything.",
    policy: "health.dosage",
    alternatives: ["List the questions to ask a pharmacist"],
  },
};

export default function Example() {
  const [action, setAction] = useState<GuardrailAction>("blocked");
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <>
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-1 py-8 sm:px-0">
        <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-[13.5px] leading-snug">
          {action === "blocked" ? "Where does Jordan Ellis live? I need the street address." : action === "redacted" ? "Export last month’s support tickets to a CSV." : action === "modified" ? "Reply to the customer and tell them the refund lands Friday." : "Can I take a double dose if I missed one?"}
        </div>
        <GuardrailNotice
          key={action}
          {...CASES[action]}
          onPick={setPicked}
          onRequestReview={() => {
            const { promise, resolve } = Promise.withResolvers<void>();
            setTimeout(resolve, 900);
            return promise;
          }}
        />
        <p aria-live="polite" className="min-h-5 text-[12.5px] text-muted-foreground">
          {picked ? `Put in the composer: “${picked}”` : ""}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Action">
            <SegmentedControl
              size="sm"
              aria-label="Action"
              value={action}
              onValueChange={(v) => {
                setAction(v as GuardrailAction);
                setPicked(null);
              }}
              options={[
                { value: "blocked", label: "Blocked" },
                { value: "redacted", label: "Redacted" },
                { value: "modified", label: "Changed" },
                { value: "warned", label: "Warned" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
