"use client";
/**
 * Adapted from better-auth-ui/better-auth-ui (MIT, © 2025 daveycodez)
 * packages/heroui/src/components/auth/passkey/{passkeys,passkey,add-passkey-dialog,rename-passkey-dialog,delete-passkey-dialog,passkeys-empty}.tsx @2f12d64.
 *
 * Passkeys: the passkeys on an account. Add one (name it, then follow the device prompt), see each with where it lives,
 * when it was made and last used, rename it in place, and remove it with a confirm that warns before the last way in
 * goes. Callbacks only: onAdd runs navigator.credentials.create() through the app's auth library and resolves to the
 * new passkey or an error kind ("cancelled" when the user closed the device prompt).
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Alert } from "../alert";
import { Badge } from "../badge";
import { Button } from "../button";
import { Dialog } from "../dialog";
import { Field, Input } from "../input";

export type PasskeyKind = "synced" | "device" | "security-key";

export interface Passkey {
  id: string;
  name: string;
  /** ISO date. */
  createdAt: string;
  /** ISO date; null or unset reads "Never used". */
  lastUsedAt?: string | null;
  /** Synced through a password manager, bound to the one device that made it, or a hardware key. */
  kind?: PasskeyKind;
  /** Where it was made, e.g. "Laptop · Browser". */
  device?: string;
}

export type PasskeyResult = { ok: true } | { ok: false; error: string; kind?: "cancelled" | "unsupported" | "exists" | "unknown" };

export interface PasskeysProps {
  passkeys: Passkey[];
  /** Creates a passkey with this name. Resolve the result; the list comes back through `passkeys`. */
  onAdd: (name: string) => Promise<PasskeyResult>;
  onRename?: (id: string, name: string) => Promise<PasskeyResult>;
  onRemove?: (id: string) => Promise<PasskeyResult>;
  /** The name the add dialog suggests, e.g. from the user agent. Default "Passkey". */
  suggestedName?: string;
  /** Whether this browser can make passkeys. Default: detected after mount (PublicKeyCredential). */
  supported?: boolean;
  /** The account has no password or other sign-in: removing the last passkey gets a stronger warning. */
  passwordless?: boolean;
  /** How the user signs in once the last passkey is gone (not passwordless). Default "You'll sign in with your password and two-factor code instead." */
  lastPasskeyNote?: ReactNode;
  /** Most passkeys an account may hold. */
  max?: number;
  /** Show placeholder rows while the list loads. */
  loading?: boolean;
  /** "Now" for relative dates, as ISO. Default the clock after mount. */
  now?: string;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const DAY = 86_400_000;
const dateFmt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const rel = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "Today", "3 days ago", or a date past a month. */
export function usedAgo(iso: string, now: number | null): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  if (now === null) return dateFmt.format(t);
  const days = Math.floor((now - t) / DAY);
  if (days < 1) {
    const h = Math.floor((now - t) / 3_600_000);
    return h < 1 ? "just now" : rel.format(-h, "hour");
  }
  return days < 30 ? rel.format(-days, "day") : dateFmt.format(t);
}

const KIND: Record<PasskeyKind, string> = { synced: "Synced", device: "Device-bound", "security-key": "Security key" };

