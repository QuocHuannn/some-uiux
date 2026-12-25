"use client";
/**
 * Adapted from better-auth-ui/better-auth-ui (MIT, © 2025 daveycodez)
 * packages/heroui/src/components/auth/two-factor/{two-factor-settings,enable-two-factor-dialog,backup-codes,
 * disable-two-factor-dialog,regenerate-backup-codes-dialog}.tsx @2f12d64.
 *
 * TwoFactorSetup: turn on an authenticator app. Off, the section offers Set up; that opens three steps in a dialog: scan
 * a QR code (or type the key), prove it works with a six-digit code, then save the backup codes (copy, download) and say
 * so before finishing. On, it shows when it was turned on and how many backup codes are left, makes new codes, and turns
 * off behind a current code. Callbacks only; each gets an AbortSignal, aborted when the dialog closes or the block unmounts.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn, dateText, writeClipboard } from "@/lib/some-uiux/utils";
import { Badge } from "../badge";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Dialog } from "../dialog";
import { OtpInput } from "../otp-input";
import { QRCode } from "../qr-code/qr-code";

export type TwoFactorResult = { ok: true } | { ok: false; error: string };
export type TwoFactorStartResult = { ok: true; secret: string; uri: string } | { ok: false; error: string };
export type TwoFactorCodesResult = { ok: true; backupCodes: string[] } | { ok: false; error: string };

export interface TwoFactorSetupProps {
  /** Whether 2FA is on (controlled). */
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  /** ISO date it was turned on. */
  enabledAt?: string;
  /** Backup codes not used yet, out of `backupCodesTotal`. */
  backupCodesLeft?: number;
  backupCodesTotal?: number;
  /** Makes a new secret: the key and its otpauth:// URI for the QR code. */
  onStart: (signal: AbortSignal) => Promise<TwoFactorStartResult>;
  /** Checks the first code from the app; on success turns 2FA on and returns the backup codes. */
  onVerify: (code: string, signal: AbortSignal) => Promise<TwoFactorCodesResult>;
  /**
   * Turns it off after checking a code. `kind` says which: a six-digit code from the app, or a backup code (letters and
   * digits, upper-cased, without the dash).
   */
  onDisable: (code: string, signal: AbortSignal, kind: "app" | "backup") => Promise<TwoFactorResult>;
  /** Characters in a backup code, without the dash. Default 8 ("7HQ2-9XKD"). */
  backupCodeLength?: number;
  /** Replaces every backup code. Without it there is no Regenerate. */
  onRegenerate?: (signal: AbortSignal) => Promise<TwoFactorCodesResult>;
  /** Name of the downloaded file, without .txt. Default "backup-codes". */
  filename?: string;
  title?: ReactNode;
  description?: ReactNode;
  locale?: string;
  className?: string;
}

type Flow = null | "setup" | "codes" | "disable";
type SetupStep = "scan" | "verify" | "save";

const svg = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const CopyIcon = () => (
  <svg {...svg}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
    <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
  </svg>
);
const CheckIcon = () => (
  <svg {...svg} strokeWidth={1.8}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const DownloadIcon = () => (
  <svg {...svg}>
    <path d="M8 2.5v7.5M4.75 6.75 8 10l3.25-3.25M3 13.25h10" />
  </svg>
);
const ShieldIcon = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 2 16.5 4.5v5c0 3.9-2.8 7.1-6.5 8.5C6.3 16.6 3.5 13.4 3.5 9.5v-5L10 2Z" />
    <path d="m7.25 10 2 2 3.5-4" />
  </svg>
);

/** "JBSWY3DPEHPK3PXP" → "JBSW Y3DP EHPK 3PXP": easier to read across and type. */
export function groupKey(secret: string, size = 4): string {
  return secret.replace(/\s+/g, "").match(new RegExp(`.{1,${size}}`, "g"))?.join(" ") ?? "";
}

/** The text file a person keeps: a title line, the codes one per line, and how to use them. */
export function backupCodesFile(codes: string[], label = "Backup codes"): string {
  return `${label}\n\nEach code works once. Keep them somewhere safe, away from your phone.\n\n${codes.join("\n")}\n`;
}

