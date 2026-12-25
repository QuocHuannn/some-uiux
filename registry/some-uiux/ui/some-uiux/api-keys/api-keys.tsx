"use client";
/**
 * Adapted from better-auth-ui/better-auth-ui (MIT, © 2025 daveycodez)
 * packages/heroui/src/components/auth/api-key/{api-keys,api-key,api-keys-empty,create-api-key-dialog,new-api-key-dialog,
 * delete-api-key-dialog}.tsx @2f12d64. List and dialog structure after cosscom/coss (MIT, © 2025 Cal.com, Inc.)
 * apps/examples/calcom/app/(settings)/settings/developer/api-keys (structure only).
 *
 * ApiKeys: a key manager for a developer page. A table of keys (name, prefix and last four, what each can reach, who made
 * it, last used, expiry) that scrolls sideways inside itself on a phone; a Create dialog with a name, access per
 * resource (none, read, write) from three presets, and an expiry; then the same dialog shows the secret exactly once
 * with copy, and will not close by accident until the person says they saved it. Rotate makes a new secret the same
 * way; Revoke asks first. An empty state invites the first key. Your server makes, hashes and revokes keys: the block
 * only ever sees a secret onCreate or onRotate hands back. Callbacks get an AbortSignal; closing a dialog aborts it.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { MotionStyle, useMotionList } from "@/lib/some-uiux/motion";
import { cn, dateText, writeClipboard } from "@/lib/some-uiux/utils";
import { Avatar } from "../avatar";
import { Badge } from "../badge";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Dialog } from "../dialog";
import { Empty } from "../empty";
import { Field, Input } from "../input";
import { Menu } from "../menu";
import { SegmentedControl } from "../segmented-control";
import { Select } from "../select";

export type ApiAccess = "none" | "read" | "write";

export interface ApiResource {
  id: string;
  /** "Runs", "Datasets". */
  label: string;
  description?: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  /** The visible start, e.g. "sk_live_". */
  prefix: string;
  last4: string;
  /** Access per resource id; a missing id is "none". */
  access: Record<string, ApiAccess>;
  createdBy: { name: string; avatar?: string };
  /** ISO dates. */
  createdAt: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
}

export interface ApiKeyDraft {
  name: string;
  access: Record<string, ApiAccess>;
  /** Days, or null for never. */
  expiresInDays: number | null;
}

export type ApiKeySecretResult = { ok: true; key: ApiKeyRecord; secret: string } | { ok: false; error: string };
export type ApiKeyResult = { ok: true } | { ok: false; error: string };

export interface ApiKeysProps {
  keys: ApiKeyRecord[];
  resources: ApiResource[];
  /** Resolve with the stored key and its secret (shown once). Add the key to `keys` from your side. */
  onCreate: (draft: ApiKeyDraft, signal: AbortSignal) => Promise<ApiKeySecretResult>;
  /** Resolve with the key (new last4) and its new secret. Without it there is no Rotate. */
  onRotate?: (id: string, signal: AbortSignal) => Promise<ApiKeySecretResult>;
  /** Remove the key from `keys` from your side once this resolves ok. */
  onRevoke: (id: string, signal: AbortSignal) => Promise<ApiKeyResult>;
  /** Days offered for expiry; null means never. Default [30, 90, 365, null]. */
  expiryOptions?: (number | null)[];
  /** Max keys: Create turns off at the limit. */
  limit?: number;
  loading?: boolean;
  title?: ReactNode;
  description?: ReactNode;
  /**
   * The clock for "Expired" and "3 days ago", in ms. Leave it out and the block reads the clock once after it mounts
   * (dates show without "Expired" or "ago" until then, so server and client render the same).
   */
  now?: number;
  locale?: string;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const KeyIcon = () => (
  <svg {...svg}>
    <circle cx="5.5" cy="10.5" r="3" />
    <path d="m7.7 8.3 6-6M11.5 4.5l1.5 1.5M10 6l1.2 1.2" />
  </svg>
);
const MoreIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
    <circle cx="3.5" cy="8" r="1.3" />
    <circle cx="8" cy="8" r="1.3" />
    <circle cx="12.5" cy="8" r="1.3" />
  </svg>
);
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

type Preset = "all" | "read" | "custom";

/** "Full access", "Read only", "No access" or "Restricted" (a mix). */
export function accessSummary(access: Record<string, ApiAccess>, resources: ApiResource[]): string {
  const levels = resources.map((r) => access[r.id] ?? "none");
  if (levels.every((l) => l === "write")) return "Full access";
  if (levels.every((l) => l === "read")) return "Read only";
  if (levels.every((l) => l === "none")) return "No access";
  return "Restricted";
}

