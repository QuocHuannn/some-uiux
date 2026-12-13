"use client";
/**
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore)
 * features/auth/forgot-password-form.tsx @89c1565.
 *
 * ForgotPassword: the whole reset flow in one card. "request" asks for the email, "sent" says a link is on its way (without
 * saying whether the account exists) with a resend countdown, "reset" picks the new password with a strength meter and a
 * confirm field, and "done" sends the user back to sign in. A reset link from the email lands straight on "reset".
 *
 * No auth logic inside: onRequest and onReset resolve to an AuthResult, so it works with any backend.
 */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button, buttonClass } from "../button";
import { Field, Input } from "../input";
import { PasswordField } from "../password-field";
import { PasswordStrength, checkPassword, passwordRules, type PasswordRule } from "../password-strength";
import { formatCountdown, inboxFor, isEmail, settle, type AuthResult } from "../blocks/auth/auth-utils";

export type ForgotPasswordStep = "request" | "sent" | "reset" | "done";

export interface ForgotPasswordProps {
  /** The current step, controlled. Leave unset and use defaultStep to let the card move itself. */
  step?: ForgotPasswordStep;
  /** "reset" when the page is opened from the emailed link. Default "request". */
  defaultStep?: ForgotPasswordStep;
  onStepChange?: (step: ForgotPasswordStep) => void;
  /** Sends the reset link. Resolve { ok: true } whether or not the account exists, so the form never reveals it. */
  onRequest: (email: string) => Promise<AuthResult>;
  /** Saves the new password (the app reads the token from the link). kind "expired" offers to request a new link. */
  onReset: (password: string) => Promise<AuthResult>;
  defaultEmail?: string;
  /** Minutes the link is valid, for the copy. Default 30. */
  linkTtlMinutes?: number;
  /** Seconds before "Resend link" is enabled again. Default 30. */
  resendAfterS?: number;
  /** The user's name and email, so the strength meter can flag a password made of them. */
  userInputs?: readonly string[];
  /** The checklist the new password must pass. Default passwordRules(): 12+ characters, mixed case, a number, not common, not personal. */
  rules?: readonly PasswordRule[];
  /** An error on the first step shown, e.g. "This reset link has expired." with defaultStep "reset". */
  initialError?: string;
  /** The way back. A link with signInHref, a button with onBackToSignIn. */
  signInHref?: string;
  onBackToSignIn?: () => void;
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
const KeyIcon = () => (
  <svg {...svg}>
    <circle cx="8" cy="15" r="4" />
    <path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2" />
  </svg>
);
const DoneIcon = () => (
  <svg {...svg}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m8.5 12.2 2.4 2.4 4.6-5" />
  </svg>
);
const ArrowLeft = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12.5 8h-9M7 4 3 8l4 4" />
  </svg>
);

const textButton =
  "rounded-[4px] text-muted-foreground underline-offset-[3px] tabular-nums enabled:hover:text-foreground enabled:hover:underline disabled:opacity-60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring";

