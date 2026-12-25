"use client";
/** @registry part-of="template-forum" */
/* What every page of the forum uses. */
import type { ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { list, marks, tally, times, type Change, type Forum, type Found, type Person, type Word } from "./forum-utils";
import type { Drawing } from "./machine";

export const WRAP = "mx-auto max-w-[78rem] px-4 @min-[44rem]/forum:px-10";
export const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.01em]";
export const LINK = cn("rounded-[3px] underline decoration-current/35 underline-offset-[3px] hover:decoration-current", focusRing);
/** A link or a button on the wall. */
export const ON_WALL = "focus-visible:outline-(--wall-ink)";

export interface Ctx {
  forum: Forum;
  drawing: Drawing;
  me: Person;
  /** null until the clock is read. */
  now: number | null;
  person: (id: string) => Person;
  the: (part: string) => string;
  /** "2 hours ago", or a date before the clock is read. */
  when: (iso: string) => string;
  save: (change: Change) => Promise<void>;
}

/** "Six people asked. It was the condenser twice, the coil once, and one is still open." */
export function verdict(found: readonly Found[], ctx: Pick<Ctx, "forum">): ReactNode {
  const asked = found.filter((f) => f.asked).map((f) => f.thread);
  const fixed = tally(asked, ctx.forum.parts);
  const open = asked.filter((t) => !t.answer && !t.talk).length;
  if (!asked.length) return "Nobody has asked exactly this, but it comes up in a reply.";
  const people = asked.length === 1 ? "One person has asked" : `${asked.length} people have asked`;
  if (!fixed.length) return `${people}. Nobody has found out yet.`;
  const [top] = fixed;
  const same = fixed.length === 1;
  return (
    <>
      {people}. {same && top!.count === 1 ? "It was " : same ? "Every time it was " : "It was "}
      <strong className="font-semibold">{same ? top!.part.the : list(fixed.map((x) => `${x.part.the} ${times(x.count)}`))}</strong>
      {open ? `, and ${open === 1 ? "one is" : `${open} are`} still open.` : "."}
    </>
  );
}

export function Marked({ text, words }: { text: string; words: readonly Word[] }) {
  return marks(text, words).map((m, i) =>
    m.on ? (
      <mark key={i} className="rounded-[2px] bg-(--found) text-foreground">
        {m.text}
      </mark>
    ) : (
      m.text
    ),
  );
}

export function PartLabel({ ctx, part, className }: { ctx: Ctx; part: string; className?: string }) {
  return <span className={cn("inline-block rounded-[5px] bg-(--lit) px-2 py-0.5 text-[14px] leading-snug font-semibold whitespace-nowrap text-(--lit-ink)", className)}>{ctx.forum.parts.find((p) => p.id === part)?.name ?? "Something else"}</span>;
}
