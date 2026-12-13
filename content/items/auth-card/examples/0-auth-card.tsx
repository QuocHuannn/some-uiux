"use client";

import { useEffect, useRef, useState } from "react";
import { AuthCard } from "@/components/ui/some-uiux/blocks/auth/auth-card";
import type { AuthDelivery, AuthMode, AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Auth card";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DEMO_ERROR: AuthResult = { ok: false, error: "This is a demo: no OAuth app is connected." };

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const link = "underline underline-offset-[3px] hover:text-foreground";

export default function AuthCardExample() {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [delivery, setDelivery] = useState<AuthDelivery>("code");
  const [oauth, setOauth] = useState(true);
  const [signedIn, setSignedIn] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  // Other cards on this page also autofocus their email field; the last one mounted wins, so take focus back once they have.
  useEffect(() => {
    const id = setTimeout(() => stage.current?.querySelector<HTMLInputElement>("input[type=email]")?.focus({ preventScroll: true }), 600);
    return () => clearTimeout(id);
  }, []);

  const sendCode = async (email: string): Promise<AuthResult> => {
    await sleep(700);
    return email.includes("limit") ? { ok: false, error: "Too many attempts. Try again in 45s.", kind: "rate-limit", retryAfterS: 45 } : { ok: true };
  };
  const verify = async (email: string, code: string): Promise<AuthResult> => {
    await sleep(600);
    if (code !== "123456") return { ok: false, error: "That code is not right. Check it and try again.", kind: "invalid" };
    setSignedIn(email);
    return { ok: true };
  };
  const social = async (): Promise<AuthResult> => {
    await sleep(800);
    return DEMO_ERROR;
  };

  return (
    <>
      <div ref={stage} className="flex flex-col items-center gap-3 py-6">
        {signedIn ? (
          <div className="grid w-full max-w-[400px] justify-items-center gap-3 rounded-2xl border bg-card p-8 text-center">
            <p className="text-[15px] font-medium">Signed in as {signedIn}.</p>
            <button type="button" onClick={() => setSignedIn(null)} className="text-[13px] underline underline-offset-[3px]">
              Start over
            </button>
          </div>
        ) : (
          <AuthCard
            // A new delivery is a new card: its steps and timers start over.
            key={delivery}
            mode={mode}
            onModeChange={setMode}
            delivery={delivery}
            description={mode === "sign-in" ? "Welcome back to Northwind." : "Start your 14-day trial. No card needed."}
            providers={oauth ? ["github", "google"] : []}
            onSendCode={sendCode}
            onVerify={verify}
            onSocial={social}
            terms={
              <>
                By creating an account you agree to the{" "}
                <a href="#terms" className={link} onClick={(e) => e.preventDefault()}>
                  Terms
                </a>{" "}
                and{" "}
                <a href="#privacy" className={link} onClick={(e) => e.preventDefault()}>
                  Privacy Policy
                </a>
                .
              </>
            }
          />
        )}
        <p className="text-center text-[12px] text-muted-foreground">Demo: any address works and the code is 123456. Put &quot;limit&quot; in the address to see the rate limit.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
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
          <PanelRow label="Delivery">
            <SegmentedControl
              aria-label="Delivery"
              size="sm"
              value={delivery}
              onValueChange={(v) => setDelivery(v as AuthDelivery)}
              options={[
                { value: "code", label: "Code" },
                { value: "link", label: "Magic link" },
                { value: "both", label: "Link + code" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={oauth} icon={oauth ? <Check /> : undefined} className={oauth ? PRESSED : UNPRESSED} onClick={() => setOauth((o) => !o)}>
            OAuth
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
