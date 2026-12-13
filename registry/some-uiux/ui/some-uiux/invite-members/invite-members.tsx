"use client";
/**
 * Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/registry/bases/radix/blocks/preview/cards/invite-team.tsx @c666d3c,
 * with the pending-invitation list from better-auth-ui/better-auth-ui (MIT, © 2025 daveycodez)
 * packages/heroui/src/components/auth/organization @2f12d64.
 *
 * InviteMembers: invite people to a workspace on its own, as a card or in a dialog. Type or paste any number of
 * addresses (commas, spaces, new lines, "Name <a@b.co>" lists from a mail client); each becomes a row with its own role.
 * A shareable invite link with its expiry, copy and reset, and the pending invites with resend and revoke.
 * Callbacks only: the app sends the emails and stores the invites.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Avatar } from "../avatar";
import { Badge } from "../badge";
import { Button } from "../button";
import { Dialog } from "../dialog";
import { Input } from "../input";
import { Select } from "../select";

export type InviteResult = { ok: true; message?: string } | { ok: false; error: string };

export interface InviteRole {
  value: string;
  label: string;
  /** One line on what the role may do, shown under the rows. */
  description?: string;
}

export interface InviteDraft {
  email: string;
  role: string;
}

export interface PendingInvite {
  id: string;
  email: string;
  role: string;
  /** ISO date the last email went out. */
  sentAt: string;
  /** ISO date the invite stops working. Past it, the row reads Expired and offers Resend. */
  expiresAt?: string;
}

export interface InviteLink {
  url: string;
  /** ISO date. Without it the link never expires. */
  expiresAt?: string;
  /** The role people who join by the link get (a value from roles). Without it the copy says "join the workspace". */
  role?: string;
}

