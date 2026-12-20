"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/notification-prompt.tsx and registry/gooseui/hooks/use-notification-permission.ts @2898c0d. */

/**
 * NotificationPrompt: a soft ask that comes before the browser's own permission prompt. It explains why notifications
 * help and offers Allow and Not now; only Allow calls the browser, so the real prompt appears when someone has already
 * said yes in your words. Nothing calls the browser on load: the component only reads the current permission.
 *
 * Already allowed or unsupported (no Notification API, or a page not served over HTTPS): it renders nothing. Blocked:
 * it can show how to turn them back on (`whenBlocked`). Not now, and Got it on the blocked hint, hide it for
 * `snoozeDays` (stored in localStorage). After Allow it confirms the outcome in place, announces it, and closes; focus
 * goes back to where it came from, never to the page.
 *
 * Changes from the source: a pending state that keeps focus, an in-place confirmation, the blocked hint after a
 * refusal, focus handed back on close, an injectable `request` for demos and tests, `permission` to force a state and
 * kit Button and icons.
 */

import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Bell, BellOff, Check, X } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";

export type NotificationPermissionState = "default" | "granted" | "denied" | "unsupported";

export interface NotificationPromptLabels {
  title: string;
  description: string;
  allow: string;
  later: string;
  close: string;
  grantedTitle: string;
  grantedDescription: string;
  blockedTitle: string;
  blockedDescription: string;
  blockedDismiss: string;
}

const LABELS: NotificationPromptLabels = {
  title: "Get a ping when it matters",
  description: "We only notify you about replies, mentions and finished exports. You can change this any time.",
  allow: "Turn on",
  later: "Not now",
  close: "Dismiss",
  grantedTitle: "Notifications are on",
  grantedDescription: "You will hear from us only for the things above.",
  blockedTitle: "Notifications are blocked",
  blockedDescription: "Your browser is set to block them for this site. Allow them in the site settings next to the address, then reload.",
  blockedDismiss: "Got it",
};

export interface NotificationPromptProps extends Omit<ComponentPropsWithoutRef<"aside">, "children" | "title"> {
  /** Texts; English by default. */
  labels?: Partial<NotificationPromptLabels>;
  /** Icon in the tile for the ask. */
  icon?: ReactNode;
  /** Milliseconds to wait before it appears. */
  delay?: number;
  /** Already blocked (or blocked just now): `hint` explains how to undo it, `hide` stays silent. */
  whenBlocked?: "hint" | "hide";
  /** Days Not now (or dismissing the blocked hint) keeps it hidden. 0 hides it for this page view only. */
  snoozeDays?: number;
  /** localStorage key for the snooze. */
  storageKey?: string;
  /** One row with no description (the blocked hint keeps its description). */
  compact?: boolean;
  /** Pinned to the bottom of the viewport instead of rendering in place. */
  floating?: boolean;
  /** Force a permission state instead of reading the browser's (demos, design reviews, tests). Storage is ignored. */
  permission?: NotificationPermissionState;
  /** What Allow calls. Default: the browser's `Notification.requestPermission()`. */
  request?: () => Promise<NotificationPermission>;
  /** Called with the browser's answer after Allow. */
  onResult?: (permission: NotificationPermission) => void;
  /** Called when someone picks Not now or dismisses the ask. */
  onDismiss?: () => void;
  /** Called after it closes for any reason (dismissed, snoozed, confirmed). */
  onClose?: () => void;
}

type Mode = "ask" | "granted" | "blocked";

const CSS = `
[data-su-notify]{transition:opacity 220ms ease-out,translate 220ms cubic-bezier(.2,.8,.3,1),display 220ms allow-discrete}
[data-su-notify][data-open=false]{display:none;opacity:0;translate:0 var(--su-notify-offset,8px)}
@starting-style{[data-su-notify][data-open=true]{opacity:0;translate:0 var(--su-notify-offset,8px)}}
@media (prefers-reduced-motion:reduce){
[data-su-notify]{transition-duration:120ms}
[data-su-notify][data-open=false]{translate:none}
@starting-style{[data-su-notify][data-open=true]{translate:none}}
}
`;

