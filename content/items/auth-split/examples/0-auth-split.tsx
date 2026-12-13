"use client";

import { useState } from "react";
import { AuthCard } from "@/components/ui/some-uiux/blocks/auth/auth-card";
import type { AuthMode, AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { AuthSplit, authSplitFormClass } from "@/components/ui/some-uiux/auth-split/auth-split";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Auth split";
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

const Lock = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.25" y="7" width="9.5" height="6.5" rx="1.75" />
    <path d="M5.25 7V5.25a2.75 2.75 0 0 1 5.5 0V7" />
  </svg>
);

type Panel = "both" | "photo" | "quote";

const QUOTE = {
  quote: "We moved the Monday review out of a forty-tab spreadsheet. The first week it gave the whole team an hour back.",
  name: "Ana Costa",
  role: "Head of Operations, Lumen Freight",
  avatar: <Avatar size="sm" label="Ana Costa" src="/demo/avatars/ana-costa.svg" decorative />,
};

const footerLink = "rounded-sm underline-offset-[3px] hover:text-foreground hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring";

export default function AuthSplitExample() {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [panel, setPanel] = useState<Panel>("both");
  const [side, setSide] = useState<"start" | "end">("end");

  const send = async (): Promise<AuthResult> => {
    await sleep(700);
    return { ok: true };
  };
  const verify = async (_email: string, code: string): Promise<AuthResult> => {
    await sleep(600);
    return code === "123456" ? { ok: true } : { ok: false, error: "That code is not right. Try 123456 in this demo.", kind: "invalid" };
  };
  const sso = async (): Promise<AuthResult> => {
    await sleep(800);
    return { ok: false, error: "This is a demo: no SSO connection is set up." };
  };

  return (
    <>
      <div className="h-[680px] overflow-hidden rounded-b-2xl border-t">
        <AuthSplit
          fill="parent"
          className="h-full"
          side={side}
          media={panel === "quote" ? undefined : { src: "/demo/marketing/template-studio-landing/ridges.webp", position: "30% center" }}
          quote={panel === "photo" ? undefined : QUOTE}
          logo={<Logo />}
          topRight={
            mode === "sign-in" ? (
              <>
                New here?{" "}
                <button type="button" onClick={() => setMode("sign-up")} className={`font-medium text-foreground ${footerLink}`}>
                  Create an account
                </button>
              </>
            ) : (
              <>
                Have an account?{" "}
                <button type="button" onClick={() => setMode("sign-in")} className={`font-medium text-foreground ${footerLink}`}>
                  Sign in
                </button>
              </>
            )
          }
          footer={["Terms", "Privacy", "Help"].map((t) => (
            <a key={t} href={`#${t.toLowerCase()}`} onClick={(e) => e.preventDefault()} className={footerLink}>
              {t}
            </a>
          ))}
        >
          <AuthCard
            className={authSplitFormClass}
            mode={mode}
            description={mode === "sign-in" ? "Welcome back. We'll email you a sign-in code." : "Start a 14-day trial. No card needed."}
            providers={[{ id: "sso", label: "Single sign-on", icon: <Lock /> }]}
            onSendCode={send}
            onVerify={verify}
            onProvider={sso}
            terms={
              <>
                By creating an account you agree to the{" "}
                <a href="#terms" onClick={(e) => e.preventDefault()} className="underline underline-offset-[3px] hover:text-foreground">
                  Terms
                </a>{" "}
                and{" "}
                <a href="#privacy" onClick={(e) => e.preventDefault()} className="underline underline-offset-[3px] hover:text-foreground">
                  Privacy Policy
                </a>
                .
              </>
            }
          />
        </AuthSplit>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Panel">
            <SegmentedControl
              aria-label="Panel"
              size="sm"
              value={panel}
              onValueChange={(v) => setPanel(v as Panel)}
              options={[
                { value: "both", label: "Photo + quote" },
                { value: "photo", label: "Photo" },
                { value: "quote", label: "Quote" },
              ]}
            />
          </PanelRow>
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
          <PanelRow label="Mode">
            <SegmentedControl
              aria-label="Mode"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as AuthMode)}
              options={[
                { value: "sign-in", label: "Sign in" },
                { value: "sign-up", label: "Sign up" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