export interface InviteMembersProps {
  /** The roles an invite can carry, most powerful first. */
  roles: InviteRole[];
  /** The role a new row starts with. Default the last role (least powerful). */
  defaultRole?: string;
  /** Sends the invites. Resolve { ok: false, error } to keep the rows and show why. */
  onInvite: (invites: InviteDraft[]) => Promise<InviteResult>;
  /** Addresses already in the workspace, refused with a note. */
  members?: readonly string[];
  pending?: PendingInvite[];
  onResend?: (invite: PendingInvite) => Promise<InviteResult>;
  onRevoke?: (invite: PendingInvite) => Promise<InviteResult>;
  /** The shareable link. Null hides the section. */
  link?: InviteLink | null;
  /** Makes a new link; the old one stops working. */
  onResetLink?: () => Promise<InviteLink | InviteResult>;
  /** Seats left. Invites beyond it are refused before sending. */
  seatsLeft?: number;
  /** Most rows in one send. Default 50. */
  maxPerSend?: number;
  /** "Now" for relative dates, as ISO. Default the clock after mount (dates read as a plain date before that). */
  now?: string;
  /** The footer line before anything is added, e.g. your invite policy. Default "Invites expire after 7 days." */
  expiryNote?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

/** Splits pasted text into addresses. Accepts "Name <a@b.co>", commas, semicolons, spaces and new lines. */
export function parseInviteText(text: string): { valid: string[]; invalid: string[] } {
  const valid: string[] = [];
  const invalid: string[] = [];
  const angle = [...text.matchAll(/<([^<>\s]+)>/g)].map((m) => m[1]);
  const rest = text.replace(/[^,;\n]*<[^<>\s]+>/g, " ");
  for (const raw of [...angle, ...rest.split(/[\s,;]+/)]) {
    const e = raw.trim().replace(/^["'(]+|["').]+$/g, "").toLowerCase();
    if (!e) continue;
    const list = EMAIL.test(e) ? valid : invalid;
    if (!list.includes(e)) list.push(e);
  }
  return { valid, invalid };
}

const DAY = 86_400_000;
const dateFmt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const rel = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "2 days ago", "in 6 days", "in 3 hours". Without now, a plain date. */
export function relativeDate(iso: string, now: number | null): string {
  const t = Date.parse(iso);
  if (now === null || Number.isNaN(t)) return Number.isNaN(t) ? iso : dateFmt.format(t);
  const diff = t - now;
  const abs = Math.abs(diff);
  if (abs < 3_600_000) return rel.format(Math.round(diff / 60_000), "minute");
  if (abs < DAY) return rel.format(Math.round(diff / 3_600_000), "hour");
  if (abs < 30 * DAY) return rel.format(Math.round(diff / DAY), "day");
  return dateFmt.format(t);
}

/** The clock to the minute, read after hydration (null on the server and the first client paint). */
const subscribeMinute = (cb: () => void) => {
  const t = setInterval(cb, 15_000);
  return () => clearInterval(t);
};
function useNow(nowProp?: string): number | null {
  const clock = useSyncExternalStore(subscribeMinute, () => Math.floor(Date.now() / 60_000) * 60_000, () => null);
  return nowProp ? Date.parse(nowProp) : clock;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const CopyIcon = () => (
  <svg {...svg}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
    <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
  </svg>
);
const CheckIcon = () => (
  <svg {...svg}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const XIcon = () => (
  <svg {...svg}>
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
const LinkIcon = () => (
  <svg {...svg}>
    <path d="M6.8 9.2a2.8 2.8 0 0 0 4 0l2-2a2.8 2.8 0 0 0-4-4l-.6.6M9.2 6.8a2.8 2.8 0 0 0-4 0l-2 2a2.8 2.8 0 0 0 4 4l.6-.6" />
  </svg>
);

async function settleInvite<T>(p: Promise<T>): Promise<T | InviteResult> {
  try {
    return await p;
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.message ? e.message : "Could not reach the server. Try again." };
  }
}

function initials(email: string) {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase() || "?";
}

export function InviteMembers({
  roles,
  defaultRole,
  onInvite,
  members = [],
  pending = [],
  onResend,
  onRevoke,
  link,
  onResetLink,
  seatsLeft,
  maxPerSend = 50,
  now: nowProp,
  expiryNote = "Invites expire after 7 days.",
  title = "Invite people",
  description = "Add teammates by email. Paste a whole list at once; each address gets its own role.",
  className,
}: InviteMembersProps) {
  const ids = { entry: useId(), hint: useId(), heading: useId(), status: useId() };
  const now = useNow(nowProp);
  const fallbackRole = defaultRole ?? roles[roles.length - 1]?.value ?? "";
  const [rows, setRows] = useState<InviteDraft[]>([]);
  const [text, setText] = useState("");
  const [entryError, setEntryError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<InviteResult | null>(null);
  const entry = useRef<HTMLInputElement>(null);
  const roleLabel = (v: string) => roles.find((r) => r.value === v)?.label ?? v;
  const roleOptions = roles.map((r) => ({ value: r.value, label: r.label }));

  const taken = new Set([...members, ...pending.map((p) => p.email)].map((e) => e.toLowerCase()));

  /** Adds the addresses in `raw`; leaves what could not be added in the field with a reason. */
  const commit = (raw: string) => {
    const { valid, invalid } = parseInviteText(raw);
    if (valid.length === 0 && invalid.length === 0) return;
    const inRows = new Set(rows.map((r) => r.email));
    const skipped: string[] = [];
    const fresh: string[] = [];
    for (const e of valid) {
      if (inRows.has(e)) continue;
      if (taken.has(e)) skipped.push(e);
      else fresh.push(e);
    }
    const room = Math.max(0, maxPerSend - rows.length);
    const added = fresh.slice(0, room);
    const overflow = fresh.length - added.length;
    if (added.length) setRows((r) => [...r, ...added.map((email) => ({ email, role: fallbackRole }))]);
    setStatus(null);
    const notes: string[] = [];
    if (invalid.length) notes.push(`Not an email address: ${invalid.join(", ")}.`);
    if (skipped.length) notes.push(`Already a member or invited: ${skipped.join(", ")}.`);
    if (overflow > 0) notes.push(`Up to ${maxPerSend} invites at a time; ${overflow} not added.`);
    setEntryError(notes.length ? notes.join(" ") : null);
    setText(invalid.join(", "));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "," || e.key === ";" || (e.key === " " && text.includes("@") && !text.includes("<"))) {
      if (!text.trim()) {
        if (e.key === "Enter" && rows.length) {
          e.preventDefault();
          void send();
        }
        return;
      }
      e.preventDefault();
      commit(text);
    } else if (e.key === "Backspace" && text === "" && rows.length) {
      e.preventDefault();
      const last = rows[rows.length - 1];
      setRows((r) => r.slice(0, -1));
      setText(last.email);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (!/[\s,;<]/.test(pasted.trim())) return;
    e.preventDefault();
    commit(text + " " + pasted);
  };

  const remove = (email: string) => {
    setRows((r) => r.filter((x) => x.email !== email));
    setStatus(null);
    entry.current?.focus();
  };

  const send = async () => {
    let list = rows;
    if (text.trim()) {
      const { valid, invalid } = parseInviteText(text);
      // Anything the field can't take (invalid, already a member or invited) goes through commit, which says why.
      if (invalid.length || valid.some((e) => taken.has(e))) return commit(text);
      list = [...rows, ...valid.filter((e) => !taken.has(e) && !rows.some((r) => r.email === e)).map((email) => ({ email, role: fallbackRole }))];
      setRows(list);
      setText("");
    }
    if (list.length === 0) {
      setEntryError("Add at least one email address.");
      entry.current?.focus();
      return;
    }
    if (seatsLeft !== undefined && list.length > seatsLeft) {
      setStatus({ ok: false, error: seatsLeft === 0 ? "No seats left. Add seats to invite more people." : `Only ${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left; remove ${list.length - seatsLeft} ${list.length - seatsLeft === 1 ? "row" : "rows"}.` });
      return;
    }
    setBusy(true);
    setStatus(null);
    const r = await settleInvite(onInvite(list));
    setBusy(false);
    if (!r.ok) return setStatus(r);
    setStatus({ ok: true, message: r.message ?? `Sent ${list.length} invite${list.length === 1 ? "" : "s"}.` });
    setRows([]);
    setEntryError(null);
    entry.current?.focus();
  };

  const counts = roles.map((r) => ({ ...r, n: rows.filter((x) => x.role === r.value).length })).filter((r) => r.n > 0);

  return (
    <section aria-labelledby={title ? ids.heading : undefined} className={cn("rounded-xl border bg-card text-card-foreground", className)}>
      {title && (
        <div className="px-4 pt-4 sm:px-5 sm:pt-5">
          <h2 id={ids.heading} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
      )}

      <div className="grid gap-3 px-4 py-4 sm:px-5">
        <div className="grid gap-1.5">
          <label htmlFor={ids.entry} className="text-[13px] font-medium">
            Email addresses
          </label>
          <div className="flex gap-2">
            <Input
              ref={entry}
              id={ids.entry}
              type="text"
              inputMode="email"
              autoComplete="off"
              spellCheck={false}
              placeholder="name@company.com, or paste a list"
              value={text}
              onChange={(e) => (setText(e.target.value), entryError && setEntryError(null))}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              onBlur={() => text.trim() && /[,;\s]/.test(text.trim()) && commit(text)}
              invalid={Boolean(entryError)}
              aria-describedby={ids.hint}
              disabled={busy}
              className="min-w-0 flex-1"
            />
            <Button variant="secondary" onClick={() => commit(text)} disabled={busy || !text.trim()}>
              Add
            </Button>
          </div>
          <p id={ids.hint} className={cn("text-[12.5px] leading-relaxed", entryError ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
            {entryError ?? "Press Enter or a comma after each address."}
          </p>
        </div>

        {rows.length > 0 && (
          <div className="grid gap-2">
            <div className="flex items-baseline justify-between gap-3 text-[12.5px] text-muted-foreground">
              <span>
                {rows.length} to invite{seatsLeft !== undefined && ` · ${Math.max(0, seatsLeft - rows.length)} seat${seatsLeft - rows.length === 1 ? "" : "s"} left after`}
              </span>
              <button type="button" onClick={() => (setRows([]), entry.current?.focus())} className="rounded-[4px] underline-offset-[3px] hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid">
                Clear all
              </button>
            </div>
            <ul aria-label="People to invite" className="grid max-h-[264px] gap-1.5 overflow-y-auto overscroll-contain rounded-lg border bg-background p-1.5">
              {rows.map((r) => (
                <li key={r.email} className="flex min-w-0 items-center gap-2 rounded-md py-0.5 pl-1.5">
                  <Avatar label={r.email} initials={initials(r.email)} size="sm" shape="circle" decorative />
                  <span className="min-w-0 flex-1 truncate text-[13px]" title={r.email}>
                    {r.email}
                  </span>
                  <Select
                    size="sm"
                    aria-label={`Role for ${r.email}`}
                    value={r.role}
                    onChange={(e) => setRows((list) => list.map((x) => (x.email === r.email ? { ...x, role: e.target.value } : x)))}
                    options={roleOptions}
                    disabled={busy}
                    className="w-[7.5rem] shrink-0"
                  />
                  <Button variant="ghost" size="sm" aria-label={`Remove ${r.email}`} onClick={() => remove(r.email)} disabled={busy} icon={<XIcon />} />
                </li>
              ))}
            </ul>
            {counts.length > 0 && (
              <ul className="grid gap-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
                {counts.map((r) => (
                  <li key={r.value}>
                    <span className="font-medium text-foreground">{r.label}</span> ({r.n}){r.description ? `: ${r.description}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
          <span id={ids.status} role="status" aria-live="polite" className={cn("min-w-0 flex-1 basis-40", status && !status.ok && "text-red-600 dark:text-red-400")}>
            {status ? (status.ok ? status.message : status.error) : rows.length ? `${rows.length} invite${rows.length === 1 ? "" : "s"} ready.` : expiryNote}
          </span>
          <Button size="sm" loading={busy} onClick={() => void send()} disabled={rows.length === 0 && !text.trim()}>
            {busy ? "Sending" : rows.length > 1 ? `Send ${rows.length} invites` : "Send invite"}
          </Button>
        </div>
      </div>

      {link !== undefined && link !== null && <LinkRow link={link} roleLabel={link.role ? roleLabel(link.role) : undefined} now={now} onReset={onResetLink} />}

      {pending.length > 0 && (
        <div className="border-t px-4 py-4 sm:px-5">
          <h3 className="text-[13px] font-medium">
            Pending <span className="font-normal text-muted-foreground tabular-nums">({pending.length})</span>
          </h3>
          <ul aria-label="Pending invites" className="mt-2 divide-y">
            {pending.map((p) => (
              <PendingRow key={p.id} invite={p} now={now} roleLabel={roleLabel(p.role)} onResend={onResend} onRevoke={onRevoke} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function LinkRow({ link, roleLabel, now, onReset }: { link: InviteLink; roleLabel?: string; now: number | null; onReset?: () => Promise<InviteLink | InviteResult> }) {
  const id = useId();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const expired = link.expiresAt !== undefined && now !== null && Date.parse(link.expiresAt) <= now;
  const joins = roleLabel ? `Anyone with the link can join with the ${roleLabel} role.` : "Anyone with the link can join the workspace.";

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  // A new link (after reset) drops the old copy state.
  const [shownUrl, setShownUrl] = useState(link.url);
  if (shownUrl !== link.url) {
    setShownUrl(link.url);
    setCopied(false);
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      setNote({ text: "Link copied." });
    } catch {
      input.current?.select();
      setNote({ text: "Could not copy. The link is selected: press Ctrl+C or ⌘C.", error: true });
    }
  };

  const reset = async () => {
    if (!onReset) return;
    if (!confirming) return setConfirming(true);
    setBusy(true);
    const r = await settleInvite(onReset());
    setBusy(false);
    setConfirming(false);
    if ("ok" in r && !r.ok) return setNote({ text: r.error, error: true });
    setNote({ text: "New link made. The old one no longer works." });
  };

  return (
    <div className="grid gap-1.5 border-t px-4 py-4 sm:px-5">
      <label htmlFor={id} className="flex items-center gap-1.5 text-[13px] font-medium">
        <span className="text-muted-foreground [&_svg]:size-3.5">
          <LinkIcon />
        </span>
        Or share an invite link
      </label>
      <div className="flex gap-2">
        <Input ref={input} id={id} readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} invalid={expired} className="min-w-0 flex-1 font-mono text-[12.5px]" />
        <Button variant="secondary" onClick={() => void copy()} icon={copied ? <CheckIcon /> : <CopyIcon />} disabled={expired}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
        <span role="status" aria-live="polite" className={cn(note?.error && "text-red-600 dark:text-red-400", expired && !note && "text-amber-700 dark:text-amber-300")}>
          {note?.text ?? (expired ? "This link has expired. Reset it to share a new one." : `${joins}${link.expiresAt ? ` Expires ${relativeDate(link.expiresAt, now)}.` : ""}`)}
        </span>
        {onReset && (
          <span className="ml-auto flex items-center gap-1">
            {confirming && (
              <Button variant="ghost" size="xs" onClick={() => setConfirming(false)} disabled={busy}>
                Cancel
              </Button>
            )}
            <Button variant={confirming ? "destructive" : "ghost"} size="xs" loading={busy} onClick={() => void reset()} onBlur={(e) => !e.currentTarget.parentElement?.contains(e.relatedTarget as Node) && !busy && setConfirming(false)}>
              {confirming ? "Reset: old link stops working" : "Reset link"}
            </Button>
          </span>
        )}
      </div>
    </div>
  );
}

function PendingRow({ invite, now, roleLabel, onResend, onRevoke }: { invite: PendingInvite; now: number | null; roleLabel: string; onResend?: (i: PendingInvite) => Promise<InviteResult>; onRevoke?: (i: PendingInvite) => Promise<InviteResult> }) {
  const [busy, setBusy] = useState<"resend" | "revoke" | null>(null);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const expired = invite.expiresAt !== undefined && now !== null && Date.parse(invite.expiresAt) <= now;

  const run = async (kind: "resend" | "revoke", fn: (i: PendingInvite) => Promise<InviteResult>) => {
    setBusy(kind);
    setNote(null);
    const r = await settleInvite(fn(invite));
    setBusy(null);
    setNote(r.ok ? { text: r.message ?? (kind === "resend" ? "Sent again." : "Revoked.") } : { text: r.error, error: true });
  };

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 first:pt-1 last:pb-0">
      <Avatar label={invite.email} initials={initials(invite.email)} size="md" shape="circle" decorative />
      <div className="min-w-0 flex-1 basis-40">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[13.5px] font-medium" title={invite.email}>
            {invite.email}
          </span>
          <Badge size="sm" tone="neutral">
            {roleLabel}
          </Badge>
        </div>
        <p role={note ? "status" : undefined} className={cn("mt-0.5 text-[12.5px] text-muted-foreground", note?.error && "text-red-600 dark:text-red-400")}>
          {note?.text ?? (
            <>
              Sent {relativeDate(invite.sentAt, now)}
              {invite.expiresAt && (expired ? <span className="text-amber-700 dark:text-amber-300"> · Expired</span> : ` · expires ${relativeDate(invite.expiresAt, now)}`)}
            </>
          )}
        </p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        {onResend && (
          <Button variant="ghost" size="xs" loading={busy === "resend"} disabled={busy !== null} onClick={() => void run("resend", onResend)} aria-label={`Resend invite to ${invite.email}`}>
            Resend
          </Button>
        )}
        {onRevoke && (
          <Button variant="ghost" size="xs" loading={busy === "revoke"} disabled={busy !== null} onClick={() => void run("revoke", onRevoke)} aria-label={`Revoke invite to ${invite.email}`} className="not-disabled:hover:text-red-700 dark:not-disabled:hover:text-red-400">
            Revoke
          </Button>
        )}
      </div>
    </li>
  );
}

export interface InviteMembersDialogProps extends InviteMembersProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The same card in a dialog (a bottom sheet on phones), for an Invite button in a members table. */
export function InviteMembersDialog({ open, onOpenChange, title = "Invite people", description, className, ...rest }: InviteMembersDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} description={description ?? "Paste a list or add addresses one by one; each gets its own role."} size="md" sheet bodyClassName="p-0">
      <InviteMembers {...rest} title={null} description={null} className={cn("rounded-none border-0 bg-transparent", className)} />
    </Dialog>
  );
}
