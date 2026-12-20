"use client";

import { useEffect, useRef, useState } from "react";
import { AuthCard } from "@/components/ui/some-uiux/blocks/auth/auth-card";
import type { AuthLookupResult, AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { AuthSplit, authSplitFormClass } from "@/components/ui/some-uiux/auth-split/auth-split";
import { Avatar } from "@/components/ui/some-uiux/avatar";

export const title = "Glass artwork with a quiet corner";
export const flush = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Oarlock is a fictional boat-booking app for rowing clubs. The artwork (glass arches over sea-green light, one light
// and one dark version) was made for this kit; media.calm sets the quote on a wash of the page colour, not a scrim.
const Logo = () => (
  <span className="flex items-center gap-2 text-[14px] font-semibold">
    <span className="grid size-6 place-items-center rounded-full bg-foreground text-background">
      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M2.5 13.5 13.5 2.5M9.5 2.5h4v4" />
      </svg>
    </span>
    Oarlock
  </span>
);

const Passkey = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="6" cy="5" r="2.5" />
    <path d="M1.75 13.5c.5-2.4 2.2-3.75 4.25-3.75 1 0 1.9.3 2.6.85M11.5 8.25v5.25M11.5 13.5l1.25-1.25M11.5 11l1-1" />
  </svg>
);

const PASSWORD = "early-outing";
const footerLink = "rounded-sm underline-offset-[3px] hover:text-foreground hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring";

export default function GlassArtworkExample() {
  const [signedIn, setSignedIn] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  // Signing in replaces the form, and signing out brings a fresh one: focus follows to the new content each time.
  const doneRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    (signedIn ? doneRef : formRef).current?.focus();
  }, [signedIn]);

  const lookup = async (): Promise<AuthLookupResult> => {
    await sleep(600);
    return { ok: true, account: { name: "Wen Okafor" } };
  };
  const checkPassword = async (email: string, password: string): Promise<AuthResult> => {
    await sleep(700);
    if (password !== PASSWORD) return { ok: false, kind: "invalid", error: "That password does not match this account. Try again, or send yourself a reset link." };
    moved.current = true;
    setSignedIn(email);
    return { ok: true };
  };
  const reset = async (): Promise<AuthResult> => {
    await sleep(600);
    return { ok: true };
  };
  const passkey = async (): Promise<AuthResult> => {
    await sleep(700);
    return { ok: false, error: "This demo has no passkeys saved, so use your email instead." };
  };

  return (
    <div className="h-[700px] overflow-hidden rounded-b-2xl border-t">
      <AuthSplit
        fill="parent"
        className="h-full"
        media={{ src: "/demo/auth/glass-arches-light.webp", srcDark: "/demo/auth/glass-arches-dark.webp", position: "70% 0%", calm: true }}
        quote={{
          quote: "Booking a boat used to mean a group chat at five in the morning. Now the crews sign in, take a shell and are on the water by six.",
          name: "Wen Okafor",
          role: "Captain, Lower Reach Rowing Club",
          avatar: <Avatar size="sm" label="Wen Okafor" decorative />,
        }}
        logo={<Logo />}
        topRight={
          <>
            New club?{" "}
            <a href="#register" onClick={(e) => e.preventDefault()} className={`font-medium text-foreground ${footerLink}`}>
              Register it
            </a>
          </>
        }
        footer={["Terms", "Privacy", "Help"].map((t) => (
          <a key={t} href={`#${t.toLowerCase()}`} onClick={(e) => e.preventDefault()} className={footerLink}>
            {t}
          </a>
        ))}
      >
        {signedIn ? (
          <div ref={doneRef} tabIndex={-1} className="grid w-full max-w-[360px] gap-3 rounded-md text-center outline-none" role="status">
            <p className="text-[19px] font-semibold tracking-[-0.01em]">On the water</p>
            <p className="text-[13.5px] text-muted-foreground">
              Signed in as <span className="font-medium text-foreground">{signedIn}</span>. A real app would open this week&apos;s boat sheet now.
            </p>
            <button type="button" onClick={() => (setSignedIn(null), setRun((n) => n + 1))} className={`mx-auto text-[13px] text-muted-foreground underline ${footerLink}`}>
              Sign out and try again
            </button>
          </div>
        ) : (
          <div ref={formRef} tabIndex={-1} className="w-full max-w-[360px] outline-none">
          <AuthCard
            key={run}
            className={authSplitFormClass}
            delivery="password"
            title="Sign in to Oarlock"
            description="Use the address your club captain added."
            defaultEmail="wen@lowerreach.club"
            providers={[{ id: "passkey", label: "Use a passkey", icon: <Passkey /> }]}
            onProvider={passkey}
            onLookup={lookup}
            onPassword={checkPassword}
            onForgotPassword={reset}
            passwordHint={<>This demo accepts {PASSWORD}.</>}
          />
          </div>
        )}
      </AuthSplit>
    </div>
  );
}
