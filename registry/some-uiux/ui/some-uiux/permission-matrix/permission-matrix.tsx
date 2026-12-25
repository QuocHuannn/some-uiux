"use client";
/**
 * PermissionMatrix: edit what one role can do. Permissions sit in groups that fold, each with a tri-state header
 * checkbox and a count. Toggles follow `dependsOn` both ways (applyToggle) and say what else changed in a note under
 * the row; rows changed against the saved set are tinted and summed up under the table for a save bar. Compare mode
 * adds other roles as read-only columns, with the first column and the header sticky. One tab stop: a grid.
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn } from "@/lib/some-uiux/utils";
import { applyToggle, diffPermissions, flattenCatalog, permissionLabel, type PermissionGroup, type PermissionId, type Role } from "@/lib/some-uiux/permissions";

export type { Permission, PermissionGroup, PermissionId, Role } from "@/lib/some-uiux/permissions";
export { applyToggle, diffPermissions } from "@/lib/some-uiux/permissions";

export interface PermissionChange {
  /** The permission id, the group id for a group checkbox, or the role id for Start from. */
  toggled: string;
  granted: boolean;
  alsoGranted: PermissionId[];
  alsoRevoked: PermissionId[];
}

export interface PermissionMatrixProps {
  catalog: PermissionGroup[];
  value: PermissionId[];
  onValueChange?: (next: PermissionId[], change: PermissionChange) => void;
  /** The saved set, for the row tints, the diff and dirty. Default: the first value that is not empty. Pass [] for a new role that your page can prefill. */
  baseline?: PermissionId[];
  onDirtyChange?: (dirty: boolean) => void;
  readOnly?: boolean;
  readOnlyReason?: string;
  /** The reason a cell cannot change, or false. */
  isDisabled?: (id: PermissionId) => string | false;
  /** Other roles as read-only columns after the edited one. */
  compare?: Role[];
  /** The edited column's header, also used in every cell label. */
  editingLabel?: string;
  /** Roles to copy from. Empty or omitted hides the menu. */
  startFrom?: Role[];
  search?: string;
  onSearchChange?: (q: string) => void;
  /** Groups open at first. Default all. */
  defaultOpenGroups?: string[];
  showDiff?: boolean;
  className?: string;
}

const CHECK = <path d="M3.5 8.5l3 3 6-7" />;
const glyph = (d: ReactNode, cls = "size-3") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cls}>
    {d}
  </svg>
);
const LOCK = glyph(
  <>
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </>,
  "size-3.5 flex-none [stroke-width:1.6]",
);

/** "A", "A and B", "A, B and C". */
function listNames(names: string[]) {
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** Folds its content open (180ms) and shut (120ms) on the grid-rows track; instant with reduced motion. */
function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div
      className={cn("grid transition-[grid-template-rows,opacity] ease-out motion-reduce:transition-none", open ? "duration-[180ms]" : "duration-[120ms]")}
      style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
      aria-hidden={!open}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

function Box({ checked, mixed, disabled }: { checked: boolean; mixed?: boolean; disabled?: boolean }) {
  const on = checked || mixed;
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4 place-items-center rounded-[5px] border transition-colors duration-[120ms] motion-reduce:transition-none",
        on ? "border-primary bg-primary text-primary-foreground" : "border-[color-mix(in_srgb,var(--foreground)_28%,transparent)] bg-card",
        disabled && "opacity-35",
      )}
    >
      {mixed ? glyph(<path d="M4.5 8h7" />, "size-3 [stroke-width:2.4]") : checked ? glyph(CHECK, "size-3 [stroke-width:2.4]") : null}
    </span>
  );
}

type Row = { kind: "group"; group: PermissionGroup; perms: PermissionGroup["permissions"] } | { kind: "perm"; group: PermissionGroup; perm: PermissionGroup["permissions"][number] };

