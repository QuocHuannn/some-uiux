"use client";
/**
 * Adapted from better-auth-ui/better-auth-ui (MIT, © 2025 daveycodez)
 * packages/heroui/src/components/auth/device-authorization/device-authorization.tsx @2f12d64, with the confirm-the-device
 * step from All-Hands-AI/OpenHands (MIT, © 2023 All Hands AI) frontend/src/routes/device-verify.tsx.
 *
 * DeviceLogin: connect a command-line tool or a TV-style device to an account with the code it printed. "code" takes the
 * code (prefilled when the link carried it), "confirm" shows which device asked, from where and when, next to the code to
 * compare with the terminal, "approved" says to go back to the terminal, and "denied" says nothing was signed in.
 * Callbacks only: onLookup checks the code, onDecision records the answer. Each gets an AbortSignal; a late answer
 * after unmount or a new attempt is dropped.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn, dateText } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { OtpInput } from "../otp-input";

export interface DeviceRequest {
  /** The tool and version that asked, e.g. "Harbor CLI 2.4.0". */
  client: string;
  /** "MacBook Pro · macOS 15". */
  device?: string;
  /** "Hanoi, Vietnam". */
  location?: string;
  ip?: string;
  /** ISO date the code was printed. */
  requestedAt?: string;
  /** What signing in lets it do, in plain words. */
  access?: string[];
}

export type DeviceLookupResult = { ok: true; request: DeviceRequest } | { ok: false; error: string; kind?: "invalid" | "expired" | "used" };
export type DeviceDecisionResult = { ok: true } | { ok: false; error: string };
export type DeviceLoginStep = "code" | "confirm" | "approved" | "denied";

export interface DeviceLoginProps {
  /** The code from the link (?user_code=…). Filled in and checked at once. */
  defaultCode?: string;
  /** Characters in the code. Default 8. */
  length?: number;
  /** Gap positions in the code. Default: half way. */
  groups?: number[];
  /** "alphanumeric" (default) or "numeric". */
  mode?: "alphanumeric" | "numeric";
  /** The account that will be signed in. */
  account?: { name?: string; email: string };
  onLookup: (code: string, signal: AbortSignal) => Promise<DeviceLookupResult>;
  onDecision: (code: string, approve: boolean, signal: AbortSignal) => Promise<DeviceDecisionResult>;
  /** "Use a different account" on the confirm step. */
  onSwitchAccount?: () => void;
  /** Called on every step change, e.g. to sync the URL. */
  onStepChange?: (step: DeviceLoginStep) => void;
  /** Under the card. */
  footer?: ReactNode;
  className?: string;
}

