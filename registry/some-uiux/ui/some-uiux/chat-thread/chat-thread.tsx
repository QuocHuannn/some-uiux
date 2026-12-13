"use client";
/** @registry name="chat-thread" type="ui" title="Chat Thread" description="The scrolling body of a chat: stays on the newest line while a reply streams, lets the reader scroll up in peace, and offers a Jump to latest button that counts new messages. With message rows for you, the assistant and notices, and day separators." */
/*
 * Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/scroll-anchor.tsx
 * and day-separator.tsx @37792a4, and ibelick/prompt-kit (MIT, © 2025 Julien Thibeaut) components/prompt-kit/chat-container.tsx and
 * scroll-button.tsx @5a94966. Rewritten without use-stick-to-bottom: a ResizeObserver keeps the end in view.
 */

import { Children, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { distanceFromBottom, jumpLabel, messageName } from "./chat-thread-utils";

export { jumpLabel, messageName } from "./chat-thread-utils";

export interface ChatThreadHandle {
  /** Scroll to the newest message and follow it again. Smooth by default (instant with reduced motion). */
  scrollToBottom: (smooth?: boolean) => void;
  /** Whether the thread is following the newest line. */
  isAtBottom: () => boolean;
}

export interface ChatThreadProps {
  /** Messages: ChatMessage, ChatDay, or your own rows. A row with `data-chat-message` counts as a message for the Jump button. */
  children?: ReactNode;
  /** Shown in place of the messages when there are none. */
  empty?: ReactNode;
  /** Pinned under the scrolling area, e.g. the composer. */
  footer?: ReactNode;
  /** How close to the end (px) still counts as at the end. Default 40. */
  threshold?: number;
  /** Called when the reader leaves or returns to the newest line. */
  onAtBottomChange?: (atBottom: boolean) => void;
  /** Name of the message log. Default "Conversation". */
  "aria-label"?: string;
  /** Classes for the outer box. Give it a height (h-full, h-[560px]) so the thread scrolls. */
  className?: string;
  /** Classes for the column of messages (width, padding, gap). Default max-w-[720px], centred. */
  contentClassName?: string;
  ref?: Ref<ChatThreadHandle>;
}

const prefersReduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const MESSAGE = "[data-chat-message]";

const ArrowDown = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
    <path d="M8 3v10M4 9l4 4 4-4" />
  </svg>
);

/**
 * The scrolling body of a chat. It follows the newest line while content grows (a reply streaming in, an image
 * loading) and stops following as soon as the reader scrolls up, so they can read in peace. Then a Jump to latest
 * button appears and counts the messages that arrived meanwhile. Sending a message of your own jumps back down.
 */
export function ChatThread({ children, empty, footer, threshold = 40, onAtBottomChange, "aria-label": label = "Conversation", className, contentClassName, ref }: ChatThreadProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  /** Following the end. A ref, so the observers read it without re-subscribing. */
  const stuck = useRef(true);
  /** A smooth jump is under way: its own scroll events must not unstick the thread. */
  const jumping = useRef(false);
  /** Messages there were when the reader left the end. */
  const seen = useRef(0);
  const [atBottom, setAtBottom] = useState(true);
  const [unseen, setUnseen] = useState(0);
  const onChange = useRef(onAtBottomChange);
  useEffect(() => {
    onChange.current = onAtBottomChange;
  });

  const setStuck = useCallback((value: boolean) => {
    if (stuck.current === value) return;
    stuck.current = value;
    if (!value) seen.current = content.current?.querySelectorAll(MESSAGE).length ?? 0;
    else setUnseen(0);
    setAtBottom(value);
    onChange.current?.(value);
  }, []);

  const scrollToBottom = useCallback(
    (smooth = true) => {
      const el = viewport.current;
      if (!el) return;
      setStuck(true);
      if (smooth && !prefersReduced() && distanceFromBottom(el) > 1) {
        jumping.current = true;
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      } else {
        jumping.current = false;
        el.scrollTop = el.scrollHeight;
      }
    },
    [setStuck],
  );

  useImperativeHandle(ref, () => ({ scrollToBottom, isAtBottom: () => stuck.current }), [scrollToBottom]);

  useLayoutEffect(() => {
    const el = viewport.current;
    const inner = content.current;
    if (!el || !inner) return;
    el.scrollTop = el.scrollHeight;
    // Content or viewport changed size: keep the end in view while following (re-aim a smooth jump in flight).
    const ro = new ResizeObserver(() => {
      if (jumping.current) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      else if (stuck.current) el.scrollTop = el.scrollHeight;
    });
    ro.observe(inner);
    ro.observe(el);
    // New rows: your own message jumps down; while scrolled up, count what arrived.
    const mo = new MutationObserver((records) => {
      const own = records.some((r) =>
        [...r.addedNodes].some((n) => n instanceof Element && (n.matches(`${MESSAGE}[data-role="user"]`) || n.querySelector(`${MESSAGE}[data-role="user"]`))),
      );
      if (own) scrollToBottom(true);
      else if (!stuck.current) setUnseen(Math.max(0, inner.querySelectorAll(MESSAGE).length - seen.current));
    });
    mo.observe(inner, { childList: true, subtree: true });
    // The reader takes over: a wheel, touch or key stops a smooth jump where it is.
    const takeOver = () => {
      jumping.current = false;
    };
    el.addEventListener("wheel", takeOver, { passive: true });
    el.addEventListener("touchstart", takeOver, { passive: true });
    el.addEventListener("keydown", takeOver);
    return () => {
      ro.disconnect();
      mo.disconnect();
      el.removeEventListener("wheel", takeOver);
      el.removeEventListener("touchstart", takeOver);
      el.removeEventListener("keydown", takeOver);
    };
  }, [scrollToBottom]);

  const onScroll = () => {
    const el = viewport.current;
    if (!el) return;
    const d = distanceFromBottom(el);
    if (jumping.current) {
      if (d > 2) return;
      jumping.current = false;
    }
    setStuck(d <= threshold);
  };

  const hasMessages = Children.toArray(children).length > 0;
  const text = jumpLabel(unseen);

  return (
    <div data-slot="chat-thread" className={cn("flex min-h-0 flex-col", className)}>
      <div className="relative min-h-0 flex-1">
        <div
          ref={viewport}
          role="log"
          aria-label={label}
          aria-relevant="additions"
          tabIndex={0}
          onScroll={onScroll}
          className="su-scroll-auto h-full overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,transparent,#000_16px)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
        >
          <div ref={content} className={cn("mx-auto flex w-full max-w-[720px] flex-col gap-6 px-4 py-6", contentClassName)}>
            {hasMessages ? children : empty}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            inert={atBottom}
            aria-hidden={atBottom || undefined}
            data-show={!atBottom || undefined}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-popover pr-3.5 pl-3 text-[12.5px] font-medium text-foreground shadow-[0_6px_20px_-8px_rgb(0_0_0/0.25),0_1px_2px_rgb(0_0_0/0.06)]",
              "translate-y-2 scale-95 opacity-0 transition-[opacity,translate,scale,background-color] duration-(--su-dur) ease-(--su-ease-out) hover:bg-muted motion-reduce:transition-none",
              "data-show:pointer-events-auto data-show:translate-y-0 data-show:scale-100 data-show:opacity-100",
              unseen > 0 && "pl-2.5",
              focusRing,
            )}
          >
            {unseen > 0 ? <span aria-hidden="true" className="size-1.5 rounded-full bg-[color:var(--su-accent,var(--primary))]" /> : null}
            <ArrowDown />
            {text}
          </button>
        </div>
      </div>
      {footer && <div className="flex-none">{footer}</div>}
    </div>
  );
}

