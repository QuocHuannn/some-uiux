"use client";
/**
 * UsersAdminTemplate: the people side of an admin console on the App Shell. Members is a table with saved views,
 * filter chips, inline role edit, bulk actions with Undo, an invite dialog, a member sheet and CSV export. Roles holds
 * the Roles & Permissions block and Audit log the Audit Log block; every change made on the page lands in the log.
 *
 * All data is in users-admin-data.ts (a fictional workspace). Replace it and the handlers here with your API.
 *
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) features/users @89c1565,
 * satnaing/shadcn-admin (MIT, © 2024 Sat Naing) src/features/users @de00d9a and nextjs/saas-starter (MIT, © 2025 Vercel)
 * app/(dashboard)/dashboard/page.tsx @6e33e58.
 */
import { useMemo, useRef, useState, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { AuditLog, type AuditEvent } from "@/components/ui/some-uiux/audit-log/audit-log";
import { Progress } from "@/components/ui/some-uiux/progress";
import { RolesPermissions, type Role } from "@/components/ui/some-uiux/roles-permissions/roles-permissions";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn } from "@/lib/some-uiux/utils";
import { EVENTS, ME, MEMBERS, NOW, RESOURCES, ROLES, SEAT_LIMIT, actorOf, type Member, type MemberStatus } from "./users-admin-data";
import { MembersView } from "./users-admin-members";
import { ICON, InviteDialog, MemberSheet, STATUS_LABEL, downloadText, glyph, membersCsv } from "./users-admin-parts";

type View = "members" | "roles" | "audit";

