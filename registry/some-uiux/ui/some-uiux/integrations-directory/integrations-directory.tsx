"use client";
/** @registry name="integrations-directory" type="ui" title="Integrations Directory" description="A searchable grid of connectors with connected state: filter by status and category, connect after reading what it may access, disconnect with a confirm, and a detail sheet with the account, sync and settings." */
// Adapted from satnaing/shadcn-admin (MIT, © 2024 Sat Naing) src/features/apps/index.tsx and src/features/apps/data/apps.tsx @de00d9a.

import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn } from "@/lib/some-uiux/utils";

/* ── Types ── */

export interface IntegrationSetting {
  id: string;
  label: string;
  description?: string;
  enabled: boolean;
}

export interface Integration {
  id: string;
  name: string;
  category: string;
  /** One or two sentences on what it does. */
  description: string;
  /** Up to two letters on the logo tile. Default the initials of the name. */
  monogram?: string;
  /** The logo tile's colour, any CSS colour. Default the muted tone. */
  tint?: string;
  /** A logo node instead of the monogram. */
  icon?: ReactNode;
  /** Connected when the directory first renders. */
  connected?: boolean;
  /** The connected account or workspace, e.g. "acme.example". */
  account?: string;
  /** ISO time of the last sync. */
  lastSync?: string;
  /** What connecting lets it read or do, shown before connecting. */
  permissions?: string[];
  /** Who makes it, e.g. "Built by us". */
  publisher?: string;
  /** "Popular", "New", "Beta". */
  badge?: string;
  /** Toggles in the detail sheet while connected. */
  settings?: IntegrationSetting[];
}

export type IntegrationFilter = "all" | "connected" | "available";

export interface IntegrationsDirectoryProps {
  integrations: Integration[];
  /** Connects. Resolve with the account to show; reject with an Error to show its message and offer Try again. */
  onConnect?: (integration: Integration) => Promise<{ account?: string } | void> | { account?: string } | void;
  /** Disconnects after the confirm. A rejection keeps it connected and shows the message. */
  onDisconnect?: (integration: Integration) => Promise<void> | void;
  /** Adds Sync now to the detail sheet. */
  onSync?: (integration: Integration) => Promise<void> | void;
  onSettingChange?: (integration: Integration, settingId: string, enabled: boolean) => void;
  /** Default "Integrations". */
  title?: ReactNode;
  description?: ReactNode;
  /** The filter it opens on. Default "all". */
  defaultFilter?: IntegrationFilter;
  /** For a fixed "now" in demos; default the current time. Used for "Synced 5 min ago". */
  now?: number;
  className?: string;
}

type Live = { connected: boolean; account?: string; lastSync?: string; settings: IntegrationSetting[] };

/** The state a connector starts in, from its props. */
function seed(i: Integration): Live {
  return { connected: !!i.connected, account: i.account, lastSync: i.lastSync, settings: i.settings ?? [] };
}

const initials = (s: string) =>
  s
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function ago(iso: string | undefined, now: number | null) {
  if (!iso) return "never";
  // Until the browser has a clock (first render, server render) the time is left out rather than guessed.
  if (now === null) return "";
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : "Something went wrong. Try again.");

function Logo({ integration, size = "md" }: { integration: Integration; size?: "md" | "lg" }) {
  const tint = integration.tint;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid flex-none place-items-center font-semibold tracking-tight shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)] [&>svg]:size-1/2",
        size === "lg" ? "size-12 rounded-[12px] text-[16px]" : "size-10 rounded-[10px] text-[14px]",
        !tint && "bg-muted text-foreground",
      )}
      style={tint ? { background: `color-mix(in oklab, ${tint} 16%, var(--card))`, color: `color-mix(in oklab, ${tint} 50%, var(--foreground))` } : undefined}
    >
      {integration.icon ?? integration.monogram ?? initials(integration.name)}
    </span>
  );
}

function Status({ live, now }: { live: Live; now: number | null }) {
  return live.connected ? (
    <span className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
      <span aria-hidden="true" className="size-1.5 flex-none rounded-full bg-emerald-500" />
      <span className="font-medium">Connected</span>
      {live.lastSync && now !== null && <span className="truncate text-muted-foreground">· synced {ago(live.lastSync, now)}</span>}
    </span>
  ) : (
    <span className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
      <span aria-hidden="true" className="size-1.5 flex-none rounded-full bg-muted-foreground/50" />
      Not connected
    </span>
  );
}