const svg = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const FingerprintIcon = () => (
  <svg {...svg}>
    <path d="M12 11v2.5c0 2.5-.6 4.6-1.8 6.5M8.6 7.6A5 5 0 0 1 17 11v1.5c0 1.7-.2 3.4-.7 5M7 11c0-.4 0-.8.1-1.2M7 14.5c0 1.6-.4 3-1.1 4.3M14.5 11.5v1.5a14 14 0 0 1-1.6 6.8M4.6 7.3A9 9 0 0 1 20.9 10M3.5 12.5c0-.6 0-1.2.2-1.8M20.8 14.5c-.1.9-.3 1.8-.5 2.7" />
  </svg>
);
const CloudIcon = () => (
  <svg {...svg}>
    <path d="M7 18.5h10a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6 1.2A3.5 3.5 0 0 0 7 18.5Z" />
  </svg>
);
const DeviceIcon = () => (
  <svg {...svg}>
    <rect x="3.5" y="5" width="17" height="11" rx="2" />
    <path d="M2 19.5h20" />
  </svg>
);
const KeyIcon = () => (
  <svg {...svg}>
    <rect x="9" y="2.5" width="6" height="10" rx="1.5" />
    <path d="M7.5 12.5h9v6a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3v-6ZM11 6h2" />
  </svg>
);
const PlusIcon = () => (
  <svg {...svg}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const KIND_ICON: Record<PasskeyKind, () => ReactNode> = { synced: CloudIcon, device: DeviceIcon, "security-key": KeyIcon };

/** The clock to the minute, read after hydration (null on the server and the first client paint). */
const subscribeMinute = (cb: () => void) => {
  const t = setInterval(cb, 15_000);
  return () => clearInterval(t);
};
function useNow(nowProp?: string): number | null {
  const clock = useSyncExternalStore(subscribeMinute, () => Math.floor(Date.now() / 60_000) * 60_000, () => null);
  return nowProp ? Date.parse(nowProp) : clock;
}

const noSubscribe = () => () => {};

async function settle(p: Promise<PasskeyResult>): Promise<PasskeyResult> {
  try {
    return await p;
  } catch (e) {
    // WebAuthn rejects with NotAllowedError when the user closes the prompt or it times out.
    if (e instanceof Error && e.name === "NotAllowedError") return { ok: false, kind: "cancelled", error: "The passkey prompt was closed before it finished." };
    if (e instanceof Error && e.name === "InvalidStateError") return { ok: false, kind: "exists", error: "This device already has a passkey for your account." };
    return { ok: false, kind: "unknown", error: e instanceof Error && e.message ? e.message : "Could not reach the server. Try again." };
  }
}

const cleanName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 48);

