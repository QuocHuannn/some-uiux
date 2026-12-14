"use client";
/**
 * AgentInbox: one queue of everything agents are waiting on a person for. A list on the left, the open item on the
 * right (a bottom sheet on a narrow block), keys for the common answers, bulk actions on a selection, and an undo
 * window before onResolve is called. Controlled: you pass the items and remove one once its resolve went through.
 *
 * Approvals are drawn by Approval Prompt, failed runs by Tool Call Card, reviews by a line diff; your own kinds by
 * renderItem. The run adapters (inboxFromApprovals, decisionOf) live in agent-inbox-utils and are re-exported here.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { ToolCallCard } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Empty } from "@/components/ui/some-uiux/empty";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { MotionStyle, useMotionList } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import type { Actor } from "@/lib/some-uiux/types";
import { InboxDiff } from "./inbox-diff";
import {
  KIND_LABEL,
  NO_FILTERS,
  URGENCY_LABEL,
  actionsOf,
  age,
  ago,
  canTake,
  failedText,
  groupItems,
  kindLabel,
  matches,
  resolvedText,
  rowLabel,
  sortItems,
  type InboxAction,
  type InboxFilters,
  type InboxGroupBy,
  type InboxItem,
  type InboxKind,
  type InboxResolution,
} from "./agent-inbox-utils";

export * from "./agent-inbox-utils";
export { InboxDiff, type InboxDiffProps } from "./inbox-diff";

export interface AgentInboxProps {
  /** Everything waiting. Remove an item once its resolve went through. */
  items: InboxItem[];
  /** The person answered. Called after the undo window; a rejection puts the item back with an error line. */
  onResolve?: (item: InboxItem, resolution: InboxResolution) => Promise<unknown> | void;
  /** The item was opened. Its unread dot clears on screen at once. */
  onRead?: (item: InboxItem) => void;
  /** Draws the detail of a custom item. resolve answers it like the built in buttons. */
  renderItem?: (item: InboxItem, helpers: { resolve: (action: InboxAction, answer?: string) => void }) => ReactNode;
  /** The first grouping. The person can change it, and filter by agent, kind and urgency. Default "none". */
  defaultGroupBy?: InboxGroupBy;
  /** How long a resolve waits for Undo (or Z). 0 calls onResolve at once and shows no undo. Default 5000. */
  undoMs?: number;
  /** Fixes the clock, for tests and screenshots. Without it the ages tick every 30 seconds. */
  now?: number;
  /** Replaces the nothing-waiting state. */
  empty?: ReactNode;
  /** Sets the height too: the default is h-[34rem]. */
  className?: string;
}

/* ── Glyphs (16px, 1.5 stroke) ── */

const G = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "shrink-0" } as const;
const KIND_ICON: Record<InboxKind, ReactNode> = {
  approval: (
    <svg {...G}>
      <path d="M8 1.75 13.25 3.6v3.9c0 3.05-2.2 5.45-5.25 6.75C4.95 12.95 2.75 10.55 2.75 7.5V3.6L8 1.75Z" />
      <path d="m5.75 7.9 1.55 1.5 2.95-3" />
    </svg>
  ),
  question: (
    <svg {...G}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M6.35 6.2a1.7 1.7 0 0 1 3.3.55c0 1.15-1.65 1.45-1.65 2.5" />
      <path d="M8 11.35h.01" strokeWidth={2} />
    </svg>
  ),
  diff: (
    <svg {...G}>
      <path d="M5 13V3M2.75 5.25 5 3l2.25 2.25M11 3v10M8.75 10.75 11 13l2.25-2.25" />
    </svg>
  ),
  failure: (
    <svg {...G}>
      <path d="M8 2.25 14.25 13.25H1.75L8 2.25Z" />
      <path d="M8 6.5v3" />
      <path d="M8 11.4h.01" strokeWidth={2} />
    </svg>
  ),
  custom: (
    <svg {...G}>
      <rect x="2.25" y="3" width="11.5" height="10" rx="1.75" />
      <path d="M5 6.5h6M5 9.5h3.5" />
    </svg>
  ),
};
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const URGENT_PILL = "rounded-full bg-red-500/10 px-2 text-[11.5px] font-medium text-red-700 dark:text-red-300";

/** Wide enough for the list beside the detail (the @2xl container step). */
const WIDE_PX = 42 * 16;

