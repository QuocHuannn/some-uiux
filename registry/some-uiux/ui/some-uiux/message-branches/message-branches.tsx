"use client";
/** @registry name="message-branches" type="ui" title="Message Branches" description="Switch between versions of a message, ‹ 2/3 ›, after a regenerate or an edit. The new version slides in from the side you went, the height eases, and arrow keys step through." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/message-branches.tsx @37792a4. */

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, count: number) => Math.min(Math.max(1, v), Math.max(1, count));

const Chevron = ({ dir }: { dir: "prev" | "next" }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d={dir === "prev" ? "M9.5 4l-4 4 4 4" : "M6.5 4l4 4-4 4"} />
  </svg>
);

export interface BranchSwitcherProps {
  /** The version shown, 1-based. */
  value: number;
  /** How many versions there are. Below 2 the switcher renders nothing. */
  count: number;
  onValueChange?: (value: number) => void;
  /** What a version is called in names and announcements: "Response 2 of 3". Default "Response". */
  noun?: string;
  className?: string;
}

/**
 * ‹ 2/3 ›: steps through versions of a message. A group with Left and Right Arrow keys; the end buttons stay
 * focusable (aria-disabled) so focus never drops to the page, and the position is announced politely.
 */
export function BranchSwitcher({ value, count, onValueChange, noun = "Response", className }: BranchSwitcherProps) {
  if (count < 2) return null;
  const v = clamp(value, count);
  const go = (next: number) => {
    const c = clamp(next, count);
    if (c !== v) onValueChange?.(c);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = e.key === "ArrowLeft" ? v - 1 : e.key === "ArrowRight" ? v + 1 : e.key === "Home" ? 1 : e.key === "End" ? count : null;
    if (to === null) return;
    e.preventDefault();
    go(to);
  };
  const btn = (dir: "prev" | "next", disabled: boolean) => (
    <button
      type="button"
      aria-label={dir === "prev" ? `Previous ${noun.toLowerCase()}` : `Next ${noun.toLowerCase()}`}
      aria-disabled={disabled || undefined}
      onClick={() => !disabled && go(dir === "prev" ? v - 1 : v + 1)}
      className={cn(
        "grid size-7 cursor-pointer place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:size-9",
        "hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] hover:text-foreground aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent aria-disabled:hover:text-muted-foreground",
        focusRing,
      )}
    >
      <Chevron dir={dir} />
    </button>
  );
  return (
    <div role="group" aria-label={`${noun} versions`} onKeyDown={onKeyDown} data-slot="branch-switcher" className={cn("inline-flex items-center", className)}>
      {btn("prev", v <= 1)}
      <span aria-live="polite" aria-atomic="true" className="min-w-[2.75rem] text-center text-[12.5px] text-muted-foreground tabular-nums">
        <span aria-hidden="true">
          {v}/{count}
        </span>
        <span className="sr-only">{`${noun} ${v} of ${count}`}</span>
      </span>
      {btn("next", v >= count)}
    </div>
  );
}

export interface MessageBranchesProps {
  /** Every version of the message, oldest first. */
  branches: ReactNode[];
  /** The version shown, 1-based. Controlled; or use `defaultValue`. */
  value?: number;
  /** Start on this version. Default the newest. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Where the switcher sits. Default "below". */
  placement?: "above" | "below";
  /** Align the switcher with the message: "start" for assistant replies, "end" for your own. Default "start". */
  align?: "start" | "end";
  /** Shown next to the switcher, e.g. Message Actions or "Edited". */
  extra?: ReactNode;
  noun?: string;
  className?: string;
}

/**
 * A message with several versions and the switcher to step through them. The new version slides in a few pixels
 * from the side you went and the box eases to its new height, so the actions under it do not jump.
 * Reduced motion swaps instantly.
 */
export function MessageBranches({ branches, value, defaultValue, onValueChange, placement = "below", align = "start", extra, noun, className }: MessageBranchesProps) {
  const count = branches.length;
  const [own, setOwn] = useState(() => clamp(defaultValue ?? count, count));
  const current = clamp(value ?? own, count);
  const set = (v: number) => {
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
  };

  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shown = useRef(current);
  const height = useRef(0);

  // Remember the height of what is shown, so a switch can ease from it.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (!el.getAnimations().length) height.current = el.offsetHeight;
    });
    ro.observe(el);
    height.current = el.offsetHeight;
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const prev = shown.current;
    shown.current = current;
    const el = box.current;
    const inner = body.current;
    if (prev === current || !el || !inner) return;
    const from = height.current;
    const to = el.offsetHeight;
    height.current = to;
    if (reduced()) return;
    const dir = current > prev ? 1 : -1;
    inner.animate([{ opacity: 0, transform: `translateX(${dir * 10}px)` }, { opacity: 1, transform: "none" }], { duration: 220, easing: EASE });
    if (from && Math.abs(from - to) > 1) {
      el.style.overflow = "hidden";
      const a = el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 220, easing: EASE });
      const done = () => (el.style.overflow = "");
      a.onfinish = done;
      a.oncancel = done;
    }
  }, [current]);

  const switcher = (count > 1 || extra) && (
    <div className={cn("flex min-h-7 flex-wrap items-start gap-1", align === "end" ? "-mr-1.5 justify-end" : "-ml-1.5")}>
      {align === "end" && extra}
      <BranchSwitcher value={current} count={count} onValueChange={set} noun={noun} />
      {align === "start" && extra}
    </div>
  );

  return (
    <div data-slot="message-branches" className={cn("flex min-w-0 flex-col gap-1.5", align === "end" && "items-end", className)}>
      {placement === "above" && switcher}
      <div ref={box} className={cn("min-w-0", align === "end" ? "max-w-full" : "w-full")}>
        <div ref={body} key={current}>
          {branches[current - 1]}
        </div>
      </div>
      {placement === "below" && switcher}
    </div>
  );
}

export default MessageBranches;
