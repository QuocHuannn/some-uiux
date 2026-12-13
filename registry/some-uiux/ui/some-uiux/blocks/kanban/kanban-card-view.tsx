import type { MouseEvent, SyntheticEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Progress } from "@/components/ui/some-uiux/progress";
import { formatDue, labelOf, plural, STATE_TEXT } from "./kanban-utils";
import type { KanbanCard, KanbanCardState, KanbanPerson } from "./kanban-types";

export interface KanbanCardViewProps {
  card: KanbanCard;
  /** The assignee: an avatar on the right (agents show their model icon). */
  person?: KanbanPerson;
  /** Lifted look: a firmer ring and a deep shadow. */
  dragging?: boolean;
  className?: string;
}

const STATE_TONE: Record<KanbanCardState, BadgeTone> = { busy: "accent", blocked: "warning", failed: "danger" };

const CalendarGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="3.25" width="11" height="10" rx="2" />
    <path d="M2.5 6.5h11M5.5 2v2.5M10.5 2v2.5" />
  </svg>
);
const ChecklistGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
    <path d="m5.5 8.25 1.75 1.75 3.25-3.5" />
  </svg>
);
export const LockGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.75" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

/** An avatar for a person (round, initials) or an agent (square, model icon). */
export function KanbanPersonAvatar({ person, size = "sm", decorative }: { person: KanbanPerson; size?: "xs" | "sm"; decorative?: boolean }) {
  const agent = person.kind === "agent";
  const icon = person.icon ?? (agent ? modelIcon(person.model) : null);
  return (
    <Avatar
      label={person.name}
      size={size}
      shape={agent ? "square" : "circle"}
      icon={icon ?? undefined}
      src={agent ? undefined : person.avatar}
      decorative={decorative}
    />
  );
}

/* Footer controls act on their own: a press never starts a drag, and a click never opens the card. */
const stop = (e: SyntheticEvent) => e.stopPropagation();

/** The default card body: key, labels and state, title, footer controls, progress, then due, checklist, points and assignee. */
export function KanbanCardView({ card, person, dragging = false, className }: KanbanCardViewProps) {
  const labels = (card.labels ?? []).map(labelOf);
  const checklistDone = card.checklist && card.checklist.total > 0 && card.checklist.done >= card.checklist.total;
  const hasMeta = card.due || card.checklist || card.points !== undefined || person;
  const head = card.leading || card.key || labels.length > 0 || card.state || card.locked;
  return (
    <div
      className={cn(
        "relative flex flex-col gap-2 rounded-xl bg-card p-3 text-left dark:bg-[color-mix(in_srgb,var(--muted)_42%,var(--card))]",
        "transition-[box-shadow] duration-(--su-dur) ease-(--su-ease-out)",
        dragging
          ? "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent),0_18px_40px_-14px_rgb(0_0_0/0.35),0_4px_10px_-4px_rgb(0_0_0/0.12)]"
          : "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_1px_2px_rgb(0_0_0/0.05)]",
        className,
      )}
    >
      {card.state === "busy" && (
        // Busy breathes: a soft ring in the agent hue swells and fades.
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] animate-[su-breathe_2.4s_ease-in-out_infinite] motion-reduce:animate-none"
          style={{ ["--hue" as string]: "rgb(99 102 241)" }}
        />
      )}
      {head && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {card.leading && (
            <span aria-hidden="true" className="grid size-3.5 flex-none place-items-center text-muted-foreground [&_svg]:size-3.5">
              {card.leading}
            </span>
          )}
          {card.key && <span className="font-mono text-[11px] tracking-[0.01em] text-muted-foreground">{card.key}</span>}
          {card.locked && (
            <span className="grid text-muted-foreground [&_svg]:size-3" title="Moved by an agent">
              <LockGlyph />
            </span>
          )}
          {labels.map((l, i) => (
            <Badge key={`${l.text}-${i}`} tone={l.tone ?? "neutral"} className="h-5 gap-1 px-1.5 text-[11px]">
              {l.icon && (
                <span aria-hidden="true" className="grid flex-none place-items-center [&_svg]:size-[1em]">
                  {l.icon}
                </span>
              )}
              {l.text}
            </Badge>
          ))}
          {card.state && (
            <Badge tone={STATE_TONE[card.state]} className="ml-auto h-5 text-[11px]">
              {STATE_TEXT[card.state]}
            </Badge>
          )}
        </div>
      )}
      <div className="line-clamp-3 text-[13.5px] leading-snug font-medium text-foreground">{card.title}</div>
      {card.footer && (
        <div
          data-kb-nodrag="true"
          onPointerDown={stop}
          onMouseDown={stop}
          onTouchStart={stop}
          onKeyDown={stop}
          onClick={(e: MouseEvent) => e.stopPropagation()}
        >
          {card.footer}
        </div>
      )}
      {(card.state === "busy" || card.progress !== undefined) && (
        <Progress
          aria-label={`${card.title}: progress`}
          value={Math.round((card.progress ?? 0) * 100)}
          indeterminate={card.progress === undefined}
          valueLabel="none"
          tone="info"
          size="sm"
        />
      )}
      {hasMeta && (
        <div className="flex min-w-0 items-center gap-3 text-[11.5px] text-muted-foreground tabular-nums [&_svg]:size-3.5">
          {card.due && (
            <span className="flex items-center gap-1">
              <CalendarGlyph />
              {formatDue(card.due)}
            </span>
          )}
          {card.checklist && (
            <span className={cn("flex items-center gap-1", checklistDone && "text-emerald-700 dark:text-emerald-400")} aria-label={`Checklist ${card.checklist.done} of ${card.checklist.total}`}>
              <ChecklistGlyph />
              {card.checklist.done}/{card.checklist.total}
            </span>
          )}
          {card.points !== undefined && (
            <span aria-label={plural(card.points, "point")} className="grid h-4.5 min-w-4.5 place-items-center rounded-full bg-muted px-1 text-[10.5px] font-medium text-muted-foreground">
              {card.points}
            </span>
          )}
          {person && (
            <span className="ml-auto">
              <KanbanPersonAvatar person={person} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