/**
 * Ages tick every 30 seconds unless the clock is fixed. `real` is the wall clock, for parts that keep their own. It is
 * read after mount (null until then) so the server render matches.
 */
function useClock(fixed: number | undefined) {
  const [real, setReal] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setReal(Date.now());
    const t = setInterval(() => setReal(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return { now: fixed ?? real, real };
}

interface Entry {
  item: InboxItem;
  action: InboxAction;
  answer?: string;
}
interface Batch {
  id: number;
  entries: Entry[];
  timer?: number;
}

type Row = { group: string; item?: undefined } | { group?: undefined; item: InboxItem };

/** One queue of everything agents are waiting on a person for. */
export function AgentInbox({ items, onResolve, onRead, renderItem, defaultGroupBy = "none", undoMs = 5000, now: nowProp, empty, className }: AgentInboxProps) {
  const uid = useId();
  const { now, real } = useClock(nowProp);
  const [groupBy, setGroupBy] = useState<InboxGroupBy>(defaultGroupBy);
  const [filters, setFilters] = useState<InboxFilters>(NO_FILTERS);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [read, setRead] = useState<Set<string>>(() => new Set());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [bar, setBar] = useState<{ id: number; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"detail" | "filter" | null>(null);
  const [said, setSaid] = useState("");
  const [wide, setWide] = useState(true);
  const [focusAnswer, setFocusAnswer] = useState(0);
  // Approval Prompt reads the wall clock for its own timestamp, which the server cannot match: it draws after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const batches = useRef<Batch[]>([]);
  const seq = useRef(0);
  const latest = useRef({ onResolve, onRead });
  useEffect(() => {
    latest.current = { onResolve, onRead };
  });

  /* ── What is on screen ── */

  const live = useMemo(() => items.filter((i) => !hidden.has(i.id)), [items, hidden]);
  const groups = useMemo(() => groupItems(sortItems(live.filter((i) => matches(i, filters))), groupBy), [live, filters, groupBy]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const active = flat.find((i) => i.id === activeId) ?? flat[0];
  const filtered = filters.agent !== "" || filters.kind !== "" || filters.urgency !== "";
  const agents = useMemo(() => [...new Set(items.map((i) => i.agent))].sort((a, b) => a.localeCompare(b)), [items]);
  const optionId = (id: string) => `${uid}-${id}`;
  const isUnread = (item: InboxItem) => !!item.unread && !read.has(item.id);

  // Rows that arrive after first render rise in; rows that come back (undo, a failed resolve, a filter) do not.
  const seen = useRef<Set<string> | null>(null);
  const [arrived, setArrived] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(items.map((i) => i.id));
      return;
    }
    const fresh = items.filter((i) => !seen.current!.has(i.id));
    fresh.forEach((i) => seen.current!.add(i.id));
    if (!fresh.length) return;
    setArrived((s) => new Set([...s, ...fresh.map((i) => i.id)]));
    const last = fresh[fresh.length - 1]!;
    setSaid(`New ${kindLabel(last).toLowerCase()} from ${last.agent}: ${last.title}`);
  }, [items]);

  // A resolved item the parent removed is no longer hidden; one it keeps stays hidden.
  useEffect(() => {
    const ids = new Set(items.map((i) => i.id));
    setHidden((s) => {
      const next = new Set([...s].filter((id) => ids.has(id)));
      return next.size === s.size ? s : next;
    });
    setSelected((s) => {
      const next = new Set([...s].filter((id) => ids.has(id)));
      return next.size === s.size ? s : next;
    });
  }, [items]);

  const rows: Row[] = useMemo(() => groups.flatMap((g): Row[] => [...(groupBy === "none" ? [] : [{ group: g.key }]), ...g.items.map((item) => ({ item }))]), [groups, groupBy]);
  const motion = useMotionList(rows, (r) => (r.item ? r.item.id : `group:${r.group}`));

  // Wide (list beside detail) or narrow (detail in a sheet), from the block's own width.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWide((e?.contentRect.width ?? WIDE_PX) >= WIDE_PX));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ── Opening ── */

  const markRead = useCallback(
    (item: InboxItem) => {
      setRead((s) => (s.has(item.id) ? s : new Set(s).add(item.id)));
      latest.current.onRead?.(item);
    },
    [],
  );

  // On a wide block the active item is the open one.
  const openId = wide ? active?.id : sheet === "detail" ? active?.id : undefined;
  useEffect(() => {
    if (!openId) return;
    const item = items.find((i) => i.id === openId);
    if (item) markRead(item);
    // Only when another item opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId]);

  // Keep the active row in view inside the list (never scrolls the page).
  useEffect(() => {
    const box = list.current;
    const el = active && document.getElementById(optionId(active.id));
    if (!box || !el) return;
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (top + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top + el.offsetHeight - box.clientHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  // A: a question needs its answer, so it focuses the answer box.
  useEffect(() => {
    if (!focusAnswer) return;
    const t = setTimeout(() => {
      const scope = wide ? detail.current : document.querySelector(`[data-inbox-sheet="${uid}"]`);
      scope?.querySelector<HTMLElement>("[data-inbox-answer] [role=radio][tabindex='0'], [data-inbox-answer] textarea")?.focus();
    }, 0);
    return () => clearTimeout(t);
  }, [focusAnswer, wide, uid]);

  /* ── Resolving, undo, sending ── */

  const send = useCallback((entries: Entry[]) => {
    const calls = entries.map((e) => {
      try {
        return Promise.resolve(latest.current.onResolve?.(e.item, { action: e.action, answer: e.answer })).then(
          () => null,
          () => e,
        );
      } catch {
        return Promise.resolve(e);
      }
    });
    void Promise.all(calls).then((results) => {
      const failed = results.filter((r): r is Entry => r !== null);
      if (!failed.length) return;
      setHidden((s) => {
        const next = new Set(s);
        failed.forEach((f) => next.delete(f.item.id));
        return next;
      });
      setError(failedText(failed));
    });
  }, []);

  const flush = useCallback(
    (id: number) => {
      const batch = batches.current.find((b) => b.id === id);
      if (!batch) return;
      window.clearTimeout(batch.timer);
      batches.current = batches.current.filter((b) => b.id !== id);
      setBar((b) => (b?.id === id ? null : b));
      send(batch.entries);
    },
    [send],
  );

  // Leaving the page (or unmounting) sends what is waiting.
  useEffect(() => {
    const all = () => batches.current.map((b) => b.id).forEach(flush);
    window.addEventListener("pagehide", all);
    return () => {
      window.removeEventListener("pagehide", all);
      all();
    };
  }, [flush]);

  const resolve = (targets: InboxItem[], action: InboxAction, answer?: string) => {
    if (!targets.length) return;
    const ids = new Set(targets.map((t) => t.id));
    const entries: Entry[] = targets.map((item) => ({ item, action, answer: item.kind === "question" ? (answer ?? answers[item.id]) : undefined }));
    // The next row becomes the open item.
    if (active && ids.has(active.id)) {
      const at = flat.indexOf(active);
      const next = flat.slice(at + 1).find((i) => !ids.has(i.id)) ?? flat.slice(0, at).reverse().find((i) => !ids.has(i.id));
      setActiveId(next?.id ?? null);
      if (sheet === "detail") setSheet(null);
    }
    setHidden((s) => new Set([...s, ...ids]));
    setSelected((s) => (s.size ? new Set([...s].filter((id) => !ids.has(id))) : s));
    setError(null);
    const text = resolvedText(entries);
    if (undoMs <= 0) {
      setSaid(text);
      send(entries);
      return;
    }
    const id = ++seq.current;
    batches.current.push({ id, entries, timer: window.setTimeout(() => flush(id), undoMs) });
    setBar({ id, text });
    setSaid(`${text}. Press Z to undo`);
  };

  const undo = () => {
    const batch = bar && batches.current.find((b) => b.id === bar.id);
    if (!batch) return;
    window.clearTimeout(batch.timer);
    batches.current = batches.current.filter((b) => b !== batch);
    setHidden((s) => {
      const next = new Set(s);
      batch.entries.forEach((e) => next.delete(e.item.id));
      return next;
    });
    setActiveId(batch.entries[0]?.item.id ?? null);
    setBar(null);
    setSaid("Undone");
  };

  /** A, D, E and the bulk bar: on the selection, else on the open item. Questions never get approved without an answer. */
  const act = (action: InboxAction) => {
    if (selected.size) {
      const targets = flat.filter((i) => selected.has(i.id) && canTake(i, action) && !(action === "approve" && i.kind === "question"));
      resolve(targets, action);
      return;
    }
    if (!active || !canTake(active, action)) return;
    if (action === "approve" && active.kind === "question") {
      if (!wide) setSheet("detail");
      setFocusAnswer((n) => n + 1);
      return;
    }
    resolve([active], action);
  };

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const move = (to: number) => {
    const item = flat[Math.max(0, Math.min(flat.length - 1, to))];
    if (!item) return;
    setActiveId(item.id);
    setSaid(`${item.title}, ${flat.indexOf(item) + 1} of ${flat.length}`);
  };

  const open = (item: InboxItem) => {
    setActiveId(item.id);
    if (!wide) setSheet("detail");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [contenteditable='true']")) return;
    const onList = t === list.current;
    const at = active ? flat.indexOf(active) : -1;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const handled = () => e.preventDefault();
    if (key === "j" || (onList && key === "ArrowDown")) return handled(), move(at + 1);
    if (key === "k" || (onList && key === "ArrowUp")) return handled(), move(at - 1);
    if (onList && key === "Home") return handled(), move(0);
    if (onList && key === "End") return handled(), move(flat.length - 1);
    if (onList && key === "Enter" && active) {
      handled();
      if (wide) {
        markRead(active);
        detail.current?.focus();
      } else open(active);
      return;
    }
    if (key === "a" || key === "d" || key === "e") return handled(), act(key === "a" ? "approve" : key === "d" ? "deny" : "done");
    if (key === "x" && active) return handled(), toggle(active.id);
    if (key === "z" && bar) return handled(), undo();
    if (key === "Escape" && selected.size) {
      handled();
      setSelected(new Set());
    }
  };

  /* ── Pieces ── */

  const footerButtons = (item: InboxItem) => {
    const actions = actionsOf(item).filter((a) => !(item.kind === "question" && a.action === "approve"));
    if (item.kind === "approval" || !actions.length) return null;
    return (
      <div className="flex w-full flex-wrap items-center gap-2">
        {actions.map(({ action, label }) => {
          const key = action === "approve" ? "A" : action === "deny" ? "D" : "E";
          const primary = action === "approve";
          return (
            <Button
              key={action}
              variant={primary ? "primary" : action === "deny" ? "secondary" : "ghost"}
              onClick={() => resolve([item], action)}
              iconRight={
                <Kbd size="sm" tone={primary ? "inverse" : "default"} className="pointer-coarse:hidden">
                  {key}
                </Kbd>
              }
            >
              {label}
            </Button>
          );
        })}
      </div>
    );
  };

  const body = (item: InboxItem) => {
    switch (item.kind) {
      case "approval": {
        if (!mounted) return null;
        const actor: Actor = { id: item.agent, type: "agent", label: item.agent };
        // Approval Prompt keeps its own clock; shift the time so its age agrees with a fixed `now`.
        return (
          <ApprovalPrompt
            live={false}
            history={0}
            actors={[actor]}
            approvals={[{ id: item.id, actor: item.agent, title: item.title, detail: item.detail, task: item.task, requestedAt: real === null || now === null ? item.createdAt : item.createdAt + (real - now) }]}
            onDecision={(_, d) => resolve([item], d === "approved" ? "approve" : "deny")}
          />
        );
      }
      case "question": {
        const answer = answers[item.id] ?? "";
        const text = item.allowText ?? !item.choices?.length;
        const set = (v: string) => setAnswers((a) => ({ ...a, [item.id]: v }));
        return (
          <div className="flex flex-col gap-3">
            <p className="text-[14px] leading-relaxed">{item.prompt}</p>
            <div data-inbox-answer="" className="flex flex-col gap-2">
              {!!item.choices?.length && (
                <RadioGroup aria-label="Your answer" variant="card" size="sm" value={item.choices.includes(answer) ? answer : ""} onValueChange={set} options={item.choices.map((c) => ({ value: c, label: c }))} />
              )}
              {text && (
                <Textarea
                  aria-label="Your answer"
                  placeholder={item.choices?.length ? "Or type your answer" : "Type your answer"}
                  rows={3}
                  className="min-h-16"
                  value={item.choices?.includes(answer) ? "" : answer}
                  onChange={(e) => set(e.target.value)}
                />
              )}
            </div>
            <div>
              <Button disabled={!answer.trim()} onClick={() => resolve([item], "approve", answer)}>
                {actionsOf(item).find((a) => a.action === "approve")?.label}
              </Button>
            </div>
          </div>
        );
      }
      case "diff":
        return <InboxDiff path={item.path} before={item.before} after={item.after} patch={item.patch} />;
      case "failure": {
        const actors: Actor[] = [
          { id: item.agent, type: "agent", label: item.agent },
          { id: `tool:${item.tool}`, type: "tool", label: item.tool },
        ];
        return (
          <ToolCallCard
            variant="card"
            now={now ?? undefined}
            actors={actors}
            span={{ id: item.id, from: item.agent, to: `tool:${item.tool}`, startedAt: item.createdAt, endedAt: item.createdAt, outcome: "failure", summary: item.title, error: item.error, input: item.input }}
          />
        );
      }
      case "custom": {
        if (renderItem) return renderItem(item, { resolve: (action, answer) => resolve([item], action, answer) });
        const data = item.data && typeof item.data === "object" && !Array.isArray(item.data) ? Object.entries(item.data as Record<string, unknown>) : [];
        return (
          <div className="flex flex-col gap-4">
            {item.summary && <p className="text-[14px] leading-relaxed">{item.summary}</p>}
            {data.length > 0 && (
              <dl className="flex flex-col gap-2">
                {data.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 text-[13.5px]">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="min-w-0">{typeof v === "string" || typeof v === "number" ? v : JSON.stringify(v)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        );
      }
    }
  };

  const article = (item: InboxItem, withFooter: boolean) => {
    const urgent = item.urgency === "high" && <span className={URGENT_PILL}>{URGENCY_LABEL.high}</span>;
    const footer = withFooter && footerButtons(item);
    return (
      <article className="flex min-h-full flex-col gap-4 p-4" aria-label={item.title}>
        <header className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              {KIND_ICON[item.kind]}
              {kindLabel(item)}
            </span>
            {urgent}
            {item.kind === "approval" ? (
              <span className="ml-auto">
                <Button variant="ghost" size="xs" onClick={() => resolve([item], "done")} iconRight={<Kbd size="sm" className="pointer-coarse:hidden">E</Kbd>}>
                  Done
                </Button>
              </span>
            ) : (
              <>
                <span aria-hidden="true">·</span>
                <span>{item.agent}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{now === null ? "" : ago(now - item.createdAt)}</span>
              </>
            )}
          </div>
          {item.kind !== "approval" && <h3 className="text-[16px] leading-snug font-semibold tracking-tight">{item.title}</h3>}
        </header>
        <div className="min-w-0 flex-1">{body(item)}</div>
        {footer && <div data-inbox-footer="" className="sticky bottom-0 -mx-4 -mb-4 hidden border-t bg-card px-4 py-3 @2xl/inbox:block">{footer}</div>}
      </article>
    );
  };

  const selects = (
    <>
      <Select size="sm" aria-label="Agent" value={filters.agent} onChange={(e) => setFilters((f) => ({ ...f, agent: e.target.value }))} options={[{ value: "", label: "All agents" }, ...agents]} />
      <Select
        size="sm"
        aria-label="Kind"
        value={filters.kind}
        onChange={(e) => setFilters((f) => ({ ...f, kind: e.target.value }))}
        options={[{ value: "", label: "All kinds" }, ...(Object.keys(KIND_LABEL) as InboxKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))]}
      />
      <Select
        size="sm"
        aria-label="Urgency"
        value={filters.urgency}
        onChange={(e) => setFilters((f) => ({ ...f, urgency: e.target.value }))}
        options={[{ value: "", label: "Any urgency" }, ...(["high", "normal", "low"] as const).map((u) => ({ value: u, label: URGENCY_LABEL[u] }))]}
      />
      <Select
        size="sm"
        aria-label="Group"
        value={groupBy}
        onChange={(e) => setGroupBy(e.target.value as InboxGroupBy)}
        options={[
          { value: "none", label: "No groups" },
          { value: "agent", label: "By agent" },
          { value: "kind", label: "By kind" },
        ]}
      />
    </>
  );

  const anySelected = selected.size > 0;
  const activeIndex = active ? flat.indexOf(active) : -1;

  return (
    <div ref={root} onKeyDown={onKeyDown} className={cn("@container/inbox relative flex h-[34rem] min-w-0 flex-col overflow-hidden rounded-[14px] border bg-card text-foreground", className)}>
      <MotionStyle />
      <div className="flex min-h-0 flex-col gap-2 border-b px-3 py-2.5">
        {anySelected ? (
          <div className="flex min-h-7 flex-wrap items-center gap-1.5" role="toolbar" aria-label="Bulk actions">
            <span className="mr-1 text-[13px] font-medium tabular-nums">{selected.size} selected</span>
            <Button size="sm" onClick={() => act("approve")}>
              Approve
            </Button>
            <Button size="sm" variant="secondary" onClick={() => act("deny")}>
              Deny
            </Button>
            <Button size="sm" variant="ghost" onClick={() => act("done")}>
              Done
            </Button>
            <span className="flex-1" />
            <Button size="sm" variant="quiet" onClick={() => setSelected(new Set(flat.map((i) => i.id)))}>
              Select all
            </Button>
            <Button size="sm" variant="quiet" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        ) : (
          <div className="flex min-h-7 flex-wrap items-center gap-x-2 gap-y-2">
            <h2 className="mr-1 text-[14px] font-semibold tracking-tight">Inbox</h2>
            <span className="rounded-full bg-muted px-1.5 text-[11.5px] font-medium tabular-nums text-muted-foreground">{live.length}</span>
            <span className="flex-1" />
            <div className="hidden gap-2 @lg/inbox:flex">{selects}</div>
            <Button size="sm" variant="secondary" className="@lg/inbox:hidden" onClick={() => setSheet("filter")}>
              {filtered ? `Filter · ${[filters.agent, filters.kind, filters.urgency].filter(Boolean).length}` : "Filter"}
            </Button>
          </div>
        )}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 @2xl/inbox:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="relative min-h-0 min-w-0">
          {flat.length === 0 ? (
            <div className="h-full overflow-y-auto @2xl/inbox:border-r">
              {live.length === 0 ? (
                (empty ?? <Empty size="sm" icon={KIND_ICON.approval} title="Nothing is waiting on you" description="When an agent needs an answer, an approval or a review, it lands here." />)
              ) : (
                <Empty
                  size="sm"
                  role="status"
                  title="Nothing matches"
                  description="Clear a filter to see the rest."
                  actions={
                    <Button size="sm" variant="secondary" onClick={() => setFilters(NO_FILTERS)}>
                      Clear filters
                    </Button>
                  }
                />
              )}
            </div>
          ) : (
            <div
              ref={list}
              role="listbox"
              tabIndex={0}
              aria-label="Waiting on you"
              aria-multiselectable="true"
              aria-activedescendant={active ? optionId(active.id) : undefined}
              aria-describedby={`${uid}-keys`}
              className="group/list h-full overflow-y-auto overscroll-contain py-1 outline-none @2xl/inbox:border-r"
            >
              {motion.map((r) => {
                if (r.item.group !== undefined)
                  return (
                    <div key={r.key} aria-hidden="true" className={cn("su-m-row", "sticky top-0 z-[1]")} data-exiting={r.exiting ? "" : undefined}>
                      <div>
                        <div data-inbox-group="" className="bg-card px-3.5 pt-2.5 pb-1 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">
                          {r.item.group}
                        </div>
                      </div>
                    </div>
                  );
                const item = r.item.item;
                const on = !r.exiting && active?.id === item.id;
                const picked = selected.has(item.id);
                const unread = isUnread(item);
                const index = flat.indexOf(item);
                return (
                  <div
                    key={r.key}
                    id={r.exiting ? undefined : optionId(item.id)}
                    role={r.exiting ? undefined : "option"}
                    aria-selected={r.exiting ? undefined : picked}
                    aria-hidden={r.exiting || undefined}
                    aria-label={r.exiting || now === null ? undefined : rowLabel(item, unread, now, index, flat.length)}
                    data-active={on || undefined}
                    data-unread={unread || undefined}
                    data-entering={r.entering && !r.exiting && arrived.has(item.id) ? "" : undefined}
                    data-exiting={r.exiting ? "" : undefined}
                    className="su-m-row"
                    onClick={() => !r.exiting && open(item)}
                  >
                    <div>
                      <div
                        className={cn(
                          "group/row relative mx-1.5 flex cursor-default items-start gap-2.5 rounded-[10px] px-2 py-2 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                          on
                            ? "bg-[color-mix(in_srgb,var(--muted)_80%,transparent)] group-focus-visible/list:outline-solid group-focus-visible/list:outline-2 group-focus-visible/list:-outline-offset-2 group-focus-visible/list:outline-ring"
                            : "hover:bg-[color-mix(in_srgb,var(--muted)_45%,transparent)]",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="mt-px grid size-5 shrink-0 cursor-pointer place-items-center rounded-[6px] text-muted-foreground"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggle(item.id);
                          }}
                        >
                          <span
                            className={cn(
                              "size-4 place-items-center rounded-[5px] border transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                              picked ? "grid border-transparent bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))]" : anySelected ? "grid bg-background" : "hidden bg-background group-hover/row:grid",
                            )}
                          >
                            {picked && <Check />}
                          </span>
                          <span className={anySelected || picked ? "hidden" : "group-hover/row:hidden"}>{KIND_ICON[item.kind]}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline gap-2">
                            <span className={cn("min-w-0 flex-1 truncate text-[13.5px] leading-snug", unread ? "font-semibold text-foreground" : "font-normal text-muted-foreground")}>{item.title}</span>
                            <span className="flex shrink-0 items-center gap-1.5 text-[12px] tabular-nums text-muted-foreground">
                              {item.urgency === "high" && <span aria-hidden="true" className="size-1.5 rounded-full bg-red-500" />}
                              {now === null ? "" : age(now - item.createdAt)}
                            </span>
                          </span>
                          <span className="block truncate text-[12.5px] text-muted-foreground">
                            {item.agent}
                            {item.summary && ` · ${item.summary}`}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {error ? (
            <div role="alert" className="absolute inset-x-2 bottom-2 flex items-center gap-3 rounded-[12px] bg-red-600 py-2 pr-2 pl-3.5 text-[13px] text-white shadow-lg dark:bg-red-700">
              <span className="min-w-0 flex-1">{error}</span>
              <button type="button" className="inline-flex h-7 shrink-0 items-center rounded-[8px] px-2.5 font-medium hover:bg-white/15 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-white" onClick={() => setError(null)}>
                Dismiss
              </button>
            </div>
          ) : (
            <div className={cn("pointer-events-none absolute inset-x-2 bottom-2 flex justify-center transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", bar ? "opacity-100" : "opacity-0")} aria-hidden={!bar}>
              <div className={cn("flex max-w-full items-center gap-3 rounded-[12px] bg-foreground py-1.5 pr-1.5 pl-3.5 text-[13px] text-background shadow-lg", bar && "pointer-events-auto")}>
                <span className="min-w-0 truncate">{bar?.text}</span>
                <button
                  type="button"
                  tabIndex={bar ? 0 : -1}
                  onClick={undo}
                  className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 font-medium text-background underline-offset-2 hover:bg-background/15 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-background"
                >
                  Undo
                  <Kbd size="sm" className="border-background/30 bg-transparent text-background/80 pointer-coarse:hidden">
                    Z
                  </Kbd>
                </button>
              </div>
            </div>
          )}
        </div>

        <div ref={detail} role="region" aria-label="Detail" tabIndex={-1} className="hidden min-h-0 min-w-0 overflow-y-auto outline-none @2xl/inbox:block">
          {active ? article(active, true) : <Empty size="sm" title="Pick an item" description="Use J and K to move, Enter to open." />}
        </div>
      </div>

      <div data-inbox-sheet={uid} className="contents">
        <Sheet
          side="bottom"
          open={sheet === "filter" || (sheet === "detail" && !!active)}
          onOpenChange={(o) => !o && setSheet(null)}
          title={sheet === "filter" ? "Filter" : active?.title}
          bodyClassName={sheet === "filter" ? undefined : "px-0 py-0"}
          footer={
            sheet === "filter" ? (
              <div className="flex w-full items-center gap-2">
                <Button onClick={() => setSheet(null)}>
                  Show {flat.length} {flat.length === 1 ? "item" : "items"}
                </Button>
                <Button variant="ghost" disabled={!filtered} onClick={() => setFilters(NO_FILTERS)}>
                  Clear all
                </Button>
              </div>
            ) : (
              active && footerButtons(active)
            )
          }
        >
          {sheet === "filter" ? <div className="grid gap-3 [&_select]:w-full">{selects}</div> : sheet === "detail" && active ? article(active, false) : null}
        </Sheet>
      </div>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {said}
      </div>
      <span id={`${uid}-keys`} className="sr-only">
        {activeIndex >= 0 ? `Item ${activeIndex + 1} of ${flat.length}. ` : ""}Keys: J and K move, Enter opens, A approves, D denies, E marks done, X selects, Z undoes.
      </span>
    </div>
  );
}

export default AgentInbox;