const DAY = 86_400_000;
const dateFmt = (iso: string, locale: string) => dateText(new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }), new Date(iso));

/** "Today", "Yesterday", "12 days ago", or the date past a month. */
export function usedAgo(iso: string | null | undefined, now: number, locale = "en-US"): string {
  if (!iso) return "Never";
  const days = Math.floor((now - Date.parse(iso)) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 31) return `${days} days ago`;
  return dateFmt(iso, locale);
}

/** The select value for an expiry option. */
const expiryValue = (d: number | null) => (d === null ? "never" : String(d));
/** The second option when there is one (a sensible middle), else the first. */
const defaultExpiry = (options: (number | null)[]) => expiryValue(options.length > 1 ? options[1] : (options[0] ?? null));

const expiryLabel = (d: number | null) => (d === null ? "Never" : d % 365 === 0 ? `${d / 365} year${d === 365 ? "" : "s"}` : `${d} days`);

async function settle<T extends ApiKeySecretResult | ApiKeyResult>(p: Promise<T>, signal: AbortSignal): Promise<T | { ok: false; error: string } | null> {
  try {
    const r = await p;
    return signal.aborted ? null : r;
  } catch (e) {
    return signal.aborted ? null : ({ ok: false, error: e instanceof Error && e.message ? e.message : "Something went wrong. Try again." });
  }
}

function SecretOnce({ secret, saved, onSaved }: { secret: string; saved: boolean; onSaved: (v: boolean) => void }) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const field = useRef<HTMLInputElement>(null);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const id = useId();
  return (
    <div className="grid gap-3 pb-2">
      <p className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2.5 text-[12.5px] text-amber-900 dark:text-amber-200">
        This is the only time you&apos;ll see this key. Copy it into your secret store now.
      </p>
      <div>
        <label htmlFor={id} className="text-[12.5px] text-muted-foreground">
          Secret key
        </label>
        <div className="mt-1.5 flex items-center gap-2">
          <input
            ref={field}
            id={id}
            readOnly
            aria-describedby={copied === "failed" ? `${id}-fail` : undefined}
            value={secret}
            onFocus={(e) => e.currentTarget.select()}
            className="h-9 min-w-0 flex-1 rounded-[10px] border bg-muted/30 px-3 font-mono text-[13px] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          <Button
            variant="secondary"
            icon={copied === "copied" ? <CheckIcon /> : <CopyIcon />}
            data-autofocus
            onClick={async () => {
              clearTimeout(t.current);
              try {
                await writeClipboard(secret);
              } catch {
                // Blocked clipboard: hand the person a selected field to copy by hand; nothing counts as saved yet.
                setCopied("failed");
                field.current?.focus();
                field.current?.select();
                return;
              }
              setCopied("copied");
              onSaved(true);
              t.current = setTimeout(() => setCopied("idle"), 1600);
            }}
          >
            {copied === "copied" ? "Copied" : "Copy"}
          </Button>
        </div>
        <p id={`${id}-fail`} role="status" aria-live="polite" className={cn("mt-1.5 text-[12.5px] text-red-600 dark:text-red-400", copied !== "failed" && "sr-only")}>
          {copied === "failed" ? "Couldn't reach the clipboard. The key is selected: press Command or Control C to copy it, then tick the box." : ""}
        </p>
      </div>
      <Checkbox label="I've saved this key" checked={saved} onChange={(e) => onSaved(e.currentTarget.checked)} />
    </div>
  );
}

