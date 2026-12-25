"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Popover } from "@/components/ui/some-uiux/popover";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn } from "@/lib/some-uiux/utils";
import { safeHref } from "@/lib/some-uiux/safe-href";

export type MemoryScope = "user" | "project" | "session";
export type ScopeFilter = "all" | MemoryScope;

export interface MemorySource {
  id: string;
  label: string;
  href?: string;
  kind?: "chat" | "run" | "edit";
}
export interface MemoryUse {
  id: string;
  label: string;
  href?: string;
  at: number;
}
export interface MemoryItem {
  id: string;
  text: string;
  scope: MemoryScope;
  source?: MemorySource;
  createdAt: number;
  lastUsedAt?: number;
  /** 0..1 */
  confidence?: number;
  pinned?: boolean;
  uses?: MemoryUse[];
  useCount?: number;
}

export interface AgentMemoryProps {
  items: MemoryItem[];
  onEdit?: (id: string, text: string) => void;
  onPin?: (id: string, pinned: boolean) => void;
  onForget?: (ids: string[]) => void;
  variant?: "default" | "compact";
  query?: string;
  onQueryChange?: (q: string) => void;
  scope?: ScopeFilter;
  onScopeChange?: (s: ScopeFilter) => void;
  /** Undo window in ms. */
  forgetDelayMs?: number;
  now?: number | Date;
  title?: ReactNode;
  description?: ReactNode | null;
  className?: string;
}

const SCOPE_LABEL: Record<MemoryScope, string> = { user: "User", project: "Project", session: "Session" };
const SCOPE_TITLE: Record<MemoryScope, string> = { user: "About you, used everywhere", project: "About this project", session: "Only this session" };
const SCOPE_TONE: Record<MemoryScope, BadgeTone> = { user: "accent", project: "info", session: "neutral" };

