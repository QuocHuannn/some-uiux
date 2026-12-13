"use client";
/**
 * Original some-uiux design.
 *
 * ResetPassword: the page an emailed reset link opens. It checks the link first ("checking"), then shows whose
 * password is changing, takes the new password with the strength meter and a confirm field, offers to sign out every
 * other device, and ends on a success screen that counts down to sign in. A link that is expired, already used or
 * malformed gets its own screen with a way to request a new one. Forgot Password covers asking for the link.
 *
 * Callbacks only: the app checks the token (link prop) and saves the password (onSubmit).
 */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Avatar } from "../avatar";
import { Button, buttonClass } from "../button";
import { Checkbox } from "../checkbox";
import { Field } from "../input";
import { PasswordField } from "../password-field";
import { PasswordStrength, checkPassword, passwordRules, type PasswordRule } from "../password-strength";
import { settle, type AuthResult } from "../blocks/auth/auth-utils";

/** What the token turned out to be. The app checks it and passes the answer in. */
export type ResetLinkState = "checking" | "valid" | "expired" | "used" | "invalid";

export interface ResetPasswordProps {
  /** The state of the link. Start on "checking" while the app looks up the token. */
  link: ResetLinkState;
  /** The account the link belongs to, shown above the form. */
  account?: { email: string; name?: string };
  /** Saves the new password. kind "expired" moves to the expired screen. */
  onSubmit: (password: string, options: { signOutEverywhere: boolean }) => Promise<AuthResult>;
  /** Asks for a new link from a dead one: a link (requestLinkHref) or a button (onRequestLink). */
  requestLinkHref?: string;
  onRequestLink?: () => void;
  /** Where sign in lives. Done counts down to it. */
  signInHref?: string;
  /** Called when the countdown ends or Continue is pressed. Navigate here when you have no signInHref. */
  onContinue?: () => void;
  /** Seconds before Done moves on by itself. 0 turns the countdown off. Default 10. */
  redirectAfterS?: number;
  /** Start with "Sign out of other devices" ticked. Default true. */
  defaultSignOutEverywhere?: boolean;
  /** Checklist the password must pass. Default passwordRules(). */
  rules?: readonly PasswordRule[];
  /** Name and email, so the meter can flag a password made of them. Default from account. */
  userInputs?: readonly string[];
  /** Small print under the card. */
  footer?: ReactNode;
  className?: string;
}

