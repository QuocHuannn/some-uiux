"use client";
/** @registry name="reaction-bar" type="ui" title="Reaction Bar" description="Emoji reactions under a chat message: chips with counts that you toggle, who reacted on hover or focus, a quick row of six reactions and the full emoji picker behind More." */
/**
 * Adapted from cosscom/coss (MIT, © 2025 coss.com and Origin UI) apps/ui/registry/default/chat/chat-reaction-{chip,picker}.tsx
 * @30e2d2b, and BrianHung/emoji-components (MIT, © 2026 Brian Hung) registry emoji-reaction-bar @19f5c77. Rewritten
 * without motion/react: the pop is a WAAPI keyframe, the entrance a CSS animation.
 */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { Popover } from "../popover";
import { Tooltip } from "../tooltip";
import { EmojiPicker, displayName, loadEmojiData, stripSkin, type SkinTone } from "../emoji-picker/emoji-picker";

/** One emoji, with or without a skin tone or a variation selector, as a key into the picker's names. */
const emojiKey = (emoji: string) => stripSkin(emoji).replace(/\uFE0F/g, "");

let NAMES: Map<string, string> | null = null;

/**
 * The emoji's name from the picker's list ("Thumbs up"), loaded once for every bar on the page. Until it lands, and for
 * an emoji the list does not have, the emoji itself stands in (screen readers name it anyway).
 */
