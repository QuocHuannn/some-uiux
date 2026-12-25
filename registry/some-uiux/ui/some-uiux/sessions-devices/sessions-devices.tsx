"use client";
/**
 * Adapted from better-auth-ui/better-auth-ui (MIT, © 2025 daveycodez)
 * packages/heroui/src/components/auth/settings/security/{active-sessions,active-session}.tsx and multi-session/* @2f12d64.
 *
 * SessionsDevices: where an account is signed in. Each session shows its device kind, browser and system, place, IP and
 * last activity; this device sits first and cannot be signed out from here (it has its own Sign out). A sign-in the
 * person may not recognise is flagged with a way to secure the account. Rows open for details (first sign-in, app, IP),
 * one session signs out from its row, and "Sign out all other sessions" asks first. Callbacks only: works with any auth
 * backend. Every callback gets an AbortSignal; unmounting aborts it and a late answer is dropped.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Fold, MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "../badge";
import { Button } from "../button";
import { Dialog } from "../dialog";

export type SessionDeviceKind = "desktop" | "laptop" | "phone" | "tablet" | "cli" | "other";

export interface DeviceSession {
  id: string;
  kind: SessionDeviceKind;
  /** The browser or app, e.g. "Browser 131" or "CLI 2.4.0". */
  client: string;
  /** The operating system, e.g. "macOS 15". */
  os?: string;
  /** "Hanoi, Vietnam". */
  location?: string;
  ip?: string;
  /** ISO date of the last request. */
  lastActive: string;
  /** ISO date of the sign-in. */
  signedInAt?: string;
  /** This browser. Shown first, marked, and never signed out from its row. */
  current?: boolean;
  /** A new place or device the person may not know: flagged, with the secure action. */
  unrecognized?: boolean;
}

export type SessionResult = { ok: true } | { ok: false; error: string };

export interface SessionsDevicesProps {
  sessions: DeviceSession[];
  /** Signs out one session. Without it rows have no Sign out. */
  onSignOut?: (id: string, signal: AbortSignal) => Promise<SessionResult>;
  /** Signs out every session except this one. Without it the button is hidden. */
  onSignOutOthers?: (signal: AbortSignal) => Promise<SessionResult>;
  /** Shown on an unrecognised session: e.g. go to change the password. */
  onSecure?: (id: string) => void;
  /** Label of that action. Default "Change password". */
  secureLabel?: string;
  /** Sessions are loading: skeleton rows. */
  loading?: boolean;
  title?: ReactNode;
  description?: ReactNode;
  /** A session active within this many minutes reads "Active now". Default 5. */
  activeWindowMin?: number;
  /**
   * The clock for "2 hours ago", in ms. Leave it out and the block reads the clock once after it mounts (rows show
   * the full date until then, so server and client render the same).
   */
  now?: number;
  /** The footer's note after the count. Default "Sessions end after 30 days without use."; null hides it. */
  retentionNote?: ReactNode;
  locale?: string;
  className?: string;
}

const KIND_LABEL: Record<SessionDeviceKind, string> = { desktop: "Desktop", laptop: "Laptop", phone: "Phone", tablet: "Tablet", cli: "Command line", other: "Device" };

const svg = { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const KIND_ICON: Record<SessionDeviceKind, ReactNode> = {
  desktop: (
    <svg {...svg}>
      <rect x="2.5" y="3.5" width="15" height="10" rx="1.5" />
      <path d="M7 17h6M10 13.5V17" />
    </svg>
  ),
  laptop: (
    <svg {...svg}>
      <rect x="4" y="4.5" width="12" height="8.5" rx="1.2" />
      <path d="M2 15.5h16" />
    </svg>
  ),
  phone: (
    <svg {...svg}>
      <rect x="6" y="2.5" width="8" height="15" rx="1.8" />
      <path d="M9.25 15h1.5" />
    </svg>
  ),
  tablet: (
    <svg {...svg}>
      <rect x="4" y="2.5" width="12" height="15" rx="1.8" />
      <path d="M9.25 15h1.5" />
    </svg>
  ),
  cli: (
    <svg {...svg}>
      <rect x="2.5" y="3.5" width="15" height="13" rx="1.5" />
      <path d="m6 8 2.5 2L6 12M10.5 12.5H14" />
    </svg>
  ),
  other: (
    <svg {...svg}>
      <circle cx="10" cy="10" r="7" />
      <path d="M3 10h14M10 3c2 2.2 2.8 4.5 2.8 7S12 14.8 10 17c-2-2.2-2.8-4.5-2.8-7S8 5.2 10 3Z" />
    </svg>
  ),
};
const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("transition-transform duration-(--su-dur-fast) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);
const Warn = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7.1 2.6 1.9 11.8A1 1 0 0 0 2.8 13.3h10.4a1 1 0 0 0 .9-1.5L8.9 2.6a1 1 0 0 0-1.8 0Z" />
    <path d="M8 6.2v3M8 11.2v.01" />
  </svg>
);

/** "Active now", "5 minutes ago", "yesterday", "3 weeks ago". */
export function sessionAgo(iso: string, now: number, locale = "en-US", activeWindowMin = 5): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, (now - t) / 1000);
  if (s < activeWindowMin * 60) return "Active now";
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.35, "week"],
    [12, "month"],
    [Number.POSITIVE_INFINITY, "year"],
  ];
  let v = s;
  for (const [size, unit] of steps) {
    if (v < size) return rtf.format(-Math.floor(v), unit);
    v /= size;
  }
  return "";
}