export interface UsersAdminTemplateProps {
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

export function UsersAdminTemplate(props: UsersAdminTemplateProps) {
  return (
    <ToastProvider>
      <UsersAdmin {...props} />
    </ToastProvider>
  );
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function UsersAdmin({ layout = "page", embedded, labelPrefix, className }: UsersAdminTemplateProps) {
  const toast = useToast();
  const [view, setView] = useState<View>("members");
  const [members, setMembers] = useState<Member[]>(MEMBERS);
  const [roles, setRoles] = useState<Role[]>(ROLES);
  const [events, setEvents] = useState<AuditEvent[]>(EVENTS);
  const [inviting, setInviting] = useState(false);
  // The sheet keeps the member it opened with, so it can finish closing after that member is removed.
  const [sheet, setSheet] = useState<{ open: boolean; member: Member | null }>({ open: false, member: null });
  // Ids and times for events made on the page; a ref, so two changes in one handler never share an id.
  const seq = useRef(0);

  const me = actorOf(ME);
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id;
  const seats = members.filter((x) => x.status === "active").length;
  const sheetMember = sheet.member ? (members.find((x) => x.id === sheet.member!.id) ?? sheet.member) : null;

  const lockReason = (x: Member) => (x.role === "owner" ? "The owner keeps their role. Transfer ownership first." : x.id === ME.id ? "This is you. Ask another admin to change your access." : null);

  /** Adds audit events for what just happened, newest first, at the demo clock plus a few seconds each. */
  const log = (items: Omit<AuditEvent, "id" | "at" | "actor">[]) => {
    const base = seq.current;
    seq.current += items.length;
    setEvents((all) => [...items.map((it, i) => ({ ...it, id: `live-${base + i}`, at: NOW + (base + i + 1) * 1000, actor: me, ip: "203.0.113.24", location: "Lisbon, PT", userAgent: "Browser on macOS" })), ...all]);
  };

  // From the member sheet there is no Undo: the sheet is modal, so a toast button behind it cannot be pressed, and the
  // sheet's own control changes it back.
  const setRole = (ids: string[], role: string, undo = true) => {
    const targets = members.filter((x) => ids.includes(x.id) && !lockReason(x) && x.role !== role);
    const skipped = ids.length - targets.length - members.filter((x) => ids.includes(x.id) && x.role === role).length;
    if (targets.length === 0) {
      toast({ title: skipped ? "Those roles cannot change" : `Already ${roleName(role)}`, description: skipped ? "The owner and you keep your roles." : undefined, tone: "warning" });
      return;
    }
    const before = new Map(targets.map((x) => [x.id, x.role]));
    setMembers((all) => all.map((x) => (before.has(x.id) ? { ...x, role } : x)));
    log(targets.map((x) => ({ action: "member.role_changed", verb: "changed the role of", target: { type: "member", name: x.name }, category: "Members", changes: [{ field: "Role", before: roleName(x.role), after: roleName(role) }] })));
    toast({
      title: targets.length === 1 ? `${targets[0].name} is now ${roleName(role)}` : `${plural(targets.length, "member")} are now ${roleName(role)}`,
      description: skipped > 0 ? `${plural(skipped, "person")} kept their role.` : undefined,
      tone: "success",
      action: !undo ? undefined : {
        label: "Undo",
        onClick: () => {
          setMembers((all) => all.map((x) => (before.has(x.id) ? { ...x, role: before.get(x.id)! } : x)));
          log(targets.map((x) => ({ action: "member.role_changed", verb: "changed the role of", target: { type: "member", name: x.name }, category: "Members", changes: [{ field: "Role", before: roleName(role), after: roleName(x.role) }] })));
        },
      },
    });
  };

  const setStatus = (ids: string[], status: MemberStatus, undo = true) => {
    const targets = members.filter((x) => ids.includes(x.id) && x.status !== status && x.status !== "invited" && !(status === "suspended" && lockReason(x)));
    if (targets.length === 0) {
      toast({ title: status === "suspended" ? "Nobody to suspend" : "Nobody to reactivate", description: status === "suspended" ? "Invited people, the owner and you cannot be suspended." : undefined, tone: "warning" });
      return;
    }
    if (status === "active" && seats + targets.length > SEAT_LIMIT) {
      toast({ title: "Not enough seats", description: `${plural(SEAT_LIMIT - seats, "seat")} free. Add seats on the billing page first.`, tone: "danger" });
      return;
    }
    const before = new Map(targets.map((x) => [x.id, x.status]));
    setMembers((all) => all.map((x) => (before.has(x.id) ? { ...x, status } : x)));
    log(targets.map((x) => ({ action: status === "suspended" ? "member.suspended" : "member.reactivated", verb: status === "suspended" ? "suspended" : "reactivated", target: { type: "member", name: x.name }, category: "Members", changes: [{ field: "Status", before: STATUS_LABEL[x.status], after: STATUS_LABEL[status] }] })));
    toast({
      title: `${status === "suspended" ? "Suspended" : "Reactivated"} ${targets.length === 1 ? targets[0].name : plural(targets.length, "member")}`,
      description: status === "suspended" ? "They can no longer sign in." : "They can sign in again.",
      tone: "success",
      action: undo ? { label: "Undo", onClick: () => setMembers((all) => all.map((x) => (before.has(x.id) ? { ...x, status: before.get(x.id)! } : x))) } : undefined,
    });
  };

  const remove = (ids: string[]) => {
    const targets = members.filter((x) => ids.includes(x.id) && !lockReason(x));
    if (targets.length === 0) {
      toast({ title: "Cannot remove", description: "The owner and you stay in the workspace.", tone: "warning" });
      return;
    }
    // Where each one stood, so Undo puts them back in place without touching anyone added since.
    const at = new Map(targets.map((t) => [t.id, members.findIndex((x) => x.id === t.id)]));
    setMembers((all) => all.filter((x) => !targets.some((t) => t.id === x.id)));
    if (sheet.member && targets.some((t) => t.id === sheet.member!.id)) setSheet((s) => ({ ...s, open: false }));
    log(targets.map((x) => (x.status === "invited" ? { action: "member.invite_revoked", verb: "revoked the invitation for", target: { type: "member", name: x.email }, category: "Members" } : { action: "member.removed", verb: "removed", target: { type: "member", name: x.name }, category: "Members", changes: [{ field: "Role", before: roleName(x.role), after: null }] })));
    const kept = ids.length - targets.length;
    toast({
      title: targets.length === 1 ? (targets[0].status === "invited" ? `Revoked the invitation for ${targets[0].email}` : `Removed ${targets[0].name}`) : `Removed ${plural(targets.length, "member")}`,
      description: kept > 0 ? "The owner and you stay in the workspace." : undefined,
      tone: "success",
      duration: 6000,
      action: {
        label: "Undo",
        onClick: () => {
          // Put them back where they were.
          setMembers((all) => {
            const next = all.filter((x) => !at.has(x.id));
            for (const t of [...targets].sort((a, b) => at.get(a.id)! - at.get(b.id)!)) next.splice(Math.min(at.get(t.id)!, next.length), 0, t);
            return next;
          });
          log(targets.map((x) => ({ action: "member.restored", verb: "restored", target: { type: "member", name: x.status === "invited" ? x.email : x.name }, category: "Members" })));
        },
      },
    });
  };

  const invite = async ({ emails, role, team, message }: { emails: string[]; role: string; team: string; message: string }) => {
    await new Promise((r) => setTimeout(r, 650));
    const added: Member[] = emails.map((email) => {
      const local = email.split("@")[0].replace(/[._-]+/g, " ");
      const name = local.replace(/\b\w/g, (c) => c.toUpperCase());
      return { id: `inv-${email}`, name, email, role, status: "invited", team, twoStep: false, joinedAt: NOW, lastActiveAt: null };
    });
    setMembers((all) => [...all, ...added]);
    log(added.map((x) => ({ action: "member.invited", verb: "invited", target: { type: "member", name: x.email }, category: "Members", changes: [{ field: "Role", before: null, after: roleName(role) }, { field: "Team", before: null, after: team }, ...(message ? [{ field: "Note", before: null, after: message }] : [])] })));
    setInviting(false);
    toast({
      title: added.length === 1 ? `Invited ${added[0].email}` : `Invited ${plural(added.length, "person", "people")}`,
      description: `As ${roleName(role)} in ${team}${message ? ", with your note" : ""}.`,
      tone: "success",
      action: { label: "Undo", onClick: () => setMembers((all) => all.filter((x) => !added.some((a) => a.id === x.id))) },
    });
  };

  const exportCsv = (rows: Member[]) => {
    downloadText("halden-members.csv", membersCsv(rows, roles));
    log([{ action: "member.exported", verb: "exported", target: { name: plural(rows.length, "member") }, category: "Members" }]);
    toast({ title: `Exported ${plural(rows.length, "member")}`, description: "halden-members.csv is in your downloads.", tone: "success" });
  };

  const rolesWithCounts = useMemo(() => roles.map((r) => ({ ...r, members: members.filter((x) => x.role === r.id && x.status !== "invited").length })), [roles, members]);

  const NAV: SidebarNode[] = [
    { id: "members", label: "Members", href: "#/members", icon: glyph(ICON.members), count: members.length },
    { id: "roles", label: "Roles", href: "#/roles", icon: glyph(ICON.roles), count: roles.length },
    { id: "audit", label: "Audit log", href: "#/audit", icon: glyph(ICON.audit) },
  ];
  const titles: Record<View, string> = { members: "Members", roles: "Roles", audit: "Audit log" };

  // Hash links in the demo switch views instead of leaving the page.
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "halden", name: "Halden", description: `Business · ${members.length} members` }]}
        workspace="halden"
        nav={NAV}
        active={view}
        onSelect={(n) => n.href && setView(n.id as View)}
        onHome={() => setView("members")}
        breadcrumb={[{ label: "Halden", href: "#/members" }, { label: titles[view] }]}
        sidebarFooter={
          <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-3">
            <p className="text-[13px] font-medium">Seats</p>
            <Progress aria-label="Seats used" value={seats} max={SEAT_LIMIT} size="sm" valueLabel="none" tone={seats >= SEAT_LIMIT ? "warning" : "neutral"} />
            <p className="text-[12.5px] text-muted-foreground tabular-nums">
              {seats} of {SEAT_LIMIT} used
            </p>
          </div>
        }
        user={<UserMenu user={{ name: ME.name, email: ME.email }} items={[{ id: "profile", label: "Profile" }, { id: "members", label: "Members" }]} onSelect={(item) => {
              setView("members");
              // Profile opens your own member sheet; Members goes to the list.
              const self = members.find((x) => x.id === ME.id);
              if (item.id === "profile" && self) setSheet({ open: true, member: self });
            }} onSignOut={() => toast({ title: "Signed out of the demo", description: "Nothing happened: this is a preview." })} sheet="never" />}
      >
        {view === "members" && (
          <MembersView
            members={members}
            roles={roles}
            lockReason={lockReason}
            onOpen={(x) => setSheet({ open: true, member: x })}
            onInvite={() => setInviting(true)}
            onExport={exportCsv}
            onRole={setRole}
            onStatus={setStatus}
            onRemove={remove}
            onResend={(x) => toast({ title: "Invitation sent again", description: x.email, tone: "success" })}
          />
        )}
        {view === "roles" && (
          <div className="flex w-full flex-col gap-5 px-4 pt-6 pb-10 sm:px-6">
            <header className="flex flex-col gap-1.5">
              <h1 className="text-[19px] leading-6 font-semibold tracking-[-0.01em]">Roles</h1>
              <p className="text-[14px] leading-[22px] text-muted-foreground">What each role in Halden can see and change. Members get a role from the members table.</p>
            </header>
            <RolesPermissions
              defaultRoles={rolesWithCounts}
              resources={RESOURCES}
              defaultRoleId="editor"
              title="Roles & permissions"
              description="Edits stay a draft until you save them."
              onRolesChange={(next) => {
                const gone = roles.filter((r) => !next.some((n) => n.id === r.id));
                setRoles(next.map((r) => ({ ...r, members: 0 })));
                // Members of a deleted role move to the role the block named in its confirmation.
                if (gone.length) setMembers((all) => all.map((x) => (gone.some((g) => g.id === x.role) ? { ...x, role: "viewer" } : x)));
              }}
              fallbackRoleId="viewer"
              onSave={async (changed) => {
                await new Promise((r) => setTimeout(r, 600));
                log(changed.map((r) => ({ action: "role.updated", verb: "changed permissions of", target: { type: "role", name: r.name }, category: "Roles" })));
                toast({ title: `Saved ${changed.length === 1 ? changed[0].name : plural(changed.length, "role")}`, tone: "success" });
              }}
            />
          </div>
        )}
        {view === "audit" && (
          <div className="flex w-full flex-col gap-5 px-4 pt-6 pb-10 sm:px-6">
            <header className="flex flex-col gap-1.5">
              <h1 className="text-[19px] leading-6 font-semibold tracking-[-0.01em]">Audit log</h1>
              <p className="text-[14px] leading-[22px] text-muted-foreground">Changes made on these pages show up here first.</p>
            </header>
            <AuditLog events={events} now={Math.max(NOW, ...events.map((e) => new Date(e.at).getTime()))} pageSize={12} title="Events" description="Members, roles and security, newest first." />
          </div>
        )}
      </AppShell>

      <InviteDialog open={inviting} onOpenChange={setInviting} roles={roles} members={members} seatsLeft={Math.max(0, SEAT_LIMIT - seats)} onInvite={invite} />
      <MemberSheet
        member={sheetMember}
        open={sheet.open}
        onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        roles={roles}
        events={events}
        canEdit={lockReason}
        onRole={(x, role) => setRole([x.id], role, false)}
        onTeam={(x, team) => {
          setMembers((all) => all.map((m) => (m.id === x.id ? { ...m, team } : m)));
          log([{ action: "member.team_changed", verb: "changed the team of", target: { type: "member", name: x.name }, category: "Members", changes: [{ field: "Team", before: x.team, after: team }] }]);
          toast({ title: `${x.name} moved to ${team}`, tone: "success" });
        }}
        onStatus={(x, status) => setStatus([x.id], status, false)}
        onRemove={(x) => remove([x.id])}
        onResend={(x) => toast({ title: "Invitation sent again", description: x.email, tone: "success" })}
        onRemind={(x) => toast({ title: `Asked ${x.name.split(" ")[0]} to turn on two-step sign-in`, description: "They get an email with the steps.", tone: "success" })}
      />
    </div>
  );
}

export default UsersAdminTemplate;