const svg = { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const LockIcon = () => (
  <svg {...svg}>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" />
  </svg>
);
const DoneIcon = () => (
  <svg {...svg}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m8.5 12.2 2.4 2.4 4.6-5" />
  </svg>
);
const ClockIcon = () => (
  <svg {...svg}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);
const LinkOffIcon = () => (
  <svg {...svg}>
    <path d="M9.5 14.5 14.5 9.5M10.5 6.5l1-1a4 4 0 0 1 5.7 5.7l-1 1M13.5 17.5l-1 1a4 4 0 0 1-5.7-5.7l1-1M4 4l16 16" />
  </svg>
);

const DEAD: Record<"expired" | "used" | "invalid", { icon: () => ReactNode; title: string; text: string }> = {
  expired: { icon: ClockIcon, title: "This link has expired", text: "Reset links work for a short time, so a forwarded or old email can't be used. Ask for a new one; it takes a minute." },
  used: { icon: LinkOffIcon, title: "This link was already used", text: "Each reset link works once. If you just changed your password, sign in with it. Otherwise ask for a new link." },
  invalid: { icon: LinkOffIcon, title: "This link doesn't work", text: "It may have been cut off when it was copied. Open it straight from the email, or ask for a new one." },
};

export function ResetPassword({
  link,
  account,
  onSubmit,
  requestLinkHref,
  onRequestLink,
  signInHref,
  onContinue,
  redirectAfterS = 10,
  defaultSignOutEverywhere = true,
  rules: rulesProp,
  userInputs: inputsProp,
  footer,
  className,
}: ResetPasswordProps) {
  const ids = { password: useId(), confirm: useId(), heading: useId() };
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [signOutEverywhere, setSignOutEverywhere] = useState(defaultSignOutEverywhere);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [done, setDone] = useState<{ signedOut: boolean } | null>(null);
  const [expiredOnSave, setExpiredOnSave] = useState(false);
  const [left, setLeft] = useState(redirectAfterS);
  const [paused, setPaused] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const rules = rulesProp ?? passwordRules();
  const userInputs = inputsProp ?? (account ? [account.name ?? "", account.email].filter(Boolean) : []);
  const state: ResetLinkState | "done" = done ? "done" : expiredOnSave ? "expired" : link;

  // Focus the new heading after the screen changes (not on first paint).
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus({ preventScroll: true });
  }, [state]);

  // The countdown on done; Stay here pauses it.
  const continueRef = useRef(onContinue);
  useEffect(() => {
    continueRef.current = onContinue;
  }, [onContinue]);
  useEffect(() => {
    if (!done || redirectAfterS <= 0 || paused) return;
    if (left <= 0) {
      continueRef.current?.();
      if (signInHref && !continueRef.current) window.location.assign(signInHref);
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [done, left, paused, redirectAfterS, signInHref]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return setFieldError("Enter a new password.");
    if (checkPassword(password, rules, { userInputs }).some((r) => !r.met)) return setFieldError("Meet every rule in the list first.");
    if (confirm !== password) return setConfirmError("The passwords don't match.");
    setBusy(true);
    setError(null);
    const r = await settle(onSubmit(password, { signOutEverywhere }));
    setBusy(false);
    moved.current = true;
    if (!r.ok) {
      if (r.kind === "expired") return setExpiredOnSave(true);
      moved.current = false;
      return setError(r.error);
    }
    setPassword("");
    setConfirm("");
    setLeft(redirectAfterS);
    setDone({ signedOut: signOutEverywhere });
  };

  const head = (icon: ReactNode, title: ReactNode, description: ReactNode, tone: "default" | "success" | "warning" = "default") => (
    <div className="grid justify-items-center gap-4 text-center">
      <span
        aria-hidden="true"
        className={cn(
          "grid size-11 place-items-center rounded-full",
          tone === "default" && "bg-muted text-foreground",
          tone === "success" && "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
          tone === "warning" && "bg-amber-500/14 text-amber-800 dark:text-amber-300",
        )}
      >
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

  const toSignIn = (variant: "primary" | "ghost", label: string) =>
    signInHref ? (
      <a href={signInHref} onClick={onContinue} className={buttonClass(variant, "md", false, cn("w-full", variant === "ghost" && "text-muted-foreground"))}>
        {label}
      </a>
    ) : onContinue ? (
      <Button variant={variant} onClick={onContinue} className={cn("w-full", variant === "ghost" && "text-muted-foreground")}>
        {label}
      </Button>
    ) : null;

  const requestNew = requestLinkHref ? (
    <a href={requestLinkHref} onClick={onRequestLink} className={buttonClass("primary", "md", false, "w-full")}>
      Request a new link
    </a>
  ) : onRequestLink ? (
    <Button onClick={onRequestLink} className="w-full">
      Request a new link
    </Button>
  ) : null;

  return (
    <section
      aria-labelledby={state === "checking" ? undefined : ids.heading}
      aria-label={state === "checking" ? "Checking your reset link" : undefined}
      aria-busy={state === "checking" || undefined}
      className={cn("w-full max-w-[400px] rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8", className)}
    >
      {state === "checking" && (
        <div className="grid justify-items-center gap-4 py-2 text-center">
          <span className="size-11 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <span className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <span className="h-3 w-60 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <p role="status" className="text-[13px] text-muted-foreground">
            Checking your link…
          </p>
        </div>
      )}

      {state === "valid" && (
        <>
          {head(<LockIcon />, "Set a new password", "Pick one you don't use anywhere else. A few unrelated words are easy to remember and hard to guess.")}
          {account && (
            <div className="mt-5 flex min-w-0 items-center gap-3 rounded-xl border bg-muted/40 px-3 py-2.5">
              <Avatar label={account.name ?? account.email} size="md" shape="circle" decorative />
              <div className="min-w-0 text-[13px] leading-snug">
                {account.name && <div className="truncate font-medium">{account.name}</div>}
                <div className={cn("truncate", account.name ? "text-muted-foreground" : "font-medium")}>{account.email}</div>
              </div>
            </div>
          )}
          {/* A hidden username lets password managers save the new password against the right account. */}
          <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
            {account && <input type="text" name="username" autoComplete="username" value={account.email} readOnly hidden />}
            {error && (
              <p role="alert" className="rounded-xl border border-red-600/25 bg-red-600/[0.06] p-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
                {error}
              </p>
            )}
            <Field label="New password" id={ids.password} error={fieldError ?? undefined}>
              <PasswordField
                id={ids.password}
                purpose="new"
                value={password}
                onChange={(e) => (setPassword(e.target.value), setFieldError(null))}
                revealed={revealed}
                onRevealedChange={setRevealed}
                invalid={Boolean(fieldError)}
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
                setFieldError(null);
                setConfirmError(null);
              }}
            />
            <Field label="Confirm new password" id={ids.confirm} error={confirmError ?? undefined}>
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
            <Checkbox
              checked={signOutEverywhere}
              onChange={(e) => setSignOutEverywhere(e.target.checked)}
              disabled={busy}
              label="Sign out of all other devices"
              description="Recommended if you think someone else knows your old password."
            />
            <Button type="submit" loading={busy} className="w-full">
              {busy ? "Saving" : "Save new password"}
            </Button>
          </form>
          {toSignIn("ghost", "Back to sign in") && <div className="mt-3">{toSignIn("ghost", "Back to sign in")}</div>}
        </>
      )}

      {(state === "expired" || state === "used" || state === "invalid") && (
        <>
          {head(DEAD[state].icon(), DEAD[state].title, DEAD[state].text, "warning")}
          <div className="mt-6 grid gap-2">
            {requestNew}
            {toSignIn("ghost", "Back to sign in")}
          </div>
        </>
      )}

      {state === "done" && done && (
        <>
          {head(
            <DoneIcon />,
            "Password updated",
            done.signedOut ? "You're signed out everywhere else. Sign in with your new password on your other devices." : "Use your new password the next time you sign in.",
            "success",
          )}
          <div className="mt-6 grid gap-3">
            {toSignIn("primary", "Continue to sign in")}
            {redirectAfterS > 0 && (signInHref || onContinue) && (
              <p className="text-center text-[12.5px] text-muted-foreground tabular-nums">
                <span aria-live="off">{paused ? "Paused. " : `Taking you to sign in in ${left}s. `}</span>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="rounded-[4px] underline-offset-[3px] hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
                >
                  {paused ? "Resume" : "Stay here"}
                </button>
              </p>
            )}
          </div>
        </>
      )}

      {footer && <div className="mt-6 border-t pt-4 text-center text-[12px] leading-relaxed text-muted-foreground">{footer}</div>}
    </section>
  );
}
