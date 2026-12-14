"use client";
/** @registry name="content-table" type="block" title="Content Table" description="The posts list of a CMS: search, filter chips with counts, and bulk Publish, Schedule and Archive through one async callback with a pending state and an error line." */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DatePicker } from "@/components/ui/some-uiux/date-picker";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { ACTION_META, STATUS_META, STATUS_ORDER, age, applies, bulkSummary, coverOf, formatDay, formatWhen, layoutFor, plural, type BulkAction, type Post } from "./content-table-utils";

export type { Post, PostStatus, PostAuthor, BulkAction } from "./content-table-utils";

export interface ContentTableProps {
  /** The posts. */
  posts: Post[];
  /** Publish, schedule or archive. Return a promise: the button is pending until it settles, and a rejection shows its message under the table. Only posts the action applies to are sent. */
  onBulk?: (action: BulkAction, ids: string[], options: { at?: number }) => Promise<unknown> | void;
  /** A row was clicked or opened with Enter. */
  onOpen?: (post: Post) => void;
  /** Shows New post in the toolbar and in the empty state. */
  onCreate?: () => void;
  /** Shows placeholder rows. */
  loading?: boolean;
  /** Fixes the clock the ages count from, for tests and screenshots. */
  now?: number;
  /** Replaces the state of a table with no posts. */
  empty?: ReactNode;
  /** Names the table. */
  "aria-label"?: string;
  className?: string;
}

const PlusGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const DocGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4.5 2.5h4.8l2.7 2.7v8.3h-7.5zM9 2.5v3h3M6 8.5h4M6 11h4" />
  </svg>
);

