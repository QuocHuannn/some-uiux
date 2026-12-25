"use client";
/** @registry part-of="task-detail" */

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Popover } from "@/components/ui/some-uiux/popover";
import { PriorityBars, PRIORITY_LABEL } from "@/components/ui/some-uiux/priority-bars";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { KanbanLabel, KanbanPerson } from "./kanban-types";
import {
  DETAIL_PRIORITIES,
  defaultCountLabel,
  dueIn,
  formatDay,
  moveItem,
  newestFirst,
  parseDay,
  parseLabels,
  relTime,
  toIsoDay,
  toLabel,
  toggleLabel,
  type DetailActivity,
  type DetailFile,
  type DetailPriority,
  type DetailStatusKind,
} from "./task-detail-utils";

/* ── Glyphs (16px grid, stroke 1.5) ── */

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** The glyphs Task Detail and Task Drawer share. */
export const TaskGlyphs = {
  link: () => (
    <svg {...S}>
      <path d="M6.75 9.25a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.5.5M9.25 6.75a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.5-.5" />
    </svg>
  ),
  expand: () => (
    <svg {...S}>
      <path d="M9.5 2.75h3.75V6.5M6.5 13.25H2.75V9.5M13.25 2.75 9 7M2.75 13.25 7 9" />
    </svg>
  ),
  check: () => (
    <svg {...S} strokeWidth={1.8}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  close: () => (
    <svg {...S} strokeWidth={1.6}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  ),
  person: () => (
    <svg {...S}>
      <circle cx="8" cy="5.75" r="2.75" />
      <path d="M2.75 13.75c.9-2.4 2.9-3.75 5.25-3.75s4.35 1.35 5.25 3.75" />
    </svg>
  ),
  more: () => (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="3.5" cy="8" r="1.3" />
      <circle cx="8" cy="8" r="1.3" />
      <circle cx="12.5" cy="8" r="1.3" />
    </svg>
  ),
  arrow: () => (
    <svg {...S}>
      <path d="M3 8h9M8.75 4.75 12 8l-3.25 3.25" />
    </svg>
  ),
  calendar: () => (
    <svg {...S}>
      <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
      <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
    </svg>
  ),
  clock: () => (
    <svg {...S}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 5v3.25l2 1.25" />
    </svg>
  ),
  coin: () => (
    <svg {...S}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M9.75 6.25C9.5 5.6 8.85 5.25 8 5.25c-1.1 0-1.75.55-1.75 1.3 0 1.8 3.5.9 3.5 2.75 0 .8-.75 1.45-1.75 1.45-.9 0-1.6-.4-1.85-1.1M8 4.25v1M8 10.75v1" />
    </svg>
  ),
  bell: () => (
    <svg {...S}>
      <path d="M4 10.5V7a4 4 0 0 1 8 0v3.5l1 1.5H3l1-1.5ZM6.5 13.5a1.6 1.6 0 0 0 3 0" />
    </svg>
  ),
  columns: () => (
    <svg {...S}>
      <rect x="2.5" y="3" width="11" height="10" rx="1.75" />
      <path d="M6.17 3v10M9.83 3v10" />
    </svg>
  ),
  trash: () => (
    <svg {...S}>
      <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
    </svg>
  ),
  retry: () => (
    <svg {...S}>
      <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77M2.5 2.75v2.5H5" />
    </svg>
  ),
  external: () => (
    <svg {...S}>
      <path d="M9 2.75h4.25V7M13 3 7.5 8.5M11.5 9.5v2.25a1.5 1.5 0 0 1-1.5 1.5H4.25a1.5 1.5 0 0 1-1.5-1.5V6a1.5 1.5 0 0 1 1.5-1.5H6.5" />
    </svg>
  ),
  chevron: () => (
    <svg {...S} strokeWidth={1.7}>
      <path d="M6 4l4 4-4 4" />
    </svg>
  ),
  plus: () => (
    <svg {...S} strokeWidth={1.6}>
      <path d="M8 3.5v9M3.5 8h9" />
    </svg>
  ),
  clip: () => (
    <svg {...S}>
      <path d="m12.25 7.5-4.4 4.4a2.5 2.5 0 0 1-3.5-3.5l4.6-4.6a1.7 1.7 0 0 1 2.4 2.4L6.9 10.7a.85.85 0 0 1-1.2-1.2l4.1-4.1" />
    </svg>
  ),
  file: () => (
    <svg {...S}>
      <path d="M9 2.5H4.75a1.25 1.25 0 0 0-1.25 1.25v8.5a1.25 1.25 0 0 0 1.25 1.25h6.5a1.25 1.25 0 0 0 1.25-1.25V6Z" />
      <path d="M9 2.5V6h3.5" />
    </svg>
  ),
};

/** The status glyph for a drawer status (Backlog, To do, In progress, In review, Done, Canceled). */
export function StatusGlyph({ kind }: { kind: DetailStatusKind }) {
  const base = "size-4 flex-none";
  switch (kind) {
    case "backlog":
      return (
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(base, "text-muted-foreground")}>
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.2 2.1" />
        </svg>
      );
    case "todo":
      return (
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(base, "text-sky-600 dark:text-sky-400")}>
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "progress":
      return (
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(base, "text-[color:var(--su-accent,var(--primary))]")}>
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 4.1a3.9 3.9 0 0 1 0 7.8Z" fill="currentColor" />
        </svg>
      );
    case "review":
      return (
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(base, "text-amber-600 dark:text-amber-400")}>
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 4.1a3.9 3.9 0 1 1-3.9 3.9H8Z" fill="currentColor" />
        </svg>
      );
    case "done":
      return (
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(base, "text-emerald-600 dark:text-emerald-400")}>
          <circle cx="8" cy="8" r="6.25" fill="currentColor" />
          <path d="m5.3 8.2 1.9 1.9 3.5-3.9" stroke="var(--background)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "canceled":
      return (
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn(base, "text-muted-foreground")}>
          <circle cx="8" cy="8" r="6.25" fill="currentColor" />
          <path d="m5.9 5.9 4.2 4.2m0-4.2-4.2 4.2" stroke="var(--background)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

