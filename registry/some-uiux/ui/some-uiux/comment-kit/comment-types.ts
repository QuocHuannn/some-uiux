/** Shared shapes for the comment blocks: Agent Comment Thread, Anchored Comments, Canvas Comments, Suggestion Comment. */
import type { ReactNode } from "react";

/** Someone who writes in a thread: a person, or an agent with its mark and role. */
export interface CommentAuthor {
  id: string;
  name: string;
  /** "agent" draws the round mark, the role and an Agent badge, and lists after people in the @ picker. Default "person". */
  kind?: "person" | "agent";
  /** Shown after the name: "Atlas · Planner". */
  role?: string;
  /** Photo URL for a person. */
  avatar?: string;
  /** A mark for an agent, e.g. modelIcon("atlas"). */
  icon?: ReactNode;
}

/** One reaction on a comment: the emoji, how many people used it and whether the viewer is one of them. */
export interface CommentReaction {
  emoji: string;
  count: number;
  mine?: boolean;
}

/** A source an agent reply cites; its body marks it [n]. */
export interface CommentSource {
  n: number;
  title: string;
  href?: string;
  meta?: string;
}

export interface CommentData {
  id: string;
  author: CommentAuthor;
  /** Plain text. @[Name](id) is a mention, [text](url) a link, [1] a citation marker. */
  body: string;
  /** When it was written, ms. Compared with `lastReadAt`; formatted when `time` is not given. */
  at?: number;
  /** The time as shown ("09:12", "Jan 18, 09:12", "now"). */
  time?: string;
  edited?: boolean;
  reactions?: CommentReaction[];
  /** Agent replies: the sources its body marks [1], [2]. */
  sources?: CommentSource[];
  /** Agent replies: still writing. */
  streaming?: boolean;
  /** Agent replies: what it is doing while it writes ("Reading 2 sources"). */
  status?: string;
}

export const isAgent = (a: CommentAuthor) => a.kind === "agent";

/** "09:12" today, "Jan 18, 09:12" on another day, on the reader's clock. `now` null: no clock yet, the full time in UTC. */
export function formatCommentTime(at: number, now: number | null = Date.now()): string {
  const d = new Date(at);
  const timeZone = now === null ? "UTC" : undefined;
  const hm = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
  if (now !== null && new Date(now).toDateString() === d.toDateString()) return hm;
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone })}, ${hm}`;
}

/** The time as given, else from `at`. `hydrated` false on the server and while hydrating, where the reader's clock and zone are unknown. */
export const commentTime = (c: Pick<CommentData, "at" | "time">, hydrated = true) => c.time ?? (c.at !== undefined ? formatCommentTime(c.at, hydrated ? Date.now() : null) : "");
