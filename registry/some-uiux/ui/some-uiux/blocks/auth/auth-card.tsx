"use client";
/** @registry name="auth-card" type="block" title="Auth card" description="Sign in or sign up by email code, magic link, both, or an email-first password step that can hand a company domain to single sign-on, with OAuth buttons (GitHub, Google, Microsoft, Apple or your own), resend and rate-limit countdowns. Callbacks only, any auth backend." */
// The single sign-on step (an email domain routes to its identity provider, a password as fallback) is adapted from
// meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/login-sso/page.tsx @ a934e92.
/**
 * AuthCard: one sign-in or sign-up card. Email first, then a one-time code (OtpInput), a "check your inbox"
 * step for magic links (an envelope that seals itself), both, or a password step that shows the account the email
 * belongs to. Resend with a countdown, OAuth buttons, and error, rate-limit and loading states. Steps slide in the
 * direction of travel.
 *
 * It holds no auth logic: the app passes callbacks (send, verify, start OAuth) that resolve to an AuthResult.
 * Works with any backend (Better Auth, Auth.js, Supabase, your own API).
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";
import { Button, buttonClass } from "../../button";
import { Field, Input } from "../../input";
import { OtpInput } from "../../otp-input";
import { SocialButtons, providerId, type CustomProvider, type ProviderOption } from "./social-buttons";
import {
  accountInitials,
  cleanCode,
  cleanName,
  emailDomain,
  firstName,
  formatCountdown,
  inboxFor,
  isEmail,
  settle,
  type AuthAccount,
  type AuthDelivery,
  type AuthLookupResult,
  type AuthMode,
  type AuthResult,
  type AuthSso,
  type SocialProvider,
} from "./auth-utils";

export interface AuthCardProps {
  /** Default: "Sign in" or "Create your account", by mode. */
  title?: ReactNode;
  description?: ReactNode;
  /** "sign-up" adds an optional name field and shows `terms`. Default "sign-in". */
  mode?: AuthMode;
  /** Shows the "New here? / Already have an account?" switch under the card. */
  onModeChange?: (mode: AuthMode) => void;
  /**
   * What the email carries. "code": type a code. "link": click a link (no code step). "both": either. "password": no
   * email; Continue looks the account up and a password step follows. Default "code".
   */
  delivery?: AuthDelivery;
  /** OAuth buttons above the email form: built-in names, or { id, label, icon } for your own. Empty: email only. */
  providers?: ProviderOption[];
  /** Sends the code or link (every delivery but "password"). `name` is set in sign-up mode when the user typed one. */
  onSendCode?: (email: string, extra: { mode: AuthMode; name?: string }) => Promise<AuthResult>;
  /**
   * delivery "password": finds the account behind the email on Continue. Left out, the password step shows the email
   * only. Resolve `{ ok: true, sso }` to send the email to its company's single sign-on step instead.
   */
  onLookup?: (email: string) => Promise<AuthLookupResult>;
  /** Starts the single sign-on redirect for an email `onLookup` routed to `sso`. On ok the card keeps its loading state. */
  onSso?: (email: string, sso: AuthSso) => Promise<AuthResult | void>;
  /** delivery "password": checks the password. On ok the app usually navigates away; the card keeps its loading state. */
  onPassword?: (email: string, password: string) => Promise<AuthResult>;
  /** delivery "password": sends a reset link. Shows "Forgot password?" next to the label; resend waits `resendAfterS`. */
  onForgotPassword?: (email: string) => Promise<AuthResult>;
  /** delivery "password": a line under the password field while there is no error, e.g. the password rules. */
  passwordHint?: ReactNode;
  /** Checks the code (delivery "code" or "both"). On ok the app usually navigates away; the card keeps its loading state. */
  onVerify?: (email: string, code: string) => Promise<AuthResult>;
  /** Starts a built-in OAuth redirect. Resolve with an error to show it; on success the page navigates away. */
  onSocial?: (provider: SocialProvider) => Promise<AuthResult | void>;
  /** Starts a custom provider's redirect. */
  onProvider?: (provider: CustomProvider) => Promise<AuthResult | void>;
  codeLength?: number;
  /** Minutes the code or link is valid, for the hint. Default 10. */
  codeTtlMinutes?: number;
  /** Seconds before "Send a new code" is enabled again. Default 30. */
  resendAfterS?: number;
  defaultEmail?: string;
  /** @deprecated Use delivery="both". */
  linkSent?: boolean;
  /** An error to show on the email step from the start, e.g. an expired link that sent the user back here. */
  initialError?: string;
  /** Called after a code or link was sent (the app may show extra help, such as a dev panel). */
  onSent?: (email: string) => void;
  /** Sign-up only: the terms line under the button, e.g. links to your Terms and Privacy Policy. */
  terms?: ReactNode;
  /** Small print under the card body. */
  footer?: ReactNode;
  /** Leave out the title and description on the email and code steps, when the host (a Dialog) already shows them. */
  hideHeading?: boolean;
  className?: string;
}