/* ── People ── */

const AGENT_BOX: Record<"xs" | "sm", string> = {
  xs: "size-5 p-[3px]",
  sm: "size-6 p-1",
};

/** A person as a round avatar with initials, an agent as its model logo in a soft square. */
export function PersonMark({ person, size = "sm" }: { person: KanbanPerson; size?: "xs" | "sm" }) {
  const icon = person.icon ?? (person.kind === "agent" ? modelIcon(person.model) : null);
  if (person.kind === "agent" || person.icon)
    return (
      <span
        aria-hidden="true"
        className={cn(
          "grid flex-none place-items-center rounded-md border border-border bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] text-muted-foreground [border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)] [&>*]:size-full [&_svg]:size-full",
          AGENT_BOX[size],
        )}
      >
        {icon}
      </span>
    );
  return <Avatar label={person.name} size={size} shape="circle" decorative />;
}

/** A glyph in a round chip, for activity without a person ("You"). */
export function GlyphMark({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-6 flex-none place-items-center rounded-full border border-border bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] text-muted-foreground [border-color:color-mix(in_srgb,var(--foreground)_10%,transparent)] [&_svg]:size-[62%]"
    >
      {children}
    </span>
  );
}

/* ── Types ── */

export interface DrawerStatusOption {
  value: string;
  label: string;
  /** A built-in glyph. */
  kind?: DetailStatusKind;
  /** Your own glyph; wins over `kind`. */
  icon?: ReactNode;
}

/** A linked task in the Blocks / Blocked by rows. */
export interface DrawerLink {
  id: string;
  keyText?: string;
  title: ReactNode;
  /** Makes the row a button that opens the task. */
  onOpen?: () => void;
}

export interface DrawerSubtask {
  id: string;
  title: string;
  done: boolean;
  /** Person id. */
  assignee?: string;
  /** Right of the title, in the accent colour: "Running". */
  meta?: ReactNode;
}

/** Each row is read only without its onChange. */
export interface TaskDrawerRows {
  status?: { value: string; options: DrawerStatusOption[]; onChange?: (value: string) => void };
  priority?: {
    value: DetailPriority | "none";
    /** The levels the menu offers, in order. Default all four. "No priority" is always last. */
    options?: readonly DetailPriority[];
    onChange?: (value: DetailPriority | "none") => void;
  };
  assignee?: { value?: string; people: KanbanPerson[]; onChange?: (id: string | undefined) => void };
  labels?: {
    value: (string | KanbanLabel)[];
    /** What the menu offers. */
    options?: KanbanLabel[];
    /** Type labels instead: comma separated, edited in place. */
    freeform?: boolean;
    onChange?: (labels: KanbanLabel[]) => void;
  };
  /** ISO day "2026-12-12". */
  due?: { value?: string; onChange?: (value: string | undefined) => void };
  blocks?: DrawerLink[];
  blockedBy?: DrawerLink[];
}

export interface TaskDrawerProps {
  /** "EVL-212". */
  keyText?: string;
  /** Shown after the key as "in <project>". */
  project?: ReactNode;
  title: string;
  /** Makes the title editable in place. */
  onTitleChange?: (title: string) => void;
  rows?: TaskDrawerRows;
  /** Text, or any node (links stay links: the text is never inside a button). Editable with onDescriptionChange when it is a string or `descriptionText` is set. */
  description?: ReactNode;
  /** The editable source of a rendered `description` node (its Markdown, say), shown in the editor. */
  descriptionText?: string;
  onDescriptionChange?: (description: string) => void;
  /** Your own description editor (a Markdown editor, say), shown while editing in place of the built-in textarea. */
  descriptionEditor?: (api: { value: string; onDone: (value: string) => void }) => ReactNode;
  subtasks?: DrawerSubtask[];
  /** Makes subtasks tickable, reorderable, deletable and adds "Add subtask". */
  onSubtasksChange?: (subtasks: DrawerSubtask[]) => void;
  /**
   * Turns on reordering: a drag handle per row (pointer and touch), Space on the handle lifts, the arrows (Home, End)
   * move, Space drops, Escape or Tab cancels. Called once with the new list on the drop, not when the row lands where it started.
   */
  onSubtasksReorder?: (subtasks: DrawerSubtask[]) => void;
  /** Wording of the list: heading, Add, Delete and New item labels. Default { plural: "Subtasks", singular: "subtask" }. */
  subtaskNoun?: { plural: string; singular: string };
  /** The count after the heading. Default "2 of 5". */
  countLabel?: (done: number, total: number) => string;
  /** One timeline, newest first; an entry with a comment shows it in a bubble. */
  activity?: DetailActivity[];
  /** Adds the built-in comment box. */
  onComment?: (text: string) => void;
  /** Your own comment box, in place of the built-in one (shown even without onComment). */
  commentBox?: ReactNode;
  /** Attachments, folded under "Attachments N". */
  files?: DetailFile[];
  /** People for subtask avatars (and the assignee row if it has none). */
  people?: KanbanPerson[];
  onCopyLink?: () => void;
  /** Open the task bigger (a page, a sheet). */
  onExpand?: () => void;
  /** At the end of the header's buttons (the sheet's close button). */
  trailing?: ReactNode;
  /** The clock for "in 15 days" and "2h ago". Default Date.now(). */
  now?: number;
  className?: string;
}

