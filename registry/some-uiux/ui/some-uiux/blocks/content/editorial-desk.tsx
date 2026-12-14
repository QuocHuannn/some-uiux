"use client";
/** @registry name="editorial-desk" type="block" title="Editorial Desk" description="The home of a content team: four numbers, an AI row of things that need you with a one-click fix each, and the posts as a table, a board by status or a calendar of scheduled posts." */

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ContentTable } from "./content-table";
import type { BulkAction, PostStatus } from "./content-table-utils";
import { EditorialBoard } from "./editorial-desk-board";
import { EditorialCalendar } from "./editorial-desk-calendar";
import { STAT_META, deltaText, deskItems, deskStats, patchPost, type DeskPost, type DeskStats, type FixItem, type PostPatch } from "./editorial-desk-utils";

export type { DeskPost, DeskStats, FixItem, FixKind, PostAi } from "./editorial-desk-utils";

export type DeskView = "table" | "board" | "calendar";

export interface EditorialDeskProps {
  /** The posts. Besides the Content table fields, cover, seo (0 to 100) and imagesMissingAlt feed the thumbnail, the ring and the numbers; ai holds what the AI drafted. */
  posts: DeskPost[];
  /** Fixes one item of the AI row. A rejection shows its message on the card. The signal aborts when the desk unmounts. */
  onFix?: (item: FixItem, signal?: AbortSignal) => Promise<unknown> | void;
  /** Last week's four numbers. With them each number shows its change since. */
  previous?: Partial<DeskStats>;
  /** A board drop (status, scheduledAt) or a calendar drag (scheduledAt). The desk shows it at once and keeps it until posts answers. */
  onChange?: (id: string, patch: { status?: PostStatus; scheduledAt?: number | null }) => Promise<unknown> | void;
  /** Bulk actions of the table view, as the Content table takes them. */
  onBulk?: (action: BulkAction, ids: string[], options: { at?: number }) => Promise<unknown> | void;
  onOpen?: (post: DeskPost) => void;
  onCreate?: () => void;
  view?: DeskView;
  defaultView?: DeskView;
  onViewChange?: (view: DeskView) => void;
  /** Fixes the clock for "older than a week" and the ages, for tests and screenshots. */
  now?: number;
  className?: string;
}

const ICONS: Record<FixItem["kind"], string> = {
  alt: "M2.5 4.5h11v7h-11zM5.5 9.5l2-2 2 2 1-1 2 2",
  seo: "M10.5 10.5l3 3",
  stale: "M8 4.5V8l2.2 1.4M2.8 8a5.2 5.2 0 1 0 1.5-3.7M2.5 3v2.3h2.3",
};

function KindIcon({ kind }: { kind: FixItem["kind"] }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {kind === "seo" && <circle cx="7" cy="7" r="4.25" />}
      <path d={ICONS[kind]} />
    </svg>
  );
}