type Step = "email" | "code" | "link" | "password" | "sso";

/** Steps further from the email step slide in from the end, steps back toward it from the start. */
const DEPTH: Record<Step, number> = { email: 0, code: 1, link: 1, sso: 1, password: 2 };

/** A key in a shield: the company's sign-in, drawn without anyone's logo. */
const ShieldKey = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-5">
    <path d="M10 2.25 16 4.5v4.75c0 3.9-2.55 6.75-6 8.5-3.45-1.75-6-4.6-6-8.5V4.5Z" />
    <circle cx="10" cy="8.5" r="1.75" />
    <path d="M10 10.25v3.5M10 12.25h1.5" />
  </svg>
);

const reduceMotion = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The link step's picture: a letter drops into an open envelope and the flap folds shut. Plays once when the step
 * appears; with reduced motion it is drawn sealed.
 */
function SealingEnvelope() {
  const letter = useRef<SVGGElement>(null);
  const flapBack = useRef<SVGPathElement>(null);
  const flapFront = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const l = letter.current;
    const back = flapBack.current;
    const front = flapFront.current;
    if (!l || !back || !front || typeof l.animate !== "function" || reduceMotion()) return;
    // The open flap stands behind the letter; once it lies flat the front copy takes over and folds down over it.
    const half = MOTION.travel / 2;
    const drop = l.animate([{ transform: "translateY(-18px)", opacity: 0 }, { transform: "translateY(-12px)", opacity: 1, offset: 0.3 }, { transform: "translateY(0)", opacity: 1 }], { duration: MOTION.slow, easing: EASE.out, fill: "backwards" });
    const rise = back.animate([{ transform: "scaleY(-1)" }, { transform: "scaleY(0)" }], { duration: half, delay: MOTION.slow - 40, easing: "cubic-bezier(0.55, 0, 1, 0.45)", fill: "backwards" });
    const fold = front.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: half, delay: MOTION.slow - 40 + half, easing: EASE.out, fill: "backwards" });
    return () => (drop.cancel(), rise.cancel(), fold.cancel());
  }, []);
  const flapStyle = { transformBox: "view-box", transformOrigin: "28px 10px" } as const;
  return (
    <svg viewBox="0 8 56 32" width="56" height="32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true" className="mx-auto overflow-visible text-foreground">
      <rect x="2" y="10" width="52" height="28" rx="4" className="fill-muted" />
      <path ref={flapBack} d="M5 10h46l3 2-26 16.5L2 12Z" className="fill-muted" style={{ ...flapStyle, transform: "scaleY(0)" }} />
      <g ref={letter}>
        <rect x="13" y="13" width="30" height="21" rx="2" className="fill-card" />
        <path d="M18 18.5h16M18 23h20" strokeLinecap="round" className="text-muted-foreground" stroke="currentColor" />
      </g>
      <path d="M2 12 28 28.5 54 12V34a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z" className="fill-card" />
      <path ref={flapFront} d="M5 10h46l3 2-26 16.5L2 12Z" className="fill-card" style={flapStyle} />
    </svg>
  );
}

