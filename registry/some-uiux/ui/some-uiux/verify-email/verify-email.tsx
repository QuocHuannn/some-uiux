"use client";
/**
 * Adapted from akash3444/calmui (MIT, © 2025 Calm UI) src/registry/blocks/base/verification-01 @cfc6171.
 *
 * VerifyEmail: the "confirm your address" step after sign-up. "code": a one-time code that is checked as soon as the last
 * digit is in (a wrong code shakes, clears and says why; an expired one offers a new code at once; too many tries lock the
 * input). "link": the email carries a link, and an "I've clicked the link" button asks the app whether it went through.
 * Both resend with a countdown, let the user change the address, and end on a verified state with a Continue action.
 *
 * No auth logic inside: onVerify, onCheck and onResend resolve to an AuthResult.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button, buttonClass } from "../button";
import { OtpInput } from "../otp-input";
import { cleanCode, formatCountdown, inboxFor, settle, type AuthResult } from "../blocks/auth/auth-utils";

export interface VerifyEmailProps {
  /** The address being confirmed. */
  email: string;
  /** What the email carries. Default "code". */
  method?: "code" | "link";
  /** Checks a code (method "code"). kind "expired" enables resend at once; kind "locked" disables the input. */
  onVerify?: (code: string) => Promise<AuthResult>;
  /** Asks the server whether the link was opened (method "link"). Resolve an error while it was not. */
  onCheck?: () => Promise<AuthResult>;
  /** Sends a new code or link. kind "rate-limit" with retryAfterS locks it with a countdown. */
  onResend: () => Promise<AuthResult>;
  /** Shows "Change email". The app goes back to the form that set the address. */
  onChangeEmail?: () => void;
  /** Verified, controlled: set it when the app learns another way (the link was opened in another tab). */
  verified?: boolean;
  /** Called once the address is verified. */
  onVerified?: () => void;
  /** The action on the verified state: a link with continueHref, a button with onContinue. */
  continueHref?: string;
  onContinue?: () => void;
  /** Label of that action. Default "Continue". */
  continueLabel?: string;
  codeLength?: number;
  /** Minutes the code or link is valid, for the copy. Default 10. */
  ttlMinutes?: number;
  /** Seconds between resends. Default 30. */
  resendAfterS?: number;
  /** Start with the resend countdown running, because the first email was sent a moment ago. Default true. */
  justSent?: boolean;
  /** Small print under the card body. */
  footer?: ReactNode;
  className?: string;
}

type Failure = { text: string; kind?: string };