function FixCard({ item, postTitle, onApply, onReview, pending, error }: { item: FixItem; postTitle: string; onApply?: () => void; onReview?: () => void; pending: boolean; error?: string }) {
  return (
    <div className="pb-2">
      <div className="flex min-w-0 flex-col gap-2 rounded-lg border bg-background px-3 py-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 grid size-5 flex-none place-items-center text-muted-foreground [&_svg]:size-4">
            <KindIcon kind={item.kind} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium" title={postTitle}>
              {postTitle}
            </span>
            <span className="block truncate text-[12.5px] text-muted-foreground">{item.detail}</span>
          </span>
        </div>
        {item.proposal && (
          <div className="min-w-0 border-l-2 border-[color:var(--su-accent,var(--primary))]/40 pl-2.5">
            <span className="block text-[11.5px] text-muted-foreground">{item.proposalLabel}</span>
            {item.kind === "seo" && <span className="line-clamp-1 text-[12.5px] leading-snug text-muted-foreground line-through">{item.postTitle}</span>}
            <span className="line-clamp-2 text-[12.5px] leading-snug text-foreground">{item.proposal}</span>
          </div>
        )}
        {error && (
          <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <div className="flex items-center gap-2">
          <Button size="sm" loading={pending} disabled={!onApply} onClick={onApply}>
            Apply
          </Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={onReview}>
            Review
          </Button>
        </div>
      </div>
    </div>
  );
}

const Plus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

export function EditorialDesk({ posts, onFix, previous, onChange, onBulk, onOpen, onCreate, view: viewProp, defaultView = "table", onViewChange, now: nowProp, className }: EditorialDeskProps) {
  const [clock, setClock] = useState<number | null>(null);
  // Date.now() is read after mount so the server render matches.
  useEffect(() => setClock(Date.now()), []);
  const now = nowProp ?? clock;
  const [ownView, setOwnView] = useState<DeskView>(defaultView);
  const view = viewProp ?? ownView;
  const setView = (v: DeskView) => {
    if (viewProp === undefined) setOwnView(v);
    onViewChange?.(v);
  };

  // A change shows at once and stays until `posts` answers.
  const [patches, setPatches] = useState<Record<string, PostPatch>>({});
  useEffect(() => setPatches({}), [posts]);
  const shown = useMemo(() => posts.map((p) => (patches[p.id] ? patchPost(p, patches[p.id]) : p)), [posts, patches]);
  const [moveError, setMoveError] = useState<string | null>(null);
  const change = async (id: string, patch: PostPatch) => {
    setMoveError(null);
    setPatches((all) => ({ ...all, [id]: { ...all[id], ...patch } }));
    try {
      await onChange?.(id, patch);
    } catch (e) {
      setPatches((all) => {
        const next = { ...all };
        delete next[id];
        return next;
      });
      setMoveError(e instanceof Error && e.message ? e.message : "Could not save the change.");
    }
  };

  // Until the clock is known (0 is the epoch), the week-based numbers stay blank and no draft counts as stale.
  const stats = deskStats(shown, now ?? 0);
  const items = deskItems(shown, now ?? 0);
  const [gone, setGone] = useState<Record<string, true>>({});
  useEffect(() => setGone({}), [posts]);
  const [pending, setPending] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState(false);
  const live = items.filter((i) => !gone[i.id]);
  const visible = expanded ? live : live.slice(0, 3);

  const aborter = useRef(new AbortController());
  useEffect(() => {
    const ctl = (aborter.current = new AbortController());
    return () => ctl.abort();
  }, []);

  const apply = async (item: FixItem) => {
    if (!onFix || pending) return;
    setPending(item.id);
    setErrors((e) => {
      const n = { ...e };
      delete n[item.id];
      return n;
    });
    try {
      await onFix(item, aborter.current.signal);
      setGone((g) => ({ ...g, [item.id]: true }));
    } catch (e) {
      if (aborter.current.signal.aborted) return;
      setErrors((all) => ({ ...all, [item.id]: e instanceof Error && e.message ? e.message : "Could not apply the fix." }));
    } finally {
      setPending(null);
    }
  };
  const open = (postId: string) => {
    const post = shown.find((p) => p.id === postId);
    if (post) onOpen?.(post);
  };

  return (
    <div data-slot="editorial-desk" className={cn("@container flex min-w-0 flex-col gap-4", className)}>
      <MotionStyle />
      <section aria-label="This week" className="grid grid-cols-2 gap-2.5 @2xl:grid-cols-4">
        {STAT_META.map((m) => {
          const before = previous?.[m.key];
          const known = now !== null || (m.key !== "published" && m.key !== "staleDrafts");
          const delta = before === undefined || !known ? "" : deltaText(stats[m.key], before);
          const better = before !== undefined && (m.goodWhen === "up" ? stats[m.key] > before : stats[m.key] < before);
          return (
            <div key={m.key} className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-border bg-card px-3.5 py-3">
              <span className="truncate text-[12.5px] text-muted-foreground">{m.label}</span>
              <span className="flex items-baseline gap-2">
                <span className="text-[22px] leading-tight font-semibold tracking-tight tabular-nums">{known ? stats[m.key] : "\u00a0"}</span>
                {delta && (
                  <span title="Compared with last week" className={cn("text-[12px] font-medium tabular-nums", better ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
                    {delta}
                    <span className="sr-only"> since last week</span>
                  </span>
                )}
              </span>
              <span className="truncate text-[11.5px] text-muted-foreground">{m.hint}</span>
            </div>
          );
        })}
      </section>

      {live.length > 0 && (
        <section aria-label="AI needs you" className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-[color:var(--su-accent,var(--primary))]/30 bg-muted/30 p-3">
          <div className="flex items-center gap-2">
            <span className="grid size-5 flex-none place-items-center text-[color:var(--su-accent,var(--primary))] [&_svg]:size-4">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M8 2.5v3M8 10.5v3M2.5 8h3M10.5 8h3M4.5 4.5l1.5 1.5M10 10l1.5 1.5M11.5 4.5 10 6M6 10l-1.5 1.5" />
              </svg>
            </span>
            <h3 className="text-[13px] font-semibold">AI needs you</h3>
            <span role="status" aria-live="polite" className="text-[12.5px] text-muted-foreground">
              {live.length} to look at
            </span>
          </div>
          <ul className="-mb-2 grid min-w-0 grid-cols-1 gap-x-2 @xl:grid-cols-2 @4xl:grid-cols-3">
            {visible.map((item) => (
              <li key={item.id} className="min-w-0">
                <Fold open className="min-w-0" ms={180}>
                  <FixCard item={item} postTitle={item.postTitle} pending={pending === item.id} error={errors[item.id]} onApply={onFix ? () => apply(item) : undefined} onReview={() => open(item.postId)} />
                </Fold>
              </li>
            ))}
          </ul>
          {live.length > 3 && (
            <div>
              <Button size="sm" variant="ghost" onClick={() => setExpanded((v) => !v)}>
                {expanded ? "Show fewer" : `Show ${live.length - 3} more`}
              </Button>
            </div>
          )}
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl
          size="sm"
          aria-label="View"
          value={view}
          onValueChange={(v) => setView(v as DeskView)}
          options={[
            { value: "table", label: "Table" },
            { value: "board", label: "Board" },
            { value: "calendar", label: "Calendar" },
          ]}
        />
        {view !== "table" && onCreate && (
          <Button size="sm" icon={<Plus />} onClick={onCreate}>
            New post
          </Button>
        )}
      </div>

      {view === "table" && <ContentTable posts={shown} now={now ?? undefined} onBulk={onBulk} onOpen={(p) => onOpen?.(p as DeskPost)} onCreate={onCreate} />}
      {/* The board reads the clock only when a post is moved, which is after mount. */}
      {view === "board" && <EditorialBoard posts={shown} now={now ?? 0} onOpen={onOpen} onChange={(id, patch) => change(id, patch)} />}
      {view === "calendar" &&
        (now === null ? (
          // The month to open needs today, known after mount; hold the space until then.
          <div aria-hidden="true" className="min-h-[28rem] rounded-xl border border-border bg-card" />
        ) : (
          <EditorialCalendar posts={shown} now={now} onOpen={onOpen} onChange={(id, patch) => change(id, patch)} />
        ))}
      {moveError && (
        <p role="alert" className="px-1 text-[12.5px] text-red-700 dark:text-red-300">
          {moveError}
        </p>
      )}
    </div>
  );
}

export default EditorialDesk;