function useEmojiName(): (emoji: string) => string {
  const [names, setNames] = useState<Map<string, string> | null>(() => NAMES);
  useEffect(() => {
    if (names) return;
    let alive = true;
    loadEmojiData().then(
      (items) => {
        NAMES = new Map(items.map((it) => [emojiKey(it.emoji), displayName(it.name)]));
        if (alive) setNames(NAMES);
      },
      () => {},
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loads once per mount
  }, []);
  return (emoji) => names?.get(emojiKey(emoji)) ?? emoji;
}

/** ":thumbs_up:" from "thumbs up". */
const shortcode = (name: string) => `:${name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}:`;

const Svg = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const ICON = {
  smilePlus: (
    <>
      <path d="M20.6 12.5A8.6 8.6 0 1 1 11.5 3.4" />
      <path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8M9 9.5h.01M15 9.5h.01M19 2.5v6M16 5.5h6" />
    </>
  ),
  chevronLeft: <path d="m15 18-6-6 6-6" />,
};

export interface Reaction {
  emoji: string;
  count: number;
  /** You are one of the people who reacted. */
  reacted?: boolean;
  /** Who reacted, for the hint. Leave out "you"; the hint adds it from `reacted`. */
  people?: string[];
}

export interface ReactionBarProps {
  /** Controlled reactions, in the order they were first added. */
  reactions?: Reaction[];
  defaultReactions?: Reaction[];
  onReactionsChange?: (reactions: Reaction[]) => void;
  /** Called on every toggle with the emoji and whether you now react with it. */
  onToggle?: (emoji: string, reacted: boolean) => void;
  /** The six reactions in the quick row. */
  quick?: string[];
  /** Offer the full emoji picker behind More. Default true. */
  picker?: boolean;
  /** Skin tone for the picker. */
  skinTone?: SkinTone;
  onSkinToneChange?: (tone: SkinTone) => void;
  /** Read-only: chips show counts and who reacted, but nothing toggles and there is no add button. */
  readOnly?: boolean;
  size?: "sm" | "md";
  /** Name of the toolbar. Default "Reactions". */
  "aria-label"?: string;
  className?: string;
}

export const DEFAULT_QUICK_REACTIONS = ["👍", "❤️", "😂", "🎉", "😮", "🙏"];

/**
 * Toggle your reaction with `emoji`: adds a chip, adds you to it, or takes you off it (and drops the chip at zero).
 * Skin tones of one emoji share a chip.
 */
export function toggleReaction(list: readonly Reaction[], emoji: string): Reaction[] {
  const base = stripSkin(emoji);
  const i = list.findIndex((r) => stripSkin(r.emoji) === base);
  if (i < 0) return [...list, { emoji, count: 1, reacted: true }];
  const r = list[i];
  const next: Reaction = r.reacted ? { ...r, count: r.count - 1, reacted: false } : { ...r, count: r.count + 1, reacted: true };
  return next.count <= 0 ? list.filter((_, j) => j !== i) : list.map((x, j) => (j === i ? next : x));
}

/** "Maya, Theo and you", "Maya and 4 others". At most three names. */
export function reactorsText(r: Reaction): string {
  const names = [...(r.reacted ? ["you"] : []), ...(r.people ?? [])];
  const others = Math.max(0, r.count - names.length);
  const shown = names.slice(0, others > 0 ? 2 : 3);
  const rest = r.count - shown.length;
  if (!shown.length) return `${r.count} ${r.count === 1 ? "person" : "people"}`;
  if (rest <= 0) return shown.length === 1 ? cap(shown[0]) : `${cap(shown.slice(0, -1).join(", "))} and ${shown[shown.length - 1]}`;
  return `${cap(shown.join(", "))} and ${rest} ${rest === 1 ? "other" : "others"}`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Reactions under a message. One toolbar: Tab reaches it once, Left and Right move between chips and the add
 * button, Enter or Space toggles. Each chip says what it is, how many reacted and whether you did; the hint names who.
 */
export function ReactionBar({
  reactions: reactionsProp,
  defaultReactions = [],
  onReactionsChange,
  onToggle,
  quick = DEFAULT_QUICK_REACTIONS,
  picker = true,
  skinTone,
  onSkinToneChange,
  readOnly = false,
  size = "md",
  "aria-label": label = "Reactions",
  className,
}: ReactionBarProps) {
  const [own, setOwn] = useState(defaultReactions);
  const reactions = reactionsProp ?? own;
  const [focusIndex, setFocusIndex] = useState(0);
  const [status, setStatus] = useState("");
  const barRef = useRef<HTMLDivElement>(null);
  const emojiName = useEmojiName();
  // Chips present at mount do not play the entrance; later ones do.
  const [atMount] = useState(() => new Set(reactions.map((r) => stripSkin(r.emoji))));

  const toggle = (emoji: string) => {
    if (readOnly) return;
    const before = reactions.find((r) => stripSkin(r.emoji) === stripSkin(emoji));
    const next = toggleReaction(reactions, emoji);
    const nowReacted = !before?.reacted;
    if (reactionsProp === undefined) setOwn(next);
    onReactionsChange?.(next);
    onToggle?.(before?.emoji ?? emoji, nowReacted);
    setStatus(`${nowReacted ? "Reacted with" : "Removed"} ${emojiName(emoji)}`);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(barRef.current?.querySelectorAll<HTMLButtonElement>("[data-reaction-item]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const n = items.length;
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % n;
    else if (e.key === "ArrowLeft") next = (i - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    setFocusIndex(next);
    items[next]?.focus();
  };

  const count = reactions.length + (readOnly ? 0 : 1);
  const tabStop = Math.min(focusIndex, count - 1);

  if (readOnly && !reactions.length) return null;

  return (
    <div ref={barRef} role="toolbar" aria-label={label} onKeyDown={onKey} className={cn("flex flex-wrap items-center gap-1", className)}>
      {reactions.map((r, i) => (
        <Chip
          key={stripSkin(r.emoji)}
          reaction={r}
          size={size}
          readOnly={readOnly}
          fresh={!atMount.has(stripSkin(r.emoji))}
          tabIndex={i === tabStop ? 0 : -1}
          onFocus={() => setFocusIndex(i)}
          onToggle={() => toggle(r.emoji)}
        />
      ))}
      {!readOnly && (
        <AddReaction
          size={size}
          quick={quick}
          picker={picker}
          reacted={reactions.filter((r) => r.reacted).map((r) => stripSkin(r.emoji))}
          skinTone={skinTone}
          onSkinToneChange={onSkinToneChange}
          tabIndex={tabStop === count - 1 ? 0 : -1}
          onFocus={() => setFocusIndex(count - 1)}
          onPick={toggle}
        />
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </div>
  );
}

function Chip({
  reaction: r,
  size,
  readOnly,
  fresh,
  tabIndex,
  onFocus,
  onToggle,
}: {
  reaction: Reaction;
  size: "sm" | "md";
  readOnly: boolean;
  fresh: boolean;
  tabIndex: number;
  onFocus: () => void;
  onToggle: () => void;
}) {
  const glyph = useRef<HTMLSpanElement>(null);
  const was = useRef(r.reacted);
  // Decided once at mount, so a re-render cannot cut the entrance short.
  const [enter] = useState(fresh);
  const name = useEmojiName()(r.emoji);
  const who = reactorsText(r);

  // A small pop when you add your reaction.
  useEffect(() => {
    if (r.reacted && !was.current && glyph.current && !reducedMotion()) {
      glyph.current.animate(
        [
          { transform: "scale(1) rotate(0deg)" },
          { transform: "scale(1.45) rotate(-12deg)", offset: 0.35 },
          { transform: "scale(1.1) rotate(6deg)", offset: 0.65 },
          { transform: "scale(1) rotate(0deg)" },
        ],
        { duration: 420, easing: EASE.out },
      );
    }
    was.current = r.reacted;
  }, [r.reacted]);

  const aria = `${name}: ${r.count} ${r.count === 1 ? "reaction" : "reactions"}${r.reacted ? ", including you" : ""}`;
  return (
    <Tooltip content={`${who} reacted with ${name === r.emoji ? r.emoji : shortcode(name)}`} side="top">
      <button
        type="button"
        data-reaction-item=""
        aria-label={aria}
        aria-pressed={readOnly ? undefined : !!r.reacted}
        aria-disabled={readOnly || undefined}
        tabIndex={tabIndex}
        onFocus={onFocus}
        onClick={onToggle}
        className={cn(
          "inline-flex shrink-0 items-center gap-1 rounded-full border text-[12px] font-medium tabular-nums transition-[background-color,border-color,color,transform] duration-150",
          size === "sm" ? "h-6 px-1.5" : "h-7 px-2 pointer-coarse:h-8",
          r.reacted
            ? "border-primary/45 bg-primary/10 text-foreground dark:bg-primary/15"
            : "border-border bg-background text-muted-foreground",
          !readOnly && "not-disabled:active:scale-95 motion-reduce:transform-none",
          !readOnly && (r.reacted ? "hover:bg-primary/15" : "hover:border-foreground/25 hover:text-foreground"),
          readOnly && "cursor-default",
          enter && "motion-safe:animate-[su-reaction-in_320ms_cubic-bezier(0.34,1.56,0.64,1)]",
          focusRing,
        )}
      >
        <span ref={glyph} aria-hidden className={cn("inline-block leading-none", size === "sm" ? "text-[13px]" : "text-[15px]")}>
          {r.emoji}
        </span>
        <span aria-hidden>{r.count}</span>
      </button>
    </Tooltip>
  );
}

function AddReaction({
  size,
  quick,
  picker,
  reacted,
  skinTone,
  onSkinToneChange,
  tabIndex,
  onFocus,
  onPick,
}: {
  size: "sm" | "md";
  quick: string[];
  picker: boolean;
  reacted: string[];
  skinTone?: SkinTone;
  onSkinToneChange?: (tone: SkinTone) => void;
  tabIndex: number;
  onFocus: () => void;
  onPick: (emoji: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const rowId = useId();
  const emojiName = useEmojiName();

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  const pick = (emoji: string) => {
    onPick(emoji);
    close();
  };

  const onRowKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % items.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    if (next < 0) return;
    e.preventDefault();
    items[next]?.focus();
  };

  return (
    <Tooltip content="Add reaction" side="top" disabled={open}>
    <Popover
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) setFull(false);
      }}
      side="top"
      align="start"
      aria-label="Add reaction"
      className={cn("min-w-0 p-1", full && "overflow-visible p-0")}
      trigger={
          <button
            ref={trigger}
            type="button"
            data-reaction-item=""
            aria-label="Add reaction"
            tabIndex={tabIndex}
            onFocus={onFocus}
            className={cn(
              "grid shrink-0 place-items-center rounded-full border border-dashed border-border text-muted-foreground transition-colors hover:border-solid hover:border-foreground/25 hover:text-foreground [&_svg]:size-3.5",
              size === "sm" ? "h-6 w-7" : "h-7 w-8 pointer-coarse:h-8",
              focusRing,
            )}
          >
            <Svg>{ICON.smilePlus}</Svg>
          </button>
      }
    >
      {full ? (
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => setFull(false)}
            className={cn("m-1.5 mb-0 inline-flex h-7 w-fit items-center gap-1 rounded-md px-1.5 text-[12.5px] text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-3.5", focusRing)}
          >
            <Svg>{ICON.chevronLeft}</Svg>
            Quick reactions
          </button>
          <EmojiPicker autoFocus frame={false} skinTone={skinTone} onSkinToneChange={onSkinToneChange} onSelect={(s) => pick(s.emoji)} />
        </div>
      ) : (
        <div id={rowId} role="group" aria-label="Quick reactions" onKeyDown={onRowKey} className="flex items-center gap-0.5">
          {quick.map((emoji) => {
            const on = reacted.includes(stripSkin(emoji));
            return (
              <button
                key={emoji}
                type="button"
                aria-label={emojiName(emoji)}
                aria-pressed={on}
                onClick={() => pick(emoji)}
                className={cn(
                  "grid size-9 place-items-center rounded-full text-[20px] leading-none transition-transform duration-150 hover:scale-110 hover:bg-accent motion-reduce:transform-none",
                  on && "bg-primary/12 ring-1 ring-primary/40",
                  focusRing,
                )}
              >
                <span aria-hidden>{emoji}</span>
              </button>
            );
          })}
          {picker && (
            <>
              <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
              <button
                type="button"
                aria-label="More emoji"
                onClick={() => setFull(true)}
                className={cn("grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-[18px]", focusRing)}
              >
                <Svg>{ICON.smilePlus}</Svg>
              </button>
            </>
          )}
        </div>
      )}
    </Popover>
    </Tooltip>
  );
}
