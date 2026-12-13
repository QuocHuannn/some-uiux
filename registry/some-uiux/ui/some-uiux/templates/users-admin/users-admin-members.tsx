"use client";
/** @registry part-of="template-users-admin" */
/**
 * The Members view of UsersAdminTemplate: saved views as tabs, a search, filter chips for role, status and team, the
 * members table with inline role edit, bulk actions for the selection, and Export / Invite in the header.
 *
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) features/users/users-page.tsx
 * and kit/data-table/view-tabs.tsx @89c1565.
 */
import { useMemo, useState, useSyncExternalStore } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, applyFilters, isActiveFilter, type DataColumn, type FilterState, type SortRule } from "@/components/ui/some-uiux/data-table/data-table";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Select } from "@/components/ui/some-uiux/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import type { Role } from "@/components/ui/some-uiux/roles-permissions/roles-permissions";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SEAT_LIMIT, TEAMS, type Member, type MemberStatus } from "./users-admin-data";
import { ICON, STATUS_LABEL, SaveViewDialog, StatusBadge, glyph, relTime } from "./users-admin-parts";

export interface SavedView {
  id: string;
  label: string;
  filters: FilterState;
  query: string;
  builtIn?: boolean;
}

export const BUILT_IN_VIEWS: SavedView[] = [
  { id: "all", label: "All members", filters: {}, query: "", builtIn: true },
  { id: "admins", label: "Admins", filters: { role: { kind: "select", values: ["owner", "admin"] } }, query: "", builtIn: true },
  { id: "invited", label: "Invited", filters: { status: { kind: "select", values: ["invited"] } }, query: "", builtIn: true },
  { id: "suspended", label: "Suspended", filters: { status: { kind: "select", values: ["suspended"] } }, query: "", builtIn: true },
];

/** The filters as a comparable string: only active ones, values sorted. */
function snapshotKey(filters: FilterState, query: string) {
  const active = Object.entries(filters)
    .filter(([, f]) => isActiveFilter(f))
    .map(([k, f]) => [k, f.kind === "select" ? [...f.values].sort() : f] as const)
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([active, query.trim().toLowerCase()]);
}

const matchQuery = (x: Member, q: string) => {
  const s = q.trim().toLowerCase();
  return !s || x.name.toLowerCase().includes(s) || x.email.toLowerCase().includes(s) || x.team.toLowerCase().includes(s);
};

