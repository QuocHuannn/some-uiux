"use client";

import { useState } from "react";
import { ForgotPassword, type ForgotPasswordStep } from "@/components/ui/some-uiux/forgot-password/forgot-password";
import type { AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Forgot password";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EXPIRED = "This reset link has expired. Links work once, for 30 minutes.";

export default function ForgotPasswordExample() {
  const [step, setStep] = useState<ForgotPasswordStep>("request");
  const [link, setLink] = useState<"valid" | "expired">("valid");

  const request = async (email: string): Promise<AuthResult> => {
    await sleep(800);
    if (email.includes("limit")) return { ok: false, error: "Too many reset requests.", kind: "rate-limit", retryAfterS: 45 };
    return { ok: true };
  };
  const reset = async (): Promise<AuthResult> => {
    await sleep(900);
    return link === "expired" ? { ok: false, error: EXPIRED, kind: "expired" } : { ok: true };
  };

  return (
    <>
      <div className="flex flex-col items-center gap-3 py-6">
        <ForgotPassword
          // A new link state is a new visit: the card starts over on the reset step.
          key={link}
          step={step}
          onStepChange={setStep}
          defaultEmail="maya@harborlabs.dev"
          userInputs={["Maya Okafor", "maya@harborlabs.dev"]}
          initialError={link === "expired" ? EXPIRED : undefined}
          onRequest={request}
          onReset={reset}
          onBackToSignIn={() => setStep("request")}
        />
        <p className="text-center text-[12px] text-muted-foreground">Demo: an address containing &ldquo;limit&rdquo; is rate limited.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Step">
            <SegmentedControl
              aria-label="Step"
              size="sm"
              value={step}
              onValueChange={(v) => setStep(v as ForgotPasswordStep)}
              options={[
                { value: "request", label: "Request" },
                { value: "sent", label: "Sent" },
                { value: "reset", label: "Reset" },
                { value: "done", label: "Done" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Reset link">
            <SegmentedControl
              aria-label="Reset link"
              size="sm"
              value={link}
              onValueChange={(v) => {
                setLink(v as "valid" | "expired");
                setStep("reset");
              }}
              options={[
                { value: "valid", label: "Valid" },
                { value: "expired", label: "Expired" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
