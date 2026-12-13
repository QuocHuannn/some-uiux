"use client";

import { useEffect, useRef, useState } from "react";
import { AuthCard } from "@/components/ui/some-uiux/blocks/auth/auth-card";
import { AuthPage } from "@/components/ui/some-uiux/blocks/auth/auth-page";
import type { AuthMode, AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Auth page";
export const flush = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DEMO_ERROR: AuthResult = { ok: false, error: "This is a demo: no OAuth app is connected." };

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

const POINTS = ["Funnels and retention without SQL", "Warehouse sync every night", "Alerts in team chat when a metric moves"];
const footerLink = "hover:text-foreground hover:underline underline-offset-[3px]";

export default function AuthPageExample() {
  const [variant, setVariant] = useState<"split" | "centered">("split");
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const stage = useRef<HTMLDivElement>(null);

  // The email field starts focused, like the card on its own.
  useEffect(() => {
    const focus = () => stage.current?.querySelector<HTMLInputElement>("input[type=email]")?.focus({ preventScroll: true });
    focus();
    const id = setTimeout(focus, 600);
    return () => clearTimeout(id);
  }, []);

  const sendCode = async (): Promise<AuthResult> => {
    await sleep(700);
    return { ok: true };
  };
  const demo = async (): Promise<AuthResult> => {
    await sleep(800);
    return DEMO_ERROR;
  };

  return (
    <>
      <div ref={stage} className="h-[640px] overflow-hidden rounded-b-2xl border-t">
        <AuthPage
          fill="parent"
          className="h-full"
          variant={variant}
          logo={<Logo />}
          topRight={
            mode === "sign-in" ? (
              <button type="button" onClick={() => setMode("sign-up")} className="underline-offset-[3px] hover:text-foreground hover:underline">
                Create an account
              </button>
            ) : (
              <>
                Have an account?{" "}
                <button type="button" onClick={() => setMode("sign-in")} className="font-medium text-foreground underline-offset-[3px] hover:underline">
                  Sign in
                </button>
              </>
            )
          }
          aside={{
            eyebrow: "Northwind Analytics",
            headline: "Every metric your team ships against, in one place.",
            description: "Dashboards, funnels and alerts for product teams. Sign in to pick up where you left off.",
            points: POINTS.map((text) => ({ text })),
            bottom: "Northwind is a fictional product used for this demo.",
          }}
          footer={["Terms", "Privacy", "Help"].map((t) => (
            <a key={t} href={`#${t.toLowerCase()}`} onClick={(e) => e.preventDefault()} className={footerLink}>
              {t}
            </a>
          ))}
        >
          <AuthCard
            mode={mode}
            onModeChange={setMode}
            providers={["google", "microsoft", { id: "sso", label: "SSO", icon: <Lock /> }]}
            onSendCode={sendCode}
            onSocial={demo}
            onProvider={demo}
          />
        </AuthPage>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "split" | "centered")}
              options={[
                { value: "split", label: "Split" },
                { value: "centered", label: "Centered" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