const svg = { viewBox: "0 0 24 24", width: 22, height: 22, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Terminal = () => (
  <svg {...svg}>
    <rect x="3" y="4.5" width="18" height="15" rx="2" />
    <path d="m7 9.5 3 2.5-3 2.5M12.5 15h4.5" />
  </svg>
);
const Check = () => (
  <svg {...svg} strokeWidth={2}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
const Cross = () => (
  <svg {...svg} strokeWidth={1.8}>
    <path d="m7 7 10 10M17 7 7 17" />
  </svg>
);

/** "ABCDEFGH" with groups [4] → "ABCD-EFGH". */
export function formatDeviceCode(code: string, groups: number[]): string {
  let out = "";
  [...code].forEach((ch, i) => {
    if (i > 0 && groups.includes(i)) out += "-";
    out += ch;
  });
  return out;
}

const when = (iso: string) => dateText(new Intl.DateTimeFormat("en-US", { timeStyle: "short", dateStyle: "medium", timeZone: "UTC" }), new Date(iso)) + " UTC";

export function DeviceLogin({
  defaultCode = "",
  length = 8,
  groups,
  mode = "alphanumeric",
  account,
  onLookup,
  onDecision,
  onSwitchAccount,
  onStepChange,
  footer,
  className,
}: DeviceLoginProps) {
  const uid = useId();
  const gaps = groups ?? [Math.floor(length / 2)];
  const clean = (s: string) => (mode === "numeric" ? s.replace(/\D/g, "") : s.replace(/[^a-z0-9]/gi, "").toUpperCase()).slice(0, length);
  const [code, setCode] = useState(() => clean(defaultCode));
  const [step, setStepState] = useState<DeviceLoginStep>("code");
  const [request, setRequest] = useState<DeviceRequest | null>(null);
  const [busy, setBusy] = useState<null | "lookup" | "approve" | "deny">(null);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);

  const go = (s: DeviceLoginStep) => {
    moved.current = true;
    setStepState(s);
    onStepChange?.(s);
  };
  // Move focus to the new step's heading so a screen reader hears where it landed (not on first paint).
  useEffect(() => {
    if (!moved.current) return;
    // Back on the code step the next thing to do is type, so focus the first slot instead.
    if (step === "code") document.getElementById(`${uid}-code`)?.focus();
    else heading.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const call = async <T,>(fn: (s: AbortSignal) => Promise<T>): Promise<T | { ok: false; error: string } | null> => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    try {
      const r = await fn(c.signal);
      return c.signal.aborted ? null : r;
    } catch (e) {
      return c.signal.aborted ? null : { ok: false, error: e instanceof Error && e.message ? e.message : "Could not reach the server. Try again." };
    }
  };

  const lookup = async (value = code) => {
    if (value.length < length || busy) return;
    setError(null);
    setBusy("lookup");
    const r = await call((s) => onLookup(value, s));
    if (!r) return;
    setBusy(null);
    if (r.ok) {
      setRequest(r.request);
      go("confirm");
    } else {
      // Start the code over so it can be retyped from the first slot; the error stays until they type.
      setError(r.error);
      setCode("");
      requestAnimationFrame(() => document.getElementById(`${uid}-code`)?.focus());
    }
  };

  // A code from the link is checked straight away, once.
  const auto = useRef(false);
  useEffect(() => {
    if (auto.current || code.length !== length) return;
    auto.current = true;
    void lookup(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const decide = async (approve: boolean) => {
    setError(null);
    setBusy(approve ? "approve" : "deny");
    const r = await call((s) => onDecision(code, approve, s));
    if (!r) return;
    setBusy(null);
    if (r.ok) go(approve ? "approved" : "denied");
    else setError(r.error);
  };

  const restart = () => {
    ctl.current?.abort();
    setBusy(null);
    setError(null);
    setCode("");
    setRequest(null);
    go("code");
  };

  const shown = formatDeviceCode(code, gaps);
  const h = `${uid}-h`;
  const title = "text-[19px] font-semibold tracking-[-0.01em] outline-none";
  const lead = "mt-1.5 text-[13.5px] leading-relaxed text-pretty text-muted-foreground";
  const alert = error && (
    <p role="alert" className="mt-4 rounded-xl border border-red-600/25 bg-red-600/[0.06] p-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
      {error}
    </p>
  );

  return (
    <div className={cn("grid w-full max-w-[420px] grid-cols-[minmax(0,1fr)] gap-4", className)}>
      <section aria-labelledby={h} className="w-full rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
        {step === "code" && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void lookup();
            }}
          >
            <div className="grid justify-items-center gap-4 text-center">
              <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-muted text-foreground">
                <Terminal />
              </span>
              <div>
                <h1 id={h} ref={heading} tabIndex={-1} className={title}>
                  Connect a device
                </h1>
                <p id={`${uid}-d`} className={lead}>
                  Enter the code shown in your terminal or on the device&apos;s screen.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-center">
              <OtpInput
                length={length}
                mode={mode}
                groups={gaps}
                value={code}
                onValueChange={(v) => (setCode(v), v && setError(null))}
                onComplete={(v) => void lookup(v)}
                invalid={Boolean(error)}
                disabled={busy === "lookup"}
                autoFocus={!defaultCode}
                aria-label="Device code"
                id={`${uid}-code`}
                aria-describedby={`${uid}-d`}
                className="[&_input]:w-8 min-[400px]:[&_input]:w-9 sm:[&_input]:w-10"
              />
            </div>
            {alert}
            <Button type="submit" loading={busy === "lookup"} disabled={code.length < length} className="mt-6 w-full">
              Continue
            </Button>
          </form>
        )}

        {step === "confirm" && request && (
          <div>
            <h1 id={h} ref={heading} tabIndex={-1} className={cn(title, "text-center")}>
              Sign in to {request.client}?
            </h1>
            <p className={cn(lead, "text-center")}>Only continue if you started this yourself and the code matches your terminal.</p>
            <div className="mt-5 rounded-xl border bg-muted/30 px-4 py-3 text-center">
              <span className="block text-[12px] text-muted-foreground">Code</span>
              <span className="mt-0.5 block font-mono text-[22px] font-semibold tracking-[0.12em] wrap-anywhere">{shown}</span>
            </div>
            <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[13px]">
              <dt className="text-muted-foreground">App</dt>
              <dd className="wrap-anywhere">{request.client}</dd>
              {request.device && (
                <>
                  <dt className="text-muted-foreground">Device</dt>
                  <dd className="wrap-anywhere">{request.device}</dd>
                </>
              )}
              {(request.location || request.ip) && (
                <>
                  <dt className="text-muted-foreground">From</dt>
                  <dd className="wrap-anywhere">
                    {request.location}
                    {request.location && request.ip && " · "}
                    {request.ip && <span className="font-mono text-[12.5px]">{request.ip}</span>}
                  </dd>
                </>
              )}
              {request.requestedAt && (
                <>
                  <dt className="text-muted-foreground">Asked</dt>
                  <dd>{when(request.requestedAt)}</dd>
                </>
              )}
              {account && (
                <>
                  <dt className="text-muted-foreground">Account</dt>
                  <dd className="wrap-anywhere">
                    {account.email}
                    {onSwitchAccount && (
                      <>
                        {" · "}
                        <button type="button" onClick={onSwitchAccount} className="rounded-sm text-muted-foreground underline underline-offset-[3px] hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                          Switch
                        </button>
                      </>
                    )}
                  </dd>
                </>
              )}
            </dl>
            {request.access && request.access.length > 0 && (
              <div className="mt-4 border-t pt-4">
                <p className="text-[13px] font-medium">It will be able to:</p>
                <ul className="mt-2 grid gap-1.5 text-[13px] text-muted-foreground">
                  {request.access.map((a) => (
                    <li key={a} className="flex gap-2">
                      <span aria-hidden="true" className="mt-[7px] size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {alert}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="secondary" disabled={busy === "approve"} loading={busy === "deny"} onClick={() => void decide(false)}>
                Deny
              </Button>
              <Button disabled={busy === "deny"} loading={busy === "approve"} onClick={() => void decide(true)}>
                Approve
              </Button>
            </div>
            <button
              type="button"
              onClick={restart}
              disabled={busy !== null}
              className="mx-auto mt-3 block rounded-sm text-[13px] text-muted-foreground hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
            >
              Code doesn&apos;t match? Enter it again
            </button>
          </div>
        )}

        {(step === "approved" || step === "denied") && (
          <div className="grid justify-items-center gap-4 text-center">
            <span
              aria-hidden="true"
              className={cn("grid size-11 place-items-center rounded-full", step === "approved" ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground")}
            >
              {step === "approved" ? <Check /> : <Cross />}
            </span>
            <div>
              <h1 id={h} ref={heading} tabIndex={-1} className={title}>
                {step === "approved" ? "Device connected" : "Request denied"}
              </h1>
              <p className={lead}>
                {step === "approved"
                  ? `${request?.client ?? "The device"} is signed in. Go back to your terminal to carry on; you can close this tab.`
                  : `Nothing was signed in. If you didn't start this, someone may have your code: it stops working on its own.`}
              </p>
            </div>
            {step === "denied" && (
              <Button variant="secondary" onClick={restart} className="w-full">
                Enter another code
              </Button>
            )}
          </div>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {busy === "lookup" ? "Checking the code…" : busy === "approve" ? "Approving…" : busy === "deny" ? "Denying…" : ""}
        </p>
      </section>
      {footer && <div className="text-center text-[12px] text-muted-foreground">{footer}</div>}
    </div>
  );
}

export default DeviceLogin;