const svg = { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const MailIcon = () => (
  <svg {...svg}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="m4 7 8 6 8-6" />
  </svg>
);
const ShieldIcon = () => (
  <svg {...svg}>
    <path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6z" />
    <path d="m9 12 2.2 2.2L15.5 10" />
  </svg>
);

const textButton =
  "rounded-[4px] text-muted-foreground underline-offset-[3px] tabular-nums enabled:hover:text-foreground enabled:hover:underline disabled:opacity-60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring";

export function VerifyEmail({
  email,
  method = "code",
  onVerify,
  onCheck,
  onResend,
  onChangeEmail,
  verified: verifiedProp,
  onVerified,
  continueHref,
  onContinue,
  continueLabel = "Continue",
  codeLength = 6,
  ttlMinutes = 10,
  resendAfterS = 30,
  justSent = true,
  footer,
  className,
}: VerifyEmailProps) {
  const ids = { heading: useId(), code: useId(), error: useId() };
  const [code, setCode] = useState("");
  const [ownVerified, setOwnVerified] = useState(false);
  const verified = verifiedProp ?? ownVerified;
  const [error, setError] = useState<Failure | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(justSent ? resendAfterS : 0);
  const [blockedFor, setBlockedFor] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const doneTimer = useRef(0);

  useEffect(() => {
    if (cooldown <= 0 && blockedFor <= 0) return;
    const t = setTimeout(() => {
      setCooldown((s) => Math.max(0, s - 1));
      setBlockedFor((s) => Math.max(0, s - 1));
      // The lock is over: its error goes with it.
      if (blockedFor === 1) setError((e) => (e?.kind === "rate-limit" ? null : e));
    }, 1000);
    return () => clearTimeout(t);
  }, [cooldown, blockedFor]);

  // Land keyboard and screen reader users on the verified heading when it appears (not when it is there from the start).
  useEffect(() => {
    if (verified && moved.current) heading.current?.focus({ preventScroll: true });
  }, [verified]);
  useEffect(() => () => window.clearTimeout(doneTimer.current), []);

  const finish = () => {
    moved.current = true;
    if (verifiedProp === undefined) setOwnVerified(true);
    onVerified?.();
  };

  const fail = (r: Extract<AuthResult, { ok: false }>) => {
    setNotice(null);
    setError({ text: r.error, kind: r.kind });
    if (r.kind === "rate-limit") setBlockedFor(r.retryAfterS ?? 60);
    // An expired code is useless: let them ask for a new one right away.
    if (r.kind === "expired") setCooldown(0);
  };

  const resend = async () => {
    setResending(true);
    setNotice(null);
    // The error (a lock above all) stays until the server confirms the new code or link.
    const r = await settle(onResend());
    setResending(false);
    if (!r.ok) return fail(r);
    setError(null);
    setCode("");
    setCooldown(resendAfterS);
    setNotice(method === "code" ? `A new code is on its way to ${email}.` : `A new link is on its way to ${email}.`);
  };

  const check = async () => {
    if (!onCheck) return;
    setChecking(true);
    setError(null);
    setNotice(null);
    const r = await settle(onCheck());
    setChecking(false);
    if (!r.ok) return fail(r);
    finish();
  };

  const blocked = blockedFor > 0;
  const locked = error?.kind === "locked";
  const errorText = error ? (blocked ? `${error.text} Try again in ${formatCountdown(blockedFor)}.` : error.text) : null;
  // wrap-anywhere: a short address moves to the next line whole; only one longer than the line breaks inside.
  const who = <span className="font-medium wrap-anywhere text-foreground">{email}</span>;
  const inbox = method === "link" ? inboxFor(email) : null;
  const noun = method === "code" ? "code" : "link";

  const head = (icon: ReactNode, title: ReactNode, description: ReactNode) => (
    <div className="grid justify-items-center gap-4 text-center">
      <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-muted text-foreground">
        {icon}
      </span>
      <div>
        <h1 id={ids.heading} ref={heading} tabIndex={-1} className="text-[19px] font-semibold tracking-[-0.01em] outline-none">
          {title}
        </h1>
        <p className="mt-1.5 text-pretty text-[13.5px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );

  const resendLine = (
    <p className="text-center text-[13px] text-muted-foreground">
      Didn&apos;t get it?{" "}
      <button type="button" disabled={cooldown > 0 || resending || blocked} onClick={() => void resend()} className={cn(textButton, "font-medium text-foreground")}>
        {resending ? "Sending…" : cooldown > 0 ? `Resend in ${formatCountdown(cooldown)}` : `Resend ${noun}`}
      </button>
    </p>
  );

  return (
    <section aria-labelledby={ids.heading} className={cn("w-full max-w-[400px] rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8", className)}>
      {verified ? (
        <>
          {head(
            <ShieldIcon />,
            "Email verified",
            <>
              {who} is confirmed. You&apos;re all set.
            </>,
          )}
          {(continueHref || onContinue) && (
            <div className="mt-6">
              {continueHref ? (
                <a href={continueHref} onClick={onContinue} className={buttonClass("primary", "md", false, "w-full")}>
                  {continueLabel}
                </a>
              ) : (
                <Button onClick={onContinue} className="w-full">
                  {continueLabel}
                </Button>
              )}
            </div>
          )}
        </>
      ) : method === "code" ? (
        <>
          {head(
            <MailIcon />,
            "Check your email",
            <>
              Enter the {codeLength}-digit code we sent to {who}. It expires in {ttlMinutes} minutes.
            </>,
          )}
          <div className="mt-6 grid justify-items-center gap-3">
            <label htmlFor={ids.code} className="sr-only">
              Verification code
            </label>
            <OtpInput
              id={ids.code}
              length={codeLength}
              value={code}
              onValueChange={(v) => {
                setCode(cleanCode(v, codeLength));
                if (v) setNotice(null);
                if (v && error && error.kind !== "locked" && !blocked) setError(null);
              }}
              onVerify={async (value) => {
                if (!onVerify) return false;
                const r = await settle(onVerify(value));
                if (!r.ok) {
                  fail(r);
                  return false;
                }
                setError(null);
                return true;
              }}
              onStatusChange={(s) => {
                // Let the green "Verified" pill read for a moment before the card moves on.
                if (s === "verified") doneTimer.current = window.setTimeout(finish, 900);
              }}
              groups={codeLength === 6 ? [3] : undefined}
              invalid={Boolean(errorText)}
              disabled={locked || blocked}
              autoFocus
              aria-label={`${codeLength}-digit verification code`}
              aria-describedby={errorText ? ids.error : undefined}
            />
            <div className="min-h-5 text-center text-[13px]">
              {errorText ? (
                <p id={ids.error} role="alert" className="text-red-600 dark:text-red-400">
                  {errorText}
                </p>
              ) : notice ? (
                <p className="text-muted-foreground">{notice}</p>
              ) : null}
            </div>
          </div>
          <div className="mt-1 grid gap-2">
            {resendLine}
            {onChangeEmail && (
              <button type="button" onClick={onChangeEmail} className={cn(textButton, "mx-auto text-[13px]")}>
                Change email
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {head(
            <MailIcon />,
            "Verify your email",
            <>
              We sent a link to {who}. Open it to confirm your address; it expires in {ttlMinutes} minutes.
            </>,
          )}
          <div className="mt-6 grid gap-3">
            {inbox && (
              <a href={inbox.href} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", false, "w-full")}>
                {inbox.label}
              </a>
            )}
            {onCheck && (
              <Button onClick={() => void check()} loading={checking} disabled={blocked} className="w-full">
                {checking ? "Checking" : "I've clicked the link"}
              </Button>
            )}
            <div className="min-h-5 text-center text-[13px]">
              {errorText ? (
                <p role="alert" className="text-red-600 dark:text-red-400">
                  {errorText}
                </p>
              ) : notice ? (
                <p className="text-muted-foreground">{notice}</p>
              ) : null}
            </div>
            {resendLine}
            {onChangeEmail && (
              <button type="button" onClick={onChangeEmail} className={cn(textButton, "mx-auto text-[13px]")}>
                Change email
              </button>
            )}
          </div>
        </>
      )}
      {/* Always mounted, so a resend notice or the verified state is announced when its text changes. */}
      <p role="status" aria-live="polite" className="sr-only">
        {verified ? "Email verified." : (notice ?? "")}
      </p>
      {footer && <div className="mt-6 text-center text-[12px] text-muted-foreground">{footer}</div>}
    </section>
  );
}
