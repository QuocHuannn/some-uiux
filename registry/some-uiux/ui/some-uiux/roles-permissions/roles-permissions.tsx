"use client";
/**
 * RolesPermissions: the roles of a workspace and what each may do. A role list on the left (a row of chips on a phone),
 * and for the selected role a permission matrix: resources in groups by actions (View, Create, Edit, Delete). Each group
 * row ticks its whole group, or one action column of it, and shows all, some or none as a tri-state box. Edits stay a
 * draft per role, marked in the list and counted in a save bar, until Save; Discard puts every role back.
 *
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/roles/_components/roles.tsx @5758ace. The upstream page is a role table; the matrix, the
 * tri-state groups, the drafts and the save bar are new.
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Select } from "@/components/ui/some-uiux/select";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import {
  DEFAULT_ACTIONS,
  countGrants,
  diffCount,
  groupResources,
  has,
  listNames,
  offers,
  roleId,
  roleNameError,
  setGrant,
  setMany,
  triState,
  type Grants,
  type PermissionAction,
  type PermissionResource,
  type Role,
} from "./roles-permissions-utils";

export * from "./roles-permissions-utils";

export type RolesSaveResult = { ok: true; message?: string } | { ok: false; error: string };

export interface RolesPermissionsProps {
  /** The roles at first. After that the block keeps them; read changes from `onRolesChange` and `onSave`. */
  defaultRoles: Role[];
  resources: PermissionResource[];
  /** The matrix columns. Default View, Create, Edit, Delete. */
  actions?: PermissionAction[];
  /** The action every other action needs. Default "view". */
  viewAction?: string;
  /** The role selected at first. Default the first one. */
  defaultRoleId?: string;
  /**
   * Save pressed: the roles whose permissions changed, with their new grants. Resolve `{ ok: false, error }` (or reject)
   * to keep the drafts and show the error. Without it Save simply keeps the drafts.
   */
  onSave?: (changed: Role[]) => Promise<RolesSaveResult | void> | RolesSaveResult | void;
  /** The saved roles after a role is created, renamed, duplicated or deleted, or a save succeeds. */
  onRolesChange?: (roles: Role[]) => void;
  /** Where the members of a deleted role go. Default the editable system role with the fewest permissions. */
  fallbackRoleId?: string;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const LOCK = "M4.5 7.5V5.5a3.5 3.5 0 0 1 7 0v2M3.5 7.5h9v6h-9z";
const PLUS = "M8 3v10M3 8h10";
const MORE = "M3.5 8h.01M8 8h.01M12.5 8h.01";
const CHEVRON = "M6 4l4 4-4 4";

/** The open dialog. It stays set (with open false) while it closes, so its text does not change mid-exit. */
type Dialogs = { kind: "new" | "rename" | "delete"; id: string; open: boolean; snapshot?: Role } | null;

