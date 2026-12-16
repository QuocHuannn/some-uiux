"use client";

import { useState } from "react";
import { AuthCard } from "@/components/ui/some-uiux/blocks/auth/auth-card";
import type { AuthLookupResult, AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { AuthSplit, authSplitFormClass } from "@/components/ui/some-uiux/auth-split/auth-split";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Email first, then password";
export const flush = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Larkfield is a fictional field-survey app; its two crew members below are the accounts this demo knows.
const CREW: Record<string, { name: string; avatar?: string }> = {
  "tomas@larkfield.org": { name: "Tomás Ortega", avatar: "/demo/avatars/tomas-ortega.svg" },
  "linh@larkfield.org": { name: "Linh Tran" },
};
const PASSWORD = "saltmarsh-9";

const Logo = () => (
  <span className="flex items-center gap-2 text-[14px] font-semibold">
    <span className="grid size-6 place-items-center rounded-full bg-foreground text-background">
      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M3 11c2-4 4-6 5-6s3 2 5 6" />
      </svg>
    </span>
    Larkfield
  </span>
);

const Key = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="5.5" cy="10.5" r="2.75" />
    <path d="m7.5 8.5 5.5-5.5M11 5l1.75 1.75" />
  </svg>
);

const footerLink = "rounded-sm underline-offset-[3px] hover:text-foreground hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring";

type Lookup = "found" | "missing";

export default function AuthSplitPasswordExample() {
  const [lookupMode, setLookupMode] = useState<Lookup>("found");
  const [signedIn, setSignedIn] = useState<string | null>(null);
  const [run, setRun] = useState(0);

  const lookup = async (email: string): Promise<AuthLookupResult> => {
    await sleep(650);
    if (lookupMode === "missing") return { ok: false, kind: "invalid", error: "No Larkfield account uses that address. Check it for typos, or ask your crew lead for an invite." };
    return { ok: true, account: CREW[email.toLowerCase()] };
  };
  const checkPassword = async (email: string, password: string): Promise<AuthResult> => {
    await sleep(700);
    if (password !== PASSWORD) return { ok: false, kind: "invalid", error: "That password does not match. Try again or send yourself a reset link." };
    setSignedIn(email);
    return { ok: true };
  };
  const reset = async (): Promise<AuthResult> => {
    await sleep(600);
    return { ok: true };
  };
  const sso = async (): Promise<AuthResult> => {
    await sleep(700);
    return { ok: false, error: "Nothing is connected in this demo, so single sign-on stops here." };
  };

  return (
    <>
      <div className="h-[680px] overflow-hidden rounded-b-2xl border-t">
        <AuthSplit
          fill="parent"
          className="h-full"
          media={{ src: "/demo/workspace/harbour-morning.webp", position: "40% center" }}
          logo={<Logo />}
          topRight={
            <>
              Joining a crew?{" "}
              <a href="#invite" onClick={(e) => e.preventDefault()} className={`font-medium text-foreground ${footerLink}`}>
                Use your invite
              </a>
            </>
          }
          footer={["Terms", "Privacy", "Status"].map((t) => (
            <a key={t} href={`#${t.toLowerCase()}`} onClick={(e) => e.preventDefault()} className={footerLink}>
              {t}
            </a>
          ))}
        >
          {signedIn ? (
            <div className="grid w-full max-w-[360px] gap-3 text-center" role="status">
              <p className="text-[19px] font-semibold tracking-[-0.01em]">You are in</p>
              <p className="text-[13.5px] text-muted-foreground">
                Signed in as <span className="font-medium text-foreground">{signedIn}</span>. A real app would open the survey map now.
              </p>
              <button
                type="button"
                onClick={() => (setSignedIn(null), setRun((n) => n + 1))}
                className={`mx-auto text-[13px] text-muted-foreground underline ${footerLink}`}
              >
                Sign out and try again
              </button>
            </div>
          ) : (
            <AuthCard
              key={`${run}-${lookupMode}`}
              className={authSplitFormClass}
              delivery="password"
              title="Sign in to Larkfield"
              description="Start with the email your crew lead invited."
              defaultEmail="tomas@larkfield.org"
              providers={[{ id: "sso", label: "Single sign-on", icon: <Key /> }]}
              onProvider={sso}
              onLookup={lookup}
              onPassword={checkPassword}
              onForgotPassword={reset}
              passwordHint={<>This demo accepts {PASSWORD}.</>}
            />
          )}
        </AuthSplit>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Lookup">
            <SegmentedControl
              aria-label="Lookup"
              size="sm"
              value={lookupMode}
              onValueChange={(v) => setLookupMode(v as Lookup)}
              options={[
                { value: "found", label: "Account found" },
                { value: "missing", label: "No account" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
