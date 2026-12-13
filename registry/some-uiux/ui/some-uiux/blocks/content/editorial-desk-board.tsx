"use client";

import { DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { STATUS_META, coverOf, formatWhen, type PostStatus } from "./content-table-utils";
import { DAY, type DeskPost } from "./editorial-desk-utils";
import { ScoreRing } from "./seo-panel";

export const BOARD_COLUMNS: PostStatus[] = ["draft", "review", "scheduled", "published"];
const DOT: Record<PostStatus, string | null> = { draft: null, review: "bg-amber-500", scheduled: "bg-sky-500", published: "bg-emerald-500", archived: null };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function Card({ post, onOpen, onMove }: { post: DeskPost; onOpen?: (p: DeskPost) => void; onMove: (id: string, status: PostStatus) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: post.id });
  const col = BOARD_COLUMNS.indexOf(post.status);
  return (
    <div
      ref={setNodeRef}
      data-card={post.id}
      role="group"
      aria-roledescription="card"
      aria-label={post.title}
      style={{ transform: CSS.Translate.toString(transform) }}
      {...listeners}
      className={cn("relative touch-none rounded-xl select-none", isDragging ? "z-20 cursor-grabbing opacity-90 shadow-lg" : "cursor-grab")}
    >
      <button
        type="button"
        {...attributes}
        tabIndex={0}
        aria-roledescription="draggable card"
        aria-label={`${post.title}. Press Enter to open, Alt with an arrow key to change status`}
        onClick={() => onOpen?.(post)}
        onKeyDown={(e) => {
          if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
          e.preventDefault();
          const next = BOARD_COLUMNS[col + (e.key === "ArrowRight" ? 1 : -1)];
          if (next) onMove(post.id, next);
        }}
        className={cn("absolute inset-0 rounded-xl outline-none", focusRing)}
      />
      <div className="pointer-events-none relative flex min-w-0 flex-col gap-2 rounded-xl bg-card p-3 text-left shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_1px_2px_rgb(0_0_0/0.05)] dark:bg-[color-mix(in_srgb,var(--muted)_42%,var(--card))]">
        <div className="flex min-w-0 items-start gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" loading="lazy" src={coverOf(post)} className="size-10 flex-none rounded-md bg-muted object-cover ring-1 ring-border" />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-[13px] leading-snug font-medium">{post.title}</span>
            <span className="block truncate font-mono text-[11.5px] text-muted-foreground">/{post.slug}</span>
          </span>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
            <span aria-hidden className="grid size-5 flex-none place-items-center rounded-md border border-border bg-muted/40 text-[10px] font-semibold text-muted-foreground">
              <span className="leading-none tracking-[0.02em]">{initials(post.author.name)}</span>
            </span>
            <span className="truncate">{post.author.name}</span>
          </span>
          {post.seo !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <ScoreRing score={post.seo} size={20} stroke={2.5} showValue={false} />
              <span aria-hidden className="text-[12px] text-muted-foreground tabular-nums">
                {post.seo}
              </span>
            </span>
          )}
        </div>
        {post.status === "scheduled" && post.scheduledAt !== undefined && <span className="text-[12px] text-sky-700 dark:text-sky-300">Goes live {formatWhen(post.scheduledAt)}</span>}
      </div>
    </div>
  );
}

function Column({ status, posts, onOpen, onMove }: { status: PostStatus; posts: DeskPost[]; onOpen?: (p: DeskPost) => void; onMove: (id: string, s: PostStatus) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      data-col={status}
      role="group"
      aria-label={STATUS_META[status].label}
      className={cn("flex min-h-24 flex-col rounded-xl p-2 transition-[background-color,box-shadow,opacity] duration-(--su-dur) ease-(--su-ease-out) bg-[color-mix(in_srgb,var(--muted)_55%,transparent)]", isOver && "shadow-[0_0_0_2px_color-mix(in_srgb,var(--ring)_60%,transparent)]")}
    >
      <div className="relative flex min-h-10 flex-col gap-2">
        {posts.map((p) => (
          <Card key={p.id} post={p} onOpen={onOpen} onMove={onMove} />
        ))}
      </div>
    </div>
  );
}

export interface EditorialBoardProps {
  posts: DeskPost[];
  now: number;
  onOpen?: (post: DeskPost) => void;
  onChange: (id: string, patch: { status: PostStatus; scheduledAt?: number | null }) => void;
}

/** The posts as columns by status. A drop changes the status; a scheduled drop keeps its time or takes the next morning. */
export function EditorialBoard({ posts: unsorted, now, onOpen, onChange }: EditorialBoardProps) {
  const posts = [...unsorted].sort((a, b) => b.updatedAt - a.updatedAt);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));
  const move = (id: string, status: PostStatus) => {
    const post = posts.find((p) => p.id === id);
    if (!post || post.status === status) return;
    if (status === "scheduled") onChange(id, { status, scheduledAt: post.scheduledAt ?? Math.floor(now / DAY) * DAY + DAY + 9 * 3_600_000 });
    else onChange(id, { status, scheduledAt: null });
  };
  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && BOARD_COLUMNS.includes(e.over.id as PostStatus)) move(String(e.active.id), e.over.id as PostStatus);
  };
  return (
    <section
      aria-label="Board"
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-card text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_1px_2px_rgb(0_0_0/0.04)] dark:bg-[color-mix(in_srgb,var(--muted)_18%,var(--card))]"
    >
      <div className="min-h-0 flex-1 overflow-auto overscroll-contain px-3 pb-3 [mask-image:linear-gradient(to_right,#000,#000_calc(100%-36px),transparent)]">
        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <div className="grid w-full gap-y-2" style={{ columnGap: 12, gridTemplateColumns: `repeat(${BOARD_COLUMNS.length}, minmax(0px, 1fr))`, minWidth: 1028 }}>
            {BOARD_COLUMNS.map((s) => (
              <div key={s} className="sticky top-0 z-10 flex h-9 items-center gap-2 bg-card px-1.5 dark:bg-[color-mix(in_srgb,var(--muted)_18%,var(--card))]">
                {DOT[s] && <span aria-hidden className={cn("size-2 flex-none rounded-full", DOT[s])} />}
                <h3 className="min-w-0 truncate text-[13px] font-medium text-foreground">{STATUS_META[s].label}</h3>
                <span className="text-[12px] text-muted-foreground tabular-nums" aria-label={`${posts.filter((p) => p.status === s).length} cards`}>
                  {posts.filter((p) => p.status === s).length}
                </span>
              </div>
            ))}
            {BOARD_COLUMNS.map((s) => (
              <Column key={s} status={s} posts={posts.filter((p) => p.status === s)} onOpen={onOpen} onMove={move} />
            ))}
          </div>
        </DndContext>
      </div>
    </section>
  );
}