export function Passkeys({
  passkeys,
  onAdd,
  onRename,
  onRemove,
  suggestedName = "Passkey",
  supported: supportedProp,
  passwordless = false,
  lastPasskeyNote = "You'll sign in with your password and two-factor code instead.",
  max,
  loading = false,
  now: nowProp,
  title = "Passkeys",
  description = "Sign in with your fingerprint, face or screen lock instead of a password. A passkey can't be phished or reused on another site.",
  className,
}: PasskeysProps) {
  const ids = { heading: useId() };
  const now = useNow(nowProp);
  // Assume support on the server and the first paint; the browser answers after hydration.
  const detected = useSyncExternalStore(noSubscribe, () => typeof window.PublicKeyCredential === "function", () => true);
  const supported = supportedProp ?? detected;
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Passkey | null>(null);
  const [announce, setAnnounce] = useState("");
  const full = max !== undefined && passkeys.length >= max;
  const addButton = useRef<HTMLButtonElement>(null);

  const addDisabled = !supported || full || loading;

  return (
    <section aria-labelledby={ids.heading} aria-busy={loading || undefined} className={cn("rounded-xl border bg-card text-card-foreground", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0 flex-1 basis-60">
          <h2 id={ids.heading} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {passkeys.length > 0 && (
          <Button ref={addButton} size="sm" variant="secondary" icon={<PlusIcon />} onClick={() => setAdding(true)} disabled={addDisabled}>
            Add passkey
          </Button>
        )}
      </div>

      <div className="px-4 py-4 sm:px-5">
        {!supported && (
          <Alert tone="warning" title="This browser can't make passkeys" className="mb-3">
            Use a recent browser on a device with a screen lock, or a security key. Passkeys you already have still work on the devices that hold them.
          </Alert>
        )}
        {loading ? (
          <ul aria-label="Loading passkeys" className="divide-y">
            {[0, 1].map((i) => (
              <li key={i} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className="size-10 shrink-0 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
                <span className="grid flex-1 gap-2">
                  <span className="h-3 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  <span className="h-2.5 w-48 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
                </span>
              </li>
            ))}
          </ul>
        ) : passkeys.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center">
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-muted text-foreground [&_svg]:size-5">
              <FingerprintIcon />
            </span>
            <div className="grid max-w-sm gap-1">
              <p className="text-[14px] font-semibold">No passkeys yet</p>
              <p className="text-[13px] leading-relaxed text-muted-foreground">Add one on this device. You can add more later for your phone or a security key.</p>
            </div>
            <Button ref={addButton} size="sm" icon={<PlusIcon />} onClick={() => setAdding(true)} disabled={addDisabled}>
              Add passkey
            </Button>
          </div>
        ) : (
          <ul aria-label="Your passkeys" className="divide-y">
            {passkeys.map((p) => (
              <PasskeyRow key={p.id} passkey={p} now={now} onRename={onRename} onRemove={onRemove ? () => setRemoving(p) : undefined} />
            ))}
          </ul>
        )}
      </div>

      {(full || passkeys.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t bg-muted/40 px-4 py-3 text-[12.5px] text-muted-foreground sm:px-5">
          <span>{full ? `You have the most passkeys an account can hold (${max}). Remove one to add another.` : "Add a passkey on each device you sign in from, or one that syncs across them."}</span>
        </div>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>

      <AddPasskeyDialog
        open={adding}
        suggestedName={suggestedName}
        taken={passkeys.map((p) => p.name.toLowerCase())}
        onAdd={onAdd}
        onClose={(name) => {
          setAdding(false);
          if (name) setAnnounce(`Passkey “${name}” added.`);
          requestAnimationFrame(() => addButton.current?.focus());
        }}
      />
      {onRemove && (
        <RemovePasskeyDialog
          passkey={removing}
          last={passkeys.length === 1}
          passwordless={passwordless}
          lastNote={lastPasskeyNote}
          onRemove={onRemove}
          onClose={(name) => {
            setRemoving(null);
            if (name) setAnnounce(`Passkey “${name}” removed.`);
          }}
        />
      )}
    </section>
  );
}

function PasskeyRow({ passkey: p, now, onRename, onRemove }: { passkey: Passkey; now: number | null; onRename?: (id: string, name: string) => Promise<PasskeyResult>; onRemove?: () => void }) {
  const inputId = useId();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(p.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const renameButton = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const kind = p.kind ?? "synced";
  const Icon = KIND_ICON[kind];

  // Into the field when editing starts, back to Rename when it ends.
  const wasEditing = useRef(false);
  useEffect(() => {
    if (editing) input.current?.select();
    else if (wasEditing.current) renameButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const stop = () => {
    setEditing(false);
    setError(null);
    setName(p.name);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const next = cleanName(name);
    if (!next) return setError("Give the passkey a name.");
    if (next === p.name || !onRename) return stop();
    setBusy(true);
    const r = await settle(onRename(p.id, next));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setEditing(false);
    setError(null);
  };

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-foreground [&_svg]:size-[18px]">
        <Icon />
      </span>
      {editing ? (
        <form onSubmit={save} className="flex min-w-0 flex-1 basis-56 flex-wrap items-start gap-2" noValidate>
          <div className="grid min-w-0 flex-1 basis-40 gap-1">
            <Input
              ref={input}
              id={inputId}
              size="sm"
              aria-label={`New name for ${p.name}`}
              value={name}
              maxLength={48}
              onChange={(e) => (setName(e.target.value), setError(null))}
              onKeyDown={(e) => e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), stop())}
              invalid={Boolean(error)}
              aria-describedby={error ? `${inputId}-err` : undefined}
              disabled={busy}
            />
            {error && (
              <p id={`${inputId}-err`} role="alert" className="text-[12px] text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
          </div>
          <div className="flex gap-1">
            <Button type="submit" size="sm" loading={busy}>
              Save
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={stop} disabled={busy}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1 basis-48">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate text-[13.5px] font-medium" title={p.name}>
                {p.name}
              </span>
              <Badge size="sm" tone="neutral">
                {KIND[kind]}
              </Badge>
            </div>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
              {p.device && <>{p.device} · </>}
              Added {usedAgo(p.createdAt, now)} · {p.lastUsedAt ? <>Last used {usedAgo(p.lastUsedAt, now)}</> : "Never used"}
            </p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            {onRename && (
              <Button ref={renameButton} variant="ghost" size="xs" onClick={() => setEditing(true)} aria-label={`Rename ${p.name}`}>
                Rename
              </Button>
            )}
            {onRemove && (
              <Button variant="ghost" size="xs" onClick={onRemove} aria-label={`Remove ${p.name}`} className="not-disabled:hover:text-red-700 dark:not-disabled:hover:text-red-400">
                Remove
              </Button>
            )}
          </div>
        </>
      )}
    </li>
  );
}

function AddPasskeyDialog({ open, suggestedName, taken, onAdd, onClose }: { open: boolean; suggestedName: string; taken: string[]; onAdd: (name: string) => Promise<PasskeyResult>; onClose: (added?: string) => void }) {
  const id = useId();
  const [name, setName] = useState(suggestedName);
  const [phase, setPhase] = useState<"name" | "waiting">("name");
  const [error, setError] = useState<{ text: string; kind?: string } | null>(null);
  const alive = useRef(0);

  // A fresh dialog each time it opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(suggestedName);
      setPhase("name");
      setError(null);
    }
  }

  const close = (added?: string) => {
    alive.current++;
    onClose(added);
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const n = cleanName(name);
    if (!n) return setError({ text: "Give the passkey a name so you can tell it apart later." });
    if (taken.includes(n.toLowerCase())) return setError({ text: "You already have a passkey with this name." });
    const run = ++alive.current;
    setError(null);
    setPhase("waiting");
    const r = await settle(onAdd(n));
    if (run !== alive.current) return; // closed while the prompt was open
    if (r.ok) return close(n);
    setPhase("name");
    setError({ text: r.kind === "cancelled" ? "The device prompt was closed, so nothing was saved. Try again when you're ready." : r.error, kind: r.kind });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && close()}
      title={phase === "waiting" ? "Follow the prompt on your device" : "Add a passkey"}
      description={phase === "waiting" ? "Confirm with your fingerprint, face, screen lock or security key." : "Name it after the device or password manager that will keep it."}
      size="sm"
      sheet
      footer={
        <>
          <Button variant="ghost" onClick={() => close()}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`} loading={phase === "waiting"}>
            {phase === "waiting" ? "Waiting" : error?.kind === "cancelled" ? "Try again" : "Continue"}
          </Button>
        </>
      }
    >
      <form id={`${id}-form`} onSubmit={submit} noValidate className="grid gap-3 pb-2">
        <Field label="Passkey name" id={id} error={error?.text} hint={error ? undefined : "For example “Work laptop” or “Phone”."}>
          <Input id={id} data-autofocus value={name} maxLength={48} onChange={(e) => (setName(e.target.value), setError(null))} invalid={Boolean(error)} disabled={phase === "waiting"} autoComplete="off" />
        </Field>
        <p role="status" aria-live="polite" className="sr-only">
          {phase === "waiting" ? "Waiting for your device." : ""}
        </p>
      </form>
    </Dialog>
  );
}

function RemovePasskeyDialog({ passkey, last, passwordless, lastNote, onRemove, onClose }: { passkey: Passkey | null; last: boolean; passwordless: boolean; lastNote: ReactNode; onRemove: (id: string) => Promise<PasskeyResult>; onClose: (removed?: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(passkey);
  if (passkey && passkey !== shown) {
    setShown(passkey);
    setError(null);
  }
  const p = passkey ?? shown;

  const remove = async () => {
    if (!p) return;
    setBusy(true);
    const r = await settle(onRemove(p.id));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onClose(p.name);
  };

  return (
    <Dialog
      open={passkey !== null}
      onOpenChange={(o) => !o && !busy && onClose()}
      title={`Remove “${p?.name ?? ""}”?`}
      description="You won't be able to sign in with it any more. The copy on the device stays until you delete it there."
      size="sm"
      sheet
      footer={
        <>
          <Button variant="ghost" onClick={() => onClose()} disabled={busy}>
            Cancel
          </Button>
          <Button variant="destructive" loading={busy} onClick={() => void remove()} data-autofocus>
            Remove passkey
          </Button>
        </>
      }
    >
      <div className="grid gap-3 pb-2">
        {last && (
          <Alert tone={passwordless ? "danger" : "warning"} title={passwordless ? "This is your only way to sign in" : "This is your last passkey"}>
            {passwordless ? "Add another passkey or set a password first, or you'll need account recovery to get back in." : lastNote}
          </Alert>
        )}
        {error && (
          <p role="alert" className="text-[13px] text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
