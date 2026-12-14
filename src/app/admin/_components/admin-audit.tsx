"use client";

import { useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { adminGet } from "@/lib/auth/client";
import { LoadError } from "./shared";
import { formatTime, type AuditEntry, type AuditPage } from "./types";
import { useAdminData } from "./use-admin-data";

const PAGE = 100;
const DAY = 86_400;

/** An action in plain words, with a tone for its badge. */
function describe(e: AuditEntry): { label: string; tone: BadgeTone } {
  switch (e.action) {
    case "set-role":
      return e.detail?.role === "admin" ? { label: "Made admin", tone: "accent" } : { label: "Removed admin", tone: "neutral" };
    case "ban-user":
      return { label: "Banned", tone: "danger" };
    case "unban-user":
      return { label: "Unbanned", tone: "success" };
    case "revoke-user-sessions":
      return { label: "Signed out everywhere", tone: "warning" };
    case "revoke-session":
      return { label: "Signed out a session", tone: "warning" };
    case "remove-user":
      return { label: "Deleted user", tone: "danger" };
    case "export":
      return { label: "Exported CSV", tone: "info" };
    default:
      return { label: e.action, tone: "neutral" };
  }
}

function lengthText(seconds: unknown): string {
  if (typeof seconds !== "number" || seconds <= 0) return "permanent";
  const days = Math.round(seconds / DAY);
  return days >= 1 ? `${days} ${days === 1 ? "day" : "days"}` : `${Math.round(seconds / 3600)} h`;
}

function detailText(e: AuditEntry): string {
  const d = e.detail;
  if (!d) return "";
  if (e.action === "ban-user") return [lengthText(d.expiresIn), typeof d.reason === "string" && d.reason ? `“${d.reason}”` : ""].filter(Boolean).join(" · ");
  if (e.action === "export") return typeof d.table === "string" ? `${d.table} table` : "";
  if (e.action === "set-role") return typeof d.role === "string" ? `role: ${d.role}` : "";
  if (e.action === "revoke-session") return "";
  return Object.entries(d)
    .map(([k, v]) => `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`)
    .join(" · ");
}

/** What admins did, newest first, in pages of 100. */
export function AdminAudit() {
  const path = `/audit?limit=${PAGE}`;
  const first = useAdminData<AuditPage>(path);
  const [older, setOlder] = useState<{ entries: AuditEntry[]; next: number | null; from: AuditPage | null }>({ entries: [], next: null, from: null });
  const [more, setMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  // Older pages belong to the first page they continue; a reload of the first page drops them.
  const extra = older.from !== null && older.from === first.data ? older : null;
  const entries = first.data ? [...first.data.entries, ...(extra?.entries ?? [])] : null;
  const next = extra ? extra.next : (first.data?.nextBefore ?? null);

  const loadMore = async () => {
    if (next === null || !first.data) return;
    const from = first.data;
    setMore(true);
    setMoreError(null);
    try {
      const d = await adminGet<AuditPage>(`${path}&before=${next}`);
      setOlder({ from, entries: [...(extra?.entries ?? []), ...d.entries], next: d.nextBefore });
    } catch (e) {
      setMoreError((e as Error).message);
    } finally {
      setMore(false);
    }
  };

  const columns: DataColumn<AuditEntry>[] = [
    { id: "createdAt", header: "Time", accessor: "createdAt", sortable: true, searchable: false, cell: (e) => <time dateTime={e.createdAt}>{formatTime(e.createdAt)}</time> },
    {
      id: "action",
      header: "Action",
      accessor: (e) => describe(e).label,
      sortable: true,
      cell: (e) => {
        const a = describe(e);
        return (
          <Badge size="sm" tone={a.tone}>
            {a.label}
          </Badge>
        );
      },
    },
    { id: "target", header: "Target", accessor: (e) => e.targetEmail ?? "", cell: (e) => <span className="block max-w-[16rem] truncate">{e.targetEmail ?? <span className="text-muted-foreground">–</span>}</span> },
    { id: "detail", header: "Detail", accessor: detailText, cell: (e) => <span className="text-muted-foreground">{detailText(e)}</span> },
    { id: "actor", header: "Admin", accessor: (e) => e.actorEmail ?? "", cell: (e) => <span className="block max-w-[16rem] truncate">{e.actorEmail ?? <span className="text-muted-foreground">Deleted admin</span>}</span> },
  ];

  if (first.error) return <LoadError what="the audit log" error={first.error} retry={first.reload} />;

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        rows={entries ?? []}
        loading={entries === null}
        columns={columns}
        getRowId={(e) => String(e.id)}
        title="Audit log"
        titleAs="h2"
        noun={["entry", "entries"]}
        pageSize={50}
        empty={<p className="py-10 text-center text-muted-foreground">No admin actions recorded yet.</p>}
      />
      {moreError && <LoadError what="older entries" error={moreError} retry={() => void loadMore()} />}
      {next !== null && (
        <Button variant="secondary" className="self-center" loading={more} onClick={() => void loadMore()}>
          Load older entries
        </Button>
      )}
    </div>
  );
}
