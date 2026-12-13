"use client";
/**
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) app/errors/unauthorized,
 * app/errors/forbidden and app/errors/error-screen.tsx @89c1565.
 *
 * AccessDenied: the two "you can't see this" pages. 401 (not signed in, or the session ended): sign in and come back.
 * 403 (signed in, but this account has no access): who is signed in, a switch-account action, and a request-access flow
 * (a role to ask for, an optional note, a pending state the user can withdraw). Built on the Error Pages frame, so it
 * sits with 404, 500 and Maintenance.
 */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button, buttonClass } from "../button";
import { Field, Textarea } from "../input";
import { SegmentedControl } from "../segmented-control";
import { ErrorLayout, type ErrorLayoutProps } from "../blocks/error/error-pages";
import { settle, type AuthResult } from "../blocks/auth/auth-utils";

export interface AccessAccount {
  name: string;
  email: string;
  /** A small avatar, e.g. <Avatar size="sm" label={name} decorative />. */
  avatar?: ReactNode;
}

export interface AccessRole {
  value: string;
  label: string;
}

export interface AccessRequest {
  role?: string;
  message: string;
}

export interface AccessDeniedProps extends Partial<Pick<ErrorLayoutProps, "fullHeight" | "as" | "className">> {
  /** 401: not signed in. 403: signed in without access. */
  status: 401 | 403;
  title?: ReactNode;
  description?: ReactNode;
  /** What they tried to open, e.g. "Q3 board deck". Named in the default copy. */
  resource?: ReactNode;
  /** An illustration about 160px tall. Default: a locked page drawn in the theme colours. Pass null for none. */
  art?: ReactNode;
  /** 401: the sign-in action. A link with signInHref (add a return URL to it), a button with onSignIn. */
  signInHref?: string;
  onSignIn?: () => void;
  /** 403: the account that is signed in. */
  account?: AccessAccount;
  /** 403: shows "Switch account". */
  onSwitchAccount?: () => void;
  /** 403: shows "Request access". Resolve { ok: true } once the request is filed. */
  onRequestAccess?: (request: AccessRequest) => Promise<AuthResult>;
  /** 403: roles to ask for. Leave empty to ask for plain access. */
  roles?: AccessRole[];
  defaultRole?: string;
  /** 403: who approves, for the copy. Default "the owners". */
  approver?: ReactNode;
  /** 403: a request is already pending (filed in an earlier visit). */
  requested?: boolean;
  /** 403: shows "Withdraw request" on the pending state. */
  onWithdrawRequest?: () => Promise<AuthResult | void> | void;
  /** A way out, under the actions. Default label "Back to home". */
  home?: { label?: string; href: string };
}

const MAX_NOTE = 500;