const NARROW = "(max-width: 767px)";
const subscribeNarrow = (cb: () => void) => {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export interface MembersViewProps {
  members: Member[];
  roles: Role[];
  /** Why this member cannot be changed (owner, yourself), or null. */
  lockReason: (m: Member) => string | null;
  onOpen: (m: Member) => void;
  onInvite: () => void;
  onExport: (rows: Member[]) => void;
  onRole: (ids: string[], role: string) => void;
  onStatus: (ids: string[], status: MemberStatus) => void;
  onRemove: (ids: string[]) => void;
  onResend: (m: Member) => void;
}

export function MembersView({ members, roles, lockReason, onOpen, onInvite, onExport, onRole, onStatus, onRemove, onResend }: MembersViewProps) {
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const [views, setViews] = useState<SavedView[]>(BUILT_IN_VIEWS);
  const [filters, setFilters] = useState<FilterState>({});
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortRule[]>([{ id: "lastActive", desc: true }]);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const key = snapshotKey(filters, query);
  const current = views.find((v) => snapshotKey(v.filters, v.query) === key);
  const custom = !current;
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? id;
  const assignable = roles.filter((r) => !r.locked);

  const matchView = (v: SavedView) => applyFilters(members, v.filters, (id) => (row: Member) => row[id as keyof Member]).filter((x) => matchQuery(x, v.query));
  const shownRows = useMemo(() => applyFilters(members, filters, (id) => (row: Member) => row[id as keyof Member]).filter((x) => matchQuery(x, query)), [members, filters, query]);

  // Stable while the query is, so the table keeps its page when something else re-renders.
  const rowFilter = useMemo(() => (query.trim() ? (x: Member) => matchQuery(x, query) : undefined), [query]);
  const seats = members.filter((x) => x.status === "active").length;
  const invited = members.filter((x) => x.status === "invited").length;

  const applyView = (v: SavedView) => {
    setFilters(v.filters);
    setQuery(v.query);
    setSelected([]);
  };

  const columns = useMemo<DataColumn<Member>[]>(
    () => [
      {
        id: "name",
        header: "Member",
        accessor: "name",
        sortable: true,
        hideable: false,
        width: narrow ? 200 : 260,
        cell: (x) => (
          <button type="button" onClick={() => onOpen(x)} className={cn("-mx-1 flex max-w-full min-w-0 items-center gap-2.5 rounded-[8px] px-1 py-0.5 text-left", focusRing)}>
            <Avatar label={x.name} size="sm" shape="circle" decorative />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium hover:underline">{x.name}</span>
              <span className="truncate text-[12px] text-muted-foreground">{x.email}</span>
            </span>
          </button>
        ),
      },
      {
        id: "role",
        header: "Role",
        accessor: "role",
        label: "Role",
        variant: "select",
        options: roles.map((r) => ({ value: r.id, label: r.name })),
        sortable: true,
        compare: (a, b) => roles.findIndex((r) => r.id === a.role) - roles.findIndex((r) => r.id === b.role),
        width: 168,
        cell: (x) =>
          lockReason(x) ? (
            <span className="flex items-center gap-1.5 px-1 text-muted-foreground" title={lockReason(x) ?? undefined}>
              {roleName(x.role)}
              {glyph(ICON.lock, "size-3")}
              <span className="sr-only">, cannot be changed</span>
            </span>
          ) : (
            <Select
              aria-label={`Role of ${x.name}`}
              size="sm"
              value={x.role}
              onChange={(e) => onRole([x.id], e.target.value)}
              options={assignable.map((r) => ({ value: r.id, label: r.name }))}
              className="w-[9.5rem]"
            />
          ),
      },
      {
        id: "status",
        header: "Status",
        accessor: "status",
        label: "Status",
        variant: "select",
        options: (["active", "invited", "suspended"] as const).map((s) => ({ value: s, label: STATUS_LABEL[s] })),
        sortable: true,
        width: 124,
        cell: (x) => <StatusBadge status={x.status} />,
      },
      {
        id: "team",
        header: "Team",
        accessor: "team",
        label: "Team",
        variant: "select",
        options: TEAMS.map((t) => ({ value: t, label: t })),
        sortable: true,
        defaultHidden: narrow,
        width: 128,
      },
      {
        id: "twoStep",
        header: "Two-step",
        label: "Two-step sign-in",
        accessor: (x) => (x.status === "invited" ? "" : x.twoStep ? "On" : "Off"),
        defaultHidden: narrow,
        width: 104,
        cell: (x) =>
          x.status === "invited" ? (
            <span className="text-muted-foreground">–</span>
          ) : (
            <Badge size="sm" variant="outline" tone={x.twoStep ? "neutral" : "warning"}>
              {x.twoStep ? "On" : "Off"}
            </Badge>
          ),
      },
      {
        id: "lastActive",
        header: "Last active",
        accessor: (x) => x.lastActiveAt ?? 0,
        sortable: true,
        searchable: false,
        defaultHidden: narrow,
        width: 128,
        cell: (x) => <span className="text-muted-foreground">{x.status === "invited" ? "Not yet" : relTime(x.lastActiveAt)}</span>,
      },
      {
        id: "joined",
        header: "Joined",
        accessor: "joinedAt",
        sortable: true,
        searchable: false,
        defaultHidden: true,
        width: 120,
        cell: (x) => <span className="text-muted-foreground">{relTime(x.joinedAt)}</span>,
      },
      {
        id: "actions",
        header: <span className="sr-only">Actions</span>,
        label: "Actions",
        hideable: false,
        searchable: false,
        align: "end",
        width: 56,
        cell: (x) => {
          const locked = lockReason(x);
          return (
            <Menu
              aria-label={`Actions for ${x.name}`}
              align="end"
              trigger={
                <button type="button" aria-label={`Actions for ${x.name}`} className="grid size-7 place-items-center rounded-[8px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-9">
                  {glyph(ICON.more, "size-4 [stroke-width:2.4]")}
                </button>
              }
              items={[
                { id: "open", label: "Open profile" },
                ...(x.status === "invited" ? [{ id: "resend", label: "Resend invitation" }] : []),
                ...(x.status === "active" ? [{ id: "suspend", label: "Suspend", disabled: Boolean(locked) }] : []),
                ...(x.status === "suspended" ? [{ id: "reactivate", label: "Reactivate" }] : []),
                { id: "remove", label: x.status === "invited" ? "Revoke invitation" : "Remove from workspace", danger: true, disabled: Boolean(locked) },
              ]}
              onSelect={(item) => {
                if (item.id === "open") onOpen(x);
                else if (item.id === "resend") onResend(x);
                else if (item.id === "suspend") onStatus([x.id], "suspended");
                else if (item.id === "reactivate") onStatus([x.id], "active");
                else if (item.id === "remove") onRemove([x.id]);
              }}
            />
          );
        },
      },
    ],
    // The handlers come from the page and only read current state through their arguments.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roles, narrow, members],
  );

  return (
    <div className="flex w-full flex-col gap-5 px-4 pt-6 pb-10 sm:px-6">
      <header className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[19px] leading-6 font-semibold tracking-[-0.01em]">Members</h1>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="secondary" size="sm" icon={glyph(ICON.download)} onClick={() => onExport(shownRows)} disabled={shownRows.length === 0}>
              Export<span className="sr-only"> {shownRows.length} members as CSV</span>
            </Button>
            <Button size="sm" icon={glyph(ICON.plus)} onClick={onInvite}>
              Invite
            </Button>
          </div>
        </div>
        <p className="text-[14px] leading-[22px] text-muted-foreground">
          {members.length} people in Halden{invited > 0 ? `, ${invited} waiting to join` : ""}.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border bg-card px-4 py-3">
        <div className="flex min-w-[12rem] flex-1 items-center gap-3">
          <Progress aria-label="Seats used" value={seats} max={SEAT_LIMIT} size="sm" valueLabel="none" tone={seats >= SEAT_LIMIT ? "warning" : "neutral"} className="max-w-xs flex-1" />
          <span className="text-[13px] tabular-nums">
            <span className="font-medium">{seats}</span>
            <span className="text-muted-foreground"> of {SEAT_LIMIT} seats used</span>
          </span>
        </div>
        <p className="text-[12.5px] text-muted-foreground">Invited people take a seat when they sign in. Suspended people do not use one.</p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 sm:shadow-[inset_0_-1px_0_var(--border)]">
          <Tabs value={current?.id ?? ""} onValueChange={(id) => applyView(views.find((v) => v.id === id)!)} variant="underline" className="min-w-0 max-w-full">
            <TabsList aria-label="Saved views" flush className="sm:[&>div]:shadow-none">
              {views.map((v) => (
                <TabsTrigger key={v.id} value={v.id} badge={<Badge size="sm" shape="pill">{matchView(v).length}</Badge>}>
                  {v.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex w-full items-center gap-2 pb-2 sm:w-auto">
            <Input size="sm" type="search" icon={glyph(ICON.search)} aria-label="Search members" placeholder="Search name, email, team" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 sm:w-60 sm:flex-none" />
            {custom && (
              <Button size="sm" variant="ghost" icon={glyph(ICON.bookmark)} onClick={() => setSaving(true)} className="shrink-0">
                Save view
              </Button>
            )}
            {current && !current.builtIn && (
              <Button
                size="sm"
                variant="ghost"
                icon={glyph(ICON.close)}
                className="shrink-0"
                onClick={() => {
                  setViews((vs) => vs.filter((v) => v.id !== current.id));
                  applyView(BUILT_IN_VIEWS[0]);
                }}
              >
                Delete view
              </Button>
            )}
          </div>
        </div>

        <DataTable
          key={narrow ? "narrow" : "wide"}
          aria-label="Members"
          rows={members}
          columns={columns}
          getRowId={(x) => x.id}
          search={false}
          filterBar
          filters={filters}
          onFiltersChange={(f) => {
            setFilters(f);
            setSelected([]);
          }}
          rowFilter={rowFilter}
          sort={sort}
          onSortChange={setSort}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          bulkNoun={["member", "members"]}
          pageSize={10}
          pageSizes={[10, 25, 50]}
          rowClassName={(x) => (x.status === "suspended" ? "text-muted-foreground" : undefined)}
          empty={
            <div className="flex flex-col items-center gap-3">
              <span>No members match these filters.</span>
              <Button size="sm" variant="secondary" onClick={() => applyView(BUILT_IN_VIEWS[0])}>
                Show all members
              </Button>
            </div>
          }
          bulkActions={({ ids, clear }) => (
            <>
              <Menu
                aria-label="Change role"
                side="top"
                items={assignable.map((r) => ({ id: r.id, label: r.name }))}
                onSelect={(item) => {
                  onRole(ids, item.id);
                  clear();
                }}
                trigger={
                  <Button size="sm" variant="secondary" icon={glyph(ICON.roles)}>
                    Change role
                  </Button>
                }
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  onStatus(ids, "suspended");
                  clear();
                }}
              >
                Suspend
              </Button>
              <Button size="sm" variant="secondary" icon={glyph(ICON.download)} onClick={() => onExport(members.filter((x) => ids.includes(x.id)))}>
                Export
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="text-red-700 dark:text-red-400"
                onClick={() => {
                  onRemove(ids);
                  clear();
                }}
              >
                Remove
              </Button>
            </>
          )}
        />
      </div>

      <SaveViewDialog
        open={saving}
        onOpenChange={setSaving}
        taken={views.map((v) => v.label)}
        onSave={(label) => {
          const id = `view-${views.length + 1}-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
          setViews((vs) => [...vs, { id, label, filters, query }]);
          setSaving(false);
        }}
      />
    </div>
  );
}
