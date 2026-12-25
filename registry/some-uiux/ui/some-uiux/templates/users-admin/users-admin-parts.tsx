"use client";
/** @registry part-of="template-users-admin" */
/**
 * The pieces of UsersAdminTemplate: status badge, relative times, CSV download, the invite dialog, the save-view
 * dialog and the member sheet.
 *
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) features/users/{user-parts,
 * invite-dialog,user-detail}.tsx @89c1565 and satnaing/shadcn-admin (MIT, © 2024 Sat Naing) src/features/users @de00d9a.
 */
import { useId, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import type { AuditEvent } from "@/components/ui/some-uiux/audit-log/audit-log";
import type { Role } from "@/components/ui/some-uiux/roles-permissions/roles-permissions";
import { cn } from "@/lib/some-uiux/utils";
import { NOW, TEAMS, type Member, type MemberStatus } from "./users-admin-data";

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  members: "M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.5 13.5c.4-2.3 2.2-3.8 4.5-3.8s4.1 1.5 4.5 3.8M11 2.7a2.5 2.5 0 0 1 0 4.6M12.5 9.9c1.1.6 1.8 1.9 2 3.6",
  roles: "M8 1.8 13 3.7v4c0 3-2.1 5.4-5 6.5-2.9-1.1-5-3.5-5-6.5v-4zM5.8 8l1.5 1.5L10.4 6.4",
  audit: "M4 2.5h6l2.5 2.5v8.5h-8.5zM9.5 2.5V5.5h3M6 8.5h4.5M6 11h3",
  plus: "M8 3v10M3 8h10",
  download: "M8 2.5V10M5 7l3 3 3-3M3 12.5h10",
  search: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5l3 3",
  more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
  lock: "M4.5 7.5V5.5a3.5 3.5 0 0 1 7 0v2M3.5 7.5h9v6h-9z",
  bookmark: "M4.5 2.5h7v11L8 11l-3.5 2.5z",
  close: "M4.5 4.5l7 7M11.5 4.5l-7 7",
  mail: "M2.5 4h11v8h-11zM2.5 4.5 8 9l5.5-4.5",
};

const STATUS: Record<MemberStatus, { label: string; tone: "success" | "info" | "neutral" }> = {
  active: { label: "Active", tone: "success" },
  invited: { label: "Invited", tone: "info" },
  suspended: { label: "Suspended", tone: "neutral" },
};
export const STATUS_LABEL: Record<MemberStatus, string> = { active: "Active", invited: "Invited", suspended: "Suspended" };

export function StatusBadge({ status }: { status: MemberStatus }) {
  return (
    <Badge size="sm" tone={STATUS[status].tone} dot>
      {STATUS[status].label}
    </Badge>
  );
}

/** "4 min ago", "3 h ago", "Yesterday", "6 days ago", "Nov 2": against the demo clock, so it never drifts. */
export function relTime(ms: number | null, now = NOW): string {
  if (ms === null) return "Never";
  const min = Math.max(0, Math.round((now - ms) / 60_000));
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 14) return `${d} days ago`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC", ...(d > 300 ? { year: "numeric" } : {}) }).format(ms);
}

export const longDate = (ms: number) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(ms);

