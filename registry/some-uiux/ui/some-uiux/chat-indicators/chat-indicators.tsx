"use client";
/** @registry name="chat-indicators" type="ui" title="Chat Indicators" description="The small signals of a messaging thread: who is typing, whether a message was sent, delivered or read (and Retry when it failed), a divider at the first unread message, a sticky day pill, and a Jump to latest button with a count." */
/**
 * Adapted from cosscom/coss (MIT, © 2025 coss.com and Origin UI) apps/ui/registry/default/chat/
 * chat-{typing-indicator,delivery-indicator,unread-divider,date-pill,jump-to-latest-button}.tsx @30e2d2b.
 * Rewritten without motion/react: CSS keyframes for the dots and entrances, paused offscreen.
 */

import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";

/** Line icon on a 24px grid, 2px stroke, in the current colour. */
const Svg = ({ d, className }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

const D = {
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2",
  check: "M5 12.5 9.5 17 19 7.5",
  checks: "M1.5 12.5 6 17l9.5-9.5M11 15.5l1.5 1.5L22 7.5",
  alert: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 8v4.5M12 16h.01",
  retry: "M20 12a8 8 0 1 1-2.3-5.7L20 8.5M20 4v4.5h-4.5",
  down: "M12 5v14m-6-6 6 6 6-6",
};

/* ── Typing ── */

/** "Maya is typing", "Maya and Theo are typing", "Maya, Theo and 2 others are typing". */
export function typingText(names: readonly string[]): string {
  if (!names.length) return "Someone is typing";
  if (names.length === 1) return `${names[0]} is typing`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing`;
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]} are typing`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} others are typing`;
}

export interface TypingIndicatorProps extends Omit<ComponentProps<"div">, "children"> {
  /** Who is typing. Empty for "Someone is typing". */
  names?: string[];
  /** Your own sentence instead of the one built from names. */
  label?: string;
  /** Show it. The live region stays mounted, so screen readers hear it appear. Default true. */
  visible?: boolean;
  /** An avatar (or a stack of them) before the bubble. */
  avatar?: ReactNode;
  /** "bubble" sits in the thread like a message; "inline" is a small line for under a composer. Default "bubble". */
  variant?: "bubble" | "inline";
}

/** Three dots that breathe, with who is typing. Paused while offscreen or with reduced motion. */
export function TypingIndicator({ names = [], label, visible = true, avatar, variant = "bubble", className, ...props }: TypingIndicatorProps) {
  const text = label ?? typingText(names);
  const dots = useRef<HTMLSpanElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = dots.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  return (
    <div role="status" aria-live="polite" data-slot="typing-indicator" className={cn(!visible && "sr-only", className)} {...props}>
      {visible && (
        <div className={cn("flex items-center motion-safe:animate-[su-chat-in_200ms_cubic-bezier(0.22,1,0.36,1)]", variant === "bubble" ? "gap-2.5" : "gap-2")}>
          {avatar && (
            <span aria-hidden className="shrink-0">
              {avatar}
            </span>
          )}
          <span
            ref={dots}
            aria-hidden
            data-paused={paused || undefined}
            className={cn(
              "flex items-center gap-1 [&>span]:size-1.5 [&>span]:rounded-full [&>span]:bg-muted-foreground",
              "[&>span]:animate-[su-typing-dot_1.4s_ease-in-out_infinite] data-paused:[&>span]:[animation-play-state:paused] motion-reduce:[&>span]:animate-none",
              variant === "bubble" ? "rounded-2xl rounded-bl-md bg-muted px-3 py-3.5" : "px-0.5",
            )}
          >
            <span />
            <span className="[animation-delay:160ms]" />
            <span className="[animation-delay:320ms]" />
          </span>
          <span className="min-w-0 text-[12px] text-muted-foreground">{text}</span>
        </div>
      )}
    </div>
  );
}

/* ── Delivery ── */

export type DeliveryState = "sending" | "sent" | "delivered" | "read" | "failed";

export const DELIVERY_LABELS: Record<DeliveryState, string> = {
  sending: "Sending",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
  failed: "Not sent",
};

export interface DeliveryStatusProps {
  status: DeliveryState;
  /** A time to show after the icon, e.g. "09:41". */
  time?: string;
  /** Show the word as well as the icon. Failed always shows it. Default false. */
  showLabel?: boolean;
  /** Your wording, e.g. "Read by Maya". */
  label?: string;
  /** Adds a Retry button when the message failed. */
  onRetry?: () => void;
  className?: string;
}

const DELIVERY_ICON: Record<DeliveryState, string> = { sending: D.clock, sent: D.check, delivered: D.checks, read: D.checks, failed: D.alert };

/**
 * Where your message is: a clock while sending, one tick when sent, two when delivered, two in the accent colour
 * when read, and a red mark with "Not sent" and Retry when it failed. The name is always there for screen readers;
 * read and failed never rely on colour alone (the word or the tooltip says it).
 */
export function DeliveryStatus({ status, time, showLabel = false, label, onRetry, className }: DeliveryStatusProps) {
  const word = label ?? DELIVERY_LABELS[status];
  const failed = status === "failed";
  return (
    <span data-slot="delivery-status" data-status={status} className={cn("inline-flex items-center gap-1 text-[11.5px] text-muted-foreground tabular-nums", failed && "text-destructive", className)}>
      {time && <span>{time}</span>}
      <span role="img" aria-label={word} title={word} className="inline-flex">
        <Svg d={DELIVERY_ICON[status]} className={cn("size-3.5", status === "read" && "text-primary", status === "sending" && "opacity-70")} />
      </span>
      {(showLabel || failed) && <span aria-hidden>{word}</span>}
      {failed && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={cn("ml-0.5 inline-flex items-center gap-0.5 rounded-sm font-medium text-foreground underline-offset-2 hover:underline [&_svg]:size-3", focusRing)}
        >
          <Svg d={D.retry} />
          Retry
        </button>
      )}
    </span>
  );
}

/* ── Unread divider ── */

export interface UnreadDividerProps extends ComponentProps<"div"> {
  /** How many unread messages follow. Builds "3 new messages" when there are no children. */
  count?: number;
}

/** A line above the first unread message. */
export function UnreadDivider({ count, children, className, ...props }: UnreadDividerProps) {
  const text = children ?? (count === undefined ? "New messages" : `${count} new ${count === 1 ? "message" : "messages"}`);
  return (
    <div
      role="separator"
      aria-label={typeof text === "string" ? text : undefined}
      data-slot="unread-divider"
      className={cn("my-3 flex items-center gap-3 text-[11.5px] font-medium text-primary", className)}
      {...props}
    >
      <span aria-hidden className="h-px flex-1 bg-primary/35" />
      <span className="shrink-0">{text}</span>
      <span aria-hidden className="h-px flex-1 bg-primary/35" />
    </div>
  );
}

/* ── Date pill ── */

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/**
 * A date in the reader's time zone. "2026-12-11" is that calendar day (the Date constructor would read it as UTC
 * midnight, which is the day before anywhere west of UTC); anything else goes through the Date constructor.
 */
export function parseDay(value: Date | string): Date {
  if (value instanceof Date) return value;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
}

/** The same before the reader's zone is known: a time written with a zone ("2026-12-11T20:00:00Z") gives its day in UTC. */
function utcDay(value: Date | string): Date {
  if (typeof value !== "string" || !/T.*(Z|[+-]\d{2}:?\d{2})$/.test(value)) return parseDay(value);
  const d = new Date(value);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

const noSubscribe = () => () => {};
const todayKey = () => isoDay(new Date());

/** YYYY-MM-DD of a date in the reader's time zone, for a time element. */
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * "Today", "Yesterday", a weekday within the last week, "Mon, Dec 8" this year, "Dec 8, 2025" before. The day count
 * and the words both use the reader's time zone. Without `now` it gives the plain date.
 */
export function formatDay(date: Date | string, now?: Date | string, locale = "en-US"): string {
  const d = parseDay(date);
  if (now !== undefined) {
    const n = parseDay(now);
    const days = Math.round((startOfDay(n) - startOfDay(d)) / DAY);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days > 1 && days < 7) return dateText(new Intl.DateTimeFormat(locale, { weekday: "long" }), d);
    if (d.getFullYear() === n.getFullYear()) return dateText(new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }), d);
  }
  return dateText(new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }), d);
}

export interface DatePillProps extends Omit<ComponentProps<"div">, "children"> {
  /** The day this group of messages is from. A day alone, "2026-12-11", is that day for everyone; a moment counts on the reader's calendar ("2026-12-11T20:00:00Z" in UTC until the page has loaded). */
  date: Date | string;
  /** Today, for the relative words. Leave out to use the reader's clock once the page has loaded. */
  now?: Date | string;
  locale?: string;
  /** Stick to the top of the scroll area while its messages pass. Default true. */
  sticky?: boolean;
  /** Your own text instead of the formatted day. */
  children?: ReactNode;
}

/** The day above a group of messages, as a small pill that sticks while you scroll through that day. */
export function DatePill({ date, now, locale = "en-US", sticky = true, children, className, ...props }: DatePillProps) {
  // The reader's own day, only after hydration (the server renders the plain date): no mismatch, no effect.
  const clientDay = useSyncExternalStore(noSubscribe, todayKey, () => undefined);
  const read = clientDay === undefined ? utcDay : parseDay;
  const today = now === undefined ? clientDay : read(now);
  const d = read(date);
  return (
    <div data-slot="date-pill" className={cn("pointer-events-none z-10 my-2 flex justify-center", sticky && "sticky top-2", className)} {...props}>
      <time
        dateTime={Number.isNaN(d.getTime()) ? undefined : isoDay(d)}
        className="rounded-full border bg-background/90 px-2.5 py-0.5 text-[11.5px] font-medium text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] backdrop-blur-sm"
      >
        {children ?? formatDay(d, today, locale)}
      </time>
    </div>
  );
}

/* ── Jump to latest ── */

export interface JumpToLatestProps extends Omit<ComponentProps<"button">, "children"> {
  /** Show the button. Hidden, it is inert and out of the tab order. */
  visible: boolean;
  /** New messages since the reader scrolled away; shown as "3 new messages". */
  count?: number;
  /** Text with no count. Default "Jump to latest". */
  label?: string;
}

/** A pill that floats over the bottom of a thread while the reader is scrolled up, with how many messages arrived. */
export function JumpToLatest({ visible, count = 0, label = "Jump to latest", className, ...props }: JumpToLatestProps) {
  const text = count > 0 ? `${count} new ${count === 1 ? "message" : "messages"}` : label;
  return (
    <button
      type="button"
      data-slot="jump-to-latest"
      aria-hidden={!visible || undefined}
      inert={!visible}
      tabIndex={visible ? undefined : -1}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border bg-background pr-3 pl-2.5 text-[12.5px] font-medium text-foreground shadow-[0_4px_12px_-4px_rgb(0_0_0/0.2)] transition-[translate,opacity,scale] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent [&_svg]:size-3.5",
        visible ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-2 scale-95 opacity-0",
        count > 0 && "border-primary/40",
        "motion-reduce:transition-opacity",
        focusRing,
        className,
      )}
      {...props}
    >
      <Svg d={D.down} />
      <span className="tabular-nums">{text}</span>
    </button>
  );
}