/* ── Bits ── */

const HOVER = "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)]";
const VALUE = cn("-mx-2 inline-flex min-h-7 min-w-0 items-center gap-2 rounded-md px-2 py-0.5 text-left text-[14px] text-foreground", HOVER, focusRing);
const VALUE_STATIC = "inline-flex min-h-7 min-w-0 items-center gap-2 py-0.5 text-[14px] text-foreground";
const ROW_ICON_BTN = cn(
  "grid size-6 flex-none place-items-center rounded-md text-muted-foreground opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100 focus-visible:opacity-100 disabled:pointer-events-none disabled:opacity-0! [&>svg]:size-3.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
  focusRing,
);
const MUTED_ACTION = cn("-mx-2 rounded-md px-2 py-1.5 text-[14px] text-muted-foreground hover:text-foreground", HOVER, focusRing);
const LINE = "[border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="grid min-h-9 grid-cols-[5.75rem_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <span className="text-[13.5px] text-muted-foreground">{label}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">{children}</div>
    </div>
  );
}

function Section({ title, extra, aside, children }: { title: string; extra?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-4">
        <h3 className="flex items-baseline gap-2 text-[15px] font-semibold text-foreground">
          {title}
          {extra}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

const LabelBadges = ({ labels }: { labels: KanbanLabel[] }) =>
  labels.map((l) => (
    <Badge key={l.text} size="sm" tone={l.tone ?? "neutral"}>
      {l.text}
    </Badge>
  ));

/** Text edited in place: Enter or blur saves, Escape cancels. */
function InlineInput({ initial, onDone, className, placeholder, label }: { initial: string; onDone: (value: string | null) => void; className?: string; placeholder?: string; label: string }) {
  const [value, setValue] = useState(initial);
  const done = useRef(false);
  const finish = (v: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(v);
  };
  return (
    <input
      autoFocus
      aria-label={label}
      value={value}
      placeholder={placeholder}
      onChange={(e) => setValue(e.target.value)}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={() => finish(value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") finish(value);
        if (e.key === "Escape") {
          e.stopPropagation();
          finish(null);
        }
      }}
      className={cn(
        "w-full min-w-0 rounded-lg bg-card px-2 py-0.5 text-foreground outline-none shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent)] placeholder:text-muted-foreground focus-visible:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
        className,
      )}
    />
  );
}

/* ── Rows ── */

function StatusRow({ row }: { row: NonNullable<TaskDrawerRows["status"]> }) {
  const current = row.options.find((o) => o.value === row.value);
  const glyph = (o?: DrawerStatusOption) => o?.icon ?? (o?.kind ? <StatusGlyph kind={o.kind} /> : null);
  const body = (
    <>
      {glyph(current)}
      {current?.label ?? row.value}
    </>
  );
  if (!row.onChange) return <span className={VALUE_STATIC}>{body}</span>;
  const onChange = row.onChange;
  return (
    <Menu
      role="listbox"
      aria-label="Status"
      items={row.options.map((o): MenuItem => ({ id: o.value, label: o.label, icon: glyph(o), kind: "radio", checked: o.value === row.value }))}
      onSelect={(item) => onChange(item.id)}
      trigger={
        <button type="button" aria-label={`Status: ${current?.label ?? row.value}. Change`} className={VALUE}>
          {body}
        </button>
      }
    />
  );
}

/** Priority bars; urgent as a 16px orange square with the mark cut out of it, to sit level with the row's other glyphs. */
function PriorityGlyph({ priority }: { priority: DetailPriority | "none" }) {
  if (priority !== "urgent") return <PriorityBars priority={priority} label={false} className="size-4" />;
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none text-orange-600 dark:text-orange-500">
      <rect x="1.5" y="1.5" width="13" height="13" rx="3.5" fill="currentColor" />
      <path d="M8 4.8v4.1" stroke="var(--background)" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="8" cy="11.3" r="1" fill="var(--background)" />
    </svg>
  );
}

function PriorityRow({ row }: { row: NonNullable<TaskDrawerRows["priority"]> }) {
  const name = row.value === "none" ? "No priority" : PRIORITY_LABEL[row.value].replace(" priority", "");
  const body = (
    <>
      <PriorityGlyph priority={row.value} />
      {name}
    </>
  );
  if (!row.onChange) return <span className={VALUE_STATIC}>{body}</span>;
  const onChange = row.onChange;
  const levels = [...(row.options ?? DETAIL_PRIORITIES), "none" as const];
  return (
    <Menu
      role="listbox"
      aria-label="Priority"
      items={levels.map(
        (p): MenuItem => ({
          id: p,
          label: p === "none" ? "No priority" : PRIORITY_LABEL[p].replace(" priority", ""),
          icon: <PriorityGlyph priority={p} />,
          kind: "radio",
          checked: p === row.value,
        }),
      )}
      onSelect={(item) => onChange(item.id as DetailPriority | "none")}
      trigger={
        <button type="button" aria-label={`Priority: ${name}. Change`} className={VALUE}>
          {body}
        </button>
      }
    />
  );
}

function AssigneeRow({ row }: { row: NonNullable<TaskDrawerRows["assignee"]> }) {
  const person = row.people.find((p) => p.id === row.value);
  const body = person ? (
    <>
      <PersonMark person={person} size="xs" />
      <span>{person.name}</span>
    </>
  ) : (
    <span className="text-muted-foreground">Unassigned</span>
  );
  if (!row.onChange) return <span className={VALUE_STATIC}>{body}</span>;
  const onChange = row.onChange;
  return (
    <Menu
      role="listbox"
      aria-label="Assignee"
      items={[
        { id: "", label: "Unassigned", kind: "radio", checked: !person },
        ...row.people.map((p): MenuItem => ({ id: p.id, label: p.name, icon: <PersonMark person={p} size="xs" />, kind: "radio", checked: p.id === row.value })),
      ]}
      onSelect={(item) => onChange(item.id || undefined)}
      trigger={
        <button type="button" aria-label={`Assignee: ${person?.name ?? "Unassigned"}. Change`} className={VALUE}>
          {body}
        </button>
      }
    />
  );
}

function LabelsRow({ row }: { row: NonNullable<TaskDrawerRows["labels"]> }) {
  const labels = row.value.map(toLabel);
  const [editing, setEditing] = useState(false);
  const names = labels.map((l) => l.text).join(" ");
  const body = labels.length ? <LabelBadges labels={labels} /> : <span className="text-muted-foreground">No labels</span>;
  if (!row.onChange) return <span className={cn(VALUE_STATIC, "flex-wrap gap-1")}>{body}</span>;
  const onChange = row.onChange;
  if (row.freeform) {
    if (editing)
      return (
        <InlineInput
          label="Labels, comma separated"
          initial={labels.map((l) => l.text).join(", ")}
          className="text-[14px]"
          onDone={(v) => {
            setEditing(false);
            if (v !== null) onChange(parseLabels(v, labels));
          }}
        />
      );
    return (
      <button type="button" aria-label={`${names || "No labels"}. Edit labels`} onClick={() => setEditing(true)} className={VALUE}>
        {body}
      </button>
    );
  }
  const options = row.options ?? labels;
  return (
    <Menu
      aria-label="Labels"
      items={options.map((o): MenuItem => ({ id: o.text, label: o.text, kind: "checkbox", checked: labels.some((l) => l.text.toLowerCase() === o.text.toLowerCase()) }))}
      onSelect={(item) => {
        const option = options.find((o) => o.text === item.id);
        if (option) onChange(toggleLabel(labels, option));
      }}
      trigger={
        <button type="button" aria-label={`${names || "No labels"}. Change labels`} className={VALUE}>
          {body}
        </button>
      }
    />
  );
}

function DueRow({ row, now }: { row: NonNullable<TaskDrawerRows["due"]>; now: number | null }) {
  const [open, setOpen] = useState(false);
  // "in 15 days" needs the clock, which is known after mount.
  const rel = row.value && now !== null ? dueIn(row.value, now) : "";
  const body = row.value ? (
    <>
      <span>{formatDay(row.value)}</span>
      <span className="text-[13.5px] text-muted-foreground">{rel}</span>
    </>
  ) : (
    <span className="text-muted-foreground">No due date</span>
  );
  if (!row.onChange) return <span className={VALUE_STATIC}>{body}</span>;
  const onChange = row.onChange;
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      aria-label="Due date"
      className="p-2"
      trigger={
        <button type="button" aria-label={row.value ? `Due ${formatDay(row.value)}${rel && `, ${rel}`}. Change` : "No due date. Set"} className={VALUE}>
          {body}
        </button>
      }
    >
      <Calendar
        mode="single"
        autoFocus
        value={row.value ? { from: parseDay(row.value) } : null}
        onComplete={(r) => {
          onChange(toIsoDay(r.from));
          setOpen(false);
        }}
      />
      {row.value && (
        <div className="flex justify-end px-1 pt-1">
          <Button
            variant="quiet"
            size="sm"
            onClick={() => {
              onChange(undefined);
              setOpen(false);
            }}
          >
            Clear
          </Button>
        </div>
      )}
    </Popover>
  );
}

