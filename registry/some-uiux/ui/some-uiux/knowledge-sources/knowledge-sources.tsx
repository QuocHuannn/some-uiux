"use client";

import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Sparkline } from "@/components/ui/some-uiux/chart/sparkline";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { Fold } from "@/lib/some-uiux/motion";
import { cn, dateText } from "@/lib/some-uiux/utils";

export type KnowledgeStatus = "ready" | "queued" | "indexing" | "failed" | "paused";

export interface KnowledgeSource {
  id: string;
  name: string;
  kind: "upload" | "connector";
  /** A name with a logo in the icon set (Drive, S3...). */
  connector?: string;
  detail?: string;
  status: KnowledgeStatus;
  /** 0 to 1. Indexing without it shows an indeterminate bar. */
  progress?: number;
  chunks: number;
  /** ms since epoch; undefined = never synced. */
  lastSyncAt?: number;
  error?: string;
}

export interface KnowledgeSourcesProps {
  sources: KnowledgeSource[];
  /** Names in the Add source menu. */
  connectors?: string[];
  /** Adds "Upload files" to the menu and opens the file picker. */
  onUpload?: (files: File[]) => void;
  accept?: string;
  onConnect?: (connector: string) => void;
  onResync?: (id: string) => void;
  onRetry?: (id: string) => void;
  /** Adds "Remove source" to the row menu. */
  onRemove?: (source: KnowledgeSource) => void;
  /** Total chunks per day, oldest first. */
  history?: number[];
  /** Default the clock, read after mount: server HTML shows the day of the last sync until then. */
  now?: Date | number | string;
  title?: ReactNode;
  className?: string;
}

const STATUS_WORD: Record<KnowledgeStatus, string> = { ready: "Ready", queued: "Queued", indexing: "Indexing", failed: "Failed", paused: "Paused" };

export function compactCount(n: number): string {
  if (n < 1000) return String(Math.round(n));
  const k = Math.round(n / 100) / 10;
  return `${String(k).replace(/\.0$/, "")}k`;
}