/** Selects everything inside `el`, so a person can copy it by hand when the clipboard is blocked. */
function selectContents(el: HTMLElement | null) {
  if (!el) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

/**
 * A copy button that says Copied for a moment, only once the clipboard took it. When the browser blocks the clipboard
 * it selects `target`'s text instead and says to copy it by hand.
 */
function CopyButton({ text, label, target, children, size = "sm" }: { text: string; label: string; target: () => HTMLElement | null; children?: ReactNode; size?: "xs" | "sm" }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const shown = state === "copied" ? "Copied" : state === "failed" ? "Select and copy" : null;
  return (
    <>
      <Button
        size={size}
        variant="secondary"
        aria-label={children ? undefined : (shown ?? label)}
        icon={state === "copied" ? <CheckIcon /> : <CopyIcon />}
        onClick={async () => {
          clearTimeout(t.current);
          try {
            await writeClipboard(text);
            setState("copied");
            t.current = setTimeout(() => setState("idle"), 1600);
          } catch {
            selectContents(target());
            setState("failed");
          }
        }}
      >
        {children && (shown ?? children)}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "failed" ? "Couldn't reach the clipboard. The text is selected: press Command or Control C to copy it." : ""}
      </span>
    </>
  );
}

function BackupCodes({ codes, filename }: { codes: string[]; filename: string }) {
  const list = useRef<HTMLOListElement>(null);
  const download = () => {
    const url = URL.createObjectURL(new Blob([backupCodesFile(codes)], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  return (
    <div>
      <ol ref={list} aria-label="Backup codes" className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl border bg-muted/30 px-4 py-3 font-mono text-[13.5px] tracking-wide">
        {codes.map((c) => (
          <li key={c} className="tabular-nums">
            {c}
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton text={codes.join("\n")} label="Copy backup codes" target={() => list.current}>
          Copy all
        </CopyButton>
        <Button size="sm" variant="secondary" icon={<DownloadIcon />} onClick={download}>
          Download .txt
        </Button>
      </div>
    </div>
  );
}

const alertClass = "mt-3 rounded-xl border border-red-600/25 bg-red-600/[0.06] p-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300";

export function TwoFactorSetup({
  enabled,
  onEnabledChange,
  enabledAt,
  backupCodesLeft,
  backupCodesTotal = 10,
  onStart,
  onVerify,
  onDisable,
  onRegenerate,
  backupCodeLength = 8,
  filename = "backup-codes",
  title = "Two-factor authentication",
  description = "Ask for a code from an authenticator app when you sign in, so a stolen password isn't enough.",
  locale = "en-US",
  className,
}: TwoFactorSetupProps) {
  const uid = useId();
  const [flow, setFlow] = useState<Flow>(null);
  const [step, setStep] = useState<SetupStep>("scan");
  const [secret, setSecret] = useState<{ secret: string; uri: string } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [code, setCode] = useState("");
  const [useBackup, setUseBackup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const setupBtn = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const keyRef = useRef<HTMLElement>(null);
  useEffect(() => () => ctl.current?.abort(), []);
  // Focus moves after React has committed the change (and after a closing dialog has put focus back), so the target
  // is the control that is actually there now.
  const pendingFocus = useRef<(() => HTMLElement | null | undefined) | null>(null);
  useEffect(() => {
    const pick = pendingFocus.current;
    if (!pick) return;
    pendingFocus.current = null;
    pick()?.focus();
  });
  // The dialog focuses its first control on open; for a code step that should be the first slot.
  useEffect(() => {
    if (flow === "disable" || (flow === "setup" && step === "verify")) requestAnimationFrame(() => document.getElementById(`${uid}-otp`)?.focus());
  }, [flow, step, uid, useBackup]);

  const call = async <T,>(fn: (s: AbortSignal) => Promise<T>): Promise<T | { ok: false; error: string } | null> => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    try {
      const r = await fn(c.signal);
      return c.signal.aborted ? null : r;
    } catch (e) {
      return c.signal.aborted ? null : { ok: false, error: e instanceof Error && e.message ? e.message : "Something went wrong. Try again." };
    }
  };

  const open = async (f: Exclude<Flow, null>, from: HTMLButtonElement) => {
    opener.current = from;
    setError(null);
    setNotice(null);
    setCode("");
    setSaved(false);
    setCodes([]);
    setUseBackup(false);
    setFlow(f);
    if (f === "setup") {
      setStep("scan");
      setSecret(null);
      setBusy(true);
      const r = await call(onStart);
      if (!r) return;
      setBusy(false);
      if (r.ok) setSecret({ secret: r.secret, uri: r.uri });
      else setError(r.error);
    }
  };

  // On the save step 2FA is already on and the codes are never shown again, so the dialog stays until they're saved.
  const locked = flow === "setup" && step === "save" && !saved;

  const close = () => {
    if (locked) return;
    ctl.current?.abort();
    setBusy(false);
    setFlow(null);
    // Nothing secret outlives the dialog.
    setSecret(null);
    setCodes([]);
    setCode("");
    // Back to the button that opened it; when that one is gone (Set up after turning on, Turn off after turning off),
    // to Set up if it's there, else the section heading.
    pendingFocus.current = () => [opener.current, setupBtn.current].find((el) => el?.isConnected) ?? heading.current;
  };

  const verify = async (value: string) => {
    setError(null);
    const r = await call((s) => onVerify(value, s));
    if (!r) return false;
    if (!r.ok) {
      setError(r.error);
      return false;
    }
    setCodes(r.backupCodes);
    onEnabledChange(true);
    // Let the green "Verified" pill show a beat before the codes step.
    setTimeout(() => setStep("save"), 500);
    return true;
  };

  const regenerate = async () => {
    if (!onRegenerate) return;
    setBusy(true);
    setError(null);
    const r = await call(onRegenerate);
    if (!r) return;
    setBusy(false);
    if (r.ok) setCodes(r.backupCodes);
    else setError(r.error);
  };

  const disable = async () => {
    setBusy(true);
    setError(null);
    const r = await call((s) => onDisable(code, s, useBackup ? "backup" : "app"));
    if (!r) return;
    setBusy(false);
    if (r.ok) {
      onEnabledChange(false);
      setNotice("Two-factor authentication is off.");
      close();
    } else {
      setError(r.error);
      setCode("");
    }
  };

  const stepNo = step === "scan" ? 1 : step === "verify" ? 2 : 3;
  const since = enabledAt ? dateText(new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }), new Date(enabledAt)) : null;
  const low = backupCodesLeft !== undefined && backupCodesLeft <= 2;

  let dialogTitle: ReactNode = "";
  let dialogDesc: ReactNode;
  let body: ReactNode = null;
  let footer: ReactNode = null;

  if (flow === "setup") {
    dialogTitle = step === "scan" ? "Scan the QR code" : step === "verify" ? "Enter the code from the app" : "Save your backup codes";
    dialogDesc = (
      <>
        <span className="sr-only">Step </span>
        {stepNo} of 3 ·{" "}
        {step === "scan"
          ? "Open your authenticator app and scan this code, or type the key."
          : step === "verify"
            ? "Type the six-digit code the app shows now, to check it's set up."
            : "If you lose your phone, each of these signs you in once. Save them before you close this."}
      </>
    );
    if (step === "scan") {
      body = (
        <div className="grid justify-items-center gap-4 pb-2">
          {secret ? (
            <QRCode value={secret.uri} size={176} label="QR code to add this account to an authenticator app" />
          ) : (
            <span className="grid size-[176px] place-items-center rounded-xl border bg-muted/40 text-[12.5px] text-muted-foreground">{error ? "No code" : "Making a key…"}</span>
          )}
          <div className="w-full">
            <p id={`${uid}-key`} className="text-[12.5px] text-muted-foreground">
              Can&apos;t scan it? Enter this key instead:
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <code ref={keyRef} aria-labelledby={`${uid}-key`} className="min-w-0 flex-1 rounded-lg border bg-muted/30 px-3 py-2 font-mono text-[13px] tracking-wide wrap-anywhere select-all">
                {secret ? groupKey(secret.secret) : "…"}
              </code>
              {secret && <CopyButton text={secret.secret} label="Copy key" target={() => keyRef.current} />}
            </div>
          </div>
          {error && (
            <p role="alert" className={cn(alertClass, "w-full")}>
              {error}
            </p>
          )}
        </div>
      );
      footer = (
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button disabled={!secret} loading={busy} onClick={() => setStep("verify")}>
            Next
          </Button>
        </>
      );
    } else if (step === "verify") {
      body = (
        <div className="grid justify-items-center pt-2 pb-3">
          <OtpInput
            id={`${uid}-otp`}
            groups={[3]}
            value={code}
            onValueChange={(v) => (setCode(v), setError(null))}
            onVerify={(v) => verify(v)}
            invalid={Boolean(error)}
            aria-label="Code from your authenticator app"
          />
          {error && (
            <p role="alert" className={cn(alertClass, "w-full")}>
              {error}
            </p>
          )}
        </div>
      );
      footer = (
        <>
          <Button variant="ghost" onClick={() => (setStep("scan"), setError(null), setCode(""))}>
            Back
          </Button>
        </>
      );
    } else {
      body = (
        <div className="pb-2">
          <BackupCodes codes={codes} filename={filename} />
          <div className="mt-4">
            <Checkbox label="I've saved these codes somewhere safe" checked={saved} onChange={(e) => setSaved(e.currentTarget.checked)} />
          </div>
        </div>
      );
      footer = (
        <Button disabled={!saved} onClick={() => (setNotice("Two-factor authentication is on."), close())}>
          Done
        </Button>
      );
    }
  } else if (flow === "codes") {
    dialogTitle = codes.length ? "Your new backup codes" : "Make new backup codes?";
    dialogDesc = codes.length ? "The old codes stopped working. Save these somewhere safe." : "Every code you have now stops working, used or not.";
    body = codes.length ? (
      <div className="pb-2">
        <BackupCodes codes={codes} filename={filename} />
      </div>
    ) : error ? (
      <p role="alert" className={alertClass}>
        {error}
      </p>
    ) : null;
    footer = codes.length ? (
      <Button onClick={close}>Done</Button>
    ) : (
      <>
        <Button variant="ghost" disabled={busy} onClick={close}>
          Cancel
        </Button>
        <Button loading={busy} onClick={() => void regenerate()} data-autofocus>
          Make new codes
        </Button>
      </>
    );
  } else if (flow === "disable") {
    dialogTitle = "Turn off two-factor?";
    dialogDesc = useBackup
      ? "Signing in will take only your password. Enter one of your backup codes to confirm; it gets used up."
      : "Signing in will take only your password. Enter the code your app shows now to confirm.";
    const need = useBackup ? backupCodeLength : 6;
    body = (
      <div className="grid justify-items-center gap-3 pt-2 pb-3">
        <OtpInput
          key={useBackup ? "backup" : "app"}
          id={`${uid}-otp`}
          length={need}
          mode={useBackup ? "alphanumeric" : "numeric"}
          groups={[Math.floor(need / 2)]}
          value={code}
          onValueChange={(v) => (setCode(v), setError(null))}
          invalid={Boolean(error)}
          disabled={busy}
          aria-label={useBackup ? "Backup code" : "Code from your authenticator app"}
          className={useBackup ? "[&_input]:w-8 min-[400px]:[&_input]:w-9 sm:[&_input]:w-10" : undefined}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => (setUseBackup((b) => !b), setCode(""), setError(null))}
          className="rounded-sm text-[13px] text-muted-foreground underline underline-offset-[3px] hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
        >
          {useBackup ? "Use a code from the app instead" : "Don't have your phone? Use a backup code"}
        </button>
        {error && (
          <p role="alert" className={cn(alertClass, "mt-0 w-full")}>
            {error}
          </p>
        )}
      </div>
    );
    footer = (
      <>
        <Button variant="ghost" disabled={busy} onClick={close}>
          Cancel
        </Button>
        <Button variant="destructive" disabled={code.length < need} loading={busy} onClick={() => void disable()}>
          Turn off
        </Button>
      </>
    );
  }

  return (
    <section aria-labelledby={`${uid}-h`} className={cn("rounded-xl border bg-card text-card-foreground", className)}>
      <div className="flex flex-wrap items-start gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-lg border", enabled ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-muted/40 text-muted-foreground")}>
          <ShieldIcon />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${uid}-h`} ref={heading} tabIndex={-1} className="flex flex-wrap items-center gap-2 text-[15px] font-semibold outline-none">
            {title}
            <Badge size="sm" tone={enabled ? "success" : "neutral"} dot>
              {enabled ? "On" : "Off"}
            </Badge>
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {!enabled && (
          <Button ref={setupBtn} size="sm" onClick={(e) => void open("setup", e.currentTarget)}>
            Set up
          </Button>
        )}
      </div>
      {enabled ? (
        <div className="mt-4 divide-y border-t">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium">Authenticator app</p>
              <p className="text-[12.5px] text-muted-foreground">{since ? `Turned on ${since}` : "Turned on"}</p>
            </div>
            <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-700 dark:text-red-400" onClick={(e) => void open("disable", e.currentTarget)}>
              Turn off
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium">Backup codes</p>
              <p className={cn("text-[12.5px] text-muted-foreground", low && "text-amber-700 dark:text-amber-400")}>
                {backupCodesLeft === undefined ? "One-time codes for when you don't have your phone." : `${backupCodesLeft} of ${backupCodesTotal} left${low ? ": make new ones soon" : ""}`}
              </p>
            </div>
            {onRegenerate && (
              <Button size="sm" variant="secondary" onClick={(e) => void open("codes", e.currentTarget)}>
                Make new codes
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="h-4 sm:h-5" />
      )}
      <p role="status" aria-live="polite" className={cn(notice ? "rounded-b-xl border-t bg-muted/40 px-4 py-3 text-[12.5px] text-muted-foreground sm:px-5" : "sr-only")}>
        {notice}
      </p>
      <Dialog open={flow !== null} onOpenChange={(o) => !o && !(busy && flow !== "setup") && close()} title={dialogTitle} description={dialogDesc} footer={footer} sheet>
        {body}
      </Dialog>
    </section>
  );
}

export default TwoFactorSetup;