function LinksRow({ links }: { links: DrawerLink[] }) {
  return (
    <div className="flex w-full min-w-0 flex-col">
      {links.map((l) => {
        const inner = (
          <>
            {l.keyText && <span className="flex-none font-mono text-[12.5px] whitespace-nowrap text-muted-foreground">{l.keyText}</span>}
            <span className="min-w-0">{l.title}</span>
          </>
        );
        return l.onOpen ? (
          <button key={l.id} type="button" onClick={l.onOpen} className={cn("-mx-2 inline-flex min-h-7 max-w-full items-baseline gap-2 rounded-md px-2 py-0.5 text-left text-[14px] text-foreground", HOVER, focusRing)}>
            {inner}
          </button>
        ) : (
          <span key={l.id} className="inline-flex min-h-7 max-w-full items-baseline gap-2 py-0.5 text-[14px] text-foreground">
            {inner}
          </span>
        );
      })}
    </div>
  );
}

/* ── Description ── */

const PROSE_LINKS = "[&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/30 [&_a]:underline-offset-2 [&_a:hover]:decoration-foreground";

function Description({ value, text, onChange, editor }: { value: ReactNode; text?: string; onChange?: (v: string) => void; editor?: TaskDrawerProps["descriptionEditor"] }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  // The source to edit: the description itself when it is text, or `descriptionText` for a rendered node (with links, say).
  const source = typeof value === "string" ? value : text;
  const editable = source !== undefined && !!onChange;
  if (editing && editable) {
    const done = (v: string) => {
      setEditing(false);
      if (v !== source) onChange(v);
    };
    if (editor) return <>{editor({ value: source, onDone: done })}</>;
    return (
      <div className="flex flex-col items-end gap-2">
        <Textarea
          autoFocus
          aria-label="Description"
          autosize
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              setEditing(false);
            }
          }}
          className="w-full text-[14px] leading-relaxed"
        />
        <Button size="xs" onClick={() => done(draft)}>
          Done
        </Button>
      </div>
    );
  }
  if (!editable) return <div className={cn("text-[14px] leading-relaxed text-muted-foreground", PROSE_LINKS)}>{value}</div>;
  const edit = () => {
    setDraft(source);
    setEditing(true);
  };
  if (!value)
    return (
      <button type="button" onClick={edit} className={cn(MUTED_ACTION, "block w-full text-left text-muted-foreground/70")}>
        Add a description
      </button>
    );
  // The text is not inside a button, so links and selection in it keep working; Edit is its own control.
  return (
    <div className="flex flex-col items-start gap-1">
      <div className={cn("text-[14px] leading-relaxed whitespace-pre-line text-muted-foreground", PROSE_LINKS)}>{value}</div>
      <button type="button" onClick={edit} className={cn(MUTED_ACTION, "py-1 text-[13px]")}>
        Edit<span className="sr-only"> description</span>
      </button>
    </div>
  );
}