export function relativeAgo(at: number, now: number): string {
  const mins = Math.floor((now - at) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

function savedLabel(at: number, now: number): string {
  if (now - at < 14 * 86400000) return `Saved ${relativeAgo(at, now)}`;
  const d = new Date(at);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return `Saved ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: sameYear ? undefined : "numeric", timeZone: "UTC" })}`;
}

const usedLabel = (n: number) => (n === 1 ? "Used once" : `Used ${n} times`);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const short = (t: string) => (t.length > 40 ? `${t.slice(0, 40)}…` : t);

const g = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const PinIcon = ({ on }: { on?: boolean }) => (
  <svg width="14" height="14" viewBox="0 0 16 16" {...g} fill={on ? "currentColor" : "none"} aria-hidden="true">
    <path d="M9.8 2.2 13.8 6.2 11.6 7l-2.4 2.4.3 3-1 1-2.6-2.6L3 14l.9-2.9L1.3 8.5l1-1 3 .3L8.7 5.4l.8-2.2Z" />
  </svg>
);
const EditIcon = ({ s = 16 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" {...g} aria-hidden="true">
    <path d="m10.5 2.8 2.7 2.7L6 12.7l-3.4.7.7-3.4 7.2-7.2Z" />
  </svg>
);
const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" {...g} aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.8 7v3.5M9.2 7v3.5" />
  </svg>
);
const DotsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3.5" cy="8" r="1.3" />
    <circle cx="8" cy="8" r="1.3" />
    <circle cx="12.5" cy="8" r="1.3" />
  </svg>
);
const SourceIcon = ({ kind }: { kind?: string }) => (
  <svg width="12" height="12" viewBox="0 0 16 16" {...g} aria-hidden="true">
    {kind === "run" ? <path d="M4 3.2v9.6L12.5 8 4 3.2Z" /> : kind === "edit" ? <path d="m10.5 2.8 2.7 2.7L6 12.7l-3.4.7.7-3.4 7.2-7.2Z" /> : <path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2v-7Z" />}
  </svg>
);

function Confidence({ value }: { value: number }) {
  const level = value >= 0.75 ? 3 : value >= 0.5 ? 2 : 1;
  const word = level === 3 ? "High" : level === 2 ? "Medium" : "Low";
  return (
    <span className="inline-flex items-center gap-1" title={`${word} confidence (${Math.round(value * 100)}%)`}>
      <span aria-hidden="true" className="inline-flex items-end gap-[2px]">
        {[5, 7, 9].map((h, i) => (
          <span key={h} className={cn("w-[3px] rounded-[3px] bg-current", i >= level && "opacity-25")} style={{ height: h }} />
        ))}
      </span>
      <span className="sr-only sm:not-sr-only">{word}</span>
      <span className="sr-only">confidence</span>
    </span>
  );
}

function Uses({ item, now }: { item: MemoryItem; now: number | null }) {
  const count = item.useCount ?? item.uses?.length ?? 0;
  if (!count) return <span>Not used yet</span>;
  const uses = item.uses ?? [];
  const more = count - Math.min(3, uses.length);
  return (
    <Popover
      side="top"
      aria-label="Why was this used?"
      trigger={
        <button type="button" aria-haspopup="dialog" className="rounded-[4px] underline decoration-dotted underline-offset-2 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          {usedLabel(count)}
        </button>
      }
    >
      <div className="w-[min(300px,calc(100vw-32px))] p-1">
        <p className="px-2 pt-1.5 text-[13px] font-medium">Why was this used?</p>
        <p className="px-2 pb-2 text-[12px] text-muted-foreground">Recent runs that read this memory.</p>
        <ul className="flex flex-col">
          {uses.slice(0, 3).map((u) => (
            <li key={u.id}>
              {(() => {
                const row = (
                  <>
                    <span className="min-w-0 truncate">{u.label}</span>
                    <span className="flex-none text-[12px] text-muted-foreground">{now === null ? "" : relativeAgo(u.at, now)}</span>
                  </>
                );
                return u.href ? (
                  <a href={safeHref(u.href)} className="flex items-baseline justify-between gap-3 rounded-lg px-2 py-1.5 text-[13px] hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    {row}
                  </a>
                ) : (
                  <div className="flex items-baseline justify-between gap-3 px-2 py-1.5 text-[13px]">{row}</div>
                );
              })()}
            </li>
          ))}
        </ul>
        {more > 0 && <p className="px-2 pb-1 pt-1.5 text-[12px] text-muted-foreground">and {more} more</p>}
      </div>
    </Popover>
  );
}

function Editor({ item, compact, onSave, onCancel }: { item: MemoryItem; compact: boolean; onSave: (t: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(item.text);
  const ref = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  useEffect(() => {
    ref.current?.focus();
    ref.current?.setSelectionRange(text.length, text.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = () => {
    const t = text.trim();
    if (!t || t === item.text) return onCancel();
    onSave(t);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      save();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="sr-only">
        Edit memory
      </label>
      <Textarea id={id} ref={ref} autoGrow value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} className={compact ? "text-[13px]" : "text-[13.5px]"} />
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={save}>
          Save
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <span className="text-[12px] text-muted-foreground">Enter saves · Shift+Enter new line · Esc cancels</span>
      </div>
    </div>
  );
}

/** What an agent remembers: search, scope filter, edit in place, pin, forget with undo, and why a memory was used. */
export function AgentMemory({ items, onEdit, onPin, onForget, variant = "default", query: queryProp, onQueryChange, scope: scopeProp, onScopeChange, forgetDelayMs = 6000, now: nowProp, title = "Memory", description, className }: AgentMemoryProps) {
  const compact = variant === "compact";
  const titleId = useId();
  // Without `now`, the clock is read once after mount so the server render matches; relative times wait for it.
  const [fixed, setFixed] = useState<number | null>(null);
  useEffect(() => {
    if (nowProp !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setFixed((f) => f ?? Date.now());
  }, [nowProp]);
  const now = nowProp === undefined ? fixed : new Date(nowProp).getTime();
  const [ownQuery, setOwnQuery] = useState("");
  const [ownScope, setOwnScope] = useState<ScopeFilter>("all");
  const query = queryProp ?? ownQuery;
  const scope = scopeProp ?? ownScope;
  const [editing, setEditing] = useState<string | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [bar, setBar] = useState<{ ids: string[]; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<string[]>([]);
  const forgetRef = useRef(onForget);
  useEffect(() => {
    forgetRef.current = onForget;
  });

  const commit = () => {
    clearTimeout(timer.current);
    if (pending.current.length) forgetRef.current?.(pending.current);
    pending.current = [];
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const forget = (ids: string[], text: string) => {
    commit();
    pending.current = ids;
    setHidden(ids);
    setBar({ ids, text });
    timer.current = setTimeout(() => {
      commit();
      setHidden([]);
      setBar(null);
    }, forgetDelayMs);
  };
  const undo = () => {
    clearTimeout(timer.current);
    pending.current = [];
    setHidden([]);
    setBar(null);
  };

  const live = items.filter((i) => !hidden.includes(i.id));
  const counts = { user: 0, project: 0, session: 0 };
  for (const i of live) counts[i.scope]++;
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () =>
      live
        .filter((i) => (scope === "all" || i.scope === scope) && (!q || i.text.toLowerCase().includes(q) || i.source?.label.toLowerCase().includes(q)))
        .map((i, n) => ({ i, n }))
        .sort((a, b) => Number(!!b.i.pinned) - Number(!!a.i.pinned) || (b.i.lastUsedAt ?? b.i.createdAt) - (a.i.lastUsedAt ?? a.i.createdAt) || a.n - b.n)
        .map((x) => x.i),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, hidden, scope, q],
  );

  const setQuery = (v: string) => {
    if (queryProp === undefined) setOwnQuery(v);
    onQueryChange?.(v);
  };
  const setScope = (v: ScopeFilter) => {
    if (scopeProp === undefined) setOwnScope(v);
    onScopeChange?.(v);
  };

  const sameSource = (i: MemoryItem) => (i.source ? items.filter((o) => o.source?.id === i.source!.id && !hidden.includes(o.id)) : []);
  const forgetSource = (i: MemoryItem) => {
    const ids = sameSource(i).map((o) => o.id);
    forget(ids, `Forgot ${plural(ids.length, "memory").replace("memorys", "memories")} from ${i.source!.label}`);
  };
  const desc = description === undefined ? (compact ? null : "What the agent remembers. Correct it, pin what matters, forget the rest.") : description;
  const total = live.length;

  return (
    <section aria-labelledby={titleId} className={cn("relative flex w-full flex-col rounded-2xl border bg-card text-card-foreground", className)}>
      <header className={cn("flex flex-col gap-3 border-b", compact ? "px-3 py-3" : "px-4 py-3.5 sm:px-5")}>
        <div className="flex items-baseline justify-between gap-3">
          <h3 id={titleId} className={cn("font-semibold tracking-tight", compact ? "text-[14px]" : "text-[15px]")}>
            {title}
          </h3>
          <span className="text-[12.5px] text-muted-foreground tabular-nums">{total === 1 ? "1 memory" : `${total} memories`}</span>
        </div>
        {desc && <p className="-mt-2 text-[13px] text-muted-foreground">{desc}</p>}
        <div className={cn("flex gap-2", compact ? "flex-col" : "flex-wrap items-center")}>
          <Input
            size="sm"
            type="search"
            aria-label="Search memories"
            placeholder="Search memories"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            icon={
              <svg width="16" height="16" viewBox="0 0 16 16" {...g} aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" />
              </svg>
            }
            className={compact ? "min-w-0" : "max-w-[260px] min-w-[180px]"}
          />
          <SegmentedControl
            size="sm"
            aria-label="Scope"
            value={scope}
            onValueChange={(v) => setScope(v as ScopeFilter)}
            options={[
              { value: "all", label: "All" },
              ...(["user", "project", "session"] as const).map((s) => ({ value: s, label: compact ? SCOPE_LABEL[s] : `${SCOPE_LABEL[s]} ${counts[s]}` })),
            ]}
          />
        </div>
      </header>

      {shown.length === 0 ? (
        <p className="px-5 py-12 text-center text-[13px] text-muted-foreground">{q ? `No memories match “${query.trim()}”.` : "Nothing remembered yet."}</p>
      ) : (
        <ul className="divide-y" aria-label="Memories">
          {shown.map((i) => {
            const label = short(i.text);
            const menuItems: MenuItem[] = [
              ...(compact ? [{ id: "pin", label: i.pinned ? "Unpin" : "Pin" }, { id: "edit", label: "Edit" }, { id: "forget", label: "Forget", danger: true }] : []),
              ...(i.source ? [{ id: "source", label: `Forget all from ${i.source.label}`, description: plural(sameSource(i).length, "memory").replace("memorys", "memories"), danger: true }] : []),
            ];
            const onMenu = (m: MenuItem) => {
              if (m.id === "pin") onPin?.(i.id, !i.pinned);
              else if (m.id === "edit") setEditing(i.id);
              else if (m.id === "forget") forget([i.id], "Forgot 1 memory");
              else if (m.id === "source") forgetSource(i);
            };
            const iconBtn = "pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100";
            return (
              <li
                key={i.id}
                className={cn(
                  "group flex gap-3 transition-[background-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                  compact ? "px-3 py-2.5" : "px-4 py-3.5 sm:px-5",
                  i.pinned ? "bg-muted/25 shadow-[inset_2px_0_0_var(--su-accent,var(--primary))]" : "shadow-[inset_0_0_0_transparent]",
                )}
              >
                <div className="min-w-0 flex-1">
                  {editing === i.id ? (
                    <Editor
                      item={i}
                      compact={compact}
                      onCancel={() => setEditing(null)}
                      onSave={(t) => {
                        onEdit?.(i.id, t);
                        setEditing(null);
                      }}
                    />
                  ) : (
                    <>
                      <p className={cn("text-pretty whitespace-pre-line", compact ? "line-clamp-3 text-[13px]" : "text-[14px] leading-relaxed")}>
                        {i.pinned && (
                          <span className="mr-1.5 inline-flex translate-y-[2px] text-foreground" title="Pinned">
                            <PinIcon on />
                            <span className="sr-only">Pinned.</span>
                          </span>
                        )}
                        {i.text}
                      </p>
                      <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground", compact ? "mt-1" : "mt-1.5")}>
                        <Badge size="sm" tone={SCOPE_TONE[i.scope]} title={SCOPE_TITLE[i.scope]}>
                          {SCOPE_LABEL[i.scope]}
                        </Badge>
                        {compact ? (
                          <span>{now === null ? "" : relativeAgo(i.lastUsedAt ?? i.createdAt, now)}</span>
                        ) : (
                          <>
                            {i.source && (
                              <span className="inline-flex min-w-0 items-center gap-1">
                                <SourceIcon kind={i.source.kind} />
                                {i.source.href ? (
                                  <a href={safeHref(i.source.href)} className="truncate rounded underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                                    {i.source.label}
                                  </a>
                                ) : (
                                  <span className="truncate">{i.source.label}</span>
                                )}
                              </span>
                            )}
                            <span>{now === null ? "" : savedLabel(i.createdAt, now)}</span>
                            {i.confidence !== undefined && <Confidence value={i.confidence} />}
                          </>
                        )}
                        <Uses item={i} now={now} />
                      </div>
                    </>
                  )}
                </div>
                {editing !== i.id && (
                  <div className="flex flex-none items-start gap-0.5 pt-0.5 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none">
                    {compact ? (
                      <Menu aria-label="Memory actions" align="end" items={menuItems} onSelect={onMenu} trigger={<Button variant="ghost" size="sm" icon={<DotsIcon />} aria-label={`More for: ${label}`} />} />
                    ) : (
                      <>
                        <span className={cn("flex gap-0.5", iconBtn)}>
                          <Tooltip content={i.pinned ? "Unpin" : "Pin"}>
                            <Button variant="ghost" size="sm" aria-pressed={!!i.pinned} icon={<PinIcon on={i.pinned} />} aria-label={`${i.pinned ? "Unpin" : "Pin"}: ${label}`} onClick={() => onPin?.(i.id, !i.pinned)} />
                          </Tooltip>
                          <Tooltip content="Edit">
                            <Button variant="ghost" size="sm" icon={<EditIcon />} aria-label={`Edit: ${label}`} onClick={() => setEditing(i.id)} />
                          </Tooltip>
                          <Tooltip content="Forget">
                            <Button variant="ghost" size="sm" icon={<TrashIcon />} aria-label={`Forget: ${label}`} onClick={() => forget([i.id], "Forgot 1 memory")} />
                          </Tooltip>
                        </span>
                        {i.source && (
                          <span className={iconBtn}>
                            <Menu aria-label="More actions" align="end" items={menuItems} onSelect={onMenu} trigger={<Button variant="ghost" size="sm" icon={<DotsIcon />} aria-label={`More for: ${label}`} />} />
                          </span>
                        )}
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div aria-live="polite" role="status" className="pointer-events-none sticky bottom-3 z-10 flex justify-center px-3">
        {bar && (
          <div className="pointer-events-auto mb-3 flex items-center gap-3 rounded-xl border border-border bg-popover py-1.5 pr-1.5 pl-3.5 text-[13px] text-popover-foreground shadow-lg">
            <span>{bar.text}</span>
            <Button variant="secondary" size="xs" onClick={undo}>
              Undo
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
