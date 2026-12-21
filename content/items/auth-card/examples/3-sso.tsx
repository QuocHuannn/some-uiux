"use client";

import { useState } from "react";
import { AuthCard } from "@/components/ui/some-uiux/blocks/auth/auth-card";
import { emailDomain, type AuthLookupResult, type AuthResult, type AuthSso } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Single sign-on by domain";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Made-up company domains and the sign-in each one uses. Any other address gets the password step. */
const DIRECTORY: Record<string, AuthSso> = {
  "tidewater.example": { name: "Tidewater Sign-in", detail: "Tidewater staff sign in with their company account." },
  "orchard.example": { name: "Orchard Access", allowPassword: true },
  "quarry.example": { name: "Quarry Identity" },
};

const START = { enforced: "mara.lindqvist@tidewater.example", optional: "devi@orchard.example", none: "sam.okafor@fernmail.example" } as const;
type Start = keyof typeof START;

export default function AuthCardSsoExample() {
  const [start, setStart] = useState<Start>("enforced");
  const [signedIn, setSignedIn] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  const lookup = async (email: string): Promise<AuthLookupResult> => {
    await sleep(500);
    const sso = DIRECTORY[emailDomain(email)];
    return sso ? { ok: true, sso } : { ok: true };
  };
  const redirect = async (email: string, sso: AuthSso): Promise<AuthResult> => {
    await sleep(1100);
    // The third domain stands for a provider that is down, to show the error state.
    if (sso.name === "Quarry Identity") return { ok: false, error: "Quarry Identity did not answer. Try again in a minute.", kind: "network" };
    setSignedIn(`${email} through ${sso.name}`);
    return { ok: true };
  };
  const password = async (email: string, typed: string): Promise<AuthResult> => {
    await sleep(600);
    if (typed !== "lantern") return { ok: false, error: "That password is not right.", kind: "invalid" };
    setSignedIn(`${email} with a password`);
    return { ok: true };
  };

  const pick = (v: Start) => {
    setStart(v);
    setSignedIn(null);
    setRound((n) => n + 1);
  };

  return (
    <>
      <div className="flex flex-col items-center gap-3 py-6">
        {signedIn ? (
          <div className="grid w-full max-w-[400px] justify-items-center gap-3 rounded-2xl border bg-card p-8 text-center">
            <p className="text-[15px] font-medium break-words">Signed in as {signedIn}.</p>
            <button
              type="button"
              autoFocus
              onClick={() => pick(start)}
              className="rounded-[4px] text-[13px] underline underline-offset-[3px] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
            >
              Start over
            </button>
          </div>
        ) : (
          <AuthCard
            key={`${start}-${round}`}
            delivery="password"
            description="Use your work email. Company accounts go to their own sign-in."
            defaultEmail={START[start]}
            onLookup={lookup}
            onSso={redirect}
            onPassword={password}
            passwordHint="Demo password: lantern"
          />
        )}
        <p className="max-w-[400px] text-center text-[12px] text-muted-foreground">
          Demo: @tidewater.example only signs in through its provider, @orchard.example also allows a password, and @quarry.example shows a provider that is down. Any other address asks for a password.
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Address">
            <SegmentedControl
              aria-label="Address"
              size="sm"
              value={start}
              onValueChange={(v) => pick(v as Start)}
              options={[
                { value: "enforced", label: "SSO only" },
                { value: "optional", label: "SSO or password" },
                { value: "none", label: "No SSO" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
