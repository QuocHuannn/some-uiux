"use client";

import { useState } from "react";
import { Download, X } from "lucide-react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Select } from "@/components/ui/some-uiux/select";
import { adminExportUrl, adminGet } from "@/lib/auth/client";
import { EVENT_LABEL, formatTime, itemHref, PROVIDER_LABEL, type AdminEvent, type EventType } from "./types";
import { useAdminData } from "./use-admin-data";

const PAGE = 200;
const TONE: Record<EventType, BadgeTone> = { sign_in: "info", copy_code: "success", star_prompt_shown: "neutral", star_prompt_clicked: "warning" };
const TYPE_OPTIONS = [{ value: "", label: "All events" }, ...Object.entries(EVENT_LABEL).map(([value, label]) => ({ value, label }))];

/** The event log, newest first, filtered by type and by one user, in pages of 200. */
export function AdminEvents({ user, onUserChange }: { user: { id: string; email: string } | null; onUserChange: (user: { id: string; email: string } | null) => void }) {
  const [type, setType] = useState("");
  const q = new URLSearchParams({ limit: String(PAGE) });
  if (type) q.set("type", type);
  if (user) q.set("user", user.id);
  const path = `/events?${q}`;
  const first = useAdminData<{ events: AdminEvent[]; nextBefore: number | null }>(path);
  // Older pages, fetched on demand, for the current filters only.
  const [older, setOlder] = useState<{ path: string; events: AdminEvent[]; next: number | null }>({ path: "", events: [], next: null });
  const [more, setMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const extra = older.path === path ? older : null;
  const events = first.data ? [...first.data.events, ...(extra?.events ?? [])] : null;
  const next = extra ? extra.next : (first.data?.nextBefore ?? null);
  const error = first.error ?? moreError;

  const loadMore = async () => {
    if (next === null) return;
    setMore(true);
    setMoreError(null);
    try {
      const d = await adminGet<{ events: AdminEvent[]; nextBefore: number | null }>(`${path}&before=${next}`);
      setOlder({ path, events: [...(extra?.events ?? []), ...d.events], next: d.nextBefore });
    } catch (e) {
      setMoreError((e as Error).message);
    } finally {
      setMore(false);
    }
  };

  const columns: DataColumn<AdminEvent>[] = [
    { id: "createdAt", header: "Time", accessor: "createdAt", sortable: true, cell: (e) => <time dateTime={e.createdAt}>{formatTime(e.createdAt)}</time>, searchable: false },
    {
      id: "type",
      header: "Event",
      accessor: (e) => EVENT_LABEL[e.type],
      sortable: true,
      cell: (e) => (
        <Badge size="sm" tone={TONE[e.type]}>
          {EVENT_LABEL[e.type]}
        </Badge>
      ),
    },
    {
      id: "user",
      header: "User",
      accessor: (e) => e.email ?? "",
      cell: (e) =>
        e.userId && e.email ? (
          <button type="button" className="max-w-[16rem] truncate text-left underline decoration-foreground/25 underline-offset-[3px] hover:decoration-foreground" onClick={() => onUserChange({ id: e.userId!, email: e.email! })}>
            {e.email}
          </button>
        ) : (
          <span className="text-muted-foreground">Deleted user</span>
        ),
    },
    {
      id: "detail",
      header: "Detail",
      accessor: (e) => [e.item, e.kind, e.provider].filter(Boolean).join(" "),
      cell: (e) =>
        e.type === "copy_code" ? (
          <span>
            <a href={itemHref(e.item ?? "")} className="font-medium hover:underline">
              {e.item}
            </a>
            <span className="text-muted-foreground"> · {e.kind}</span>
          </span>
        ) : e.type === "sign_in" ? (
          <span className="text-muted-foreground">with {PROVIDER_LABEL[e.provider ?? ""] ?? e.provider}</span>
        ) : null,
    },
  ];

  const exportParams: Record<string, string> = {};
  if (type) exportParams.type = type;
  if (user) exportParams.user = user.id;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-[13px]">
          <span className="text-muted-foreground">Show</span>
          <Select size="sm" value={type} onChange={(e) => setType(e.target.value)} options={TYPE_OPTIONS} className="w-48" />
        </label>
        {user && (
          <Badge size="md" className="gap-1.5 pr-1">
            User: {user.email}
            <button type="button" aria-label={`Clear the filter for ${user.email}`} onClick={() => onUserChange(null)} className="grid size-5 place-items-center rounded hover:bg-foreground/10">
              <X aria-hidden="true" className="size-3" />
            </button>
          </Badge>
        )}
        <a href={adminExportUrl("events", exportParams)} className={buttonClass("secondary", "sm", false, "ml-auto")} download>
          <Download aria-hidden="true" />
          Export CSV
        </a>
      </div>
      {error ? (
        <Alert tone="danger" title="Couldn't load events">
          {error}
        </Alert>
      ) : (
        <DataTable
          rows={events ?? []}
          loading={events === null}
          columns={columns}
          getRowId={(e) => String(e.id)}
          title="Events"
          titleAs="h2"
          noun={["event", "events"]}
          pageSize={50}
          empty={<p className="py-10 text-center text-muted-foreground">No events match.</p>}
        />
      )}
      {next !== null && (
        <Button variant="secondary" className="self-center" loading={more} onClick={() => void loadMore()}>
          Load older events
        </Button>
      )}
    </div>
  );
}