/** A page with a lock: line art in currentColor with the accent on the lock, readable in light and dark. */
export function AccessArt({ status }: { status: 401 | 403 }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" aria-hidden="true" className="h-full w-auto max-w-full text-foreground">
      <rect x="40.5" y="14.5" width="79" height="92" rx="9" fill="currentColor" fillOpacity="0.04" stroke="currentColor" strokeOpacity="0.32" />
      <rect x="52" y="28" width="38" height="5" rx="2.5" fill="currentColor" fillOpacity="0.22" />
      <rect x="52" y="40" width="56" height="4" rx="2" fill="currentColor" fillOpacity="0.08" />
      <rect x="52" y="49" width="48" height="4" rx="2" fill="currentColor" fillOpacity="0.08" />
      <rect x="52" y="58" width="52" height="4" rx="2" fill="currentColor" fillOpacity="0.08" />
      <g style={{ color: "var(--su-accent, var(--primary))" }}>
        <rect x="88.75" y="72.75" width="34.5" height="30.5" rx="8" fill="var(--background)" stroke="currentColor" strokeWidth="1.5" />
        {status === 401 ? (
          // Open shackle: sign in to unlock.
          <path d="M98 72.75V66a8 8 0 0 1 15.6-2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        ) : (
          <path d="M98 72.75V67a8 8 0 0 1 16 0v5.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        )}
        <circle cx="106" cy="86" r="3" fill="currentColor" />
        <path d="M106 88.5v4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const ChevronLeft = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M10 4 6 8l4 4" />
  </svg>
);
const CheckCircle = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <circle cx="8" cy="8" r="6.25" />
    <path d="m5.5 8.2 1.7 1.7 3.3-3.6" />
  </svg>
);

const linkClass = "rounded-sm underline decoration-border underline-offset-4 outline-none hover:text-foreground hover:decoration-foreground/40 focus-visible:ring-2 focus-visible:ring-ring/50";

export function AccessDenied({
  status,
  title,
  description,
  resource,
  art,
  signInHref,
  onSignIn,
  account,
  onSwitchAccount,
  onRequestAccess,
  roles = [],
  defaultRole,
  approver = "the owners",
  requested: requestedProp = false,
  onWithdrawRequest,
  home = { href: "/" },
  fullHeight,
  as,
  className,
}: AccessDeniedProps) {
  const ids = { note: useId(), panel: useId() };
  const [open, setOpen] = useState(false);
  // True while the form folds shut, so Request access comes back only once the form is gone (no overlap).
  const [closing, setClosing] = useState(false);
  const closingTimer = useRef(0);
  const [role, setRole] = useState(defaultRole ?? roles[0]?.value);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requested, setRequested] = useState(requestedProp);
  const [sentRole, setSentRole] = useState<string | undefined>(undefined);
  const requestButton = useRef<HTMLButtonElement>(null);
  const pendingRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // A new `requested` from the app (filed or withdrawn elsewhere) wins over the local state.
  const [lastRequested, setLastRequested] = useState(requestedProp);
  if (lastRequested !== requestedProp) {
    setLastRequested(requestedProp);
    setRequested(requestedProp);
  }
  // Focus follows the flow: the pending notice once filed, the button when the form closes. (The note autofocuses as the form opens.)
  useEffect(() => {
    if (!moved.current) return;
    if (requested) pendingRef.current?.focus({ preventScroll: true });
    else if (!open && !closing) requestButton.current?.focus({ preventScroll: true });
  }, [open, requested, closing]);
  useEffect(() => () => window.clearTimeout(closingTimer.current), []);

  const toggle = (next: boolean) => {
    moved.current = true;
    setError(null);
    setOpen(next);
    window.clearTimeout(closingTimer.current);
    setClosing(!next);
    if (!next) closingTimer.current = window.setTimeout(() => setClosing(false), prefersReducedMotion() ? 0 : MOTION.base);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!onRequestAccess || busy) return;
    setBusy(true);
    setError(null);
    const r = await settle(onRequestAccess({ role: roles.length ? role : undefined, message: note.trim() }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    moved.current = true;
    setSentRole(roles.length ? roles.find((x) => x.value === role)?.label : undefined);
    setRequested(true);
    setOpen(false);
    setNote("");
  };

  const withdraw = async () => {
    if (!onWithdrawRequest) return;
    setWithdrawing(true);
    setError(null);
    const r = await settle(Promise.resolve(onWithdrawRequest()).then((x) => x ?? { ok: true as const }));
    setWithdrawing(false);
    if (!r.ok) return setError(r.error);
    moved.current = true;
    setRequested(false);
    setSentRole(undefined);
  };

  const what = resource ? <span className="font-medium text-foreground">{resource}</span> : "This page";
  const homeLink = (
    <a href={home.href} className={cn("text-[13.5px] text-muted-foreground", linkClass)}>
      {home.label ?? "Back to home"}
    </a>
  );
  const shownArt = art === undefined ? <AccessArt status={status} /> : art;

  if (status === 401) {
    return (
      <ErrorLayout
        code="401"
        art={shownArt}
        title={title ?? "Sign in to continue"}
        description={
          description ?? (
            <>
              {resource ? <>{what} needs you to be signed in.</> : "You're not signed in, or your session ended."} Sign in and we&apos;ll bring you right back.
            </>
          )
        }
        fullHeight={fullHeight}
        as={as}
        className={className}
      >
        {(signInHref || onSignIn) &&
          (signInHref ? (
            <a href={signInHref} onClick={onSignIn} className={buttonClass("primary", "md", false, "min-w-40")}>
              Sign in
            </a>
          ) : (
            <Button onClick={onSignIn} className="min-w-40">
              Sign in
            </Button>
          ))}
        {homeLink}
      </ErrorLayout>
    );
  }

  return (
    <ErrorLayout
      code="403"
      art={shownArt}
      title={title ?? (requested ? "Access requested" : "You don't have access")}
      description={
        description ??
        (requested ? (
          <>
            We asked {approver} to give you {sentRole ? <span className="font-medium text-foreground">{sentRole}</span> : null}
            {sentRole ? " " : ""}access{resource ? <> to {what}</> : null}. You&apos;ll get an email when they answer.
          </>
        ) : (
          <>
            {what} is shared with specific people. Ask {approver} for access, or switch to an account that has it.
          </>
        ))
      }
      fullHeight={fullHeight}
      as={as}
      className={className}
    >
      {account && (
        <div className="flex w-full max-w-sm items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left">
          {account.avatar}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[12px] text-muted-foreground">Signed in as</span>
            <span className="truncate text-[13.5px] font-medium">{account.email}</span>
          </span>
          {onSwitchAccount && (
            <Button variant="ghost" size="sm" onClick={onSwitchAccount} className="flex-none">
              Switch account
            </Button>
          )}
        </div>
      )}

      {requested ? (
        <div
          ref={pendingRef}
          tabIndex={-1}
          role="status"
          className="flex w-full max-w-sm items-start gap-2.5 rounded-xl border border-emerald-600/25 bg-emerald-600/[0.06] px-3 py-2.5 text-left text-[13px] text-emerald-800 outline-none dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200"
        >
          <span className="mt-0.5 flex-none">
            <CheckCircle />
          </span>
          <span className="flex-1">Request sent. You can close this page; the link will work once access is granted.</span>
        </div>
      ) : (
        onRequestAccess &&
        !open &&
        !closing && (
          <Button ref={requestButton} onClick={() => toggle(true)} aria-expanded={false} className="min-w-40">
            Request access
          </Button>
        )
      )}

      {onRequestAccess && !requested && (
        <Fold open={open} className="w-full max-w-sm">
          <form id={ids.panel} onSubmit={submit} className="grid grid-cols-1 gap-4 rounded-xl border bg-card p-4 text-left" noValidate>
            {roles.length > 1 && (
              <div className="grid gap-1.5">
                <span aria-hidden="true" className="text-[13px] font-medium">
                  Access level
                </span>
                <SegmentedControl aria-label="Access level" value={role} onValueChange={setRole} options={roles.map((r) => ({ value: r.value, label: r.label }))} className="w-full" />
              </div>
            )}
            <Field label="Note" id={ids.note} optional hint="Say why you need it. It helps them decide faster.">
              <Textarea
                // The form only mounts when the user opens it, so focusing the note then is expected.
                autoFocus
                id={ids.note}
                rows={3}
                className="max-h-40"
                maxLength={MAX_NOTE}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="I'm preparing the quarterly review with the finance team."
                disabled={busy}
              />
            </Field>
            {error && (
              <p role="alert" className="text-[13px] text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="ghost" onClick={() => toggle(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" loading={busy}>
                {busy ? "Sending request" : "Send request"}
              </Button>
            </div>
          </form>
        </Fold>
      )}

      {requested && error && (
        <p role="alert" className="text-[13px] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        {requested && onWithdrawRequest && (
          <button type="button" disabled={withdrawing} onClick={() => void withdraw()} className={cn("inline-flex items-center gap-1 rounded-sm text-[13.5px] text-muted-foreground hover:text-foreground disabled:opacity-60", focusRing)}>
            {withdrawing ? "Withdrawing…" : "Withdraw request"}
          </button>
        )}
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <ChevronLeft />
          {homeLink}
        </span>
      </div>
    </ErrorLayout>
  );
}
