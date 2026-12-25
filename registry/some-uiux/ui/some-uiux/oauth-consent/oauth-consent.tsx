"use client";
/**
 * Adapted from better-auth-ui/better-auth-ui (MIT, © 2025 daveycodez)
 * packages/heroui/src/components/auth/oauth-provider/{oauth-consent,authorized-applications,authorized-application,
 * remove-authorization-dialog}.tsx @2f12d64.
 *
 * OAuthConsent: the "Authorize app" screen an OAuth or MCP client sends people to. The app and the account side by side,
 * what the app asks for in plain words (anything that can change data or act for the person is marked), where the
 * answer goes, the app's own links, and Deny / Allow. A request that cannot be shown (unknown client, bad redirect)
 * gets its own state. AuthorizedApps: the apps that hold access, what each may do, and Revoke behind a confirm.
 * Callbacks only; each gets an AbortSignal and a late answer after unmount is dropped.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { cn, dateText } from "@/lib/some-uiux/utils";
import { Avatar } from "../avatar";
import { Badge } from "../badge";
import { Button } from "../button";
import { Dialog } from "../dialog";

export interface OAuthApp {
  name: string;
  /** A logo URL. Without it the app gets a monogram tile. */
  logo?: string;
  /** Who publishes it, e.g. "Harbor Labs". */
  publisher?: string;
  /** The publisher was checked by you. Shows a Verified badge; unverified apps get a caution line. */
  verified?: boolean;
  /** Shown under the name, e.g. "harbor.dev". */
  website?: string;
  privacyHref?: string;
  termsHref?: string;
}

export interface OAuthAccount {
  name: string;
  email: string;
  avatar?: string;
}

/** "read" is look-only; "write" changes things; "sensitive" acts for the person or reaches private data. */
export type OAuthScopeLevel = "read" | "write" | "sensitive";

export interface OAuthScope {
  id: string;
  /** Plain words: "Read your projects and runs". */
  label: string;
  description?: string;
  level?: OAuthScopeLevel;
}

export type OAuthDecisionResult = { ok: true } | { ok: false; error: string };

export interface OAuthConsentProps {
  app: OAuthApp;
  account: OAuthAccount;
  scopes: OAuthScope[];
  /** Where the browser goes with the answer: the host is shown so a person can spot a lookalike. */
  redirectUri?: string;
  /** Resolve once the answer is recorded; the parent then redirects. */
  onDecision: (allow: boolean, signal: AbortSignal) => Promise<OAuthDecisionResult>;
  /** "Not you?" link: back to the account picker. */
  onSwitchAccount?: () => void;
  /** The request could not be read (unknown client, mismatched redirect): show this message instead. */
  invalid?: ReactNode;
  /** The client is still loading: skeletons, buttons off. */
  loading?: boolean;
  className?: string;
}

const LEVEL: Record<OAuthScopeLevel, { tone: "neutral" | "warning" | "danger"; label: string }> = {
  read: { tone: "neutral", label: "Read" },
  write: { tone: "warning", label: "Can change" },
  sensitive: { tone: "danger", label: "Sensitive" },
};

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Eye = () => (
  <svg {...svg}>
    <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
    <circle cx="8" cy="8" r="2" />
  </svg>
);
const Pencil = () => (
  <svg {...svg}>
    <path d="m10.5 2.5 3 3L6 13H3v-3l7.5-7.5Z" />
  </svg>
);
const Bolt = () => (
  <svg {...svg}>
    <path d="M9 1.5 3 9h4.5L7 14.5 13 7H8.5L9 1.5Z" />
  </svg>
);
const LEVEL_ICON: Record<OAuthScopeLevel, ReactNode> = { read: <Eye />, write: <Pencil />, sensitive: <Bolt /> };
const Arrows = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9h15l-3.5-3.5M20 15H5l3.5 3.5" />
  </svg>
);
const LinkIcon = () => (
  <svg {...svg} width="14" height="14">
    <path d="M6.5 9.5 9.5 6.5M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1" />
  </svg>
);
const Shield = () => (
  <svg {...svg} width="14" height="14">
    <path d="M8 1.5 13 3.5v4c0 3-2.2 5.6-5 7-2.8-1.4-5-4-5-7v-4l5-2Z" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

/** Two letters for a tile: "Harbor Notes" → "HN", "relay" → "RE". */
export function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? "?").slice(0, 2).toUpperCase();
}

/**
 * Where a redirect goes, for a person to check: just the host for https ("app.example.dev"), the scheme kept for
 * anything else so a downgrade or an app scheme stands out ("http://app.example.dev", "myapp://callback"). Null when
 * it is not a URL.
 */