/** This device first, then the most recent. */
export function orderSessions(list: DeviceSession[]): DeviceSession[] {
  return [...list].sort((a, b) => Number(Boolean(b.current)) - Number(Boolean(a.current)) || Date.parse(b.lastActive) - Date.parse(a.lastActive));
}

const fullDate = (iso: string, locale: string) => dateText(new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }), new Date(iso)) + " UTC";

export function SessionsDevices({
  sessions,
  onSignOut,
  onSignOutOthers,
  onSecure,
  secureLabel = "Change password",
  loading = false,
  title = "Where you're signed in",
  description = "Sessions on your devices and in the command line. Sign out anything you don't recognise.",
  activeWindowMin = 5,
  now: nowProp,
  retentionNote = "Sessions end after 30 days without use.",
  locale = "en-US",
  className,
}: SessionsDevicesProps) {
  const uid = useId();
  // Read the clock after mount, never during render, so server and client markup match.
  const [mountedAt, setMountedAt] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    if (nowProp === undefined) setMountedAt(Date.now());
  }, [nowProp]);
  const now = nowProp ?? mountedAt;
  const heading = useRef<HTMLHeadingElement>(null);
  // Focus moves after React has committed the change (and after a closing dialog has put focus back), so the target
  // is the control that is actually there now.
  const pendingFocus = useRef<(() => HTMLElement | null | undefined) | null>(null);
  useEffect(() => {
    const pick = pendingFocus.current;
    if (!pick) return;
    pendingFocus.current = null;
    pick()?.focus();
  });
  // An action that removed or disabled the control in focus hands focus to the section heading.
  const refocus = () => (pendingFocus.current = () => heading.current);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<Set<string>>(() => new Set());
  // Rows signed out here hide at once, until the parent passes a new list (with them removed, or reloaded): from then
  // on that list is the truth again.
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const [prevSessions, setPrevSessions] = useState(sessions);
  if (sessions !== prevSessions) {
    setPrevSessions(sessions);
    setGone(new Set());
  }
  const [confirm, setConfirm] = useState(false);
  const [othersBusy, setOthersBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const ctls = useRef(new Set<AbortController>());
  const confirmBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const set = ctls.current;
    return () => set.forEach((c) => c.abort());
  }, []);

  const list = orderSessions(gone.size ? sessions.filter((s) => !gone.has(s.id)) : sessions);
  const rows = useMotionList(list, (s) => s.id);
  const others = list.filter((s) => !s.current);

  const run = async <T,>(fn: (signal: AbortSignal) => Promise<T>): Promise<T | null> => {
    const ctl = new AbortController();
    ctls.current.add(ctl);
    try {
      const r = await fn(ctl.signal);
      return ctl.signal.aborted ? null : r;
    } catch (e) {
      if (ctl.signal.aborted) return null;
      return { ok: false, error: e instanceof Error && e.message ? e.message : "Something went wrong. Try again." } as T;
    } finally {
      ctls.current.delete(ctl);
    }
  };

  const signOut = async (s: DeviceSession) => {
    if (!onSignOut) return;
    setNotice(null);
    setBusy((b) => new Set(b).add(s.id));
    const r = await run((sig) => onSignOut(s.id, sig));
    if (!r) return;
    setBusy((b) => {
      const n = new Set(b);
      n.delete(s.id);
      return n;
    });
    if (r.ok) {
      setGone((g) => new Set(g).add(s.id));
      refocus();
      setNotice({ ok: true, text: `Signed out of ${s.client}${s.os ? ` on ${s.os}` : ""}.` });
    } else setNotice({ ok: false, text: r.error });
  };

  const signOutOthers = async () => {
    if (!onSignOutOthers) return;
    setOthersBusy(true);
    setNotice(null);
    const r = await run((sig) => onSignOutOthers(sig));
    if (!r) return;
    setOthersBusy(false);
    setConfirm(false);
    if (r.ok) {
      const n = others.length;
      setGone((g) => new Set([...g, ...others.map((x) => x.id)]));
      refocus();
      setNotice({ ok: true, text: `Signed out of ${n} other ${n === 1 ? "session" : "sessions"}.` });
    } else setNotice({ ok: false, text: r.error });
  };

  const headingId = `${uid}-title`;
  return (
    <section aria-labelledby={headingId} aria-busy={loading || undefined} className={cn("rounded-xl border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 id={headingId} ref={heading} tabIndex={-1} className="text-[15px] font-semibold outline-none">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {onSignOutOthers && (
          <Button ref={confirmBtn} size="sm" variant="secondary" disabled={loading || others.length === 0} onClick={() => setConfirm(true)}>
            Sign out all other sessions
          </Button>
        )}
      </div>

      <div className="px-4 py-3 sm:px-5">
        {loading ? (
          <ul aria-label="Loading sessions" className="divide-y">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3 py-3">
                <span className="size-9 shrink-0 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
                <span className="grid flex-1 gap-2">
                  <span className="h-3.5 w-40 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  <span className="h-3 w-56 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <ul aria-label="Sessions" className="divide-y">
            {rows.map((row) => {
              const s = row.item;
              const isOpen = open === s.id;
              const when = now === null ? null : sessionAgo(s.lastActive, now, locale, activeWindowMin);
              const live = when === "Active now";
              const detailsId = `${uid}-${s.id}-details`;
              const name = `${s.client}${s.os ? ` on ${s.os}` : ""}`;
              return (
                <RowShell key={row.key} row={row} innerClassName="py-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={detailsId}
                      onClick={() => setOpen(isOpen ? null : s.id)}
                      className={cn("-m-1 flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left", focusRing)}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-lg border bg-muted/40 text-muted-foreground [&_svg]:size-[18px]",
                          s.unrecognized && "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                        )}
                      >
                        {KIND_ICON[s.kind]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] font-medium">
                          <span className="wrap-anywhere">{name}</span>
                          {s.current && (
                            <Badge size="sm" tone="accent">
                              This device
                            </Badge>
                          )}
                          {s.unrecognized && (
                            <Badge size="sm" tone="warning" icon={<Warn />}>
                              New sign-in
                            </Badge>
                          )}
                        </span>
                        <span className="mt-0.5 flex flex-col text-[12.5px] text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1.5">
                          <span className="sr-only">{KIND_LABEL[s.kind]}. </span>
                          {s.location && <span>{s.location}</span>}
                          {s.location && <span aria-hidden="true" className="max-sm:hidden">·</span>}
                          <span className={cn("inline-flex items-center gap-1.5", live && "text-emerald-700 dark:text-emerald-400")} suppressHydrationWarning>
                            {live && <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />}
                            {live ? "Active now" : `Last active ${when ?? fullDate(s.lastActive, locale)}`}
                          </span>
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        <Chevron open={isOpen} />
                      </span>
                    </button>
                    {onSignOut && !s.current && (
                      <Button size="sm" variant="ghost" loading={busy.has(s.id)} onClick={() => void signOut(s)} aria-label={`Sign out ${name}`} className="ml-auto">
                        Sign out
                      </Button>
                    )}
                  </div>
                  <Fold open={isOpen}>
                    <div id={detailsId} className="pt-3 pl-12">
                      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[12.5px]">
                        <dt className="text-muted-foreground">Device</dt>
                        <dd>{KIND_LABEL[s.kind]}</dd>
                        {s.ip && (
                          <>
                            <dt className="text-muted-foreground">IP address</dt>
                            <dd className="font-mono wrap-anywhere">{s.ip}</dd>
                          </>
                        )}
                        {s.signedInAt && (
                          <>
                            <dt className="text-muted-foreground">Signed in</dt>
                            <dd>{fullDate(s.signedInAt, locale)}</dd>
                          </>
                        )}
                        <dt className="text-muted-foreground">Last active</dt>
                        <dd>{fullDate(s.lastActive, locale)}</dd>
                      </dl>
                      {s.unrecognized && (
                        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2.5 text-[12.5px] text-amber-900 dark:text-amber-200">
                          <span className="min-w-0 flex-1">Not you? Sign this session out, then change your password.</span>
                          {onSecure && (
                            <Button size="xs" variant="secondary" onClick={() => onSecure(s.id)}>
                              {secureLabel}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </Fold>
                </RowShell>
              );
            })}
          </ul>
        )}
        {!loading && others.length === 0 && list.length > 0 && <p className="pt-1 pb-2 text-[12.5px] text-muted-foreground">You aren&apos;t signed in anywhere else.</p>}
      </div>

      <div
        role="status"
        aria-live="polite"
        className={cn("rounded-b-xl border-t bg-muted/40 px-4 py-3 text-[12.5px] text-muted-foreground sm:px-5", notice && !notice.ok && "text-red-600 dark:text-red-400")}
      >
        {notice ? (
          notice.text
        ) : loading ? (
          "Loading sessions…"
        ) : (
          <>
            {list.length} {list.length === 1 ? "session" : "sessions"}
            {retentionNote ? <> · {retentionNote}</> : null}
          </>
        )}
      </div>

      <Dialog
        open={confirm}
        onOpenChange={(o) => {
          if (othersBusy) return;
          setConfirm(o);
          if (!o) confirmBtn.current?.focus();
        }}
        size="sm"
        title="Sign out all other sessions?"
        description={`${others.length} ${others.length === 1 ? "session" : "sessions"} will need to sign in again. This device stays signed in.`}
        footer={
          <>
            <Button variant="ghost" disabled={othersBusy} onClick={() => (setConfirm(false), confirmBtn.current?.focus())}>
              Cancel
            </Button>
            <Button variant="destructive" loading={othersBusy} onClick={() => void signOutOthers()} data-autofocus>
              Sign out {others.length}
            </Button>
          </>
        }
      />
    </section>
  );
}

export default SessionsDevices;
