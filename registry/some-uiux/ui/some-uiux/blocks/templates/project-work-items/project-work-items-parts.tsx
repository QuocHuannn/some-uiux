"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import type { WorkItem } from "./project-work-items-data";
import { formatRange, nextOf, resolveOwner, statusOf, formatDay, type Who } from "./project-work-items-utils";

export const glyph = (d: string, extra?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={extra}>
    <path d={d} />
  </svg>
);

const TILE = "inline-flex flex-none items-center justify-center rounded-[6px] bg-foreground/[0.05] ring-1 ring-foreground/[0.06] ring-inset";

/** The emoji tile of a work item or a phase. */
export function EmojiTile({ emoji, size = 24, className }: { emoji: string; size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn(TILE, className)} style={{ width: size, height: size, fontSize: Math.round(size * 0.57), lineHeight: 1 }}>
      {emoji}
    </span>
  );
}

/** A person's photo, an agent's model mark, or a dashed circle for nobody. */
export function WhoAvatar({ who, size = 16, ring = "ring-1 ring-foreground/10", className }: { who: Who; size?: number; ring?: string; className?: string }) {
  const box = { width: size, height: size };
  if (who.kind === "none") return <span aria-hidden="true" className={cn("inline-block flex-none rounded-full border border-dashed border-foreground/40", className)} style={box} />;
  if (who.kind === "agent") {
    return (
      <span aria-hidden="true" className={cn("inline-flex flex-none items-center justify-center overflow-hidden rounded-full bg-background", ring, className)} style={box}>
        <span className="flex size-[68%] items-center justify-center [&>*]:size-full">{modelIcon(who.model ?? who.first) ?? <span className="text-[8px] font-semibold">{who.first.charAt(0)}</span>}</span>
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={cn("inline-flex flex-none overflow-hidden rounded-full bg-muted", ring, className)} style={box}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" loading="lazy" decoding="async" className="size-full object-cover" src={who.avatar} />
    </span>
  );
}

/** Avatar and name; an agent's role is muted. */
export function OwnerChip({ who, size = 16, muted }: { who: Who; size?: number; muted?: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <WhoAvatar who={who} size={size} />
      <span className={cn("truncate", (muted || who.kind === "none") && "text-muted-foreground")}>
        {who.kind === "agent" ? (
          <>
            {who.first}
            {who.role && <span className="text-muted-foreground"> · {who.role}</span>}
          </>
        ) : (
          who.name
        )}
      </span>
    </span>
  );
}

export function StatusBadge({ item, today }: { item: WorkItem; today: string }) {
  const s = statusOf(item, today);
  return (
    <Badge size="sm" tone={s.tone === "danger" ? "danger" : s.tone === "success" ? "success" : s.tone === "info" ? "info" : "neutral"} dot className="flex-none">
      {s.label}
    </Badge>
  );
}

export function SubtaskList({ item, onToggle, className }: { item: WorkItem; onToggle?: (subtaskId: string, done: boolean) => void; className?: string }) {
  const subs = item.subtasks ?? [];
  const done = subs.filter((s) => s.done).length;
  return (
    // 8px between rows keeps the 14px boxes 24px apart (WCAG 2.5.8 spacing).
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between text-[12px] text-muted-foreground">
        <span>Subtasks</span>
        <span className="tabular-nums">
          {done} of {subs.length}
        </span>
      </div>
      {subs.map((s) => (
        <Checkbox
          key={s.id}
          size="sm"
          checked={s.done}
          onChange={(e) => onToggle?.(s.id, e.target.checked)}
          label={<span className={cn("text-[12px]", s.done && "text-muted-foreground line-through")}>{s.label}</span>}
        />
      ))}
    </div>
  );
}

/** The list pane under an item: its subtasks, or what it waits on. */
export function ItemSide({ item, items, onToggle }: { item: WorkItem; items: WorkItem[]; onToggle: (subtaskId: string, done: boolean) => void }) {
  return (
    <div className="px-4 py-3">
      {item.subtasks?.length ? (
        <SubtaskList item={item} onToggle={onToggle} className="pl-7" />
      ) : (
        <div className="flex flex-col gap-1.5 pl-7 text-[12px] text-muted-foreground">
          <span>Waits on</span>
          {item.after?.length ? (
            item.after.map((id) => {
              const d = items.find((i) => i.id === id);
              return (
                <span key={id} className="flex items-center gap-2 text-foreground">
                  <span className="font-mono text-[11px] text-muted-foreground">{id}</span>
                  <span className="truncate">{d?.title}</span>
                </span>
              );
            })
          ) : (
            <span className="text-foreground">Nothing</span>
          )}
        </div>
      )}
    </div>
  );
}

const Flag = () => glyph("M3.5 14V2.75M3.5 3h8l-1.75 3 1.75 3h-8");

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-[13px] whitespace-nowrap text-foreground">{children}</span>
    </div>
  );
}

/** Dates, priority, owner and what is next: the facts of an item. */
export function ItemFacts({ item, items, className, compact }: { item: WorkItem; items: WorkItem[]; className?: string; compact?: boolean }) {
  const next = nextOf(items, item.id);
  return (
    <div className={cn("grid gap-x-5 gap-y-3", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto]", className)}>
      <Field label="Dates">{item.milestone ? formatDay(item.start) : formatRange(item.start, item.end)}</Field>
      <Field label="Priority">
        {item.priority ? (
          <>
            <span aria-hidden="true" className="size-3.5 text-muted-foreground [&_svg]:size-3.5">
              <Flag />
            </span>
            {item.priority}
          </>
        ) : (
          "-"
        )}
      </Field>
      <Field label="Owner">
        <OwnerChip who={resolveOwner(item.owner)} />
      </Field>
      <Field label="Next">
        {next ? (
          <>
            <span className="font-mono text-[12px]">{next.id}</span>
            <span className="text-muted-foreground">{formatDay(next.start)}</span>
          </>
        ) : (
          "-"
        )}
      </Field>
    </div>
  );
}

/** The card that opens under a bar on the timeline. */
export function ItemCard({ item, items, today, onClose, onMore }: { item: WorkItem; items: WorkItem[]; today: string; onClose: () => void; onMore: () => void }) {
  return (
    <div role="group" aria-label={`${item.id} details`} className="w-[min(480px,100%)] rounded-2xl bg-card p-4 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.25)] ring-1 ring-foreground/10">
      <div className="flex items-center gap-2">
        <StatusBadge item={item} today={today} />
        <span className="font-mono text-[11px] text-muted-foreground">{item.id}</span>
        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className="ml-auto flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/6 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {glyph("M4.5 4.5l7 7M11.5 4.5l-7 7", "size-4")}
        </button>
      </div>
      <div className="mt-1 flex items-center justify-between gap-3">
        <h3 className="truncate text-[16px] leading-6 font-semibold">{item.title}</h3>
        <Button variant="secondary" size="sm" onClick={onMore}>
          View details
        </Button>
      </div>
      <div className="mt-3 border-t border-foreground/8 pt-3">
        <ItemFacts item={item} items={items} />
      </div>
    </div>
  );
}