export function ApiKeys({
  keys,
  resources,
  onCreate,
  onRotate,
  onRevoke,
  expiryOptions = [30, 90, 365, null],
  limit,
  loading = false,
  title = "API keys",
  description = "Keys let your servers and scripts call the API. Treat them like passwords: keep them out of client code and repos.",
  now: nowProp,
  locale = "en-US",
  className,
}: ApiKeysProps) {
  const uid = useId();
  // Read the clock after mount, never during render, so server and client markup match.
  const [mountedAt, setMountedAt] = useState<number | null>(null);
  useEffect(() => {
    if (nowProp !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setMountedAt(Date.now());
  }, [nowProp]);
  const now = nowProp ?? mountedAt;
  const [dialog, setDialog] = useState<null | "create" | "rotate" | "revoke">(null);
  const [target, setTarget] = useState<ApiKeyRecord | null>(null);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [preset, setPreset] = useState<Preset>("all");
  const [access, setAccess] = useState<Record<string, ApiAccess>>({});
  const [expiry, setExpiry] = useState<string>(() => defaultExpiry(expiryOptions));
  const [secret, setSecret] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const createBtn = useRef<HTMLButtonElement>(null);
  const menuBtns = useRef(new Map<string, HTMLButtonElement>());
  useEffect(() => () => ctl.current?.abort(), []);
  const rows = useMotionList(keys, (k) => k.id);
  const atLimit = limit !== undefined && keys.length >= limit;

  const fill = (level: ApiAccess) => Object.fromEntries(resources.map((r) => [r.id, level])) as Record<string, ApiAccess>;
  const levels = preset === "all" ? fill("write") : preset === "read" ? fill("read") : access;

  const openCreate = () => {
    setNotice(null);
    setName("");
    setNameError(null);
    setPreset("all");
    setAccess(fill("read"));
    setExpiry(defaultExpiry(expiryOptions));
    setSecret(null);
    setSaved(false);
    setError(null);
    setDialog("create");
  };

  const close = () => {
    // A secret on screen that was never copied: keep the dialog until the person confirms they saved it.
    if (secret && !saved) return;
    ctl.current?.abort();
    setBusy(false);
    const back = dialog === "create" ? createBtn.current : target ? menuBtns.current.get(target.id) : null;
    setDialog(null);
    setSecret(null);
    requestAnimationFrame(() => (back?.isConnected ? back.focus() : createBtn.current?.focus()));
  };

  const run = async <T extends ApiKeySecretResult | ApiKeyResult>(fn: (s: AbortSignal) => Promise<T>) => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setBusy(true);
    setError(null);
    const r = await settle(fn(c.signal), c.signal);
    if (r) setBusy(false);
    return r;
  };

  const create = async () => {
    const n = name.trim();
    if (!n) return setNameError("Give the key a name, e.g. where it runs.");
    if (keys.some((k) => k.name.toLowerCase() === n.toLowerCase())) return setNameError("A key with this name exists. Pick another name.");
    if (Object.values(levels).every((l) => l === "none")) return setError("Give the key access to at least one resource.");
    const r = await run((s) => onCreate({ name: n, access: levels, expiresInDays: expiry === "never" ? null : Number(expiry) }, s));
    if (!r) return;
    if (r.ok) {
      setSecret(r.secret);
      setNotice({ ok: true, text: `Created ${r.key.name}.` });
    } else setError(r.error);
  };

  const rotate = async () => {
    if (!target || !onRotate) return;
    const r = await run((s) => onRotate(target.id, s));
    if (!r) return;
    if (r.ok) {
      setSecret(r.secret);
      setNotice({ ok: true, text: `Rotated ${target.name}. The old secret no longer works.` });
    } else setError(r.error);
  };

  const revoke = async () => {
    if (!target) return;
    const r = await run((s) => onRevoke(target.id, s));
    if (!r) return;
    if (r.ok) {
      setNotice({ ok: true, text: `Revoked ${target.name}.` });
      setDialog(null);
      requestAnimationFrame(() => createBtn.current?.focus());
    } else setError(r.error);
  };

  const errorBox = error && (
    <p role="alert" className="mt-3 rounded-xl border border-red-600/25 bg-red-600/[0.06] p-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
      {error}
    </p>
  );

  let dTitle: ReactNode = "";
  let dDesc: ReactNode;
  let body: ReactNode = null;
  let footer: ReactNode = null;
  if (secret) {
    dTitle = dialog === "rotate" ? "Your new secret" : "Save your key";
    dDesc = dialog === "rotate" ? `${target?.name}: anything still using the old secret has stopped working.` : `${name.trim()} is ready.`;
    body = <SecretOnce secret={secret} saved={saved} onSaved={setSaved} />;
    footer = (
      <Button disabled={!saved} onClick={close}>
        Done
      </Button>
    );
  } else if (dialog === "create") {
    dTitle = "Create API key";
    dDesc = "Give it only what it needs. You can rotate or revoke it later.";
    body = (
      <form
        id={`${uid}-form`}
        noValidate
        className="grid gap-4 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <Field label="Name" id={`${uid}-name`} hint={nameError ? undefined : "Where it's used, e.g. “Eval runner (prod)”."} error={nameError ?? undefined} required>
          <Input id={`${uid}-name`} value={name} maxLength={64} invalid={Boolean(nameError)} data-autofocus onChange={(e) => (setName(e.target.value), setNameError(null))} placeholder="Eval runner (prod)" />
        </Field>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[13px] font-medium">Access</legend>
          <SegmentedControl
            aria-label="Access preset"
            size="sm"
            value={preset}
            onValueChange={(v) => (setPreset(v as Preset), setError(null))}
            options={[
              { value: "all", label: "Full" },
              { value: "read", label: "Read only" },
              { value: "custom", label: "Restricted" },
            ]}
          />
          {preset === "custom" && (
            <ul aria-label="Access per resource" className="mt-1 divide-y rounded-xl border">
              {resources.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2">
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium">{r.label}</span>
                    {r.description && <span className="block text-[12px] text-muted-foreground">{r.description}</span>}
                  </span>
                  <SegmentedControl
                    aria-label={`${r.label} access`}
                    size="sm"
                    value={access[r.id] ?? "none"}
                    onValueChange={(v) => (setAccess((a) => ({ ...a, [r.id]: v as ApiAccess })), setError(null))}
                    options={[
                      { value: "none", label: "None" },
                      { value: "read", label: "Read" },
                      { value: "write", label: "Write" },
                    ]}
                  />
                </li>
              ))}
            </ul>
          )}
        </fieldset>
        <Field label="Expires" id={`${uid}-exp`}>
          <Select id={`${uid}-exp`} value={expiry} onChange={(e) => setExpiry(e.target.value)} options={expiryOptions.map((d) => ({ value: expiryValue(d), label: d === null ? "Never" : `In ${expiryLabel(d)}` }))} />
        </Field>
        {errorBox}
      </form>
    );
    footer = (
      <>
        <Button variant="ghost" disabled={busy} onClick={close}>
          Cancel
        </Button>
        <Button type="submit" form={`${uid}-form`} loading={busy}>
          Create key
        </Button>
      </>
    );
  } else if (dialog === "rotate" && target) {
    dTitle = `Rotate ${target.name}?`;
    dDesc = "You get a new secret. The current one stops working as soon as it's made, so update anything that uses it.";
    body = errorBox;
    footer = (
      <>
        <Button variant="ghost" disabled={busy} onClick={close}>
          Cancel
        </Button>
        <Button loading={busy} onClick={() => void rotate()} data-autofocus>
          Rotate secret
        </Button>
      </>
    );
  } else if (dialog === "revoke" && target) {
    dTitle = `Revoke ${target.name}?`;
    dDesc = `Requests with ${target.prefix}…${target.last4} fail from now on. This can't be undone.`;
    body = errorBox;
    footer = (
      <>
        <Button variant="ghost" disabled={busy} onClick={close}>
          Cancel
        </Button>
        <Button variant="destructive" loading={busy} onClick={() => void revoke()} data-autofocus>
          Revoke key
        </Button>
      </>
    );
  }

  const th = "px-3 py-2 text-left text-[12px] font-medium whitespace-nowrap text-muted-foreground first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5";
  const td = "px-3 py-3 align-middle first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5";

  return (
    <section aria-labelledby={`${uid}-h`} aria-busy={loading || undefined} className={cn("min-w-0 rounded-xl border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0 flex-1">
          <h2 id={`${uid}-h`} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {(keys.length > 0 || loading) && (
          <Button ref={createBtn} size="sm" icon={<KeyIcon />} disabled={loading || atLimit} onClick={openCreate}>
            Create key
          </Button>
        )}
      </div>

      <div className="mt-4">
        {!loading && keys.length === 0 && rows.length === 0 ? (
          <div className="px-4 pb-4 sm:px-5 sm:pb-5">
            <Empty
              bordered
              size="sm"
              icon={<KeyIcon />}
              title="No API keys yet"
              description="Create a key to call the API from your servers, CI or the command line."
              actions={
                <Button ref={createBtn} size="sm" icon={<KeyIcon />} onClick={openCreate}>
                  Create key
                </Button>
              }
            />
          </div>
        ) : (
          <div role="region" aria-label="API keys table" tabIndex={0} className="relative overflow-x-auto border-t [contain:inline-size] focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
            <table className="w-full min-w-[720px] border-collapse text-[13px]">
              <thead className="bg-muted/30">
                <tr className="border-b">
                  <th scope="col" className={th}>
                    Name
                  </th>
                  <th scope="col" className={th}>
                    Key
                  </th>
                  <th scope="col" className={th}>
                    Access
                  </th>
                  <th scope="col" className={th}>
                    Created by
                  </th>
                  <th scope="col" className={th}>
                    Last used
                  </th>
                  <th scope="col" className={th}>
                    Expires
                  </th>
                  <th scope="col" className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [0, 1, 2].map((i) => (
                      <tr key={i} className="border-b last:border-b-0">
                        {[40, 32, 24, 28, 20, 20, 6].map((w, j) => (
                          <td key={j} className={td}>
                            <span className="block h-3.5 animate-pulse rounded bg-muted motion-reduce:animate-none" style={{ width: `${w * 3}px`, maxWidth: "100%" }} />
                          </td>
                        ))}
                      </tr>
                    ))
                  : rows.map((row) => {
                      const k = row.item;
                      const expired = now !== null && k.expiresAt ? Date.parse(k.expiresAt) <= now : false;
                      const soon = now !== null && !expired && k.expiresAt ? Date.parse(k.expiresAt) - now < 14 * DAY : false;
                      const summary = accessSummary(k.access, resources);
                      const detail = resources
                        .filter((r) => (k.access[r.id] ?? "none") !== "none")
                        .map((r) => `${r.label}: ${k.access[r.id]}`)
                        .join(", ");
                      return (
                        <tr key={row.key} className={cn("border-b transition-opacity last:border-b-0 motion-reduce:transition-none", row.exiting && "opacity-0", expired && "text-muted-foreground")} aria-hidden={row.exiting || undefined}>
                          <td className={cn(td, "max-w-[220px] font-medium")}>
                            <span className="block truncate" title={k.name}>
                              {k.name}
                            </span>
                          </td>
                          <td className={cn(td, "font-mono text-[12.5px] whitespace-nowrap")}>
                            {k.prefix}…{k.last4}
                          </td>
                          <td className={td}>
                            <span title={detail || undefined}>
                              <Badge size="sm" tone={summary === "Full access" ? "accent" : "neutral"}>
                                {summary}
                              </Badge>
                              {summary === "Restricted" && <span className="sr-only"> ({detail})</span>}
                            </span>
                          </td>
                          <td className={td}>
                            <span className="flex items-center gap-2 whitespace-nowrap">
                              <Avatar label={k.createdBy.name} src={k.createdBy.avatar} size="xs" decorative />
                              {k.createdBy.name}
                            </span>
                          </td>
                          <td className={cn(td, "whitespace-nowrap text-muted-foreground")} suppressHydrationWarning>
                            {now === null ? (k.lastUsedAt ? dateFmt(k.lastUsedAt, locale) : "Never") : usedAgo(k.lastUsedAt, now, locale)}
                          </td>
                          <td className={cn(td, "whitespace-nowrap")}>
                            {expired ? (
                              <Badge size="sm" tone="danger">
                                Expired
                              </Badge>
                            ) : k.expiresAt ? (
                              <span className={cn(soon ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>{dateFmt(k.expiresAt, locale)}</span>
                            ) : (
                              <span className="text-muted-foreground">Never</span>
                            )}
                          </td>
                          <td className={cn(td, "w-px text-right")}>
                            <Menu
                              aria-label={`Actions for ${k.name}`}
                              align="end"
                              items={[
                                ...(onRotate && !expired ? [{ id: "rotate", label: "Rotate secret" }] : []),
                                { id: "copy", label: "Copy key ID" },
                                { id: "revoke", label: "Revoke", danger: true },
                              ]}
                              onSelect={(item) => {
                                setNotice(null);
                                setError(null);
                                setSecret(null);
                                setSaved(false);
                                setTarget(k);
                                if (item.id === "copy") {
                                  void writeClipboard(k.id).then(() => setNotice({ ok: true, text: `Copied the ID of ${k.name}.` }));
                                } else setDialog(item.id as "rotate" | "revoke");
                              }}
                              trigger={
                                <Button
                                  ref={(el) => {
                                    if (el) menuBtns.current.set(k.id, el);
                                    else menuBtns.current.delete(k.id);
                                  }}
                                  size="sm"
                                  variant="ghost"
                                  aria-label={`Actions for ${k.name}`}
                                  icon={<MoreIcon />}
                                />
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div
        role="status"
        aria-live="polite"
        className={cn("rounded-b-xl border-t bg-muted/40 px-4 py-3 text-[12.5px] text-muted-foreground sm:px-5", notice && !notice.ok && "text-red-600 dark:text-red-400", !notice && limit === undefined && "sr-only")}
      >
        {notice ? notice.text : limit !== undefined && !loading ? `${keys.length} of ${limit} keys used.` : ""}
      </div>

      <Dialog open={dialog !== null && (dialog === "create" || target !== null)} onOpenChange={(o) => !o && close()} title={dTitle} description={dDesc} footer={footer} sheet>
        {body}
      </Dialog>
    </section>
  );
}

export default ApiKeys;