/** Width of an element, kept up to date. 0 until measured. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export function ContentTable({ posts, onBulk, onOpen, onCreate, loading = false, now: nowProp, empty, "aria-label": ariaLabel = "Posts", className }: ContentTableProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [clock, setClock] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setClock(Date.now()), []);
  const now = nowProp ?? clock;
  const layout = layoutFor(width);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState<BulkAction | null>(null);
  const [result, setResult] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [at, setAt] = useState<Date | null>(null);

  const reach = layout.phone ? 236 : 370 + (layout.author ? 150 : 0) + (layout.tags ? 160 : 0);
  const titleWidth = Math.max(120, (width || 676) - reach);

  const columns = useMemo<DataColumn<Post>[]>(() => {
    const cols: DataColumn<Post>[] = [
      {
        id: "title",
        header: "Title",
        label: "Title",
        accessor: (p) => `${p.title} ${p.slug}`,
        sortable: true,
        variant: "text",
        hideable: false,
        compare: (a, b) => a.title.localeCompare(b.title),
        cell: (p) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen?.(p);
            }}
            className={cn("flex min-w-0 items-center gap-2.5 rounded-md text-left", focusRing)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt={p.cover?.alt ?? ""} loading="lazy" src={coverOf(p)} className="size-9 flex-none rounded-md bg-muted object-cover ring-1 ring-border" />
            <div className="flex min-w-0 flex-col" style={{ maxWidth: titleWidth }}>
              <span className="truncate font-medium text-foreground" title={p.title}>
                {p.title}
              </span>
              {layout.phone ? (
                <span className="truncate text-[11.5px] text-muted-foreground">
                  {p.author.name}
                  {now !== null && ` · ${age(p.updatedAt, now)}`}
                </span>
              ) : (
                <span className="truncate font-mono text-[11.5px] text-muted-foreground">/{p.slug}</span>
              )}
            </div>
          </button>
        ),
      },
      {
        id: "status",
        header: "Status",
        label: "Status",
        accessor: "status",
        sortable: true,
        variant: "select",
        options: STATUS_ORDER.map((s) => ({ value: s, label: STATUS_META[s].label })),
        compare: (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status),
        cell: (p) => (
          <span className="inline-flex flex-col items-start gap-0.5">
            <Badge size="sm" dot tone={STATUS_META[p.status].tone}>
              {STATUS_META[p.status].label}
            </Badge>
            {p.status === "scheduled" && p.scheduledAt !== undefined && (
              <span className="text-[11.5px] whitespace-nowrap text-muted-foreground" title={formatWhen(p.scheduledAt)}>
                {layout.phone ? formatDay(p.scheduledAt) : formatWhen(p.scheduledAt)}
              </span>
            )}
          </span>
        ),
      },
    ];
    if (layout.author && !layout.phone)
      cols.push({
        id: "author",
        header: "Author",
        label: "Author",
        accessor: (p) => p.author.name,
        sortable: true,
        variant: "select",
        cell: (p) => (
          <span className="inline-flex items-center gap-2">
            <Avatar size="xs" shape="circle" label={p.author.name} src={p.author.avatar} decorative />
            <span className="text-foreground">{p.author.name}</span>
          </span>
        ),
      });
    if (layout.tags && !layout.phone)
      cols.push({
        id: "tags",
        header: "Tags",
        label: "Tags",
        accessor: (p) => p.tags,
        variant: "select",
        cell: (p) => (
          <span className="inline-flex items-center gap-1">
            {p.tags.slice(0, 2).map((t) => (
              <Badge key={t} size="sm">
                {t}
              </Badge>
            ))}
            {p.tags.length > 2 && <span className="text-[11.5px] text-muted-foreground">+{p.tags.length - 2}</span>}
          </span>
        ),
      });
    if (!layout.phone)
      cols.push({
        id: "updated",
        header: "Updated",
        label: "Updated",
        accessor: "updatedAt",
        sortable: true,
        align: "end",
        hideable: false,
        cell: (p) => <span className="whitespace-nowrap text-muted-foreground tabular-nums">{now === null ? "" : age(p.updatedAt, now)}</span>,
      });
    return cols;
  }, [layout.phone, layout.author, layout.tags, titleWidth, now, onOpen]);

  const run = async (action: BulkAction, ids: string[], skipped: number, options: { at?: number } = {}) => {
    if (ids.length === 0) {
      setResult({ kind: "ok", text: bulkSummary(action, 0, skipped) });
      return;
    }
    setPending(action);
    setResult(null);
    try {
      await onBulk?.(action, ids, options);
      setSelected([]);
      setScheduleOpen(false);
      setAt(null);
      setResult({ kind: "ok", text: bulkSummary(action, ids.length, skipped) });
    } catch (e) {
      setResult({ kind: "error", text: e instanceof Error && e.message ? e.message : `Could not ${ACTION_META[action].verb} the posts.` });
    } finally {
      setPending(null);
    }
  };

  const toolbar = onCreate ? (
    <Button size="sm" icon={<PlusGlyph />} onClick={onCreate}>
      New post
    </Button>
  ) : undefined;

  const emptyState =
    posts.length === 0
      ? (empty ?? (
          <Empty
            icon={<DocGlyph />}
            title="No posts yet"
            description="Write the first one. Drafts save as you type and stay private until you publish."
            actions={
              onCreate ? (
                <Button size="sm" icon={<PlusGlyph />} onClick={onCreate}>
                  New post
                </Button>
              ) : undefined
            }
          />
        ))
      : undefined;

  return (
    <div ref={ref} data-slot="content-table" className={cn("flex min-w-0 flex-col gap-3", className)}>
      <DataTable
        rows={posts}
        columns={columns}
        getRowId={(p) => p.id}
        aria-label={ariaLabel}
        selectable
        selected={selected}
        onSelectedChange={(ids) => {
          setSelected(ids);
          if (result?.kind === "ok") setResult(null);
        }}
        filterBar
        pageSize={10}
        pageSizes={[10, 25, 50]}
        defaultSort={[{ id: "updated", desc: true }]}
        controls={!layout.phone}
        loading={loading}
        empty={emptyState}
        toolbar={toolbar}
        onRowClick={onOpen}
        bulkNoun={["post", "posts"]}
        bulkActions={({ rows }) => {
          const split = (action: BulkAction) => {
            const ids = rows.filter((r) => applies(action, r)).map((r) => r.id);
            return { ids, skipped: rows.length - ids.length };
          };
          const busy = pending !== null;
          return (
            <>
              <Button size="sm" variant="secondary" loading={pending === "publish"} disabled={busy && pending !== "publish"} onClick={() => run("publish", split("publish").ids, split("publish").skipped)}>
                Publish
              </Button>
              <Popover
                open={scheduleOpen}
                onOpenChange={setScheduleOpen}
                align="center"
                side="top"
                aria-label="Schedule posts"
                className="w-[308px] p-0"
                trigger={
                  <Button size="sm" variant="secondary" loading={pending === "schedule"} disabled={busy && pending !== "schedule"}>
                    Schedule
                  </Button>
                }
              >
                <div className="flex flex-col gap-2 p-3">
                  <p className="text-[13px] text-muted-foreground">Choose when the {plural(rows.length, "post")} go live.</p>
                  <DatePicker variant="inline" time quickPicks={false} min={now === null ? undefined : new Date(now)} value={at} onValueChange={setAt} className="w-full" />
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!at || busy}
                    onClick={() => at && run("schedule", split("schedule").ids, split("schedule").skipped, { at: at.getTime() })}
                  >
                    {at ? `Schedule for ${formatWhen(at.getTime())}` : "Pick a time"}
                  </Button>
                </div>
              </Popover>
              <Button size="sm" variant="secondary" loading={pending === "archive"} disabled={busy && pending !== "archive"} onClick={() => run("archive", split("archive").ids, split("archive").skipped)}>
                Archive
              </Button>
            </>
          );
        }}
      />
      <div aria-live="polite" className="empty:hidden">
        {result?.kind === "ok" && <p className="px-1 text-[12.5px] text-muted-foreground">{result.text}</p>}
      </div>
      {result?.kind === "error" && (
        <p role="alert" className="px-1 text-[12.5px] text-red-700 dark:text-red-300">
          {result.text}
        </p>
      )}
    </div>
  );
}

export default ContentTable;