export function AuthCard({
  title,
  description,
  mode = "sign-in",
  onModeChange,
  delivery: deliveryProp,
  providers = [],
  onSendCode,
  onLookup,
  onSso,
  onPassword,
  onForgotPassword,
  passwordHint,
  onVerify,
  onSocial,
  onProvider,
  codeLength = 6,
  codeTtlMinutes = 10,
  resendAfterS = 30,
  defaultEmail = "",
  linkSent = false,
  initialError,
  onSent,
  terms,
  footer,
  hideHeading = false,
  className,
}: AuthCardProps) {
  const delivery: AuthDelivery = deliveryProp ?? (linkSent ? "both" : "code");
  // Password delivery signs existing accounts in; it has no sign-up path, so mode is ignored there.
  const signUp = mode === "sign-up" && delivery !== "password";
  const ids = { name: useId(), email: useId(), code: useId(), status: useId(), heading: useId(), password: useId() };
  const [step, setStep] = useState<Step>("email");
  const [account, setAccount] = useState<AuthAccount | null>(null);
  const [sso, setSso] = useState<AuthSso | null>(null);
  const [password, setPassword] = useState("");
  const [forgot, setForgot] = useState<"idle" | "sending" | "sent">("idle");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(defaultEmail);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [social, setSocial] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; kind?: string } | null>(initialError ? { text: initialError, kind: "expired" } : null);
  const [cooldown, setCooldown] = useState(0); // resend countdown
  const [blockedFor, setBlockedFor] = useState(0); // rate-limit countdown
  const verifying = useRef(false);
  const linkHeading = useRef<HTMLHeadingElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const stepBox = useRef<HTMLDivElement>(null);
  const shownStep = useRef<Step>(step);
  const returning = useRef(false);

  // The new step slides in from the side it lies on (a fade only with reduced motion), and nothing on the old step
  // keeps focus: back on the email step the field takes it, so keyboard users never land on the page.
  useLayoutEffect(() => {
    const from = shownStep.current;
    shownStep.current = step;
    if (from === step) return;
    if (step === "email" && returning.current) {
      returning.current = false;
      emailInput.current?.focus();
    }
    const el = stepBox.current;
    if (!el || typeof el.animate !== "function") return;
    const dir = Math.sign(DEPTH[step] - DEPTH[from]) || 1;
    const frames = reduceMotion() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateX(${dir * 12}px)` }, { opacity: 1, transform: "none" }];
    const a = el.animate(frames, { duration: reduceMotion() ? MOTION.fast : MOTION.base, easing: EASE.out });
    return () => a.cancel();
  }, [step]);

  // One ticking clock for both countdowns.
  useEffect(() => {
    if (cooldown <= 0 && blockedFor <= 0) return;
    const t = setTimeout(() => {
      setCooldown((s) => Math.max(0, s - 1));
      setBlockedFor((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearTimeout(t);
  }, [cooldown, blockedFor]);

  // The link step has no input to focus: move focus to its heading so keyboard and screen reader users land on it.
  useEffect(() => {
    if (step === "link") linkHeading.current?.focus();
  }, [step]);

  const fail = (r: Extract<AuthResult, { ok: false }>) => {
    setError({ text: r.error, kind: r.kind });
    if (r.kind === "rate-limit") setBlockedFor(r.retryAfterS ?? 60);
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!isEmail(email)) return setError({ text: "Enter a valid email address.", kind: "invalid" });
    if (delivery === "password") return lookup();
    if (!onSendCode) return;
    setBusy(true);
    setError(null);
    const typed = cleanName(name);
    const r = await settle(onSendCode(email.trim(), { mode, ...(mode === "sign-up" && typed ? { name: typed } : {}) }));
    setBusy(false);
    if (!r.ok) return fail(r);
    setStep(delivery === "link" ? "link" : "code");
    setCode("");
    setCooldown(resendAfterS);
    onSent?.(email.trim());
  };

  // Password delivery: find the account, then ask for its password.
  const lookup = async () => {
    setError(null);
    setPassword("");
    setForgot("idle");
    setCooldown(0);
    if (!onLookup) {
      setAccount(null);
      return setStep("password");
    }
    setBusy(true);
    const r = await settle(onLookup(email.trim()));
    setBusy(false);
    if (!r.ok) {
      fail(r);
      // The field was read-only while busy, so it still has focus; put the caret back at the end for the fix.
      emailInput.current?.focus();
      return;
    }
    setAccount(r.account ?? null);
    setSso(r.sso ?? null);
    setStep(r.sso ? "sso" : "password");
  };

  // Single sign-on: hand the email to the company's identity provider. Success navigates away, so the button keeps spinning.
  const startSso = async () => {
    if (!sso || !onSso || verifying.current) return;
    verifying.current = true;
    setBusy(true);
    setError(null);
    const r = await settle(Promise.resolve(onSso(email.trim(), sso)).then((x) => x ?? { ok: true as const }));
    verifying.current = false;
    if (!r.ok) {
      setBusy(false);
      fail(r);
    }
  };

  // The domain allows a password too: the password step follows, and its chip still returns to the email.
  const usePassword = () => {
    setError(null);
    setPassword("");
    setStep("password");
  };

  const signIn = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!onPassword || verifying.current) return;
    if (!password) {
      setError({ text: "Enter your password.", kind: "invalid" });
      return passwordInput.current?.focus();
    }
    verifying.current = true;
    setBusy(true);
    setError(null);
    const r = await settle(onPassword(email.trim(), password));
    verifying.current = false;
    if (!r.ok) {
      setBusy(false);
      fail(r);
      passwordInput.current?.focus();
      passwordInput.current?.select();
    }
    // Success: keep the loading state while the app navigates.
  };

  const sendReset = async () => {
    if (!onForgotPassword || forgot === "sending" || cooldown > 0 || blockedFor > 0) return;
    setForgot("sending");
    setError(null);
    const r = await settle(onForgotPassword(email.trim()));
    if (!r.ok) {
      setForgot("idle");
      return fail(r);
    }
    setForgot("sent");
    setCooldown(resendAfterS);
  };

  const verify = async (value = code) => {
    if (!onVerify || verifying.current || value.length !== codeLength) return;
    verifying.current = true;
    setBusy(true);
    setError(null);
    const r = await settle(onVerify(email.trim(), value));
    verifying.current = false;
    if (!r.ok) {
      setBusy(false);
      setCode("");
      return fail(r);
    }
    // Success: keep the loading state while the app navigates.
  };

  const startProvider = async (p: ProviderOption) => {
    const run = typeof p === "string" ? (onSocial ? () => onSocial(p) : null) : onProvider ? () => onProvider(p) : null;
    if (!run) return;
    setSocial(providerId(p));
    setError(null);
    const r = await settle(Promise.resolve(run()).then((x) => x ?? { ok: true as const }));
    if (!r.ok) {
      setSocial(null);
      fail(r);
    }
  };

  const back = () => {
    returning.current = true;
    setStep("email");
    setError(null);
    setCode("");
    setPassword("");
    setForgot("idle");
    setCooldown(0);
  };
  const blocked = blockedFor > 0;
  const errorText = error ? (blocked ? `${error.text} Try again in ${formatCountdown(blockedFor)}.` : error.text) : null;
  const shownProviders = providers.filter((p) => (typeof p === "string" ? Boolean(onSocial) : Boolean(onProvider)));
  const who = <span className="font-medium break-all">{email.trim()}</span>;
  const inbox = step === "link" ? inboxFor(email) : null;
  const greeting = firstName(account);

  const resend = (
    <button
      type="button"
      disabled={cooldown > 0 || busy || blocked}
      onClick={() => void send()}
      className="rounded-[4px] text-muted-foreground underline-offset-[3px] tabular-nums enabled:hover:text-foreground enabled:hover:underline disabled:opacity-60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
    >
      {cooldown > 0 ? `${step === "link" ? "Resend link" : "Send a new code"} in ${formatCountdown(cooldown)}` : step === "link" ? "Resend link" : "Send a new code"}
    </button>
  );
  const another = (
    <button
      type="button"
      className="rounded-[4px] text-muted-foreground underline-offset-[3px] hover:text-foreground hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
      onClick={back}
    >
      Use another email
    </button>
  );

  const status =
    step === "code" && !busy
      ? `Code sent to ${email.trim()}.`
      : step === "link"
        ? `Link sent to ${email.trim()}.`
        : step === "password" && forgot === "sent"
          ? `Reset link sent to ${email.trim()}.`
          : step === "password"
            ? `Enter the password for ${email.trim()}.`
            : step === "sso" && sso && !busy
              ? `${email.trim()} signs in with ${sso.name}.`
              : "";

  // The email the next step belongs to, as a chip that goes back to change it (password and sso steps).
  const emailChip = (
    <button
      type="button"
      onClick={() => !busy && back()}
      aria-disabled={busy || undefined}
      className={cn(
        "flex max-w-full items-center gap-2 rounded-full border border-border bg-background py-1 pr-3 pl-1 text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted aria-disabled:cursor-default aria-disabled:opacity-60",
        focusRing,
      )}
    >
      {account?.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={account.avatar} alt="" className="size-6 flex-none rounded-full bg-muted object-cover" />
      ) : (
        <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-full bg-muted text-[10.5px] font-semibold text-muted-foreground">
          {accountInitials(account, email)}
        </span>
      )}
      <span className="min-w-0 truncate font-medium">{email.trim()}</span>
      {/* The visible words are the name (email, then "Change"), so speech control can say what it sees. */}
      <span className="flex-none text-muted-foreground">
        Change<span className="sr-only"> email</span>
      </span>
    </button>
  );

  return (
    <div className={cn("w-full max-w-[400px] rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8", className)}>
      <div ref={stepBox}>
        {step === "link" ? (
          <div className="grid gap-4 text-center">
            <SealingEnvelope />
            <div>
              <h1 ref={linkHeading} tabIndex={-1} className="font-heading text-[19px] font-semibold tracking-[-0.01em] outline-none">
                Check your inbox
              </h1>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
                We sent a {mode === "sign-up" ? "link to finish creating your account" : "sign-in link"} to {who}. It expires in {codeTtlMinutes} minutes. You can close this tab.
              </p>
            </div>
            {inbox && (
              <a href={inbox.href} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", false, "w-full")}>
                {inbox.label}
              </a>
            )}
            {errorText && (
              <p role="alert" className="text-[13px] text-red-600 dark:text-red-400">
                {errorText}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              {another}
              {resend}
            </div>
          </div>
        ) : step === "password" || step === "sso" ? (
          <div className="grid justify-items-center gap-3 text-center">
            <h1 className="font-heading text-[19px] font-semibold tracking-[-0.01em] break-words">
              {step === "sso" && sso ? `Continue with ${sso.name}` : greeting ? `Hello again, ${greeting}` : "Sign in with your password"}
            </h1>
            {emailChip}
          </div>
        ) : hideHeading ? null : (
          <div className="text-center">
            <h1 className="font-heading text-[19px] font-semibold tracking-[-0.01em]">{title ?? (signUp ? "Create your account" : "Sign in")}</h1>
            {description && <p className="mt-1.5 text-[13.5px] text-muted-foreground">{description}</p>}
          </div>
        )}

        {step === "email" && (
          <div className={cn("grid gap-5", !hideHeading && "mt-6")}>
            {shownProviders.length > 0 && (
              <>
                <SocialButtons providers={shownProviders} onSelect={(p) => void startProvider(p)} pending={social} disabled={busy} verb={signUp ? "Sign up with" : "Continue with"} />
                <div className="flex items-center gap-3 text-[12px] text-muted-foreground" aria-hidden="true">
                  <span className="h-px flex-1 bg-border" />
                  or
                  <span className="h-px flex-1 bg-border" />
                </div>
              </>
            )}
            <form onSubmit={send} className="grid gap-4" noValidate>
              {signUp && (
                <Field label="Name" id={ids.name} optional>
                  <Input id={ids.name} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Noor Haddad" maxLength={80} disabled={busy || social !== null} />
                </Field>
              )}
              <Field label="Email address" id={ids.email} error={errorText ?? undefined}>
                <Input
                  ref={emailInput}
                  id={ids.email}
                  type="email"
                  autoComplete={delivery === "password" ? "username" : "email"}
                  inputMode="email"
                  autoFocus={mode === "sign-in"}
                  value={email}
                  onChange={(e) => (setEmail(e.target.value), error?.kind === "invalid" && setError(null))}
                  placeholder="you@company.com"
                  invalid={Boolean(errorText)}
                  // Password lookups keep the field focusable while they run, so a failure can hand focus straight back.
                  readOnly={delivery === "password" && busy}
                  disabled={(delivery !== "password" && busy) || social !== null}
                />
              </Field>
              <Button type="submit" loading={busy} disabled={blocked || social !== null} className="w-full">
                {signUp ? "Create account" : "Continue"}
              </Button>
              {signUp && terms && <p className="text-center text-[12px] leading-relaxed text-muted-foreground">{terms}</p>}
            </form>
          </div>
        )}

        {step === "code" && (
          <form onSubmit={(e) => (e.preventDefault(), verify())} className={cn("grid gap-4", !hideHeading && "mt-6")} noValidate>
            <p className="text-[13.5px] leading-relaxed">
              {delivery === "both" ? (
                <>
                  We emailed a sign-in link and a {codeLength}-digit code to {who}. Click the link, or enter the code here. Both expire in {codeTtlMinutes} minutes.
                </>
              ) : (
                <>
                  We sent a {codeLength}-digit code to {who}. It expires in {codeTtlMinutes} minutes.
                </>
              )}
            </p>
            <Field label="Code" id={ids.code} error={errorText ?? undefined}>
              <OtpInput
                id={ids.code}
                length={codeLength}
                value={code}
                onValueChange={(v) => setCode(cleanCode(v, codeLength))}
                onComplete={(v) => void verify(v)}
                groups={codeLength === 6 ? [3] : undefined}
                invalid={Boolean(errorText)}
                disabled={busy || blocked}
                autoFocus
                aria-label={`${codeLength}-digit code`}
              />
            </Field>
            <Button type="submit" loading={busy} disabled={code.length !== codeLength || blocked} className="w-full">
              Verify
            </Button>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              {another}
              {resend}
            </div>
          </form>
        )}

        {step === "sso" && sso && (
          <form onSubmit={(e) => (e.preventDefault(), void startSso())} className="mt-6 grid gap-4" noValidate>
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/50 p-3.5 text-start">
              <span className="grid size-9 flex-none place-items-center rounded-lg border border-border bg-card text-foreground">
                <ShieldKey />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-medium break-words">{sso.name}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-pretty text-muted-foreground break-words">
                  {sso.detail ?? `Everyone at @${emailDomain(email)} signs in here.`} You come back to this page once you are in.
                </p>
              </div>
            </div>
            {errorText && (
              <p role="alert" className="text-[13px] text-red-600 dark:text-red-400">
                {errorText}
              </p>
            )}
            <Button type="submit" loading={busy} disabled={blocked || !onSso} autoFocus className="w-full">
              Continue to {sso.name}
            </Button>
            {sso.allowPassword && onPassword && (
              <button
                type="button"
                onClick={usePassword}
                disabled={busy}
                className="justify-self-center rounded-[4px] text-[13px] text-muted-foreground underline-offset-[3px] enabled:hover:text-foreground enabled:hover:underline disabled:opacity-60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
              >
                Use a password instead
              </button>
            )}
          </form>
        )}

        {step === "password" && (
          <form onSubmit={signIn} className="mt-6 grid gap-4" noValidate>
            {/* The account name for password managers, which pair it with the password field below. */}
            <input type="email" autoComplete="username" value={email.trim()} readOnly hidden />
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor={ids.password} className="text-[13px] font-medium">
                  Password
                </label>
                {onForgotPassword && (
                  <button
                    type="button"
                    onClick={() => void sendReset()}
                    aria-disabled={forgot === "sending" || cooldown > 0 || blocked || undefined}
                    className="rounded-[4px] text-[12.5px] text-muted-foreground tabular-nums underline-offset-[3px] hover:text-foreground hover:underline aria-disabled:cursor-default aria-disabled:no-underline aria-disabled:hover:text-muted-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {forgot === "sending" ? "Sending link…" : cooldown > 0 ? `Send again in ${formatCountdown(cooldown)}` : forgot === "sent" ? "Send the link again" : "Forgot password?"}
                  </button>
                )}
              </div>
              <Input
                ref={passwordInput}
                id={ids.password}
                type="password"
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(e) => (setPassword(e.target.value), error?.kind === "invalid" && setError(null))}
                invalid={Boolean(errorText)}
                readOnly={busy}
                aria-describedby={errorText ? `${ids.password}-error` : forgot === "sent" ? `${ids.password}-notice` : passwordHint ? `${ids.password}-hint` : undefined}
              />
              {errorText ? (
                <p id={`${ids.password}-error`} className="text-xs text-red-600 dark:text-red-400">
                  {errorText}
                </p>
              ) : forgot === "sent" ? (
                <p id={`${ids.password}-notice`} className="text-xs text-emerald-700 dark:text-emerald-400">
                  We sent a reset link to <span className="font-medium break-all">{email.trim()}</span>.
                </p>
              ) : (
                passwordHint && (
                  <p id={`${ids.password}-hint`} className="text-xs text-muted-foreground">
                    {passwordHint}
                  </p>
                )
              )}
            </div>
            <Button type="submit" loading={busy} disabled={blocked} className="w-full">
              Sign in
            </Button>
          </form>
        )}
      </div>

      {/* Announces step changes and sends to screen readers. */}
      <p id={ids.status} role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
      {footer && <div className="mt-6 text-center text-[12px] text-muted-foreground">{footer}</div>}
      {onModeChange && step === "email" && (
        <p className="mt-5 text-center text-[13px] text-muted-foreground">
          {mode === "sign-up" ? "Already have an account? " : "New here? "}
          <button
            type="button"
            onClick={() => (onModeChange(mode === "sign-up" ? "sign-in" : "sign-up"), setError(null))}
            className="rounded-[4px] font-medium text-foreground underline-offset-[3px] hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
          >
            {mode === "sign-up" ? "Sign in" : "Create an account"}
          </button>
        </p>
      )}
    </div>
  );
}