const snoozed = (key: string) => {
  try {
    const until = Number(window.localStorage.getItem(key));
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
};

export function NotificationPrompt({
  labels,
  icon,
  delay = 0,
  whenBlocked = "hint",
  snoozeDays = 7,
  storageKey = "su-notification-prompt",
  compact = false,
  floating = false,
  permission: forced,
  request,
  onResult,
  onDismiss,
  onClose,
  className,
  onFocus,
  ...rest
}: NotificationPromptProps) {
  const t = { ...LABELS, ...labels };
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  // `null` until mounted: the permission and the snooze are browser state, read after hydration.
  const [mode, setMode] = useState<Mode | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [said, setSaid] = useState("");

  useEffect(() => {
    const pick = (): Mode | null => {
      // Notifications need a secure context: elsewhere the API is missing or always "denied", and no setting changes it.
      const p = forced ?? (window.isSecureContext && "Notification" in window ? Notification.permission : "unsupported");
      const quiet = !forced && snoozed(storageKey);
      if (p === "default") return quiet ? null : "ask";
      if (p === "denied" && whenBlocked === "hint") return quiet ? null : "blocked";
      return null;
    };
    const show = () => {
      const m = pick();
      setMode(m);
      setOpen(m !== null);
    };
    if (delay <= 0) return show();
    const id = window.setTimeout(show, delay);
    return () => window.clearTimeout(id);
  }, [forced, storageKey, whenBlocked, delay]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const close = () => {
    window.clearTimeout(closeTimer.current);
    const el = ref.current;
    const hadFocus = !!el && el.contains(document.activeElement);
    setOpen(false);
    if (hadFocus) {
      const back = returnTo.current;
      if (back?.isConnected) back.focus();
    }
    onClose?.();
  };

  // Not now on the ask, or Got it on the blocked hint: stay quiet for snoozeDays.
  const snooze = () => {
    if (!forced && snoozeDays > 0) {
      try {
        window.localStorage.setItem(storageKey, String(Date.now() + snoozeDays * 86_400_000));
      } catch {
        /* storage blocked: it simply shows again next time */
      }
    }
    close();
  };

  const later = () => {
    onDismiss?.();
    snooze();
  };

  const allow = async () => {
    setPending(true);
    let answer: NotificationPermission = "default";
    try {
      // Older Safari answers only through a callback and returns nothing, so listen both ways.
      answer = await (request?.() ?? new Promise<NotificationPermission>((resolve, reject) => void Notification.requestPermission(resolve)?.then(resolve, reject)));
    } catch {
      answer = "default";
    }
    setPending(false);
    onResult?.(answer);
    const el = ref.current;
    const hadFocus = !!el && el.contains(document.activeElement);
    if (answer === "granted") {
      setMode("granted");
      setSaid(t.grantedTitle);
      // The Allow button goes away: keep focus on the card while the confirmation shows.
      if (hadFocus) el?.focus();
      closeTimer.current = window.setTimeout(close, 2600);
    } else if (answer === "denied" && whenBlocked === "hint") {
      setMode("blocked");
      setSaid(t.blockedTitle);
      if (hadFocus) window.requestAnimationFrame(() => el?.querySelector<HTMLElement>("[data-notify-ok]")?.focus());
    } else if (answer === "denied") {
      close();
    }
    // "default": the person closed the browser's prompt without answering; keep asking politely.
  };

  if (!mode) return null;
  const blocked = mode === "blocked";
  const granted = mode === "granted";
  const title = granted ? t.grantedTitle : blocked ? t.blockedTitle : t.title;
  const description = granted ? t.grantedDescription : blocked ? t.blockedDescription : t.description;

  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-su-notify=""
      data-open={open}
      data-state={mode}
      onFocus={(e) => {
        onFocus?.(e);
        // Remember where focus came from, to hand it back when the prompt closes.
        const from = e.relatedTarget as HTMLElement | null;
        if (from && !e.currentTarget.contains(from)) returnTo.current = from;
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          if (mode === "ask") later();
          else if (mode === "blocked") snooze();
          else close();
        }
      }}
      className={cn(
        "flex w-full max-w-md gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-lg outline-none",
        compact && !blocked ? "items-center p-3" : "items-start",
        floating && "fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto w-auto [--su-notify-offset:20px]",
        className,
      )}
      {...rest}
    >
      <style href="su-notification-prompt" precedence="default">
        {CSS}
      </style>
      <span
        aria-hidden="true"
        className={cn(
          "grid shrink-0 place-items-center rounded-lg [&_svg]:size-[18px]",
          compact && !blocked ? "size-8" : "size-10",
          blocked ? "bg-muted text-muted-foreground" : granted ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950" : "bg-primary text-primary-foreground",
        )}
      >
        {blocked ? <BellOff /> : granted ? <Check /> : (icon ?? <Bell />)}
      </span>
      <div className={cn("min-w-0 flex-1", compact && !blocked && "flex flex-wrap items-center justify-between gap-x-3 gap-y-2")}>
        <div className="min-w-0">
          <p id={titleId} className="text-sm font-semibold leading-5">
            {title}
          </p>
          {(!compact || blocked) && <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{description}</p>}
        </div>
        {!granted && (
          <div className={cn("flex flex-wrap gap-2", !(compact && !blocked) && "mt-3")}>
            {blocked ? (
              <Button size="sm" variant="secondary" data-notify-ok="" onClick={snooze}>
                {t.blockedDismiss}
              </Button>
            ) : (
              <>
                <Button size="sm" loading={pending} onClick={() => void allow()}>
                  {t.allow}
                </Button>
                <Button size="sm" variant="ghost" onClick={later} disabled={pending}>
                  {t.later}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
      {!compact && !granted && (
        <Button size="xs" variant="ghost" aria-label={t.close} icon={<X />} className="-mt-1 -me-1 rounded-full text-muted-foreground" onClick={blocked ? snooze : later} />
      )}
      <p role="status" className="sr-only">
        {said}
      </p>
    </aside>
  );
}

export default NotificationPrompt;