/* ── Directory ── */

/**
 * The connectors a workspace can add, as a grid: search, a status filter with counts, a category and the sort.
 * Connect opens a dialog with what the connector may access; Disconnect asks first. A card opens a sheet with the
 * account, the last sync, the permissions and settings. Every write is a callback; the directory keeps the
 * connected state it is told about.
 */
export function IntegrationsDirectory({
  integrations,
  onConnect,
  onDisconnect,
  onSync,
  onSettingChange,
  title = "Integrations",
  description = "Connect the tools your team already uses.",
  defaultFilter = "all",
  now: nowProp,
  className,
}: IntegrationsDirectoryProps) {
  const uid = useId();
  // "Synced 5 min ago" is measured from a clock that starts after mount (so server and browser render the same)
  // and moves on each minute; a fixed `now` (a demo) stays put.
  const [now, setNow] = useState<number | null>(nowProp ?? null);
  useEffect(() => {
    if (nowProp !== undefined) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const t = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, [nowProp]);
  const stamp = () => new Date(nowProp ?? Date.now()).toISOString();
  const [live, setLive] = useState<Record<string, Live>>(() => Object.fromEntries(integrations.map((i) => [i.id, seed(i)])));
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<IntegrationFilter>(defaultFilter);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<"az" | "za">("az");
  const [detail, setDetail] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; kind: "connect" | "disconnect" } | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<{ id: string; message: string } | null>(null);
  const [said, setSaid] = useState("");

  const stateOf = (i: Integration): Live => live[i.id] ?? seed(i);
  const categories = useMemo(() => [...new Set(integrations.map((i) => i.category))].sort(), [integrations]);
  const connectedCount = integrations.filter((i) => stateOf(i).connected).length;

  const shown = integrations
    .filter((i) => (filter === "connected" ? stateOf(i).connected : filter === "available" ? !stateOf(i).connected : true))
    .filter((i) => category === "all" || i.category === category)
    .filter((i) => {
      const q = query.trim().toLowerCase();
      return !q || `${i.name} ${i.category} ${i.description}`.toLowerCase().includes(q);
    })
    .sort((a, b) => (sort === "az" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)));

  const byId = (id: string | null) => (id ? integrations.find((i) => i.id === id) : undefined);
  const open = byId(detail);
  const asking = byId(confirm?.id ?? null);

  const patch = (i: Integration, next: Partial<Live>) => setLive((all) => ({ ...all, [i.id]: { ...(all[i.id] ?? seed(i)), ...next } }));

  const ask = (i: Integration, kind: "connect" | "disconnect") => {
    setError(null);
    setConfirm({ id: i.id, kind });
  };

  const connect = async (i: Integration) => {
    setPending(i.id);
    setError(null);
    try {
      const r = await onConnect?.(i);
      patch(i, { connected: true, account: (r && r.account) || stateOf(i).account, lastSync: stamp() });
      setConfirm(null);
      setSaid(`${i.name} connected`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPending(null);
    }
  };

  const disconnect = async (i: Integration) => {
    setPending(i.id);
    setError(null);
    try {
      await onDisconnect?.(i);
      patch(i, { connected: false, lastSync: undefined });
      setConfirm(null);
      setSaid(`${i.name} disconnected`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPending(null);
    }
  };

  const sync = async (i: Integration) => {
    setSyncing(i.id);
    setSyncError(null);
    try {
      await onSync?.(i);
      patch(i, { lastSync: stamp() });
      setSaid(`${i.name} synced`);
    } catch (e) {
      setSyncError({ id: i.id, message: errorText(e) });
    } finally {
      setSyncing(null);
    }
  };

  const clear = () => {
    setQuery("");
    setFilter("all");
    setCategory("all");
  };

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container/int flex w-full min-w-0 flex-col gap-5", className)}>
      <header className="flex flex-col gap-1">
        <h2 id={`${uid}-title`} className="text-[18px] font-semibold tracking-tight">
          {title}
        </h2>
        {description && <p className="text-[13.5px] text-muted-foreground">{description}</p>}
      </header>

      <div className="flex flex-col gap-2.5 @2xl/int:flex-row @2xl/int:items-center">
        <Input type="search" aria-label="Search integrations" placeholder="Search integrations" value={query} onChange={(e) => setQuery(e.currentTarget.value)} className="@2xl/int:max-w-64 @2xl/int:flex-1" icon={<SearchGlyph />} />
        <div className="flex flex-wrap items-center gap-2.5 @2xl/int:ml-auto @2xl/int:flex-nowrap">
          <SegmentedControl
            size="md"
            aria-label="Status"
            value={filter}
            onValueChange={(v) => setFilter(v as IntegrationFilter)}
            options={[
              { value: "all", label: `All ${integrations.length}` },
              { value: "connected", label: `Connected ${connectedCount}` },
              { value: "available", label: `Available ${integrations.length - connectedCount}` },
            ]}
          />
          <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.currentTarget.value)} options={[{ value: "all", label: "All categories" }, ...categories]} className="w-auto" />
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.currentTarget.value as "az" | "za")} options={[{ value: "az", label: "Name, A to Z" }, { value: "za", label: "Name, Z to A" }]} className="w-auto" />
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {`${shown.length} ${shown.length === 1 ? "integration" : "integrations"}`}
      </p>

      {shown.length ? (
        <ul className="grid gap-3 @xl/int:grid-cols-2 @4xl/int:grid-cols-3" aria-label={typeof title === "string" ? title : "Integrations"}>
          {shown.map((i) => {
            const s = stateOf(i);
            return (
              <li key={i.id} className="group relative flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 transition-shadow duration-(--su-dur-fast) hover:shadow-[0_2px_8px_-2px_rgb(0_0_0/0.08)]">
                <div className="flex items-start gap-3">
                  <Logo integration={i} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <h3 className="flex min-w-0 items-center gap-2 text-[14px] leading-snug font-medium">
                      <button
                        type="button"
                        onClick={() => setDetail(i.id)}
                        aria-haspopup="dialog"
                        className={cn("min-w-0 truncate rounded-[4px] text-left outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']", "focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring")}
                      >
                        {i.name}
                      </button>
                      {i.badge && (
                        <Badge size="sm" tone={i.badge === "Beta" ? "warning" : "neutral"}>
                          {i.badge}
                        </Badge>
                      )}
                    </h3>
                    <span className="text-[12.5px] text-muted-foreground">{i.category}</span>
                  </div>
                </div>
                <p className="line-clamp-2 min-h-[2lh] text-[13px] leading-relaxed text-foreground/80">{i.description}</p>
                <div className="mt-auto flex items-center justify-between gap-3 border-t pt-3">
                  <Status live={s} now={now} />
                  <Button
                    size="sm"
                    variant={s.connected ? "ghost" : "secondary"}
                    className="relative z-10 flex-none"
                    aria-label={`${s.connected ? "Disconnect" : "Connect"} ${i.name}`}
                    onClick={() => ask(i, s.connected ? "disconnect" : "connect")}
                  >
                    {s.connected ? "Disconnect" : "Connect"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div role="status">
          {integrations.length === 0 ? (
            <Empty bordered icon={<SearchGlyph />} title="No integrations yet" description="Connectors you can add show up here." />
          ) : (
            <Empty
              bordered
              icon={<SearchGlyph />}
              title="No integrations match"
              description={query.trim() ? `Nothing matches “${query.trim()}” with these filters.` : filter === "connected" ? "Nothing is connected yet." : "Nothing matches these filters."}
              actions={
                <Button variant="secondary" onClick={clear}>
                  Clear filters
                </Button>
              }
            />
          )}
        </div>
      )}

      {/* Detail */}
      <Sheet
        open={!!open}
        onOpenChange={(o) => !o && setDetail(null)}
        side="right"
        size="md"
        title={open?.name}
        description={open ? `${open.category}${open.publisher ? ` · ${open.publisher}` : ""}` : undefined}
        footer={
          open && (
            <div className="flex w-full items-center justify-between gap-2">
              <Button variant="ghost" onClick={() => setDetail(null)}>
                Close
              </Button>
              {stateOf(open).connected ? (
                <Button variant="destructive" onClick={() => ask(open, "disconnect")}>
                  Disconnect
                </Button>
              ) : (
                <Button onClick={() => ask(open, "connect")}>Connect</Button>
              )}
            </div>
          )
        }
      >
        {open && (
          <div className="flex flex-col gap-5 pb-4">
            <div className="flex items-center gap-3">
              <Logo integration={open} size="lg" />
              <Status live={stateOf(open)} now={now} />
            </div>
            <p className="text-[13.5px] leading-relaxed text-pretty text-foreground/85">{open.description}</p>

            {stateOf(open).connected && (
              <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 rounded-xl bg-muted/50 p-3.5 text-[13px]">
                <dt className="text-muted-foreground">Account</dt>
                <dd className="min-w-0 truncate font-medium">{stateOf(open).account ?? "Connected"}</dd>
                <dt className="text-muted-foreground">Last sync</dt>
                <dd className="flex items-center justify-between gap-2">
                  <span className="tabular-nums" aria-live="polite">
                    {ago(stateOf(open).lastSync, now) || "—"}
                  </span>
                  {onSync && (
                    <Button size="xs" variant="secondary" loading={syncing === open.id} onClick={() => void sync(open)}>
                      Sync now
                    </Button>
                  )}
                </dd>
              </dl>
            )}
            {stateOf(open).connected && syncError?.id === open.id && (
              <p role="alert" className="-mt-3 text-[13px] text-red-700 dark:text-red-300">
                Sync failed: {syncError.message}
              </p>
            )}

            {open.permissions && open.permissions.length > 0 && (
              <section aria-labelledby={`${uid}-perm`} className="flex flex-col gap-2">
                <h3 id={`${uid}-perm`} className="text-[13px] font-medium">
                  {stateOf(open).connected ? "It can" : "Connecting lets it"}
                </h3>
                <ul className="flex flex-col gap-1.5 text-[13px] text-foreground/85">
                  {open.permissions.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <CheckGlyph />
                      {p}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {stateOf(open).connected && stateOf(open).settings.length > 0 && (
              <section aria-labelledby={`${uid}-set`} className="flex flex-col gap-1">
                <h3 id={`${uid}-set`} className="mb-1 text-[13px] font-medium">
                  Settings
                </h3>
                {stateOf(open).settings.map((st) => (
                  <div key={st.id} className="flex items-start justify-between gap-4 border-b py-2.5 last:border-b-0">
                    <div className="flex min-w-0 flex-col">
                      <span id={`${uid}-${st.id}`} className="text-[13px]">
                        {st.label}
                      </span>
                      {st.description && <span className="text-[12.5px] text-muted-foreground">{st.description}</span>}
                    </div>
                    <Switch
                      aria-label={st.label}
                      checked={st.enabled}
                      onCheckedChange={(on) => {
                        patch(open, { settings: stateOf(open).settings.map((x) => (x.id === st.id ? { ...x, enabled: on } : x)) });
                        onSettingChange?.(open, st.id, on);
                      }}
                    />
                  </div>
                ))}
              </section>
            )}
          </div>
        )}
      </Sheet>

      {/* Confirm */}
      <Dialog
        open={!!asking}
        onOpenChange={(o) => !o && !pending && setConfirm(null)}
        size="sm"
        sheet
        title={asking ? (confirm?.kind === "connect" ? `Connect ${asking.name}?` : `Disconnect ${asking.name}?`) : ""}
        description={
          asking
            ? confirm?.kind === "connect"
              ? "You can disconnect it at any time."
              : `It stops syncing${stateOf(asking).account ? ` with ${stateOf(asking).account}` : ""}. Anything it already brought in stays where it is.`
            : undefined
        }
        footer={
          asking && (
            <>
              <Button variant="ghost" disabled={!!pending} onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              {confirm?.kind === "connect" ? (
                <Button loading={pending === asking.id} onClick={() => void connect(asking)}>
                  {error ? "Try again" : "Connect"}
                </Button>
              ) : (
                <Button variant="destructive" loading={pending === asking.id} onClick={() => void disconnect(asking)}>
                  {error ? "Try again" : "Disconnect"}
                </Button>
              )}
            </>
          )
        }
      >
        {asking && (
          <div className="flex flex-col gap-3 pb-2">
            {confirm?.kind === "connect" && asking.permissions && asking.permissions.length > 0 && (
              <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3.5">
                <p className="text-[13px] font-medium">{asking.name} will be able to</p>
                <ul className="flex flex-col gap-1.5 text-[13px] text-foreground/85">
                  {asking.permissions.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <CheckGlyph />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {error && (
              <p role="alert" className="text-[13px] text-red-700 dark:text-red-300">
                {error}
              </p>
            )}
          </div>
        )}
      </Dialog>

      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </section>
  );
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5" />
    </svg>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 size-3.5 flex-none text-emerald-600 dark:text-emerald-400">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

export default IntegrationsDirectory;
