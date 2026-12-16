"use client";

import { useState } from "react";
import { AuthCard } from "@/components/ui/some-uiux/blocks/auth/auth-card";
import { AuthPage, authGlassClass } from "@/components/ui/some-uiux/blocks/auth/auth-page";
import type { AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Immersive page";
export const flush = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Driftwood is a fictional photo journal; the page signs readers in with a link, no password.
const Logo = () => (
  <span className="flex items-center gap-2 text-[14px] font-semibold">
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M3 13c3-1 5-4 7-4s4 3 7 4M5 16h10" />
    </svg>
    Driftwood
  </span>
);

const Fingerprint = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
    <path d="M4.5 12.5c.8-1.2 1-2.6 1-4.5a2.5 2.5 0 0 1 5 0c0 1.2-.1 2.4-.4 3.5M8 8c0 2.2-.4 4-1.4 5.5M3 9.5V8a5 5 0 0 1 9.4-2.4M12.9 8.5c0 1.3-.2 2.6-.6 3.8" />
  </svg>
);
const Building = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 13.5V3.5h6.5v10M9.5 6.5h3.5v7M2 13.5h12M5.25 6h1.5M5.25 8.5h1.5M5.25 11h1.5" />
  </svg>
);

const footerLink = "rounded-sm underline-offset-[3px] hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-white";

type Backdrop = "scene" | "photo";
type Send = "ok" | "limit";

export default function AuthImmersiveExample() {
  const [backdrop, setBackdrop] = useState<Backdrop>("scene");
  const [sendMode, setSendMode] = useState<Send>("ok");

  const send = async (): Promise<AuthResult> => {
    await sleep(750);
    return sendMode === "ok" ? { ok: true } : { ok: false, kind: "rate-limit", error: "Three links went out in the last few minutes.", retryAfterS: 40 };
  };
  const provider = async (): Promise<AuthResult> => {
    await sleep(650);
    return { ok: false, error: "This demo has no identity provider behind it." };
  };

  return (
    <>
      <div className="h-[660px] overflow-hidden rounded-b-2xl border-t">
        <AuthPage
          variant="immersive"
          fill="parent"
          className="h-full"
          backdrop={backdrop === "photo" ? { src: "/demo/workspace/bridge-dusk.webp", position: "center 60%" } : undefined}
          logo={<Logo />}
          topRight={
            <>
              New to Driftwood?{" "}
              <a href="#join" onClick={(e) => e.preventDefault()} className={`font-medium text-white ${footerLink}`}>
                Start a journal
              </a>
            </>
          }
          footer={["Terms", "Privacy"].map((t) => (
            <a key={t} href={`#${t.toLowerCase()}`} onClick={(e) => e.preventDefault()} className={footerLink}>
              {t}
            </a>
          ))}
        >
          <AuthCard
            key={sendMode}
            className={authGlassClass}
            delivery="link"
            title="Back to your journal"
            description="Type your email and we send a one-time link to open on this device."
            providers={[
              { id: "passkey", label: "Passkey", icon: <Fingerprint /> },
              { id: "work", label: "Work account", icon: <Building /> },
            ]}
            onSendCode={send}
            onProvider={provider}
            codeTtlMinutes={20}
          />
        </AuthPage>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Backdrop">
            <SegmentedControl
              aria-label="Backdrop"
              size="sm"
              value={backdrop}
              onValueChange={(v) => setBackdrop(v as Backdrop)}
              options={[
                { value: "scene", label: "Drawn scene" },
                { value: "photo", label: "Photo" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Sending">
            <SegmentedControl
              aria-label="Sending"
              size="sm"
              value={sendMode}
              onValueChange={(v) => setSendMode(v as Send)}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "limit", label: "Rate limited" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