/** "2 h ago"; without a clock yet the day in UTC, "Dec 8". */
export function syncedAgo(at: number | undefined, now: number | null): string {
  if (at === undefined) return "Never synced";
  if (now === null) return dateText(new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), at);
  const mins = Math.floor((now - at) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} h ago`;
  if (h < 48) return "yesterday";
  return `${Math.floor(h / 24)} days ago`;
}

const noSubscribe = () => () => {};
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const PlusIcon = () => (
  <svg viewBox="0 0 16 16" {...stroke} aria-hidden="true">
    <path d="M8 3.25v9.5M3.25 8h9.5" />
  </svg>
);
const ResyncIcon = () => (
  <svg viewBox="0 0 16 16" {...stroke} aria-hidden="true">
    <path d="M13 8a5 5 0 0 1-8.7 3.4M3 8a5 5 0 0 1 8.7-3.4M11.7 2v2.6H9.1M4.3 14v-2.6h2.6" />
  </svg>
);
const DotsIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3.5" cy="8" r="1.2" />
    <circle cx="8" cy="8" r="1.2" />
    <circle cx="12.5" cy="8" r="1.2" />
  </svg>
);
const FileIcon = () => (
  <svg viewBox="0 0 16 16" {...stroke} aria-hidden="true">
    <path d="M4.5 2.5h4.75L12.5 5.75v7.75h-8z M9.25 2.5v3.5h3.25" />
  </svg>
);
const UploadIcon = () => (
  <svg viewBox="0 0 16 16" {...stroke} aria-hidden="true">
    <path d="M8 10.5V3m0 0L5.25 5.75M8 3l2.75 2.75M3 11v1.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V11" />
  </svg>
);
const TrashIcon = () => (
  <svg viewBox="0 0 16 16" {...stroke} aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.25h5.8l.6-8.25M6.7 7v3.5M9.3 7v3.5" />
  </svg>
);

const COLS = "@[44rem]:grid-cols-[minmax(0,1fr)_9.5rem_4.5rem_6.5rem_4.75rem]";

/** Where people manage what an agent can search: uploads and connectors, indexing progress, chunk counts, last sync and failures. One status signal per row. */
export function KnowledgeSources({ sources, connectors = [], onUpload, accept, onConnect, onResync, onRetry, onRemove, history, now: nowProp, title = "Knowledge sources", className }: KnowledgeSourcesProps) {
  const titleId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  // The server's clock is not the browser's: no clock until after hydration.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [clock] = useState(() => Date.now());
  const now = nowProp !== undefined ? new Date(nowProp).getTime() : hydrated ? clock : null;
  const [announce, setAnnounce] = useState("");
  // Status changes are announced: each new list is compared with the one shown before it.
  const [shown, setShown] = useState(sources);
  if (sources !== shown) {
    setShown(sources);
    const before = new Map(shown.map((s) => [s.id, s.status]));
    let msg = "";
    for (const s of sources) {
      const was = before.get(s.id);
      if (was === undefined || was === s.status) continue;
      if (s.status === "ready" && was === "indexing") msg = `${s.name} finished indexing`;
      else if (s.status === "failed") msg = `${s.name} failed to index`;
      else if (s.status === "indexing") msg = `${s.name} started indexing`;
    }
    if (msg) setAnnounce(msg);
  }

  const total = sources.reduce((n, s) => n + s.chunks, 0);
  const failed = sources.filter((s) => s.status === "failed").length;
  const indexing = sources.filter((s) => s.status === "indexing").length;
  const summary = [
    `${sources.length} ${sources.length === 1 ? "source" : "sources"}`,
    `${compactCount(total)} chunks`,
    failed ? `${failed} needs attention` : indexing ? `${indexing} indexing` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const addItems: MenuItem[] = [
    ...(onUpload ? [{ id: "__upload", label: "Upload files", icon: <UploadIcon /> }] : []),
    ...connectors.map((c) => ({ id: c, label: c, icon: toolIcon(c) ?? <FileIcon /> })),
  ];

  return (
    <section aria-labelledby={titleId} className={cn("@container flex min-w-0 flex-col rounded-2xl border border-border bg-card", className)}>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="text-[15px] leading-snug font-semibold tracking-tight">
            {title}
          </h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground tabular-nums">{summary}</p>
        </div>
        {history && history.length > 1 && (
          <div className="hidden w-28 flex-none @[44rem]:block">
            <Sparkline fluid values={history} label="Chunks in the index, last 14 days" color="var(--foreground)" className="text-foreground/60" />
            <p aria-hidden="true" className="mt-1 text-right text-[11.5px] text-muted-foreground">
              Chunks, 14 days
            </p>
          </div>
        )}
        {addItems.length > 0 && (
          <Menu
            aria-label="Add a source"
            align="end"
            items={addItems}
            trigger={
              <Button variant="secondary" size="sm" icon={<PlusIcon />}>
                Add source
              </Button>
            }
            onSelect={(item) => {
              if (item.id === "__upload") fileRef.current?.click();
              else onConnect?.(item.id);
            }}
          />
        )}
        {onUpload && (
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={accept}
            tabIndex={-1}
            aria-hidden="true"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) onUpload(files);
              e.target.value = "";
            }}
          />
        )}
      </header>

      {sources.length === 0 ? (
        <div className="border-t border-border px-5 py-10 text-center">
          <p className="text-[14px] font-medium">No sources yet</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted-foreground">Add files or connect a workspace and the agent can search them once they are indexed.</p>
        </div>
      ) : (
        <>
          <div aria-hidden="true" className={cn("hidden gap-x-4 border-t border-border px-5 pt-2.5 pb-2 text-[11.5px] font-medium text-muted-foreground @[44rem]:grid", "grid-cols-[minmax(0,1fr)_9.5rem_4.5rem_6.5rem_4.75rem]")}>
            <span>Source</span>
            <span>Status</span>
            <span className="text-right">Chunks</span>
            <span>Last sync</span>
            <span />
          </div>
          <ul className="border-t border-border">
            {sources.map((s) => (
              <Row key={s.id} s={s} now={now} onResync={onResync} onRetry={onRetry} onRemove={onRemove} />
            ))}
          </ul>
        </>
      )}
      <div role="status" aria-live="polite" className="sr-only">
        {announce}
      </div>
    </section>
  );
}

function Row({ s, now, onResync, onRetry, onRemove }: { s: KnowledgeSource; now: number | null; onResync?: (id: string) => void; onRetry?: (id: string) => void; onRemove?: (s: KnowledgeSource) => void }) {
  const busy = s.status === "queued" || s.status === "indexing";
  const failed = s.status === "failed";
  const pct = s.progress === undefined ? undefined : Math.round(Math.min(1, Math.max(0, s.progress)) * 100);
  const icon = s.kind === "connector" ? toolIcon(s.connector ?? s.name) : null;
  const sync = syncedAgo(s.lastSyncAt, now);
  return (
    <li className="group/li border-b border-border last:border-b-0">
      <div className="px-5 py-3.5 group-last/li:pb-4">
        <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5", COLS)}>
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-[9px] border border-border bg-card text-muted-foreground [&_svg]:size-4 [&>span]:size-4">
              {icon ?? <FileIcon />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[14px] leading-snug font-medium">{s.name}</p>
              {s.detail && <p className="truncate text-[12.5px] text-muted-foreground">{s.detail}</p>}
            </div>
          </div>
          <div className="order-last col-span-2 min-w-0 @[44rem]:order-none @[44rem]:col-span-1">
            <span className="flex min-w-0 items-center gap-2.5">
              <Badge size="sm" dot tone={failed ? "danger" : "neutral"} className="flex-none">
                {STATUS_WORD[s.status]}
                {s.status === "indexing" && pct !== undefined && <span className="tabular-nums">{pct}%</span>}
              </Badge>
              {s.status === "indexing" && (
                <div className="min-w-0 flex-1">
                  <Progress size="sm" valueLabel="none" aria-label={`${s.name}, indexing`} value={pct ?? 0} indeterminate={pct === undefined} />
                </div>
              )}
            </span>
          </div>
          <p className="hidden text-right text-[13px] text-muted-foreground tabular-nums @[44rem]:block" aria-label={`${s.chunks} chunks`}>
            <span className="tabular-nums">{compactCount(s.chunks)}</span>
            <span className="sr-only">chunks</span>
          </p>
          <p className="hidden text-[13px] text-muted-foreground @[44rem]:block">{sync}</p>
          <div className="flex items-center justify-end gap-1">
            {failed ? (
              <Button variant="secondary" size="xs" onClick={() => onRetry?.(s.id)} aria-label={`Retry ${s.name}`}>
                Retry
              </Button>
            ) : (
              <Tooltip content={busy ? "Already syncing" : "Re-sync now"}>
                <span className="inline-flex">
                  <Button variant="ghost" size="xs" icon={<ResyncIcon />} disabled={busy} aria-label={`Re-sync ${s.name}`} onClick={() => onResync?.(s.id)} />
                </span>
              </Tooltip>
            )}
            {onRemove && (
              <Menu
                aria-label={`Actions for ${s.name}`}
                align="end"
                items={[{ id: "remove", label: "Remove source", icon: <TrashIcon />, danger: true }]}
                trigger={<Button variant="ghost" size="xs" icon={<DotsIcon />} aria-label={`More for ${s.name}`} />}
                onSelect={() => onRemove(s)}
              />
            )}
          </div>
        </div>
        <p className="mt-1.5 flex flex-wrap gap-x-3 pl-11 text-[12.5px] text-muted-foreground tabular-nums @[44rem]:hidden">
          <span>{compactCount(s.chunks)} chunks</span>
          <span>{s.lastSyncAt === undefined ? sync : `Synced ${sync}`}</span>
        </p>
        <Fold open={failed && !!s.error}>
          <div>
            <p className="mt-2 pl-11 text-[13px] leading-relaxed text-foreground/80 @[44rem]:mt-1.5">{s.error}</p>
          </div>
        </Fold>
      </div>
    </li>
  );
}
