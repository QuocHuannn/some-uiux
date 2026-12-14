"use client";

import { useState } from "react";
import { Download, MoreHorizontal } from "lucide-react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { adminExportUrl } from "@/lib/auth/client";
import { UserDrawer } from "./admin-user-drawer";
import { LoadError } from "./shared";
import { formatDate, PROVIDER_LABEL, type AdminUser, type UserDetail } from "./types";
import { useAdminData } from "./use-admin-data";
import { useUserActions, type QuickAction } from "./user-actions";

const LIMIT = 1000;

/** Every user (newest first, up to 1,000) with search, sort, the admin actions per row, and a details drawer. */
export function AdminUsers({ selfId, onViewEvents }: { selfId: string; onViewEvents: (user: { id: string; email: string }) => void }) {
  const { data, error, reload } = useAdminData<{ total: number; users: AdminUser[] }>(`/users?limit=${LIMIT}&sort=created&dir=desc`);
  const users = data?.users ?? null;
  const total = data?.total ?? 0;
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = useAdminData<UserDetail>(detailId ? `/users/${encodeURIComponent(detailId)}` : null);

  const actions = useUserActions((action, user) => {
    reload();
    if (user.id !== detailId) return;
    if (action === "remove-user") setDetailId(null);
    else detail.reload();
  });

  const columns: DataColumn<AdminUser>[] = [
    {
      id: "user",
      header: "User",
      accessor: (u) => `${u.name} ${u.email}`,
      sortable: true,
      compare: (a, b) => a.email.localeCompare(b.email),
      cell: (u) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <Avatar label={u.name || u.email} src={u.image ?? undefined} size="sm" shape="circle" decorative />
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{u.name || u.email.split("@")[0]}</span>
            <span className="truncate text-[12px] text-muted-foreground">{u.email}</span>
          </span>
        </span>
      ),
      hideable: false,
    },
    {
      id: "providers",
      header: "Sign-in",
      accessor: (u) => u.providers.map((p) => PROVIDER_LABEL[p] ?? p).join(", "),
      cell: (u) => (
        <span className="flex flex-wrap gap-1">
          {u.providers.map((p) => (
            <Badge key={p} size="sm">
              {PROVIDER_LABEL[p] ?? p}
            </Badge>
          ))}
        </span>
      ),
    },
    {
      id: "role",
      header: "Role",
      accessor: (u) => (u.banned ? "banned" : u.role),
      sortable: true,
      cell: (u) => (
        <span className="flex flex-wrap gap-1">
          {u.role.includes("admin") ? (
            <Badge size="sm" tone="accent">
              Admin
            </Badge>
          ) : (
            <span className="text-muted-foreground">User</span>
          )}
          {u.banned && (
            <Badge size="sm" tone="danger">
              Banned
            </Badge>
          )}
        </span>
      ),
    },
    { id: "createdAt", header: "Joined", accessor: "createdAt", sortable: true, cell: (u) => formatDate(u.createdAt) },
    {
      id: "lastSeen",
      header: "Last seen",
      accessor: (u) => u.lastSeen ?? "",
      sortable: true,
      cell: (u) => formatDate(u.lastSeen),
    },
    { id: "copies", header: "Copies", accessor: "copies", sortable: true, align: "end", searchable: false },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      label: "Actions",
      align: "end",
      searchable: false,
      hideable: false,
      width: 120,
      cell: (u) => {
        const self = u.id === selfId;
        const admin = u.role.includes("admin");
        const items: MenuItem[] = [
          { id: "details", label: "Details" },
          { id: "events", label: "View events" },
          admin ? { id: "demote", label: "Remove admin", disabled: self } : { id: "promote", label: "Make admin" },
          u.banned ? { id: "unban", label: "Unban" } : { id: "ban", label: "Ban…", disabled: self },
          { id: "revoke", label: "Sign out everywhere" },
          { id: "delete", label: "Delete user…", danger: true, disabled: self },
        ];
        return (
          // The row opens the drawer on click; the buttons here do their own thing.
          <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="sm" onClick={() => setDetailId(u.id)} aria-label={`Details for ${u.email}`}>
              Details
            </Button>
            <Menu
              aria-label={`Actions for ${u.email}`}
              align="end"
              items={items}
              onSelect={(item) => {
                const id = item.id;
                if (id === "details") setDetailId(u.id);
                else if (id === "events") onViewEvents({ id: u.id, email: u.email });
                else if (id === "ban") actions.askBan(u);
                else if (id === "delete") actions.askDelete(u);
                else void actions.run(u, id as QuickAction);
              }}
              trigger={<Button variant="ghost" size="sm" aria-label={`Actions for ${u.email}`} icon={<MoreHorizontal aria-hidden="true" />} disabled={actions.busy} />}
            />
          </span>
        );
      },
    },
  ];

  if (error) return <LoadError what="users" error={error} retry={reload} />;

  return (
    <>
      <DataTable
        rows={users ?? []}
        loading={users === null}
        columns={columns}
        getRowId={(u) => u.id}
        title={total > LIMIT ? `Users (newest ${LIMIT} of ${total})` : "Users"}
        titleAs="h2"
        noun={["user", "users"]}
        defaultSort={[{ id: "createdAt", desc: true }]}
        pageSize={25}
        onRowClick={(u) => setDetailId(u.id)}
        toolbar={
          <a href={adminExportUrl("users")} className={buttonClass("secondary", "sm")} download>
            <Download aria-hidden="true" />
            Export CSV
          </a>
        }
        empty={<p className="py-10 text-center text-muted-foreground">No users yet.</p>}
      />
      <UserDrawer
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        data={detail.data}
        error={detail.error}
        reload={detail.reload}
        selfId={selfId}
        actions={actions}
        onChanged={reload}
        onViewEvents={(u) => {
          setDetailId(null);
          onViewEvents(u);
        }}
      />
      {actions.dialogs}
    </>
  );
}