/* ── Subtasks ── */

interface SubtaskLift {
  id: string;
  from: number;
  to: number;
  by: "pointer" | "keyboard";
  /** Pointer travel since the lift, px. */
  dy: number;
  /** Every row's top (relative to the list) and height, measured at the lift. */
  rows: { top: number; h: number }[];
}

/** Where the row lifted from `from` lands once its top moved by `dy`: past a neighbour's middle, it takes that place. */
function targetFor(rows: SubtaskLift["rows"], from: number, dy: number) {
  const row = rows[from];
  if (!row) return from;
  const mid = row.top + dy + row.h / 2;
  let to = from;
  for (let i = from + 1; i < rows.length; i++) if (mid > rows[i].top + rows[i].h / 2) to = i;
  for (let i = from - 1; i >= 0; i--) if (mid < rows[i].top + rows[i].h / 2) to = i;
  return to;
}

const GripGlyph = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="6" cy="4" r="1.1" />
    <circle cx="10" cy="4" r="1.1" />
    <circle cx="6" cy="8" r="1.1" />
    <circle cx="10" cy="8" r="1.1" />
    <circle cx="6" cy="12" r="1.1" />
    <circle cx="10" cy="12" r="1.1" />
  </svg>
);

/** The nearest ancestor that scrolls vertically (the drawer), else the page. */
function scrollParent(el: HTMLElement | null): HTMLElement {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY;
    if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight) return n;
  }
  return document.scrollingElement as HTMLElement;
}

