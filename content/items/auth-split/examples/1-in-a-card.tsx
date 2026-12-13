"use client";

import { useState } from "react";
import { AuthCard } from "@/components/ui/some-uiux/blocks/auth/auth-card";
import type { AuthMode, AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { AuthSplit, authSplitFormClass } from "@/components/ui/some-uiux/auth-split/auth-split";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "In a card";
export const flush = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const Logo = () => (
  <span className="flex items-center gap-2 text-[14px] font-semibold">
    <span className="grid size-6 place-items-center rounded-md bg-foreground text-background">
      <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
        <path d="M8 1.5 14.5 8 8 14.5 1.5 8z" />
      </svg>
    </span>
    Northwind
  </span>
);

const link = "rounded-sm underline underline-offset-[3px] hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring";

export default function AuthSplitCardExample() {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [side, setSide] = useState<"start" | "end">("end");

  const send = async (): Promise<AuthResult> => {
    await sleep(700);
    return { ok: true };
  };
  const verify = async (_email: string, code: string): Promise<AuthResult> => {
    await sleep(600);
    return code === "123456" ? { ok: true } : { ok: false, error: "That code is not right. Try 123456 in this demo.", kind: "invalid" };
  };

  return (
    <>
      <div className="overflow-hidden rounded-b-2xl border-t">
        <AuthSplit
          variant="card"
          fill="parent"
          side={side}
          logo={<Logo />}
          media={{ src: "/demo/marketing/template-studio-landing/marble.webp", position: "center 35%" }}
          footer={
            <>
              By continuing you agree to our{" "}
              <a href="#terms" onClick={(e) => e.preventDefault()} className={link}>
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="#privacy" onClick={(e) => e.preventDefault()} className={link}>
                Privacy Policy
              </a>
              .
            </>
          }
        >
          <AuthCard
            className={authSplitFormClass}
            mode={mode}
            onModeChange={setMode}
            delivery="both"
            title={mode === "sign-in" ? "Welcome back" : "Create your account"}
            description={mode === "sign-in" ? "Sign in to your Northwind workspace." : "Two minutes, no card needed."}
            onSendCode={send}
            onVerify={verify}
          />
        </AuthSplit>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Side">
            <SegmentedControl
              aria-label="Side"
              size="sm"
              value={side}
              onValueChange={(v) => setSide(v as "start" | "end")}
              options={[
                { value: "end", label: "Right" },
                { value: "start", label: "Left" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