export function PermissionMatrix({
  catalog,
  value,
  onValueChange,
  baseline: baselineProp,
  onDirtyChange,
  readOnly = false,
  readOnlyReason,
  isDisabled,
  compare,
  editingLabel = "This role",
  startFrom,
  search: searchProp,
  onSearchChange,
  defaultOpenGroups,
  showDiff = true,
  className,
}: PermissionMatrixProps) {
  const uid = useId();
  const [firstValue, setFirstValue] = useState(value);
  const [touched, setTouched] = useState(false);
  // A set that comes after mount is the saved one: only what changes after it counts as a change.
  if (!touched && !firstValue.length && value.length) setFirstValue(value);
  const baseline = baselineProp ?? firstValue;
  const [searchOwn, setSearchOwn] = useState("");
  const search = searchProp ?? searchOwn;
  const setSearch = (q: string) => {
    if (searchProp === undefined) setSearchOwn(q);
    onSearchChange?.(q);
  };
  // Null while every group is open: the catalog can come after mount.
  const [openOwn, setOpen] = useState<Set<string> | null>(() => (defaultOpenGroups ? new Set(defaultOpenGroups) : null));
  const open = useMemo(() => openOwn ?? new Set(catalog.map((g) => g.id)), [openOwn, catalog]);
  const [note, setNote] = useState<{ id: string; text: string; open: boolean } | null>(null);
  const [announce, setAnnounce] = useState("");
  const [pos, setPos] = useState({ r: 0, c: 1 });
  const grid = useRef<HTMLTableElement>(null);
  const wantFocus = useRef(false);

  const has = useMemo(() => new Set(value), [value]);
  const saved = useMemo(() => new Set(baseline), [baseline]);
  const all = useMemo(() => flattenCatalog(catalog), [catalog]);
  const diff = useMemo(() => {
    const known = new Set(all.map((p) => p.id));
    const d = diffPermissions(baseline, value);
    return { added: d.added.filter((id) => known.has(id)), removed: d.removed.filter((id) => known.has(id)) };
  }, [all, baseline, value]);
  const dirty = diff.added.length + diff.removed.length > 0;
  // The changes stay listed while the panel folds away after a save.
  const [shown, setShown] = useState(diff);
  if (dirty && shown !== diff) setShown(diff);

  const dirtyRef = useRef(dirty);
  useEffect(() => {
    if (dirtyRef.current !== dirty) {
      dirtyRef.current = dirty;
      onDirtyChange?.(dirty);
    }
  }, [dirty, onDirtyChange]);

  const q = search.trim().toLowerCase();
  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    for (const g of catalog) {
      const perms = q ? g.permissions.filter((p) => `${p.label} ${p.description ?? ""}`.toLowerCase().includes(q)) : g.permissions;
      if (q && perms.length === 0) continue;
      out.push({ kind: "group", group: g, perms });
      if (q || open.has(g.id)) for (const p of perms) out.push({ kind: "perm", group: g, perm: p });
    }
    return out;
  }, [catalog, q, open]);
  const cols = 2 + (compare?.length ?? 0);
  const r = Math.min(pos.r, Math.max(0, rows.length - 1));
  const c = Math.min(pos.c, cols - 1);

  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-cell="${r}-${c}"]`)?.focus();
  }, [r, c, rows]);

  const disabledReason = (id: PermissionId) => (readOnly ? false : (isDisabled?.(id) ?? false));
  const editable = !readOnly && !!onValueChange;

  const commit = (next: PermissionId[], change: PermissionChange, rowId: string) => {
    const blocked = [change.toggled, ...change.alsoGranted, ...change.alsoRevoked].find((id) => disabledReason(id));
    if (blocked) {
      setAnnounce(`Not changed. ${permissionLabel(catalog, blocked)}: ${disabledReason(blocked)}`);
      return;
    }
    setTouched(true);
    onValueChange?.(next, change);
    const labels = (ids: PermissionId[]) => listNames(ids.map((id) => permissionLabel(catalog, id)));
    const text = change.alsoGranted.length ? `Also granted ${labels(change.alsoGranted)}, which it needs.` : change.alsoRevoked.length ? `Also revoked ${labels(change.alsoRevoked)}, which ${change.alsoRevoked.length > 1 ? "need" : "needs"} it.` : "";
    if (text) setNote({ id: rowId, text, open: true });
    else setNote((n) => (n ? { ...n, open: false } : n));
    setAnnounce(text);
  };

  const togglePerm = (id: PermissionId) => {
    if (!editable) return;
    const reason = disabledReason(id);
    if (reason) {
      setAnnounce(reason);
      return;
    }
    const granted = !has.has(id);
    const res = applyToggle(catalog, value, id, granted);
    commit(res.next, { toggled: id, granted, alsoGranted: res.alsoGranted, alsoRevoked: res.alsoRevoked }, id);
  };

  const toggleGroup = (g: PermissionGroup) => {
    if (!editable) return;
    const free = g.permissions.filter((p) => !disabledReason(p.id));
    if (!free.length) return;
    const granted = !free.every((p) => has.has(p.id));
    let next = value;
    const alsoGranted: PermissionId[] = [];
    const alsoRevoked: PermissionId[] = [];
    const own = new Set(g.permissions.map((p) => p.id));
    for (const p of free) {
      if (has.has(p.id) === granted) continue;
      const res = applyToggle(catalog, next, p.id, granted);
      next = res.next;
      alsoGranted.push(...res.alsoGranted.filter((x) => !own.has(x)));
      alsoRevoked.push(...res.alsoRevoked.filter((x) => !own.has(x)));
    }
    commit(next, { toggled: g.id, granted, alsoGranted: [...new Set(alsoGranted)], alsoRevoked: [...new Set(alsoRevoked)] }, `group:${g.id}`);
  };

  const fold = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const copyFrom = (role: Role) => {
    const theirs = new Set(role.permissions ?? []);
    const next = all.filter((p) => (disabledReason(p.id) ? has.has(p.id) : theirs.has(p.id))).map((p) => p.id);
    const d = diffPermissions(value, next);
    onValueChange?.(next, { toggled: role.id, granted: true, alsoGranted: d.added, alsoRevoked: d.removed });
    setNote(null);
    setAnnounce(`Copied ${role.name}: ${d.added.length} added, ${d.removed.length} removed.`);
  };

  const activate = (row: Row, col: number) => {
    if (row.kind === "group") {
      if (col === 0) fold(row.group.id);
      else if (col === 1) toggleGroup(row.group);
    } else if (col <= 1) togglePerm(row.perm.id);
  };

  const onKey = (e: KeyboardEvent<HTMLTableElement>) => {
    const last = rows.length - 1;
    let nr = r;
    let nc = c;
    const mod = e.ctrlKey || e.metaKey;
    switch (e.key) {
      case "ArrowDown": nr = Math.min(last, r + 1); break;
      case "ArrowUp": nr = Math.max(0, r - 1); break;
      case "ArrowRight": nc = Math.min(cols - 1, c + 1); break;
      case "ArrowLeft": nc = Math.max(0, c - 1); break;
      case "Home": if (mod) nr = 0; nc = 0; break;
      case "End": if (mod) nr = last; nc = cols - 1; break;
      case "PageDown": nr = Math.min(last, r + 10); break;
      case "PageUp": nr = Math.max(0, r - 10); break;
      case " ":
      case "Enter": {
        const row = rows[r];
        if (!row) return;
        if (e.key === "Enter" && row.kind === "perm") return;
        e.preventDefault();
        activate(row, c);
        return;
      }
      default: return;
    }
    e.preventDefault();
    wantFocus.current = true;
    setPos({ r: nr, c: nc });
  };

  const cellProps = (ri: number, ci: number) => ({
    "data-cell": `${ri}-${ci}`,
    tabIndex: ri === r && ci === c ? 0 : -1,
    onFocus: () => {
      if (ri !== r || ci !== c) setPos({ r: ri, c: ci });
    },
  });

  const builtIns = (compare ?? []).filter((x) => x.builtIn).map((x) => x.name);
  const notice = readOnly
    ? { title: `${editingLabel} is read-only.`, body: readOnlyReason }
    : builtIns.length
      ? { title: "Built-in roles are read-only.", body: `${listNames(builtIns)} ${builtIns.length > 1 ? "are" : "is"} shown to compare. Only ${editingLabel} changes here.` }
      : null;

  const editTint = "bg-[color-mix(in_srgb,var(--foreground)_2.5%,var(--card))]";
  const groupTint = "bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]";

  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input
          type="search"
          size="md"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search permissions"
          aria-label="Search permissions"
          aria-controls={`${uid}-grid`}
          icon={glyph(<><circle cx="7" cy="7" r="4.25" /><path d="m10.25 10.25 3 3" /></>, "size-4 [stroke-width:1.6]")}
          className="w-full max-w-[280px] min-w-0 flex-1"
        />
        {!readOnly && startFrom && startFrom.length > 0 && (
          <Menu
            aria-label="Start from"
            trigger={
              <Button variant="secondary" size="md" icon={glyph(<><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5V3a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" /></>, "size-4 [stroke-width:1.6]")}>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  Start from
                  {glyph(<path d="m4.5 6.5 3.5 3.5 3.5-3.5" />, "size-3.5 text-muted-foreground [stroke-width:1.6]")}
                </span>
              </Button>
            }
            items={startFrom.map((x) => ({ id: x.id, label: x.name, description: `${(x.permissions ?? []).filter((p) => all.some((a) => a.id === p)).length} of ${all.length} permissions` }))}
            onSelect={(item) => {
              const role = startFrom.find((x) => x.id === item.id);
              if (role) copyFrom(role);
            }}
          />
        )}
      </div>

      {notice && (
        <div className="mb-3 flex gap-2 rounded-xl bg-muted px-3.5 py-2.5 text-[13px]">
          <span className="mt-[3px] text-foreground">{LOCK}</span>
          <div className="min-w-0">
            <p className="font-medium">{notice.title}</p>
            {notice.body && <p className="text-[12.5px] text-muted-foreground">{notice.body}</p>}
          </div>
        </div>
      )}

      <div className={cn("overflow-auto overscroll-x-contain rounded-xl border bg-card", compare?.length && "max-h-[var(--pm-max-h,70vh)]")}>
        <table
          ref={grid}
          id={`${uid}-grid`}
          role="grid"
          aria-label={`Permissions for ${editingLabel}`}
          aria-readonly={!editable || undefined}
          onKeyDown={onKey}
          className={cn("w-full border-separate border-spacing-0 text-left text-[13px]")}
        >
          <thead>
            <tr>
              <th scope="col" className={cn("sticky top-0 left-0 z-20 border-b bg-card px-3 py-2.5 align-middle text-[12px] font-normal text-muted-foreground", compare?.length && "min-w-[200px] sm:min-w-[256px]")}>
                Permission
              </th>
              <th scope="col" className={cn("sticky top-0 z-10 w-[96px] min-w-[96px] border-b px-2 py-2 text-center align-middle", editTint)}>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-medium">
                  {readOnly && LOCK}
                  {editingLabel}
                </span>
                {(readOnly || !!compare?.length) && <span className="block text-[11.5px] font-normal text-muted-foreground">{readOnly ? "Read-only" : "Editing"}</span>}
              </th>
              {compare?.map((role) => (
                <th key={role.id} scope="col" className="sticky top-0 z-10 w-[96px] min-w-[96px] border-b bg-card px-2 py-2 text-center align-middle">
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-medium">
                    {role.builtIn && LOCK}
                    {role.name}
                  </span>
                  {role.memberCount !== undefined && <span className="block text-[11.5px] font-normal text-muted-foreground">{role.memberCount} {role.memberCount === 1 ? "member" : "members"}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={cols} className="px-3 py-8 text-center text-muted-foreground">
                  No permission matches “{search}”
                </td>
              </tr>
            )}
            {rows.map((row, ri) => {
              if (row.kind === "group") {
                const g = row.group;
                const ids = g.permissions.map((p) => p.id);
                const n = ids.filter((id) => has.has(id)).length;
                const isOpen = !!q || open.has(g.id);
                const allOff = g.permissions.every((p) => disabledReason(p.id));
                return (
                  <tr key={`g-${g.id}`} className={groupTint}>
                    <td
                      {...cellProps(ri, 0)}
                      role="gridcell"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setPos({ r: ri, c: 0 });
                        if (!q) fold(g.id);
                      }}
                      className={cn("sticky left-0 z-[1] cursor-pointer border-b px-3 py-2.5 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", groupTint)}
                    >
                      <span className="flex items-center gap-2">
                        {glyph(<path d="m6 4 4 4-4 4" />, cn("size-3.5 flex-none text-muted-foreground [stroke-width:1.6] transition-transform duration-[120ms] motion-reduce:transition-none", isOpen && "rotate-90"))}
                        <span className="font-semibold">{g.label}</span>
                        <span className="text-[12px] text-muted-foreground tabular-nums">
                          {n}/{ids.length}
                        </span>
                      </span>
                    </td>
                    <td
                      {...(readOnly ? cellProps(ri, 1) : {})}
                      role="gridcell"
                      aria-label={readOnly ? `${g.label} for ${editingLabel}: ${n} of ${ids.length}` : undefined}
                      onClick={() => {
                        setPos({ r: ri, c: 1 });
                        toggleGroup(g);
                      }}
                      className={cn("border-b px-2 py-2.5 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", editable && !allOff && "cursor-pointer")}
                    >
                      {readOnly ? (
                        <span className="text-[12px] text-muted-foreground tabular-nums">
                          {n}/{ids.length}
                        </span>
                      ) : (
                        <span
                          {...cellProps(ri, 1)}
                          role="checkbox"
                          aria-checked={n === ids.length && n > 0 ? true : n > 0 ? "mixed" : false}
                          aria-label={`${g.label} for ${editingLabel}, ${n} of ${ids.length}`}
                          aria-disabled={!editable || allOff || undefined}
                          className="inline-grid rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring ring-offset-2 ring-offset-card"
                        >
                          <Box checked={n === ids.length && n > 0} mixed={n > 0 && n < ids.length} disabled={allOff} />
                        </span>
                      )}
                    </td>
                    {compare?.map((role, k) => {
                      const theirs = new Set(role.permissions ?? []);
                      const m = ids.filter((id) => theirs.has(id)).length;
                      return (
                        <td key={role.id} {...cellProps(ri, 2 + k)} role="gridcell" aria-label={`${g.label} for ${role.name}: ${m} of ${ids.length}`} className="border-b px-2 py-2.5 text-center text-[12px] text-muted-foreground tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                          {m}/{ids.length}
                        </td>
                      );
                    })}
                  </tr>
                );
              }
              const p = row.perm;
              const on = has.has(p.id);
              const changed = on !== saved.has(p.id) ? (on ? "added" : "removed") : null;
              const reason = disabledReason(p.id);
              const tint = changed === "added" ? "bg-[color-mix(in_srgb,#10b981_9%,var(--card))]" : changed === "removed" ? "bg-[color-mix(in_srgb,#ef4444_8%,var(--card))]" : "bg-card";
              const box = (
                <span
                  {...cellProps(ri, 1)}
                  role="checkbox"
                  aria-checked={on}
                  aria-label={`${p.label} for ${editingLabel}`}
                  aria-disabled={!editable || !!reason || undefined}
                  className="inline-grid rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring ring-offset-2 ring-offset-card"
                >
                  <Box checked={on} disabled={!!reason} />
                </span>
              );
              return (
                <tr key={p.id} className={cn("transition-colors duration-[120ms] motion-reduce:transition-none", tint)}>
                  <td
                    {...cellProps(ri, 0)}
                    role="rowheader"
                    onClick={() => setPos({ r: ri, c: 0 })}
                    className={cn("sticky left-0 z-[1] border-b py-2.5 pr-3 pl-9 align-middle outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", tint)}
                  >
                    <span className="block font-medium">{p.label}</span>
                    {p.description && <span className="block text-[12px] text-muted-foreground">{p.description}</span>}
                    {changed && <span className="sr-only">, {changed}, not saved</span>}
                    {note?.id === p.id && (
                      <Fold open={note.open}>
                        <span className="mt-1 block text-[12px] text-muted-foreground">{note.text}</span>
                      </Fold>
                    )}
                  </td>
                  <td
                    {...(readOnly ? cellProps(ri, 1) : {})}
                    role="gridcell"
                    aria-label={readOnly ? `${p.label} for ${editingLabel}: ${on ? "granted" : "not granted"}` : undefined}
                    onClick={() => {
                      setPos({ r: ri, c: 1 });
                      togglePerm(p.id);
                    }}
                    className={cn("border-b px-2 py-2.5 text-center align-middle outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", !changed && editTint, editable && !reason && "cursor-pointer")}
                  >
                    {readOnly ? (
                      <span className={cn("inline-grid", on ? "text-foreground" : "text-muted-foreground/50")}>{on ? glyph(CHECK, "size-3.5 [stroke-width:2.2]") : glyph(<path d="M5 8h6" />, "size-3.5 [stroke-width:1.2]")}</span>
                    ) : reason ? (
                      <Tooltip content={reason}>{box}</Tooltip>
                    ) : (
                      box
                    )}
                  </td>
                  {compare?.map((role, k) => {
                    const theirs = (role.permissions ?? []).includes(p.id);
                    return (
                      <td key={role.id} {...cellProps(ri, 2 + k)} role="gridcell" aria-label={`${p.label} for ${role.name}: ${theirs ? "granted" : "not granted"}`} className="border-b px-2 py-2.5 text-center align-middle outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                        <span className={cn("inline-grid", theirs ? "text-foreground" : "text-muted-foreground/50")}>{theirs ? glyph(CHECK, "size-3.5 [stroke-width:2.2]") : glyph(<path d="M5 8h6" />, "size-3.5 [stroke-width:1.2]")}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showDiff && !readOnly && (
        <Fold open={dirty}>
          <div className="pt-3 text-[12.5px]">
            <p className="font-medium">
              <span className="text-emerald-700 dark:text-emerald-400">+{shown.added.length} {shown.added.length === 1 ? "permission" : "permissions"}</span>
              <span className="text-muted-foreground">, </span>
              <span className="text-red-700 dark:text-red-400">−{shown.removed.length}</span>
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Changes not saved">
              {shown.added.map((id) => (
                <li key={`a-${id}`} className="rounded-md bg-[color-mix(in_srgb,#10b981_12%,transparent)] px-1.5 py-0.5 text-emerald-800 dark:text-emerald-300">
                  + {permissionLabel(catalog, id)}
                </li>
              ))}
              {shown.removed.map((id) => (
                <li key={`r-${id}`} className="rounded-md bg-[color-mix(in_srgb,#ef4444_12%,transparent)] px-1.5 py-0.5 text-red-800 dark:text-red-300">
                  − {permissionLabel(catalog, id)}
                </li>
              ))}
            </ul>
          </div>
        </Fold>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </div>
  );
}

export default PermissionMatrix;