export function ForgotPassword({
  step: stepProp,
  defaultStep = "request",
  onStepChange,
  onRequest,
  onReset,
  defaultEmail = "",
  linkTtlMinutes = 30,
  resendAfterS = 30,
  userInputs = [],
  rules: rulesProp,
  initialError,
  signInHref,
  onBackToSignIn,
  footer,
  className,
}: ForgotPasswordProps) {
  const ids = { email: useId(), password: useId(), confirm: useId(), heading: useId() };
  const [ownStep, setOwnStep] = useState<ForgotPasswordStep>(defaultStep);
  const step = stepProp ?? ownStep;
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Failure | null>(initialError ? { text: initialError, kind: "expired" } : null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [blockedFor, setBlockedFor] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const rules = rulesProp ?? passwordRules();
  // A new step (from the card or from a controlled parent) starts without the last step's errors.
  const [shownStep, setShownStep] = useState(step);
  if (shownStep !== step) {
    setShownStep(step);
    setError(null);
    setConfirmError(null);
  }

  // One clock for the resend cooldown and a rate-limit lock.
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

  // After a step change (not on first paint), move focus to the new heading so keyboard and screen reader users land on it.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (next: ForgotPasswordStep) => {
    moved.current = true;
    if (stepProp === undefined) setOwnStep(next);
    onStepChange?.(next);
  };

  const fail = (r: Extract<AuthResult, { ok: false }>) => {
    setError({ text: r.error, kind: r.kind });
    if (r.kind === "rate-limit") setBlockedFor(r.retryAfterS ?? 60);
  };

  const request = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!isEmail(email)) return setError({ text: "Enter a valid email address.", kind: "invalid" });
    setBusy(true);
    setError(null);
    const r = await settle(onRequest(email.trim()));
    setBusy(false);
    if (!r.ok) return fail(r);
    setCooldown(resendAfterS);
    if (step !== "sent") go("sent");
  };

  const reset = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return setError({ text: "Enter a new password.", kind: "invalid" });
    if (checkPassword(password, rules, { userInputs }).some((r) => !r.met)) return setError({ text: "Meet every rule in the list below first.", kind: "invalid" });
    if (confirm !== password) return setConfirmError("The passwords don't match.");
    setBusy(true);
    setError(null);
    const r = await settle(onReset(password));
    setBusy(false);
    if (!r.ok) return fail(r);
    setPassword("");
    setConfirm("");
    go("done");
  };

  const blocked = blockedFor > 0;
  const errorText = error ? (blocked ? `${error.text} Try again in ${formatCountdown(blockedFor)}.` : error.text) : null;
  // wrap-anywhere: a short address moves to the next line whole; only one longer than the line breaks inside.
  const who = <span className="font-medium wrap-anywhere text-foreground">{email.trim()}</span>;
  const inbox = step === "sent" ? inboxFor(email) : null;

  const back =
    signInHref || onBackToSignIn ? (
      signInHref ? (
        <a href={signInHref} onClick={onBackToSignIn} className={buttonClass("ghost", "md", false, "w-full text-muted-foreground")}>
          <ArrowLeft />
          Back to sign in
        </a>
      ) : (
        <Button variant="ghost" icon={<ArrowLeft />} onClick={onBackToSignIn} className="w-full text-muted-foreground">
          Back to sign in
        </Button>
      )
    ) : null;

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

  return (
    <section aria-labelledby={ids.heading} className={cn("w-full max-w-[400px] rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8", className)}>
      {step === "request" && (
        <>
          {head(<KeyIcon />, "Reset your password", "Enter the email you sign in with and we'll send you a link to choose a new password.")}
          <form onSubmit={request} className="mt-6 grid gap-4" noValidate>
            <Field label="Email address" id={ids.email} error={errorText ?? undefined}>
              <Input
                id={ids.email}
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => (setEmail(e.target.value), error?.kind === "invalid" && setError(null))}
                placeholder="you@company.com"
                invalid={Boolean(errorText)}
                disabled={busy}
              />
            </Field>
            <Button type="submit" loading={busy} disabled={blocked} className="w-full">
              {busy ? "Sending link" : "Send reset link"}
            </Button>
          </form>
          {back && <div className="mt-3">{back}</div>}
        </>
      )}

      {step === "sent" && (
        <>
          {head(
            <MailIcon />,
            "Check your inbox",
            <>
              If an account exists for {who}, a reset link is on its way. It expires in {linkTtlMinutes} minutes.
            </>,
          )}
          <div className="mt-6 grid gap-3">
            {inbox && (
              <a href={inbox.href} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", false, "w-full")}>
                {inbox.label}
              </a>
            )}
            {errorText && (
              <p role="alert" className="text-center text-[13px] text-red-600 dark:text-red-400">
                {errorText}
              </p>
            )}
            <p className="text-center text-[13px] text-muted-foreground">
              No email after a few minutes? Check your spam folder, or{" "}
              <button type="button" disabled={cooldown > 0 || busy || blocked} onClick={() => void request()} className={cn(textButton, "text-foreground font-medium")}>
                {busy ? "sending…" : cooldown > 0 ? `resend in ${formatCountdown(cooldown)}` : "resend the link"}
              </button>
              .
            </p>
            <button type="button" onClick={() => (setError(null), go("request"))} className={cn(textButton, "mx-auto text-[13px]")}>
              Use a different email
            </button>
          </div>
          {back && <div className="mt-3">{back}</div>}
        </>
      )}

      {step === "reset" && (
        <>
          {head(<KeyIcon />, "Choose a new password", "Pick one you don't use anywhere else. A few unrelated words are easy to remember and hard to guess.")}
          {error?.kind === "expired" ? (
            // A dead link: no form to fill in, only the way to a new link.
            <div className="mt-6 grid gap-4">
              <p role="alert" className="rounded-xl border border-red-600/25 bg-red-600/[0.06] p-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
                {errorText}
              </p>
              <Button onClick={() => (setError(null), go("request"))} className="w-full">
                Request a new link
              </Button>
            </div>
          ) : (
            <form onSubmit={reset} className="mt-6 grid gap-4" noValidate>
              {errorText && error?.kind !== "invalid" && (
                <p role="alert" className="rounded-xl border border-red-600/25 bg-red-600/[0.06] p-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
                  {errorText}
                </p>
              )}
              <Field label="New password" id={ids.password} error={error?.kind === "invalid" ? errorText ?? undefined : undefined}>
                <PasswordField
                  id={ids.password}
                  purpose="new"
                  value={password}
                  onChange={(e) => (setPassword(e.target.value), error?.kind === "invalid" && setError(null))}
                  revealed={revealed}
                  onRevealedChange={setRevealed}
                  invalid={error?.kind === "invalid"}
                  disabled={busy}
                />
              </Field>
              <PasswordStrength
                value={password}
                userInputs={userInputs}
                rules={rules}
                onGenerate={(pw) => {
                  setPassword(pw);
                  setConfirm(pw);
                  setRevealed(true);
                  setError(null);
                  setConfirmError(null);
                }}
              />
              <Field label="Confirm password" id={ids.confirm} error={confirmError ?? undefined}>
                <PasswordField
                  id={ids.confirm}
                  purpose="new"
                  value={confirm}
                  onChange={(e) => (setConfirm(e.target.value), setConfirmError(null))}
                  onBlur={() => confirm && confirm !== password && setConfirmError("The passwords don't match.")}
                  revealed={revealed}
                  onRevealedChange={setRevealed}
                  invalid={Boolean(confirmError)}
                  disabled={busy}
                />
              </Field>
              <Button type="submit" loading={busy} disabled={blocked} className="w-full">
                {busy ? "Updating password" : "Update password"}
              </Button>
            </form>
          )}
          {back && <div className="mt-3">{back}</div>}
        </>
      )}

      {step === "done" && (
        <>
          {head(<DoneIcon />, "Password updated", "Your new password is set and other devices have been signed out. Sign in with it to continue.")}
          {(signInHref || onBackToSignIn) && (
            <div className="mt-6">
              {signInHref ? (
                <a href={signInHref} onClick={onBackToSignIn} className={buttonClass("primary", "md", false, "w-full")}>
                  Continue to sign in
                </a>
              ) : (
                <Button onClick={onBackToSignIn} className="w-full">
                  Continue to sign in
                </Button>
              )}
            </div>
          )}
        </>
      )}

      {/* Announces the async outcome of each step. */}
      <p role="status" aria-live="polite" className="sr-only">
        {step === "sent" && !busy ? `Reset link sent to ${email.trim()}.` : step === "done" ? "Password updated." : ""}
      </p>
      {footer && <div className="mt-6 text-center text-[12px] text-muted-foreground">{footer}</div>}
    </section>
  );
}