export function RolesPermissions({
  defaultRoles,
  resources,
  actions = DEFAULT_ACTIONS,
  viewAction = "view",
  defaultRoleId,
  onSave,
  onRolesChange,
  fallbackRoleId,
  title = "Roles & permissions",
  description = "Decide what each role can see and change. Edits stay a draft until you save them.",
  className,
}: RolesPermissionsProps) {
  const uid = useId();
  const [roles, setRoles] = useState(defaultRoles);
  const [drafts, setDrafts] = useState<Record<string, Grants>>({});
  const [selected, setSelected] = useState(defaultRoleId ?? defaultRoles[0]?.id ?? "");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [dialog, setDialog] = useState<Dialogs>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => groupResources(resources), [resources]);
  const role = roles.find((r) => r.id === selected) ?? roles[0];
  const grantsOf = (r: Role) => drafts[r.id] ?? r.grants;
  const changesOf = (r: Role) => (drafts[r.id] ? diffCount(r.grants, drafts[r.id], resources) : 0);
  const dirtyRoles = roles.filter((r) => changesOf(r) > 0);
  const changeTotal = dirtyRoles.reduce((n, r) => n + changesOf(r), 0);
  const fallback = roles.find((r) => r.id === fallbackRoleId) ?? [...roles].filter((r) => r.kind === "system" && !r.locked).sort((a, b) => countGrants(a.grants, resources).on - countGrants(b.grants, resources).on)[0];

  // A status message clears itself after a while; an error stays until the next edit or save.
  useEffect(() => {
    if (status?.tone !== "ok") return;
    const t = setTimeout(() => setStatus(null), 4000);
    return () => clearTimeout(t);
  }, [status]);

  const closeDialog = () => setDialog((d) => d && { ...d, open: false });
  const dialogRole = dialog ? roles.find((r) => r.id === dialog.id) : undefined;

  const commitRoles = (next: Role[]) => {
    setRoles(next);
    onRolesChange?.(next);
  };

  const edit = (fn: (g: Grants) => Grants) => {
    if (!role || role.locked || saving) return;
    const next = fn(grantsOf(role));
    setDrafts((d) => {
      const copy = { ...d };
      if (diffCount(role.grants, next, resources) === 0) delete copy[role.id];
      else copy[role.id] = next;
      return copy;
    });
    if (status?.tone === "error") setStatus(null);
  };

  const save = async () => {
    if (dirtyRoles.length === 0 || saving) return;
    const changed = dirtyRoles.map((r) => ({ ...r, grants: drafts[r.id] }));
    setSaving(true);
    setStatus(null);
    let result: RolesSaveResult | void;
    try {
      result = await onSave?.(changed);
    } catch (e) {
      result = { ok: false, error: e instanceof Error ? e.message : "Could not save the changes. Try again." };
    }
    setSaving(false);
    if (result && !result.ok) {
      setStatus({ tone: "error", text: result.error });
      return;
    }
    commitRoles(roles.map((r) => changed.find((c) => c.id === r.id) ?? r));
    setDrafts({});
    setStatus({ tone: "ok", text: result?.message ?? `Saved ${changeTotal} ${changeTotal === 1 ? "change" : "changes"} to ${listNames(changed.map((c) => c.name))}.` });
  };

  const discard = () => {
    setDrafts({});
    setStatus(null);
  };

  const duplicate = (src: Role) => {
    const name = uniqueCopyName(src.name, roles);
    const copy: Role = { id: roleId(name, roles), name, description: src.description, members: 0, kind: "custom", grants: structuredClone(grantsOf(src)) };
    commitRoles([...roles, copy]);
    setSelected(copy.id);
    setStatus({ tone: "ok", text: `Created ${name}.` });
  };

  // Arrow keys move through the role list; Home and End jump to the ends.
  const onListKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (!(e.key in keys) && e.key !== "Home" && e.key !== "End") return;
    const buttons = [...(listRef.current?.querySelectorAll<HTMLButtonElement>("[data-role-button]") ?? [])];
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1 : (at + keys[e.key] + buttons.length) % buttons.length;
    buttons[next]?.focus();
  };

  if (!role) return null;
  const grants = grantsOf(role);
  const count = countGrants(grants, resources);
  const locked = Boolean(role.locked);
  const allCollapsed = collapsed.length === groups.length;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("relative flex flex-col rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="flex items-start justify-between gap-3 px-4 pt-4 pb-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        <Button size="sm" icon={glyph(PLUS)} className="shrink-0" onClick={() => setDialog({ kind: "new", id: "", open: true })}>
          New role
        </Button>
      </header>

      <div className="grid min-w-0 border-t lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Roles: a column on wide screens, a row of chips that scrolls sideways below lg. */}
        <nav aria-label="Roles" className="min-w-0 border-b lg:border-r lg:border-b-0">
          <div ref={listRef} onKeyDown={onListKey} className="relative flex gap-1.5 overflow-x-auto p-3 [scrollbar-width:none] lg:flex-col lg:gap-0.5 lg:overflow-visible">
            {roles.map((r) => {
              const changes = changesOf(r);
              const current = r.id === role.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  data-role-button
                  aria-current={current ? "true" : undefined}
                  onClick={() => setSelected(r.id)}
                  className={cn(
                    "group flex shrink-0 items-center gap-2 rounded-[10px] px-2.5 py-1.5 text-left outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:ring-2 focus-visible:ring-ring",
                    "border lg:w-full lg:border-0 lg:py-2",
                    current ? "border-transparent bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className={cn("truncate font-medium", current && "text-foreground")}>{r.name}</span>
                      {r.locked && <span className="text-muted-foreground">{glyph(LOCK, "size-3")}</span>}
                    </span>
                    <span className="hidden truncate text-[12px] text-muted-foreground lg:block">
                      {r.members} {r.members === 1 ? "member" : "members"} · {r.kind === "system" ? "System" : "Custom"}
                    </span>
                  </span>
                  <span className="text-[12px] text-muted-foreground tabular-nums lg:hidden">{r.members}</span>
                  {changes > 0 && (
                    <span className="flex items-center gap-1 text-[11.5px] font-medium text-amber-700 dark:text-amber-300">
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />
                      <span className="sr-only">{changes} unsaved {changes === 1 ? "change" : "changes"}</span>
                      <span aria-hidden="true" className="hidden tabular-nums sm:inline">
                        {changes}
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="min-w-0">
          <div className="px-4 pt-4 sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h3 className="text-[15px] font-semibold">{role.name}</h3>
                <Badge size="sm" tone={role.kind === "system" ? "neutral" : "info"}>
                  {role.kind === "system" ? "System" : "Custom"}
                </Badge>
                {locked && (
                  <Badge size="sm" variant="outline" icon={glyph(LOCK)}>
                    Read-only
                  </Badge>
                )}
              </div>
            <div className="-mr-1.5 -mt-1 flex shrink-0 items-center gap-1">
                <Button size="sm" variant="ghost" onClick={() => setCollapsed(allCollapsed ? [] : groups.map((g) => g.group))}>
                  {allCollapsed ? "Expand all" : "Collapse all"}
                </Button>
                <Menu
                  aria-label={`${role.name} actions`}
                  align="end"
                  trigger={
                    <button type="button" aria-label={`${role.name} actions`} className="grid size-7 place-items-center rounded-[8px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-9">
                      {glyph(MORE, "size-4 [stroke-width:2.4]")}
                    </button>
                  }
                  items={[
                    { id: "rename", label: "Rename", disabled: role.kind === "system" },
                    { id: "duplicate", label: "Duplicate" },
                    { id: "delete", label: "Delete role", danger: true, disabled: role.kind === "system" },
                  ]}
                  onSelect={(item) => {
                    if (item.id === "duplicate") duplicate(role);
                    else setDialog({ kind: item.id as "rename" | "delete", id: role.id, open: true, snapshot: role });
                  }}
                />
              </div>
            </div>
            {role.description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{role.description}</p>}
            <p className="mt-1 text-[12.5px] text-muted-foreground tabular-nums">
              {role.members} {role.members === 1 ? "member" : "members"} · {count.on} of {count.total} permissions
            </p>
          </div>

          {locked && (
            <p className="mx-4 mt-3 flex items-start gap-2 rounded-[10px] bg-muted/60 px-3 py-2 text-[12.5px] leading-relaxed text-muted-foreground sm:mx-5">
              <span className="mt-0.5 flex-none">{glyph(LOCK, "size-3.5")}</span>
              {role.name} always has every permission. Duplicate it to make a role you can edit.
            </p>
          )}

          <div className="relative mt-3 overflow-x-auto pb-1">
            <table className="w-full min-w-[340px] border-separate border-spacing-0 text-[13px]">
              <caption className="sr-only">
                Permissions of {role.name}, by resource and action
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-[1] border-b bg-card py-2 pr-2 pl-4 text-left sm:pr-3 text-[12px] font-medium text-muted-foreground sm:pl-5">
                    Resource
                  </th>
                  {actions.map((a) => (
                    <th key={a.id} scope="col" className="w-11 border-b px-0.5 py-2 text-center text-[12px] font-medium text-muted-foreground last:pr-3 sm:w-20 sm:last:pr-5">
                      {a.label}
                    </th>
                  ))}
                </tr>
              </thead>
              {groups.map((g) => {
                const open = !collapsed.includes(g.group);
                const all = triState(grants, g.resources);
                const gc = countGrants(grants, g.resources);
                const bodyId = `${uid}-${g.group.replace(/\W+/g, "-")}`;
                return (
                  <tbody key={g.group} id={bodyId}>
                    <tr className="bg-muted/40">
                      <th scope="rowgroup" className="sticky left-0 z-[1] border-b bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))] py-1.5 pr-2 pl-4 text-left sm:pr-3 font-medium sm:pl-5">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            size="sm"
                            aria-label={`Every permission in ${g.group}`}
                            checked={all === "all"}
                            indeterminate={all === "some"}
                            disabled={locked}
                            onChange={() => edit((x) => setMany(x, g.resources, all !== "all", undefined, viewAction))}
                          />
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => setCollapsed((c) => (open ? [...c, g.group] : c.filter((x) => x !== g.group)))}
                            className={cn("-my-1 flex min-w-0 items-center gap-1.5 rounded-[6px] py-1 pr-1.5 text-left", focusRing)}
                          >
                            <span className="truncate">{g.group}</span>
                            <span className="text-[12px] font-normal text-muted-foreground tabular-nums">
                              {gc.on}/{gc.total}
                            </span>
                            <span className={cn("text-muted-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-90")}>{glyph(CHEVRON, "size-3.5")}</span>
                          </button>
                        </div>
                      </th>
                      {actions.map((a) => {
                        if (!offers(g.resources, a.id))
                          return (
                            <td key={a.id} className="border-b px-0.5 py-1.5 text-center text-muted-foreground/60 last:pr-3 sm:last:pr-5">
                              <span aria-hidden="true">–</span>
                            </td>
                          );
                        const st = triState(grants, g.resources, a.id);
                        return (
                          <td key={a.id} className="border-b px-0.5 py-1.5 text-center last:pr-3 sm:last:pr-5">
                            <span className="flex justify-center">
                              <Checkbox
                                size="sm"
                                aria-label={`${a.label} for every resource in ${g.group}`}
                                checked={st === "all"}
                                indeterminate={st === "some"}
                                disabled={locked}
                                onChange={() => edit((x) => setMany(x, g.resources, st !== "all", a.id, viewAction))}
                              />
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                    {open &&
                      g.resources.map((r) => (
                        <tr key={r.id} className="group/row">
                          <th scope="row" className="sticky left-0 z-[1] border-b bg-card py-2.5 pr-2 pl-4 text-left sm:pr-3 font-normal group-last/row:border-b-0 sm:pl-5">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pl-6">
                              <span className="font-medium">{r.label}</span>
                              {r.sensitive && (
                                <Badge size="sm" tone="warning">
                                  Sensitive
                                </Badge>
                              )}
                            </div>
                            {r.description && <p className="mt-0.5 max-w-[42ch] pl-6 text-[12px] leading-snug text-muted-foreground">{r.description}</p>}
                          </th>
                          {actions.map((a) => {
                            if (!r.actions.includes(a.id))
                              return (
                                <td key={a.id} className="border-b px-0.5 py-2.5 text-center text-muted-foreground/60 group-last/row:border-b-0 last:pr-3 sm:last:pr-5">
                                  <span aria-hidden="true">–</span>
                                  <span className="sr-only">Not offered</span>
                                </td>
                              );
                            const on = has(grants, r.id, a.id);
                            const changed = on !== has(role.grants, r.id, a.id);
                            return (
                              <td key={a.id} className="border-b px-0.5 py-2.5 text-center group-last/row:border-b-0 last:pr-3 sm:last:pr-5">
                                <span className={cn("relative mx-auto flex w-fit justify-center rounded-[6px] p-1", changed && "bg-amber-500/14 ring-1 ring-amber-500/40")}>
                                  <Checkbox
                                    size="sm"
                                    aria-label={`${r.label}: ${a.label}${changed ? " (changed)" : ""}`}
                                    checked={on}
                                    disabled={locked}
                                    onChange={(e) => edit((x) => setGrant(x, r, a.id, e.currentTarget.checked, viewAction))}
                                  />
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </tbody>
                );
              })}
            </table>
          </div>
          <p className="px-4 pt-2 pb-4 text-[12px] text-muted-foreground sm:px-5">Create, Edit and Delete include View. Turning View off clears the row.</p>
        </div>
      </div>

      {/* The save bar: sticky to the bottom of the window while there are drafts or a message to read. */}
      <div role="status" aria-live="polite" className="sticky bottom-0 z-[2] rounded-b-2xl">
        {(dirtyRoles.length > 0 || saving || status) && (
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-b-2xl border-t bg-[color-mix(in_srgb,var(--card)_92%,transparent)] px-4 py-3 text-[12.5px] backdrop-blur-md sm:px-5",
              "transition-[opacity,translate] duration-(--su-dur) ease-(--su-ease-out) starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none",
            )}
          >
            <span className={cn("min-w-0", status?.tone === "error" ? "text-red-700 dark:text-red-400" : status?.tone === "ok" && dirtyRoles.length === 0 ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
              {status?.tone === "error" ? (
                status.text
              ) : dirtyRoles.length > 0 ? (
                <>
                  <span className="font-medium text-foreground tabular-nums">
                    {changeTotal} unsaved {changeTotal === 1 ? "change" : "changes"}
                  </span>{" "}
                  in {listNames(dirtyRoles.map((r) => r.name))}
                </>
              ) : (
                status?.text
              )}
            </span>
            {(dirtyRoles.length > 0 || saving) && (
              <span className="flex items-center gap-2">
                <Button size="sm" variant="ghost" disabled={saving} onClick={discard}>
                  Discard
                </Button>
                <Button size="sm" loading={saving} onClick={() => void save()}>
                  Save changes
                </Button>
              </span>
            )}
          </div>
        )}
      </div>

      <NewRoleDialog
        open={dialog?.kind === "new" && dialog.open}
        onOpenChange={(o) => !o && closeDialog()}
        roles={roles}
        onCreate={(name, desc, from) => {
          const src = roles.find((r) => r.id === from);
          const next: Role = { id: roleId(name, roles), name, description: desc || undefined, members: 0, kind: "custom", grants: src ? structuredClone(grantsOf(src)) : {} };
          commitRoles([...roles, next]);
          setSelected(next.id);
          closeDialog();
          setStatus({ tone: "ok", text: `Created ${name}.` });
        }}
      />
      <RenameDialog
        open={dialog?.kind === "rename" && dialog.open && Boolean(dialogRole)}
        role={dialog?.kind === "rename" ? dialogRole : undefined}
        roles={roles}
        onClose={() => closeDialog()}
        onRename={(id, name, desc) => {
          commitRoles(roles.map((r) => (r.id === id ? { ...r, name, description: desc || undefined } : r)));
          closeDialog();
          setStatus({ tone: "ok", text: `Renamed to ${name}.` });
        }}
      />
      {(() => {
        const target = dialog?.kind === "delete" ? dialog.snapshot : undefined;
        return (
          <Dialog
            open={dialog?.kind === "delete" && dialog.open && Boolean(dialogRole)}
            onOpenChange={(o) => !o && closeDialog()}
            size="sm"
            title={target ? `Delete ${target.name}?` : "Delete role"}
            description={
              target && target.members > 0 && fallback
                ? `Its ${target.members} ${target.members === 1 ? "member moves" : "members move"} to ${fallback.name}. This cannot be undone.`
                : "This cannot be undone."
            }
            footer={
              <>
                <Button size="sm" variant="ghost" onClick={() => closeDialog()}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    if (!target) return;
                    const rest = roles.filter((r) => r.id !== target.id).map((r) => (fallback && r.id === fallback.id ? { ...r, members: r.members + target.members } : r));
                    commitRoles(rest);
                    setDrafts((d) => {
                      const copy = { ...d };
                      delete copy[target.id];
                      return copy;
                    });
                    setSelected(rest[0]?.id ?? "");
                    closeDialog();
                    setStatus({ tone: "ok", text: `Deleted ${target.name}.` });
                  }}
                >
                  Delete role
                </Button>
              </>
            }
          />
        );
      })()}
    </section>
  );
}

/** "Editor copy", then "Editor copy 2", within 32 characters. */
function uniqueCopyName(name: string, roles: Pick<Role, "name">[]): string {
  const base = `${name.slice(0, 27)} copy`;
  let out = base;
  for (let i = 2; roles.some((r) => r.name.toLowerCase() === out.toLowerCase()); i++) out = `${base} ${i}`;
  return out;
}

function NewRoleDialog({ open, onOpenChange, roles, onCreate }: { open: boolean; onOpenChange: (open: boolean) => void; roles: Role[]; onCreate: (name: string, description: string, from: string) => void }) {
  const uid = useId();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [from, setFrom] = useState("");
  const [tried, setTried] = useState(false);
  const error = roleNameError(name, roles);

  // A fresh form every time the dialog opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName("");
      setDesc("");
      setFrom("");
      setTried(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New role"
      description="Name the role, then tick what it may do. Members get it from the members list."
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={`${uid}-form`}>
            Create role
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
          if (!error) onCreate(name.trim(), desc.trim(), from);
        }}
        className="flex flex-col gap-4 pb-2"
      >
        <Field id={`${uid}-name`} label="Name" required error={tried ? error : undefined}>
          <Input id={`${uid}-name`} data-autofocus value={name} maxLength={40} placeholder="Support lead" invalid={tried && Boolean(error)} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id={`${uid}-desc`} label="Description" optional>
          <Input id={`${uid}-desc`} value={desc} maxLength={120} placeholder="What people with this role do" onChange={(e) => setDesc(e.target.value)} />
        </Field>
        <Field id={`${uid}-from`} label="Start from" hint="Copies the permissions of a role, so you only change what differs.">
          <Select id={`${uid}-from`} value={from} onChange={(e) => setFrom(e.target.value)} options={[{ value: "", label: "No permissions" }, ...roles.map((r) => ({ value: r.id, label: r.name }))]} />
        </Field>
      </form>
    </Dialog>
  );
}

function RenameDialog({ open, role, roles, onClose, onRename }: { open: boolean; role?: Role; roles: Role[]; onClose: () => void; onRename: (id: string, name: string, description: string) => void }) {
  const uid = useId();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [tried, setTried] = useState(false);
  const error = role ? roleNameError(name, roles, role.id) : null;

  // The role's current name every time the dialog opens, not each time the role changes upstream.
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && role) {
      setName(role.name);
      setDesc(role.description ?? "");
      setTried(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Rename role"
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={`${uid}-form`}>
            Save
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
          if (role && !error) onRename(role.id, name.trim(), desc.trim());
        }}
        className="flex flex-col gap-4 pb-2"
      >
        <Field id={`${uid}-name`} label="Name" required error={tried ? error : undefined}>
          <Input id={`${uid}-name`} data-autofocus value={name} maxLength={40} invalid={tried && Boolean(error)} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id={`${uid}-desc`} label="Description" optional>
          <Input id={`${uid}-desc`} value={desc} maxLength={120} onChange={(e) => setDesc(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}

export default RolesPermissions;

