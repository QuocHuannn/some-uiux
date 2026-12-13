"use client";

import { useRef, useState } from "react";
import { VerifyEmail } from "@/components/ui/some-uiux/verify-email/verify-email";
import type { AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Verify email";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EMAIL = "maya@harborlabs.dev";
const TRIES = 3;

export default function VerifyEmailExample() {
  const [method, setMethod] = useState<"code" | "link">("code");
  const [run, setRun] = useState(0);
  const tries = useRef(TRIES);
  const checks = useRef(0);

  const restart = (next = method) => {
    tries.current = TRIES;
    checks.current = 0;
    setMethod(next);
    setRun((r) => r + 1);
  };

  const verify = async (code: string): Promise<AuthResult> => {
    await sleep(700);
    if (code === "246810") return { ok: true };
    if (code === "000000") return { ok: false, error: "That code has expired. Send a new one.", kind: "expired" };
    tries.current -= 1;
    if (tries.current <= 0) return { ok: false, error: "Too many wrong codes. Send a new code to try again.", kind: "locked" };
    return { ok: false, error: `That code isn't right. ${tries.current} ${tries.current === 1 ? "try" : "tries"} left.`, kind: "invalid" };
  };
  const resend = async (): Promise<AuthResult> => {
    await sleep(700);
    tries.current = TRIES;
    return { ok: true };
  };
  const check = async (): Promise<AuthResult> => {
    await sleep(800);
    checks.current += 1;
    return checks.current > 1 ? { ok: true } : { ok: false, error: "We haven't seen the link opened yet. Open it from the email, then try again." };
  };

  return (
    <>
      <div className="flex flex-col items-center gap-3 py-6">
        <VerifyEmail
          key={`${method}-${run}`}
          email={EMAIL}
          method={method}
          onVerify={verify}
          onCheck={check}
          onResend={resend}
          onChangeEmail={() => restart()}
          onContinue={() => restart()}
          continueLabel="Go to your workspace"
        />
        <p className="max-w-[400px] text-center text-[12px] text-pretty text-muted-foreground">
          {method === "code"
            ? "Demo: 246810 is right, 000000 has expired, three wrong codes lock it until you resend."
            : "Demo: the first check says the link wasn't opened yet; the second goes through."}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Method">
            <SegmentedControl
              aria-label="Method"
              size="sm"
              value={method}
              onValueChange={(v) => restart(v as "code" | "link")}
              options={[
                { value: "code", label: "Code" },
                { value: "link", label: "Link" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Demo">
            <Button size="xs" variant="secondary" onClick={() => restart()}>
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
