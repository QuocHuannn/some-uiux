"use client";

import { useState } from "react";
import { Download, MoreHorizontal } from "lucide-react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { useToast } from "@/components/ui/some-uiux/toast";
import { adminAction, adminExportUrl } from "@/lib/auth/client";
import { formatDate, PROVIDER_LABEL, type AdminUser } from "./types";
import { useAdminData } from "./use-admin-data";

const LIMIT = 1000;

type Action = "events" | "promote" | "demote" | "ban" | "unban" | "revoke" | "delete";

/** Every user (newest first, up to 1,000) with search, sort, and the admin actions per row. */
export function AdminUsers({ selfId, onViewEvents }: { selfId: string; onViewEvents: (user: { id: string; email: string }) => void }) {
  const toast = useToast();
  const { data, error, reload } = useAdminData<{ total: number; users: AdminUser[] }>(`/users?limit=${LIMIT}&sort=created&dir=desc`);
  const users = data?.users ?? null;
  const total = data?.total ?? 0;
  const [confirm, setConfirm] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);

  const act = async (user: AdminUser, action: Exclude<Action, "events" | "delete"> | "delete-confirmed") => {
    const done: Record<typeof action, [string, () => Promise<unknown>]> = {
      promote: [`${user.email} is now an admin`, () => adminAction("set-role", { userId: user.id, role: "admin" })],
      demote: [`${user.email} is no longer an admin`, () => adminAction("set-role", { userId: user.id, role: "user" })],
      ban: [`${user.email} is banned and signed out`, () => adminAction("ban-user", { userId: user.id })],
      unban: [`${user.email} is unbanned`, () => adminAction("unban-user", { userId: user.id })],
      revoke: [`${user.email} is signed out everywhere`, () => adminAction("revoke-user-sessions", { userId: user.id })],
      "delete-confirmed": [`${user.email} was deleted`, () => adminAction("remove-user", { userId: user.id })],
    };
    const [message, run] = done[action];
    setBusy(true);
    try {
      await run();
      toast({ title: message, tone: "success" });
      reload();
    } catch (e) {
      toast({ title: "That didn't work", description: (e as Error).message, tone: "danger" });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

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
      width: 56,
      cell: (u) => {
        const self = u.id === selfId;
        const admin = u.role.includes("admin");
        const items: MenuItem[] = [
          { id: "events", label: "View events" },
          admin ? { id: "demote", label: "Remove admin", disabled: self } : { id: "promote", label: "Make admin" },
          u.banned ? { id: "unban", label: "Unban" } : { id: "ban", label: "Ban", disabled: self },
          { id: "revoke", label: "Sign out everywhere" },
          { id: "delete", label: "Delete user…", danger: true, disabled: self },
        ];
        return (
          <Menu
            aria-label={`Actions for ${u.email}`}
            align="end"
            items={items}
            onSelect={(item) => {
              const id = item.id as Action;
              if (id === "events") onViewEvents({ id: u.id, email: u.email });
              else if (id === "delete") setConfirm(u);
              else void act(u, id);
            }}
            trigger={<Button variant="ghost" size="sm" aria-label={`Actions for ${u.email}`} icon={<MoreHorizontal aria-hidden="true" />} disabled={busy} />}
          />
        );
      },
    },
  ];

  if (error) return <Alert tone="danger" title="Couldn't load users" action={{ label: "Retry", onClick: reload }}>{error}</Alert>;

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
        toolbar={
          <a href={adminExportUrl("users")} className={buttonClass("secondary", "sm")} download>
            <Download aria-hidden="true" />
            Export CSV
          </a>
        }
        empty={<p className="py-10 text-center text-muted-foreground">No users yet.</p>}
      />
      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        size="sm"
        title="Delete this user?"
        description={confirm ? `${confirm.email}, their sessions, linked sign-ins and events are removed for good.` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)} data-autofocus="">
              Cancel
            </Button>
            <Button variant="destructive" loading={busy} onClick={() => confirm && void act(confirm, "delete-confirmed")}>
              Delete user
            </Button>
          </>
        }
      />
    </>
  );
}