function Subtasks({
  items,
  onChange,
  onReorder,
  people,
  noun,
  countLabel,
}: {
  items: DrawerSubtask[];
  onChange?: (items: DrawerSubtask[]) => void;
  onReorder?: (items: DrawerSubtask[]) => void;
  people: KanbanPerson[];
  noun: { plural: string; singular: string };
  countLabel: (done: number, total: number) => string;
}) {
  const [adding, setAdding] = useState(false);
  const done = items.filter((s) => s.done).length;
  const uid = useId();
  const hintId = useId();
  const seq = useRef(0);

  /* ── Reorder ── */
  const [lift, setLift] = useState<SubtaskLift | null>(null);
  const [live, setLive] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const start = useRef({ y: 0, scroll: 0, scroller: null as HTMLElement | null });
  /** The lift on screen, for the window's pointer and key listeners. Written with the commit, so a release right after a move drops where the row is drawn. */
  const liftRef = useRef(lift);
  useLayoutEffect(() => {
    liftRef.current = lift;
  });
  const refocus = useRef<string | null>(null);

  const measure = (): SubtaskLift["rows"] => {
    const list = listRef.current;
    if (!list) return [];
    const base = list.getBoundingClientRect().top;
    return Array.from(list.children, (c) => {
      const r = (c as HTMLElement).getBoundingClientRect();
      return { top: r.top - base, h: r.height };
    });
  };
  const titleOf = (id: string) => items.find((s) => s.id === id)?.title ?? noun.singular;
  const where = (i: number) => `position ${i + 1} of ${items.length}`;

  const begin = (id: string, by: SubtaskLift["by"]) => {
    const from = items.findIndex((s) => s.id === id);
    if (from === -1) return;
    setLift({ id, from, to: from, by, dy: 0, rows: measure() });
    setLive(`Lifted ${titleOf(id)}, ${where(from)}. Use the up and down arrows to move it, Space to drop it, Escape to cancel.`);
  };
  const end = (l: SubtaskLift, commit: boolean) => {
    setLift(null);
    if (commit && l.to !== l.from) {
      const next = [...items];
      const [row] = next.splice(l.from, 1);
      next.splice(l.to, 0, row);
      onReorder?.(next);
      setLive(`Dropped ${titleOf(l.id)}, ${where(l.to)}.`);
    } else setLive(commit ? `Dropped ${titleOf(l.id)} where it was.` : `Cancelled. ${titleOf(l.id)} is back at ${where(l.from)}.`);
    if (l.by === "keyboard") refocus.current = l.id;
  };

  useEffect(() => {
    const id = refocus.current;
    if (!id) return;
    refocus.current = null;
    listRef.current?.querySelector<HTMLElement>(`[data-grip="${CSS.escape(id)}"]`)?.focus();
  });

  const pointerLift = lift?.by === "pointer";
  useEffect(() => {
    if (!pointerLift) return;
    let frame = 0;
    let lastY = start.current.y;
    const update = () => {
      const l = liftRef.current;
      const sc = start.current.scroller;
      if (!l || !sc) return;
      const dy = lastY - start.current.y + (sc.scrollTop - start.current.scroll);
      setLift({ ...l, dy, to: targetFor(l.rows, l.from, dy) });
    };
    // Near the drawer's top or bottom edge the drawer scrolls, and the row keeps up with it.
    const tick = () => {
      const sc = start.current.scroller;
      if (sc) {
        const r = sc === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : sc.getBoundingClientRect();
        const step = lastY < r.top + 40 ? -8 : lastY > r.bottom - 40 ? 8 : 0;
        if (step) {
          sc.scrollTop += step;
          update();
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const move = (e: PointerEvent) => {
      lastY = e.clientY;
      update();
    };
    const up = () => liftRef.current && end(liftRef.current, true);
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && liftRef.current) {
        e.preventDefault();
        end(liftRef.current, false);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
    };
    // One set of listeners per lift: they read the lift through its ref, and `end` reorders the list that was measured.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointerLift]);

  const onGripKey = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const l = lift?.by === "keyboard" && lift.id === id ? lift : null;
    if (!l) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!lift) begin(id, "keyboard");
      }
      return;
    }
    if (e.key === "Tab" || e.key === "Escape") {
      if (e.key === "Escape") e.preventDefault();
      return end(l, false);
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      return end(l, true);
    }
    const last = items.length - 1;
    const to = e.key === "ArrowUp" ? l.to - 1 : e.key === "ArrowDown" ? l.to + 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (to === null) return;
    e.preventDefault();
    const clamped = Math.max(0, Math.min(last, to));
    if (clamped === l.to) return;
    setLift({ ...l, to: clamped });
    setLive(where(clamped));
  };

  /** How far row `i` shifts while a row is lifted: the lifted row travels to its target, the rows between make room. */
  const shiftOf = (i: number): number => {
    if (!lift) return 0;
    const rows = lift.rows;
    const lifted = rows[lift.from];
    if (!lifted) return 0;
    if (i === lift.from) {
      if (lift.by === "pointer") return lift.dy;
      if (lift.to === lift.from) return 0;
      const target = rows[lift.to];
      return lift.to > lift.from ? target.top + target.h - (lifted.top + lifted.h) : target.top - lifted.top;
    }
    if (lift.to > lift.from && i > lift.from && i <= lift.to) return -lifted.h;
    if (lift.to < lift.from && i >= lift.to && i < lift.from) return lifted.h;
    return 0;
  };

  return (
    <Section
      title={noun.plural}
      extra={items.length > 0 && <span className="text-[14px] font-normal text-muted-foreground tabular-nums">{countLabel(done, items.length)}</span>}
      aside={items.length > 0 && <Progress aria-label={`${noun.plural} done`} value={done} max={items.length} valueLabel="none" tone="success" size="sm" className="w-24 sm:w-44" />}
    >
      {items.length > 0 && (
        <ul ref={listRef} aria-label={noun.plural} className={cn("relative flex flex-col", onReorder && "pl-8")}>
          {items.map((s, i) => {
            const person = people.find((p) => p.id === s.assignee);
            const isLifted = lift?.id === s.id;
            const shift = shiftOf(i);
            return (
              <li
                key={s.id}
                className={cn(
                  "group/row relative flex items-center gap-3 border-b py-2",
                  LINE,
                  lift && !(isLifted && lift.by === "pointer") && "motion-safe:transition-transform motion-safe:duration-(--su-dur) motion-safe:ease-(--su-ease-out)",
                  isLifted &&
                    "z-10 rounded-lg border-transparent bg-background shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_28px_-12px_rgb(0_0_0/0.3)] dark:bg-[color-mix(in_srgb,var(--muted)_40%,var(--background))]",
                )}
                style={shift ? { transform: `translateY(${shift}px)` } : undefined}
              >
                {onReorder && (
                  <button
                    type="button"
                    data-grip={s.id}
                    aria-label={`Reorder ${s.title}`}
                    aria-describedby={hintId}
                    aria-pressed={(isLifted && lift?.by === "keyboard") || undefined}
                    onKeyDown={(e) => onGripKey(e, s.id)}
                    onBlur={() => {
                      const l = liftRef.current;
                      if (l?.by === "keyboard" && l.id === s.id && refocus.current !== s.id) end(l, false);
                    }}
                    onPointerDown={(e) => {
                      if (e.button !== 0 || lift) return;
                      e.preventDefault();
                      const scroller = scrollParent(listRef.current);
                      start.current = { y: e.clientY, scroll: scroller.scrollTop, scroller };
                      begin(s.id, "pointer");
                    }}
                    className={cn(
                      "absolute top-1/2 -left-8 grid size-6 -translate-y-1/2 cursor-grab touch-none place-items-center rounded-[4px] text-muted-foreground/70 active:cursor-grabbing [&>svg]:size-3.5",
                      HOVER,
                      "hover:text-foreground",
                      focusRing,
                      isLifted && "cursor-grabbing text-foreground",
                    )}
                  >
                    <GripGlyph />
                  </button>
                )}
                <Checkbox
                  aria-label={s.title}
                  checked={s.done}
                  disabled={!onChange}
                  onChange={(e) => onChange?.(items.map((x) => (x.id === s.id ? { ...x, done: e.target.checked } : x)))}
                />
                <span className={cn("min-w-0 flex-1 text-[14px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", s.done ? "text-muted-foreground line-through decoration-muted-foreground/50" : "text-foreground")}>{s.title}</span>
                {onChange && (
                  <>
                    <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => onChange(moveItem(items, i, -1))} className={cn(ROW_ICON_BTN, "hover:text-foreground")}>
                      <svg {...S}>
                        <path d="m4.5 9.5 3.5-3.5 3.5 3.5" />
                      </svg>
                    </button>
                    <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => onChange(moveItem(items, i, 1))} className={cn(ROW_ICON_BTN, "hover:text-foreground")}>
                      <svg {...S}>
                        <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
                      </svg>
                    </button>
                    <button type="button" aria-label={`Delete ${noun.singular}`} onClick={() => onChange(items.filter((x) => x.id !== s.id))} className={cn(ROW_ICON_BTN, "hover:text-red-600 dark:hover:text-red-400")}>
                      <TaskGlyphs.trash />
                    </button>
                  </>
                )}
                {s.meta && <span className="flex-none text-[13px] font-medium text-[color:var(--su-accent,var(--primary))]">{s.meta}</span>}
                <span className="grid size-6 flex-none place-items-center">{person && <PersonMark person={person} />}</span>
              </li>
            );
          })}
        </ul>
      )}
      {onReorder && items.length > 0 && (
        <>
          <p id={hintId} className="sr-only">
            Space lifts the {noun.singular}; then the up and down arrows move it, Space drops it and Escape cancels.
          </p>
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            {live}
          </div>
        </>
      )}
      {onChange &&
        (adding ? (
          <div className="flex items-center gap-3 py-1">
            <span className="grid size-4 flex-none place-items-center text-muted-foreground [&>svg]:size-4">
              <TaskGlyphs.plus />
            </span>
            <InlineInput
              label={`New ${noun.singular}`}
              initial=""
              placeholder={`${noun.singular[0]?.toUpperCase()}${noun.singular.slice(1)} title`}
              className="-mx-2 text-[14px]"
              onDone={(v) => {
                setAdding(false);
                const title = v?.trim();
                if (title) onChange([...items, { id: `${uid}-${(seq.current += 1)}`, title, done: false }]);
              }}
            />
          </div>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className={cn(MUTED_ACTION, "flex items-center gap-3")}>
            <span className="grid size-4 flex-none place-items-center [&>svg]:size-4">
              <TaskGlyphs.plus />
            </span>
            Add {noun.singular}
          </button>
        ))}
    </Section>
  );
}