/** Saves text as a file through a temporary link. */
export function downloadText(name: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

const csvCell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function membersCsv(members: Member[], roles: Role[]): string {
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id;
  const head = ["Name", "Email", "Role", "Status", "Team", "Two-step sign-in", "Joined", "Last active"];
  const rows = members.map((x) => [x.name, x.email, roleName(x.role), STATUS_LABEL[x.status], x.team, x.twoStep ? "On" : "Off", new Date(x.joinedAt).toISOString().slice(0, 10), x.lastActiveAt ? new Date(x.lastActiveAt).toISOString() : ""]);
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

/** Addresses from free text (commas, semicolons, spaces or new lines), lower-cased, without repeats. */
export function parseEmails(raw: string): { valid: string[]; invalid: string[] } {
  const parts = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const unique = [...new Set(parts)];
  return { valid: unique.filter((e) => EMAIL.test(e)), invalid: unique.filter((e) => !EMAIL.test(e)) };
}

export interface InviteDraft {
  emails: string[];
  role: string;
  team: string;
  message: string;
}

export function InviteDialog({ open, onOpenChange, roles, members, seatsLeft, onInvite }: { open: boolean; onOpenChange: (open: boolean) => void; roles: Role[]; members: Member[]; seatsLeft: number; onInvite: (draft: InviteDraft) => Promise<void> }) {
  const uid = useId();
  const assignable = roles.filter((r) => !r.locked);
  const [emails, setEmails] = useState("");
  const [role, setRole] = useState("editor");
  const [team, setTeam] = useState<string>(TEAMS[0]);
  const [message, setMessage] = useState("");
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);

  // A fresh form each time it opens.
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setEmails("");
      setRole(assignable.some((r) => r.id === "editor") ? "editor" : (assignable[0]?.id ?? ""));
      setTeam(TEAMS[0]);
      setMessage("");
      setTried(false);
      setSending(false);
    }
  }

  const parsed = parseEmails(emails);
  const taken = parsed.valid.filter((e) => members.some((x) => x.email.toLowerCase() === e));
  const error =
    parsed.valid.length + parsed.invalid.length === 0
      ? "Add at least one email address."
      : parsed.invalid.length
        ? `Check ${parsed.invalid.length === 1 ? "this address" : "these addresses"}: ${parsed.invalid.join(", ")}.`
        : taken.length
          ? `Already in the workspace: ${taken.join(", ")}.`
          : null;
  const count = parsed.valid.length;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !sending && onOpenChange(o)}
      sheet
      title="Invite people"
      description="They get an email with a link to join Halden. An invited person takes a seat when they sign in."
      footer={
        <>
          <Button size="sm" variant="ghost" disabled={sending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={`${uid}-form`} loading={sending}>
            {count > 1 ? `Send ${count} invitations` : "Send invitation"}
          </Button>
        </>
      }
    >
      <form
        id={`${uid}-form`}
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setTried(true);
          if (error || sending) return;
          setSending(true);
          await onInvite({ emails: parsed.valid, role, team, message: message.trim() });
          setSending(false);
        }}
        className="flex flex-col gap-4 pb-2"
      >
        <Field id={`${uid}-emails`} label="Email addresses" required error={tried ? error : undefined} hint={!tried || !error ? "Separate addresses with commas or new lines." : undefined}>
          <Textarea id={`${uid}-emails`} data-autofocus rows={3} value={emails} placeholder="ada@halden.example, grace@halden.example" invalid={tried && Boolean(error)} onChange={(e) => setEmails(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${uid}-role`} label="Role">
            <Select id={`${uid}-role`} value={role} onChange={(e) => setRole(e.target.value)} options={assignable.map((r) => ({ value: r.id, label: r.name }))} />
          </Field>
          <Field id={`${uid}-team`} label="Team">
            <Select id={`${uid}-team`} value={team} onChange={(e) => setTeam(e.target.value)} options={[...TEAMS]} />
          </Field>
        </div>
        <Field id={`${uid}-msg`} label="Message" optional>
          <Textarea id={`${uid}-msg`} rows={2} value={message} maxLength={280} placeholder="Welcome aboard. Start with the onboarding project." onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <p className={cn("text-[12.5px]", count > seatsLeft ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
          {count > seatsLeft
            ? `${seatsLeft} ${seatsLeft === 1 ? "seat is" : "seats are"} free. The rest wait as invited until a seat opens.`
            : `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} free on your plan.`}
        </p>
      </form>
    </Dialog>
  );
}

export function SaveViewDialog({ open, onOpenChange, taken, onSave }: { open: boolean; onOpenChange: (open: boolean) => void; taken: string[]; onSave: (name: string) => void }) {
  const uid = useId();
  const [name, setName] = useState("");
  const [tried, setTried] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName("");
      setTried(false);
    }
  }
  const trimmed = name.trim();
  const error = !trimmed ? "Name the view." : trimmed.length > 24 ? "Keep it to 24 characters." : taken.some((t) => t.toLowerCase() === trimmed.toLowerCase()) ? "A view with that name exists." : null;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Save this view"
      description="Keeps the search and filters as a tab above the table."
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={`${uid}-form`}>
            Save view
          </Button>
        </>
      }
    >
      <form
        id={`${uid}-form`}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!error) onSave(trimmed);
        }}
        className="pb-2"
      >
        <Field id={`${uid}-name`} label="Name" required error={tried ? error : undefined}>
          <Input id={`${uid}-name`} data-autofocus value={name} maxLength={32} placeholder="Engineering admins" invalid={tried && Boolean(error)} onChange={(e) => setName(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

export interface MemberSheetProps {
  member: Member | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: Role[];
  events: AuditEvent[];
  canEdit: (m: Member) => string | null;
  onRole: (m: Member, role: string) => void;
  onTeam: (m: Member, team: string) => void;
  onStatus: (m: Member, status: MemberStatus) => void;
  onRemove: (m: Member) => void;
  onResend: (m: Member) => void;
  onRemind: (m: Member) => void;
}

export function MemberSheet({ member, open, onOpenChange, roles, events, canEdit, onRole, onTeam, onStatus, onRemove, onResend, onRemind }: MemberSheetProps) {
  const uid = useId();
  if (!member) return <Sheet open={false} onOpenChange={onOpenChange} title="Member" />;
  const locked = canEdit(member);
  const role = roles.find((r) => r.id === member.role);
  const history = events.filter((e) => e.target.name === member.name || e.target.name === member.email || e.actor.id === member.id).slice(0, 5);
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      size="md"
      title={member.name}
      description={member.email}
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          {member.status === "invited" && (
            <Button size="sm" variant="secondary" icon={glyph(ICON.mail)} onClick={() => onResend(member)}>
              Resend invitation
            </Button>
          )}
          {member.status !== "invited" && (
            <Button size="sm" variant="secondary" disabled={Boolean(locked)} onClick={() => onStatus(member, member.status === "suspended" ? "active" : "suspended")}>
              {member.status === "suspended" ? "Reactivate" : "Suspend"}
            </Button>
          )}
          <Button size="sm" variant="destructive" className="ml-auto" disabled={Boolean(locked)} onClick={() => onRemove(member)}>
            {member.status === "invited" ? "Revoke invitation" : "Remove"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5 text-[13.5px]">
        <div className="flex items-center gap-3">
          <Avatar label={member.name} size="lg" shape="circle" decorative />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate font-medium">{member.title ?? (member.status === "invited" ? "Invitation sent" : "Member")}</span>
            <span className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={member.status} />
              <Badge size="sm" variant="outline">
                {member.team}
              </Badge>
            </span>
          </div>
        </div>
        {locked && (
          <p className="flex items-start gap-2 rounded-[10px] bg-muted/60 px-3 py-2 text-[12.5px] text-muted-foreground">
            <span className="mt-0.5 flex-none">{glyph(ICON.lock, "size-3.5")}</span>
            {locked}
          </p>
        )}
        <dl className="divide-y border-y">
          <Fact label="Role">
            {locked ? (
              <span className="flex items-center gap-1.5">{role?.name ?? member.role}</span>
            ) : (
              <Select id={`${uid}-role`} aria-label={`Role of ${member.name}`} size="sm" value={member.role} onChange={(e) => onRole(member, e.target.value)} options={roles.filter((r) => !r.locked).map((r) => ({ value: r.id, label: r.name }))} className="w-44" />
            )}
          </Fact>
          <Fact label="Team">
            <Select aria-label={`Team of ${member.name}`} size="sm" value={member.team} onChange={(e) => onTeam(member, e.target.value)} options={[...TEAMS]} className="w-44" />
          </Fact>
          <Fact label="Two-step sign-in">
            <span className="flex flex-wrap items-center gap-2">
              <Badge size="sm" tone={member.twoStep ? "success" : "warning"}>
                {member.twoStep ? "On" : "Off"}
              </Badge>
              {!member.twoStep && member.status === "active" && (
                <Button size="xs" variant="ghost" onClick={() => onRemind(member)}>
                  Ask to turn on
                </Button>
              )}
            </span>
          </Fact>
          <Fact label={member.status === "invited" ? "Invited" : "Joined"}>{longDate(member.joinedAt)}</Fact>
          <Fact label="Last active">{member.status === "invited" ? "Has not signed in yet" : relTime(member.lastActiveAt)}</Fact>
        </dl>
        <section aria-labelledby={`${uid}-hist`} className="flex flex-col gap-2">
          <h3 id={`${uid}-hist`} className="text-[13px] font-medium">
            Recent activity
          </h3>
          {history.length === 0 ? (
            <p className="text-[12.5px] text-muted-foreground">Nothing recorded for {member.name.split(" ")[0]} yet.</p>
          ) : (
            <ol className="flex flex-col gap-2.5">
              {history.map((e) => (
                <li key={e.id} className="flex items-start gap-2.5 text-[12.5px]">
                  <span aria-hidden="true" className="mt-1.5 size-1.5 flex-none rounded-full bg-[color-mix(in_srgb,var(--foreground)_30%,transparent)]" />
                  <span className="min-w-0 flex-1 leading-relaxed">
                    <span className="font-medium">{e.actor.name}</span> <span className="text-muted-foreground">{e.verb}</span> {e.target.name}
                    {e.changes?.[0] && (
                      <span className="text-muted-foreground">
                        {" "}
                        ({e.changes[0].before ? `${e.changes[0].before} → ` : ""}
                        {e.changes[0].after ?? "removed"})
                      </span>
                    )}
                  </span>
                  <span className="flex-none text-muted-foreground tabular-nums">{relTime(new Date(e.at).getTime())}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </Sheet>
  );
}
