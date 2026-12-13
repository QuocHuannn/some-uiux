import type { ReactNode } from "react";
import type { Tone } from "@/lib/some-uiux/tone";

/** Colour of a column dot or a label: the shared tones plus "info" (sky), like Badge. */
export type KanbanTone = Tone | "info";

/** A column of the board. Over the soft `limit` the count reads "4/3" and the column is tinted; `locked` refuses drops. */
export interface KanbanColumn {
  id: string;
  title: string;
  tone?: KanbanTone;
  /** A small icon before the title, in place of the tone dot (a status ring). Decorative, drawn in a 14px muted box. */
  icon?: ReactNode;
  limit?: number;
  locked?: boolean;
  /** Text of this column's quick-add button. Default "Add card". */
  addLabel?: string;
}

/** Someone who can own a card: a person, or an agent with a model (shown with its model icon). */
export interface KanbanPerson {
  id: string;
  name: string;
  kind?: "person" | "agent";
  model?: string;
  icon?: ReactNode;
  /** Photo URL for a person. Initials show without one (or while it fails to load). */
  avatar?: string;
}

export interface KanbanLabel {
  text: string;
  tone?: KanbanTone;
  /** A glyph before the text (priority bars). Decorative. */
  icon?: ReactNode;
}

/** busy breathes (no progress = indeterminate bar), blocked = amber ring + Needs you, failed = red. */
export type KanbanCardState = "busy" | "blocked" | "failed";

export interface KanbanCard {
  id: string;
  /** Column id. */
  column: string;
  title: string;
  /** Short key shown above the title: "INV-201". */
  key?: string;
  /** A small icon at the start of the first row, before the key (a status icon). Decorative, 14px muted box. */
  leading?: ReactNode;
  labels?: (string | KanbanLabel)[];
  /** Person id. */
  assignee?: string;
  /** ISO day: "2026-06-14". */
  due?: string;
  points?: number;
  checklist?: { done: number; total: number };
  /** 0..1 */
  progress?: number;
  state?: KanbanCardState;
  locked?: boolean;
  /** Controls under the card; they never drag or open it. */
  footer?: ReactNode;
}

/** How the board splits cards into rows: one row ("status"), or one swimlane per person plus Unassigned ("assignee"). */
export type KanbanGroupBy = "status" | "assignee";

/** A finished drop or keyboard move. `index` is the card's place within the target column. */
export interface KanbanMove {
  /** The card as it was before the move. */
  card: KanbanCard;
  /** Column ids. */
  from: string;
  to: string;
  index: number;
  /** Set when the move changed swimlane (assignee grouping): the new assignee, or null for Unassigned. */
  assignee?: string | null;
}

/** What `renderCard` gets besides the card. */
export interface KanbanRenderContext {
  /** Lifted: by the pointer or by the keyboard. */
  dragging: boolean;
  /** The assignee, when the card has one in `people`. */
  person?: KanbanPerson;
}
