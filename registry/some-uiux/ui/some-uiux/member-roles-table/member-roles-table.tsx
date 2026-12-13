"use client";
/**
 * MemberRolesTable: everyone in a workspace with their roles. A workspace role and one per project, each a Role Picker,
 * and remove. A locked row (the last owner) turns its pickers off and shows a lock with the reason. Below 640px of its
 * own width each row stacks into a card; rows and cells keep their table roles.
 */
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { RolePicker } from "@/components/ui/some-uiux/role-picker";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn } from "@/lib/some-uiux/utils";
import type { PermissionGroup, Role } from "@/lib/some-uiux/permissions";

export type { PermissionGroup, Role } from "@/lib/some-uiux/permissions";

export interface ProjectRole {
  projectId: string;
  projectName: string;
  /** null: No project role (the workspace role applies). */
  roleId: string | null;
}

export interface MemberRow {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  workspaceRole: string;
  projectRoles?: ProjectRole[];
  /** Why the row cannot change ("The last owner can't be changed or removed"). */
  lockedReason?: string;
}

export interface MemberRolesTableProps {
  members: MemberRow[];
  roles: Role[];
  catalog?: PermissionGroup[];
  onWorkspaceRoleChange?: (memberId: string, roleId: string) => void;
  onProjectRoleChange?: (memberId: string, projectId: string, roleId: string | null) => void;
  onRemove?: (memberId: string) => void;
  className?: string;
}

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4">
    {d}
  </svg>
);
const LOCK = icon(
  <>
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </>,
);
const TRASH = icon(<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M7 7v3.5M9 7v3.5" />);
const ACTION = "grid size-8 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-10";

export function MemberRolesTable({ members, roles, catalog, onWorkspaceRoleChange, onProjectRoleChange, onRemove, className }: MemberRolesTableProps) {
  const hasActions = !!onRemove || members.some((m) => m.lockedReason);
  const cols = cn("@min-[640px]:grid @min-[640px]:items-center @min-[640px]:gap-x-4", hasActions ? "@min-[640px]:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,1.15fr)_32px]" : "@min-[640px]:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,1.15fr)]");
  return (
    <div className={cn("@container", className)}>
      <div role="table" aria-label="Members and their roles" className="text-[13.5px]">
        <div role="rowgroup">
          <div role="row" className={cn("sr-only @min-[640px]:not-sr-only @min-[640px]:border-b @min-[640px]:px-4 @min-[640px]:pb-2 text-[12.5px] text-muted-foreground", cols)}>
            <span role="columnheader">Member</span>
            <span role="columnheader">Workspace role</span>
            <span role="columnheader">Project roles</span>
            {hasActions && (
              <span role="columnheader">
                <span className="sr-only">Actions</span>
              </span>
            )}
          </div>
        </div>
        <div role="rowgroup">
          {members.length === 0 && (
            <div role="row" className="px-4 py-8 text-center text-muted-foreground">
              <span role="cell">Nobody is here yet.</span>
            </div>
          )}
          {members.map((m) => {
            const locked = !!m.lockedReason;
            const action = locked ? (
              <Tooltip content={m.lockedReason}>
                <button type="button" aria-label={`${m.name} is locked: ${m.lockedReason}`} className={cn(ACTION, "text-foreground")}>
                  {LOCK}
                </button>
              </Tooltip>
            ) : onRemove ? (
              <Tooltip content={`Remove ${m.name}`}>
                <button type="button" aria-label={`Remove ${m.name}`} onClick={() => onRemove(m.id)} className={ACTION}>
                  {TRASH}
                </button>
              </Tooltip>
            ) : null;
            return (
              <div key={m.id} role="row" className={cn("relative grid gap-3 border-b px-4 py-4 last:border-b-0 @min-[640px]:py-3.5", cols)}>
                <div role="cell" className="flex min-w-0 items-center gap-3 pr-10 @min-[640px]:pr-0">
                  <Avatar label={m.name} src={m.avatarUrl} size="md" shape="circle" decorative />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{m.name}</p>
                    {m.email && <p className="truncate text-[12.5px] text-muted-foreground">{m.email}</p>}
                  </div>
                </div>
                <div role="cell" className="flex min-w-0 items-center gap-3">
                  <span className="w-[76px] flex-none text-[12.5px] text-muted-foreground @min-[640px]:hidden" aria-hidden>
                    Workspace
                  </span>
                  <RolePicker
                    roles={roles}
                    catalog={catalog}
                    value={m.workspaceRole}
                    onValueChange={(id) => id && onWorkspaceRoleChange?.(m.id, id)}
                    disabled={locked || !onWorkspaceRoleChange}
                    aria-label={`Workspace role for ${m.name}`}
                    className="max-w-[178px] min-w-0 flex-1"
                  />
                </div>
                <div role="cell" className="flex min-w-0 flex-wrap gap-1.5 @min-[640px]:flex-col @min-[640px]:items-start">
                  {(m.projectRoles ?? []).map((p) => (
                    <span key={p.projectId} className={cn("inline-flex h-8 max-w-full min-w-0 items-center rounded-full border bg-card pl-3 pointer-coarse:h-10")}>
                      <span className="max-w-[5.5rem] flex-none truncate border-r pr-2 text-[12.5px] text-muted-foreground">{p.projectName}</span>
                      <RolePicker
                        roles={roles}
                        catalog={catalog}
                        value={p.roleId}
                        onValueChange={(id) => onProjectRoleChange?.(m.id, p.projectId, id)}
                        noneOption={{ label: "No project role", description: "The workspace role applies" }}
                        disabled={locked || !onProjectRoleChange}
                        size="sm"
                        aria-label={`${p.projectName} role for ${m.name}`}
                        className="h-7 w-auto max-w-[9.5rem] min-w-0 rounded-full border-0 bg-transparent pr-2 pl-2 font-medium shadow-none dark:bg-transparent"
                      />
                    </span>
                  ))}
                </div>
                {hasActions && (
                  <div role="cell" className="absolute top-3.5 right-3 @min-[640px]:static @min-[640px]:justify-self-end">
                    {action}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default MemberRolesTable;