export function redirectLabel(uri: string): string | null {
  try {
    const u = new URL(uri);
    if (u.protocol === "https:") return u.host;
    if (u.protocol === "http:") return `http://${u.host}`;
    // App schemes ("myapp://callback", "com.example.app:/oauth") show as written, without the query.
    return uri.split(/[?#]/)[0];
  } catch {
    return null;
  }
}

function AppTile({ app, size = "lg" }: { app: OAuthApp; size?: "lg" | "md" }) {
  return <Avatar label={app.name} src={app.logo} initials={monogram(app.name)} size={size} shape="square" decorative />;
}

const textLink = "rounded-sm underline underline-offset-[3px] hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function useRun() {
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);
  return async <T,>(fn: (signal: AbortSignal) => Promise<T>, fail: (msg: string) => T): Promise<T | null> => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    try {
      const r = await fn(c.signal);
      return c.signal.aborted ? null : r;
    } catch (e) {
      return c.signal.aborted ? null : fail(e instanceof Error && e.message ? e.message : "Something went wrong. Try again.");
    }
  };
}

export function OAuthConsent({ app, account, scopes, redirectUri, onDecision, onSwitchAccount, invalid, loading = false, className }: OAuthConsentProps) {
  const uid = useId();
  const run = useRun();
  const [pending, setPending] = useState<null | "allow" | "deny">(null);
  const [done, setDone] = useState<null | "allow" | "deny">(null);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const host = redirectUri ? redirectLabel(redirectUri) : null;
  const risky = scopes.some((s) => s.level === "sensitive");

  const decide = async (allow: boolean) => {
    setError(null);
    setPending(allow ? "allow" : "deny");
    const r = await run((sig) => onDecision(allow, sig), (error) => ({ ok: false, error }) as OAuthDecisionResult);
    if (!r) return;
    setPending(null);
    if (r.ok) {
      setDone(allow ? "allow" : "deny");
      requestAnimationFrame(() => heading.current?.focus());
    } else setError(r.error);
  };

  const shell = cn("w-full max-w-[440px] rounded-2xl border bg-card text-card-foreground shadow-sm", className);

  if (invalid) {
    return (
      <section aria-labelledby={`${uid}-h`} className={cn(shell, "p-6 sm:p-8")}>
        <h1 id={`${uid}-h`} className="text-[19px] font-semibold tracking-[-0.01em]">
          This sign-in link doesn&apos;t work
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-pretty text-muted-foreground">{invalid}</p>
      </section>
    );
  }

  if (done) {
    return (
      <section aria-labelledby={`${uid}-h`} className={cn(shell, "grid justify-items-center gap-3 p-6 text-center sm:p-8")}>
        <span aria-hidden="true" className={cn("grid size-11 place-items-center rounded-full", done === "allow" ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground")}>
          {done === "allow" ? <Check /> : <Arrows />}
        </span>
        <h1 id={`${uid}-h`} ref={heading} tabIndex={-1} className="text-[19px] font-semibold tracking-[-0.01em] outline-none">
          {done === "allow" ? `${app.name} is connected` : "Access denied"}
        </h1>
        <p className="text-[13.5px] leading-relaxed text-pretty text-muted-foreground">
          {done === "allow" ? "Taking you back" : `${app.name} gets nothing. Taking you back`}
          {host ? (
            <>
              {" "}
              to <span className="font-medium wrap-anywhere text-foreground">{host}</span>
            </>
          ) : null}
          …
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby={`${uid}-h`} aria-busy={loading || undefined} className={cn(shell, "flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden")}>
      <MotionStyle />
      <div className="min-h-0 overflow-y-auto overscroll-contain p-6 sm:p-8">
        <div className="flex items-center justify-center gap-3">
          {loading ? <span className="size-11 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" /> : <AppTile app={app} />}
          <span className="text-muted-foreground/70">
            <Arrows />
          </span>
          <Avatar label={account.name} src={account.avatar} size="lg" decorative />
        </div>
        <div className="mt-5 text-center">
          <h1 id={`${uid}-h`} className="text-[19px] font-semibold tracking-[-0.01em] text-balance wrap-anywhere">
            {loading ? <span className="mx-auto block h-6 w-48 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" /> : <>Authorize {app.name}</>}
          </h1>
          {!loading && (
            <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-[13px] text-muted-foreground">
              {app.publisher && <span>by {app.publisher}</span>}
              {app.verified ? (
                <Badge size="sm" tone="success" icon={<Shield />}>
                  Verified
                </Badge>
              ) : (
                <Badge size="sm" tone="warning">
                  Unverified
                </Badge>
              )}
              {app.website && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="wrap-anywhere">{app.website}</span>
                </>
              )}
            </p>
          )}
          <p className="mt-3 text-[13px] text-muted-foreground">
            Signed in as <span className="font-medium wrap-anywhere text-foreground">{account.email}</span>
            {onSwitchAccount && (
              <>
                {" · "}
                <button type="button" onClick={onSwitchAccount} className={cn(textLink, "text-muted-foreground")}>
                  Not you?
                </button>
              </>
            )}
          </p>
        </div>

        <div className="mt-6 rounded-xl border bg-muted/30 p-4">
          <h2 id={`${uid}-scopes`} className="text-[13px] font-medium">
            {loading ? "Loading what it asks for…" : `${app.name} will be able to:`}
          </h2>
          {loading ? (
            <div className="mt-3 grid gap-3">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
              ))}
            </div>
          ) : (
            <ul aria-labelledby={`${uid}-scopes`} className="mt-3 grid gap-3">
              {scopes.map((s) => {
                const level = s.level ?? "read";
                return (
                  <li key={s.id} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-px grid size-6 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground [&_svg]:size-3.5",
                        level === "write" && "border-amber-500/35 text-amber-700 dark:text-amber-400",
                        level === "sensitive" && "border-red-500/35 text-red-600 dark:text-red-400",
                      )}
                    >
                      {LEVEL_ICON[level]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-[13.5px] leading-6 font-medium wrap-anywhere">{s.label}</span>
                        {level !== "read" && (
                          <Badge size="sm" tone={LEVEL[level].tone}>
                            {LEVEL[level].label}
                          </Badge>
                        )}
                      </div>
                      {s.description && <p className="text-[12.5px] leading-5 text-muted-foreground">{s.description}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {!loading && (
            <div className="mt-4 grid gap-2.5 border-t pt-4 text-[12.5px] leading-5 text-muted-foreground">
              {redirectUri && (
                <p className="flex gap-2.5">
                  <span className="mt-0.5 shrink-0">
                    <LinkIcon />
                  </span>
                  <span className="min-w-0">
                    Your answer goes to <span className="font-medium wrap-anywhere text-foreground">{host ?? redirectUri}</span>
                  </span>
                </p>
              )}
              <p className="flex gap-2.5">
                <span className="mt-0.5 shrink-0">
                  <Shield />
                </span>
                <span className="min-w-0">
                  {app.verified
                    ? `You can remove ${app.name}'s access at any time in Settings › Connected apps.`
                    : `We haven't checked who publishes ${app.name}. Only allow it if you trust where this link came from.`}
                </span>
              </p>
              {risky && <p className="font-medium text-red-700 dark:text-red-400">This app can act for you. Allow only what you meant to set up.</p>}
              {(app.privacyHref || app.termsHref) && (
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  {app.privacyHref && (
                    <a href={app.privacyHref} target="_blank" rel="noreferrer" className={textLink}>
                      Privacy policy
                    </a>
                  )}
                  {app.termsHref && (
                    <a href={app.termsHref} target="_blank" rel="noreferrer" className={textLink}>
                      Terms of service
                    </a>
                  )}
                </p>
              )}
            </div>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-red-600/25 bg-red-600/[0.06] p-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
            {error}
          </p>
        )}
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-3 border-t bg-muted/30 px-6 py-4 sm:px-8">
        <Button variant="secondary" disabled={loading || pending === "allow"} loading={pending === "deny"} onClick={() => void decide(false)}>
          Deny
        </Button>
        <Button disabled={loading || pending === "deny"} loading={pending === "allow"} onClick={() => void decide(true)}>
          Allow
        </Button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {pending ? (pending === "allow" ? "Allowing access…" : "Denying access…") : ""}
      </p>
    </section>
  );
}

export interface AuthorizedApp {
  id: string;
  app: OAuthApp;
  /** What it may do: the labels of the scopes it holds. */
  scopes: string[];
  /** ISO date access was given. */
  authorizedAt: string;
  /** ISO date of its last request. */
  lastUsed?: string;
}

export interface AuthorizedAppsProps {
  apps: AuthorizedApp[];
  onRevoke: (id: string, signal: AbortSignal) => Promise<OAuthDecisionResult>;
  title?: ReactNode;
  description?: ReactNode;
  loading?: boolean;
  locale?: string;
  className?: string;
}

const day = (iso: string, locale: string) => dateText(new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }), new Date(iso));

export function AuthorizedApps({
  apps,
  onRevoke,
  title = "Connected apps",
  description = "Apps and agents you allowed to use your account. Revoking signs them out at once.",
  loading = false,
  locale = "en-US",
  className,
}: AuthorizedAppsProps) {
  const uid = useId();
  const run = useRun();
  const [target, setTarget] = useState<AuthorizedApp | null>(null);
  const [busy, setBusy] = useState(false);
  // Revoked rows hide at once, until the parent passes a new list (with them removed, or reloaded): from then on that
  // list is the truth again, so an app allowed again shows.
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const [prevApps, setPrevApps] = useState(apps);
  if (apps !== prevApps) {
    setPrevApps(apps);
    setGone(new Set());
  }
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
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
  const list = gone.size ? apps.filter((a) => !gone.has(a.id)) : apps;
  const rows = useMotionList(list, (a) => a.id);

  const close = () => {
    if (busy) return;
    const id = target?.id;
    setTarget(null);
    if (id) triggers.current.get(id)?.focus();
  };
  const revoke = async () => {
    if (!target) return;
    setBusy(true);
    const r = await run((sig) => onRevoke(target.id, sig), (error) => ({ ok: false, error }) as OAuthDecisionResult);
    if (!r) return;
    setBusy(false);
    setTarget(null);
    if (r.ok) {
      setGone((g) => new Set(g).add(target.id));
      setNotice({ ok: true, text: `${target.app.name} no longer has access.` });
      // Its row is going: the heading takes focus.
      pendingFocus.current = () => heading.current;
    } else {
      setNotice({ ok: false, text: r.error });
      pendingFocus.current = () => triggers.current.get(target.id);
    }
  };

  return (
    <section aria-labelledby={`${uid}-h`} aria-busy={loading || undefined} className={cn("rounded-xl border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <div className="px-4 pt-4 sm:px-5 sm:pt-5">
        <h2 id={`${uid}-h`} ref={heading} tabIndex={-1} className="text-[15px] font-semibold outline-none">
          {title}
        </h2>
        {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      <div className="px-4 py-3 sm:px-5">
        {loading ? (
          <div aria-label="Loading connected apps" className="grid gap-4 py-2">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="size-8 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
                <span className="h-3.5 w-48 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        ) : list.length === 0 && rows.length === 0 ? (
          <div className="grid justify-items-center gap-1 rounded-lg border border-dashed px-4 py-8 text-center">
            <p className="text-[13.5px] font-medium">No connected apps</p>
            <p className="max-w-[40ch] text-[12.5px] text-muted-foreground">When you allow an app or an agent to use your account, it shows up here.</p>
          </div>
        ) : (
          <ul aria-label={typeof title === "string" ? title : "Connected apps"} className="divide-y">
            {rows.map((row) => {
              const a = row.item;
              return (
                <RowShell key={row.key} row={row} innerClassName="flex flex-wrap items-start gap-x-3 gap-y-2 py-3">
                  <AppTile app={a.app} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] font-medium">
                      <span className="wrap-anywhere">{a.app.name}</span>
                      {a.app.verified && (
                        <Badge size="sm" tone="success" icon={<Shield />}>
                          Verified
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                      Allowed {day(a.authorizedAt, locale)}
                      {a.lastUsed ? ` · last used ${day(a.lastUsed, locale)}` : " · never used"}
                    </p>
                    <p className="mt-1 text-[12.5px] text-muted-foreground">
                      <span className="sr-only">Can: </span>
                      {a.scopes.join(" · ")}
                    </p>
                  </div>
                  <Button
                    ref={(el) => {
                      if (el) triggers.current.set(a.id, el);
                      else triggers.current.delete(a.id);
                    }}
                    size="sm"
                    variant="secondary"
                    onClick={() => (setNotice(null), setTarget(a))}
                    aria-label={`Revoke ${a.app.name}`}
                  >
                    Revoke
                  </Button>
                </RowShell>
              );
            })}
          </ul>
        )}
      </div>
      {notice && (
        <div role="status" aria-live="polite" className={cn("rounded-b-xl border-t bg-muted/40 px-4 py-3 text-[12.5px] text-muted-foreground sm:px-5", !notice.ok && "text-red-600 dark:text-red-400")}>
          {notice.text}
        </div>
      )}
      <Dialog
        open={target !== null}
        onOpenChange={(o) => !o && close()}
        size="sm"
        title={target ? `Revoke ${target.app.name}?` : "Revoke"}
        description={target ? `${target.app.name} is signed out and loses access at once. Anything it runs for you stops. It can ask again later.` : undefined}
        footer={
          <>
            <Button variant="ghost" disabled={busy} onClick={close}>
              Cancel
            </Button>
            <Button variant="destructive" loading={busy} onClick={() => void revoke()} data-autofocus>
              Revoke access
            </Button>
          </>
        }
      />
    </section>
  );
}

export default OAuthConsent;
