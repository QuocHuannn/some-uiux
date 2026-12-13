"use client";
/** @registry name="reply-preview" type="ui" title="Reply Preview" description="Threaded replies in a chat: the strip above the composer that says who you are replying to (Escape or ✕ cancels), the quoted reference inside the sent reply that jumps back to the original, and a highlight for the message it lands on." */
/**
 * Adapted from cosscom/coss (MIT, © 2025 coss.com and Origin UI) apps/ui/registry/default/chat/
 * chat-reply-{preview,reference}.tsx @30e2d2b. Rewritten without motion/react: the strip enters with a CSS keyframe and
 * stays above the composer instead of lifting the original bubble into an overlay.
 */

import { useEffect, useEffectEvent, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/** Line icon on a 24px grid, 2px stroke, in the current colour. */
const Svg = ({ d, className }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export interface ReplyPreviewProps extends Omit<ComponentProps<"div">, "children"> {
  /** Who wrote the message you reply to. */
  author: string;
  /** The message, as plain text; it is cut to one line (two with `lines`). */
  text: string;
  /** The message is yours: reads "Replying to yourself". */
  own?: boolean;
  /** Small avatar before the text. */
  avatar?: ReactNode;
  /** Cancel the reply (✕, or Escape while focus is in the strip). */
  onCancel: () => void;
  /** Click the quote to scroll to the original. */
  onJump?: () => void;
  /** Lines of the quote. Default 1. */
  lines?: 1 | 2;
}

/**
 * The strip above a composer while you write a reply. Announces "Replying to Maya" once when it appears. Let the
 * composer cancel on Escape too (the example shows how): focus usually stays in the text field.
 */
export function ReplyPreview({ author, text, own = false, avatar, onCancel, onJump, lines = 1, className, onKeyDown, ...props }: ReplyPreviewProps) {
  const who = own ? "yourself" : author;
  // The live region mounts empty and gets its text a moment later: a region born with text is not announced.
  const [said, setSaid] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSaid(`Replying to ${who}`), 100);
    return () => clearTimeout(t);
  }, [who]);
  const Quote = onJump ? "button" : "span";
  return (
    <div
      role="group"
      aria-label={`Replying to ${who}`}
      data-slot="reply-preview"
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onCancel();
        }
        onKeyDown?.(e);
      }}
      className={cn("flex items-start gap-2.5 rounded-xl border bg-muted/50 py-2 pr-1.5 pl-3 motion-safe:animate-[su-chat-in_200ms_cubic-bezier(0.22,1,0.36,1)]", className)}
      {...props}
    >
      <Svg d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 6 6v5" className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
      <Quote
        {...(onJump ? { type: "button" as const, onClick: onJump, "aria-label": `Replying to ${who}: ${text}. Show the message` } : {})}
        className={cn("flex min-w-0 flex-1 flex-col gap-0.5 text-left", onJump && cn("-my-1 -ml-1 rounded-md px-1 py-1 hover:bg-accent/60", focusRing))}
      >
        <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
          {avatar && <span className="shrink-0">{avatar}</span>}
          <span className="truncate">
            Replying to <span className="font-medium text-foreground">{who}</span>
          </span>
        </span>
        <span className={cn("text-[13px] leading-5 text-foreground/80", lines === 1 ? "truncate" : "line-clamp-2 break-words")}>{text}</span>
      </Quote>
      <button
        type="button"
        aria-label="Cancel reply"
        title="Cancel reply (Esc)"
        onClick={onCancel}
        className={cn("grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground pointer-coarse:size-9 [&_svg]:size-3.5", focusRing)}
      >
        <Svg d="M18 6 6 18M6 6l12 12" />
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

export interface ReplyReferenceProps extends Omit<ComponentProps<"button">, "children"> {
  author: string;
  /** The original message as plain text; cut to two lines. */
  text: string;
  /** The original was deleted: shows that instead of the text, and nothing to jump to. */
  missing?: boolean;
  /** On your own (accent) bubble: uses the bubble's foreground colours. */
  tone?: "default" | "inverse";
}

/**
 * The quote at the top of a reply, linking back to the original. A button when you pass onClick (use it with
 * highlightMessage), plain text otherwise.
 */
export function ReplyReference({ author, text, missing = false, tone = "default", onClick, className, ...props }: ReplyReferenceProps) {
  const interactive = !!onClick && !missing;
  const body = (
    <>
      <span className="truncate text-[12px] font-medium">{author}</span>
      <span className={cn("line-clamp-2 text-[12.5px] leading-[18px] break-words", tone === "inverse" ? "opacity-80" : "text-muted-foreground", missing && "italic")}>
        {missing ? "The original message was deleted" : text}
      </span>
    </>
  );
  const look = cn(
    "flex w-full min-w-0 flex-col gap-0.5 rounded-lg border-l-2 py-1 pr-2 pl-2 text-left",
    tone === "inverse" ? "border-current/60 bg-black/10 dark:bg-black/15" : "border-primary/70 bg-background/60",
    className,
  );
  if (!interactive) {
    return (
      <span data-slot="reply-reference" className={look}>
        {body}
      </span>
    );
  }
  return (
    <button
      type="button"
      data-slot="reply-reference"
      aria-label={`Reply to ${author}: ${text}. Show the message`}
      onClick={onClick}
      className={cn(look, "transition-colors", tone === "inverse" ? "hover:bg-black/15" : "hover:bg-background", focusRing)}
      {...props}
    >
      {body}
    </button>
  );
}

/**
 * Scroll a message into view and flash it, after a ReplyReference is pressed. Focus moves to it (it needs
 * tabIndex={-1}) so the keyboard continues from there. With reduced motion it jumps and the flash is a still tint.
 */
export function highlightMessage(el: HTMLElement | null) {
  if (!el) return;
  const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  el.focus({ preventScroll: true });
  el.dataset.highlighted = "";
  const tint = "color-mix(in srgb, var(--primary) 14%, transparent)";
  const anim = el.animate([{ backgroundColor: tint }, { backgroundColor: tint, offset: 0.6 }, { backgroundColor: "transparent" }], {
    duration: reduce ? 1600 : 1400,
    easing: "ease-out",
  });
  const done = () => delete el.dataset.highlighted;
  anim.finished.then(done, done);
}

/** Cancel a reply with Escape from the composer's text field, as long as nothing else used the key. */
export function useReplyEscape(target: { current: HTMLElement | null }, active: boolean, onCancel: () => void) {
  const cancel = useEffectEvent(onCancel);
  useEffect(() => {
    const el = target.current;
    if (!el || !active) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      cancel();
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [target, active]);
}