/* ── Files ── */

/** A list of files; lost ones are struck through with their reason as a title. */
export function FileList({ files, className }: { files: DetailFile[]; className?: string }) {
  return (
    <ul aria-label="Files" className={cn("flex flex-col", className)}>
      {files.map((f) => {
        const reason = typeof f.lost === "object" ? f.lost.reason : undefined;
        return (
          <li key={f.id} title={reason} className="flex min-h-8 items-center gap-2 text-[13.5px]">
            <span className={cn("grid size-4 flex-none place-items-center [&>svg]:size-4", f.lost ? "text-red-500/80" : "text-muted-foreground")}>
              <TaskGlyphs.file />
            </span>
            <span className={cn("min-w-0 truncate", f.lost ? "text-muted-foreground line-through decoration-red-500/60" : "text-foreground")}>{f.label}</span>
            {f.lost && <span className="sr-only">, lost{reason ? `: ${reason}` : ""}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function Attachments({ files }: { files: DetailFile[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="flex flex-col">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={cn(MUTED_ACTION, "flex w-fit items-center gap-2")}>
        <span className="grid size-4 place-items-center [&>svg]:size-4">
          <TaskGlyphs.clip />
        </span>
        Attachments
        <span className="tabular-nums">{files.length}</span>
        <span className={cn("grid size-3.5 place-items-center transition-[rotate] duration-(--su-dur) ease-(--su-ease-out) [&>svg]:size-full", open && "rotate-90")}>
          <TaskGlyphs.chevron />
        </span>
      </button>
      {open && (
        <div id={id}>
          <FileList files={files} />
        </div>
      )}
    </div>
  );
}

/* ── Activity ── */

function CommentForm({ onComment }: { onComment: (text: string) => void }) {
  const [text, setText] = useState("");
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t) return;
    onComment(t);
    setText("");
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Textarea
        aria-label="Write a comment"
        placeholder="Write a comment"
        autosize
        minRows={1}
        resize="none"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
        }}
        className="text-[13.5px]"
      />
      {text.trim() && (
        <div className="flex justify-end">
          <Button size="xs" type="submit">
            Comment
          </Button>
        </div>
      )}
    </form>
  );
}

function Timeline({ items, now }: { items: DetailActivity[]; now: number | null }) {
  const sorted = [...items].sort(newestFirst);
  return (
    <ol aria-label="Activity" className="flex flex-col gap-4">
      {sorted.map((a, i) => (
        <li
          key={a.id}
          className={cn(
            "relative pl-9",
            i < sorted.length - 1 && "before:absolute before:top-3 before:-bottom-4 before:left-3 before:w-px before:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]",
          )}
        >
          <span className="absolute top-0 left-0 grid size-6 place-items-center bg-background" aria-hidden="true">
            {a.comment && a.person ? <PersonMark person={a.person} /> : a.comment && a.icon ? <GlyphMark>{a.icon}</GlyphMark> : <span className="size-2 rounded-full bg-muted-foreground/70" />}
          </span>
          <div className="flex min-h-6 items-baseline justify-between gap-3 text-[14px] leading-6">
            <span className="min-w-0 text-muted-foreground">
              <span className="font-semibold text-foreground">{a.who}</span> {a.text}
            </span>
            <time className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{now === null ? "" : relTime(a.at, now)}</time>
          </div>
          {a.comment && (
            <div className="mt-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-[14px] leading-relaxed text-foreground [border-color:color-mix(in_srgb,var(--foreground)_10%,transparent)]">{a.comment}</div>
          )}
        </li>
      ))}
    </ol>
  );
}

/* ── TaskDrawer ── */

const NOUN = { plural: "Subtasks", singular: "subtask" };

/**
 * The compact side-sheet body of a task: key and project, an editable title, properties as rows (status, priority,
 * assignee, labels, due, blocks), the description, subtasks with progress, attachments and one activity timeline.
 * Its header sticks to the top of the scroller it sits in; give that scroller `px-5 sm:px-8`.
 */
export function TaskDrawer({
  keyText,
  project,
  title,
  onTitleChange,
  rows = {},
  description,
  descriptionText,
  onDescriptionChange,
  descriptionEditor,
  subtasks,
  onSubtasksChange,
  onSubtasksReorder,
  subtaskNoun = NOUN,
  countLabel = defaultCountLabel,
  activity,
  onComment,
  commentBox,
  files,
  people = [],
  onCopyLink,
  onExpand,
  trailing,
  now: nowProp,
  className,
}: TaskDrawerProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mountNow, setMountNow] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setMountNow(Date.now()), []);
  const now = nowProp ?? mountNow;
  const statusRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  const ppl = rows.assignee?.people ?? people;
  const hasRows = rows.status || rows.priority || rows.assignee || rows.labels || rows.due || rows.blocks?.length || rows.blockedBy?.length;

  return (
    <article className={cn("flex flex-col", className)} aria-label={title}>
      <header className={cn("sticky top-0 z-10 -mx-5 border-b bg-background px-5 pt-4 pb-3 sm:-mx-8 sm:px-8", LINE)}>
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-baseline gap-2 text-[13.5px] text-muted-foreground">
            {keyText && <span className="font-mono">{keyText}</span>}
            {project && <span className="min-w-0 truncate">in {project}</span>}
          </p>
          <div className="-mr-2 flex flex-none items-center gap-0.5">
            {onCopyLink && (
              <Button
                variant="ghost"
                aria-label={copied ? "Link copied" : "Copy link"}
                icon={copied ? <TaskGlyphs.check /> : <TaskGlyphs.link />}
                onClick={() => {
                  onCopyLink();
                  setCopied(true);
                  if (statusRef.current) statusRef.current.textContent = "Link copied";
                }}
              />
            )}
            {onExpand && <Button variant="ghost" aria-label="Open full page" icon={<TaskGlyphs.expand />} onClick={onExpand} />}
            {trailing}
          </div>
        </div>
        <h2 className="text-[22px] leading-tight font-semibold tracking-tight text-foreground">
          {editingTitle && onTitleChange ? (
            <InlineInput
              label="Title"
              initial={title}
              className="-mx-2 w-[calc(100%+1rem)] text-[22px] leading-tight font-semibold tracking-tight"
              onDone={(v) => {
                setEditingTitle(false);
                const t = v?.trim();
                if (t && t !== title) onTitleChange(t);
              }}
            />
          ) : onTitleChange ? (
            <button
              type="button"
              aria-label={`${title}. Edit title`}
              onClick={() => setEditingTitle(true)}
              className={cn("-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-0.5 text-left", HOVER, focusRing)}
            >
              {title}
            </button>
          ) : (
            <span className="block py-0.5">{title}</span>
          )}
        </h2>
        <span ref={statusRef} role="status" className="sr-only" />
      </header>

      <div className="flex flex-col gap-9 pt-6 pb-4">
        {hasRows && (
          <div className="flex flex-col">
            {rows.status && (
              <Row label="Status">
                <StatusRow row={rows.status} />
              </Row>
            )}
            {rows.priority && (
              <Row label="Priority">
                <PriorityRow row={rows.priority} />
              </Row>
            )}
            {rows.assignee && (
              <Row label="Assignee">
                <AssigneeRow row={rows.assignee} />
              </Row>
            )}
            {rows.labels && (
              <Row label="Labels">
                <LabelsRow row={rows.labels} />
              </Row>
            )}
            {rows.due && (
              <Row label="Due date">
                <DueRow row={rows.due} now={now} />
              </Row>
            )}
            {rows.blocks && rows.blocks.length > 0 && (
              <Row label="Blocks">
                <LinksRow links={rows.blocks} />
              </Row>
            )}
            {rows.blockedBy && rows.blockedBy.length > 0 && (
              <Row label="Blocked by">
                <LinksRow links={rows.blockedBy} />
              </Row>
            )}
          </div>
        )}

        {(description !== undefined || onDescriptionChange) && (
          <Section title="Description">
            <Description value={description ?? ""} text={descriptionText} onChange={onDescriptionChange} editor={descriptionEditor} />
          </Section>
        )}

        {(subtasks?.length || onSubtasksChange) && <Subtasks items={subtasks ?? []} onChange={onSubtasksChange} onReorder={onSubtasksReorder} people={ppl} noun={subtaskNoun} countLabel={countLabel} />}

        {files && files.length > 0 && <Attachments files={files} />}

        {(activity?.length || onComment || commentBox) && (
          <Section title="Activity">
            {commentBox ?? (onComment && <CommentForm onComment={onComment} />)}
            {activity && activity.length > 0 && <Timeline items={activity} now={now} />}
          </Section>
        )}
      </div>
    </article>
  );
}

export default TaskDrawer;