export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessageProps {
  /** user: a bubble on the right. assistant: full width with an optional avatar. system: a centred notice. */
  role: ChatRole;
  children: ReactNode;
  /** Who is speaking. Shown above assistant messages; spoken for every message. */
  name?: string;
  /** An avatar node for the assistant (or a user, when the thread has several people). */
  avatar?: ReactNode;
  /** When it was sent, e.g. "9:41". Shown above assistant messages and on hover beside your own. */
  time?: string;
  /** The reply is still arriving: marked busy so screen readers read it once it settles. */
  streaming?: boolean;
  /** Under the message: Message Actions, a branch switcher, a status line. */
  actions?: ReactNode;
  /** Draw your own message in a bubble. Default true; false for content that brings its own (an editor). */
  bubble?: boolean;
  className?: string;
}

/** One message in a ChatThread. Counts toward the Jump button and jumps the thread down when it is your own. */
export function ChatMessage({ role, children, name, avatar, time, streaming, actions, bubble = true, className }: ChatMessageProps) {
  const common = { "data-chat-message": "", "data-role": role, role: "article", "aria-label": messageName(role, name, time) } as const;

  if (role === "system") {
    return (
      <div {...common} className={cn("flex justify-center", className)}>
        <p className="max-w-[85%] rounded-xl bg-muted/70 px-3 py-1 text-center text-[12.5px] leading-5 text-muted-foreground">{children}</p>
      </div>
    );
  }

  if (role === "user") {
    return (
      <div {...common} className={cn("group/msg flex flex-col items-end gap-1.5", className)}>
        <div className={cn("flex max-w-[85%] items-end gap-2", !bubble && "w-full max-w-full justify-end")}>
          {time && (
            <time className="mb-2.5 flex-none text-[11.5px] text-muted-foreground tabular-nums opacity-0 transition-opacity duration-(--su-dur-fast) group-hover/msg:opacity-100 group-focus-within/msg:opacity-100 pointer-coarse:hidden">
              {time}
            </time>
          )}
          {bubble ? (
            <div className="min-w-0 rounded-2xl bg-muted px-4 py-2.5 text-[14.5px] leading-6 break-words whitespace-pre-wrap text-foreground">{children}</div>
          ) : (
            <div className="min-w-0 flex-1">{children}</div>
          )}
        </div>
        {actions}
      </div>
    );
  }

  return (
    <div {...common} aria-busy={streaming || undefined} className={cn("flex gap-3", className)}>
      {avatar && <div className="flex-none">{avatar}</div>}
      <div className="min-w-0 flex-1">
        {(name || time) && (
          <div className="mb-0.5 flex min-h-8 items-center gap-2 text-[12.5px] leading-none">
            {name && <span className="font-semibold text-foreground">{name}</span>}
            {time && <time className="text-muted-foreground tabular-nums">{time}</time>}
          </div>
        )}
        <div className="text-[14.5px] leading-6 text-foreground">{children}</div>
        {actions && <div className="mt-2">{actions}</div>}
      </div>
    </div>
  );
}

/** A day line between messages ("Yesterday", "Mon, Dec 1"). */
export function ChatDay({ label, className }: { label: string; className?: string }) {
  return (
    <div role="separator" aria-label={label} className={cn("flex items-center gap-3 text-[12px] font-medium text-muted-foreground", className)}>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      <span aria-hidden="true">{label}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </div>
  );
}

export default ChatThread;
