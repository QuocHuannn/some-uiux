"use client";
/** @registry name="message-actions" type="ui" title="Message actions" description="The quiet action bar under an assistant message: Copy that turns into a check, Regenerate with a version switcher, thumbs up and down with a short reason picker, Read aloud with a live equalizer, and an overflow menu." */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Menu, type MenuItem } from "../menu";
import { Tooltip } from "../tooltip";
import { Toggle } from "../toggle-group";
import { Textarea } from "../input";
import { DEFAULT_REASONS, nextFeedback, stepVersion, toggleReason, toolbarKey, type Feedback } from "./message-actions-utils";

export type { Feedback } from "./message-actions-utils";

export interface FeedbackReason {
  reasons: string[];
  note?: string;
}

/** Third argument of onFeedback: aborts when the panel is dismissed, the rating changes or the bar unmounts. */
export interface FeedbackContext {
  signal: AbortSignal;
}

export interface MessageActionsProps {
  /** The message's text, for Copy and Read aloud. */
  text: string;
  /** Called after the text is copied. */
  onCopy?: () => void;
  /** Shows Regenerate. Return a promise to spin until it settles, or control it with `regenerating`. */
  onRegenerate?: () => void | Promise<unknown>;
  regenerating?: boolean;
  /** 1-based version and how many there are; from 2 versions a ‹ 2/3 › switcher appears. */
  version?: number;
  versions?: number;
  onVersionChange?: (version: number) => void;
  /** Controlled thumbs. */
  feedback?: Feedback;
  /**
   * Thumbs up or down; the reasons come with it when the panel is sent. Return a promise from that send and the
   * panel waits for it: Send spins, and a rejection keeps the panel open with the error and Try again.
   */
  onFeedback?: (value: Feedback, reason?: FeedbackReason, context?: FeedbackContext) => void | Promise<unknown>;
  /** Chips in the thumbs-down picker. */
  reasons?: string[];
  /** Chips offered after a thumbs up, asking what worked. Leave out and thumbs up only says thanks. */
  praise?: string[];
  /** After a send, the panel shows a short thank-you before it folds away: true for the built-in line, or your own. */
  thanks?: boolean | ReactNode;
  /** How long the thank-you stays, in ms. */
  thanksMs?: number;
  /** Offer Read aloud in the overflow menu. Uses the browser's speech when there is one. Default true. */
  readAloud?: boolean;
  /** Called when reading starts or stops (also without browser speech). */
  onReadAloud?: (playing: boolean) => void;
  /** More actions for the overflow menu. */
  more?: MenuItem[];
  onMore?: (item: MenuItem) => void;
  className?: string;
}

const CSS = `
@keyframes kmsa-ring { from { opacity: .55; transform: scale(.8) } to { opacity: 0; transform: scale(1.7) } }
.kmsa-ring { animation: kmsa-ring var(--su-dur-travel, 420ms) var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@media (prefers-reduced-motion: reduce) { .kmsa-ring { display: none; } }
@keyframes kmsa-eq { 0%, 100% { transform: scaleY(.35) } 50% { transform: scaleY(1) } }
@keyframes kmsa-in { from { opacity: 0; transform: translateY(-3px) } to { opacity: 1; transform: none } }
`;

/* ── Icons (16px, hairline) ── */
const I = {
  copy: <path d="M5.5 5.5V3.75c0-.69.56-1.25 1.25-1.25h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25H10.5M3.75 5.5h5.5c.69 0 1.25.56 1.25 1.25v5.5c0 .69-.56 1.25-1.25 1.25h-5.5c-.69 0-1.25-.56-1.25-1.25v-5.5c0-.69.56-1.25 1.25-1.25z" />,
  check: <path d="M3.5 8.5l3 3 6-7" />,
  regen: <path d="M12.75 6A5 5 0 1 0 13 9.5M13 3v3h-3" />,
  up: <path d="M5.5 7l2-4.25c.83 0 1.5.67 1.5 1.5V6.5h3.1c.8 0 1.4.74 1.23 1.52l-.9 4.25A1.25 1.25 0 0 1 11.2 13.25H5.5zM5.5 7H3.25v6.25H5.5" />,
  down: <path d="M10.5 9l-2 4.25c-.83 0-1.5-.67-1.5-1.5V9.5H3.9c-.8 0-1.4-.74-1.23-1.52l.9-4.25A1.25 1.25 0 0 1 4.8 2.75h5.7zM10.5 9h2.25V2.75H10.5" />,
  more: (
    <>
      <circle cx="3.5" cy="8" r=".9" fill="currentColor" />
      <circle cx="8" cy="8" r=".9" fill="currentColor" />
      <circle cx="12.5" cy="8" r=".9" fill="currentColor" />
    </>
  ),
  prev: <path d="M9.5 4l-4 4 4 4" />,
  next: <path d="M6.5 4l4 4-4 4" />,
  speak: <path d="M3 6.25h2l3-2.5v8.5l-3-2.5H3zM10.5 6a2.5 2.5 0 0 1 0 4M12.25 4.25a5 5 0 0 1 0 7.5" />,
};
const Icon = ({ children, className }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4", className)}>
    {children}
  </svg>
);

/**
 * The rare confirm, in two beats on one glyph: the icon pops from small past its size and settles (the motion lib's
 * "confirm"), while a thin ring of its own colour opens behind it and fades. `beat` replays it once per press; 0 (first
 * render) plays nothing. Reduced motion: the icon just changes.
 */
function Confirm({ beat, ring = true, children }: { beat: number; ring?: boolean; children: ReactNode }) {
  if (!beat) return <>{children}</>;
  return (
    <span key={beat} className="relative grid place-items-center">
      <span data-su-m="confirm" className="grid place-items-center">
        {children}
      </span>
      {ring && <span aria-hidden="true" className="kmsa-ring pointer-events-none absolute -inset-1 rounded-full border border-current" />}
    </span>
  );
}

/** Three bars that move while the message is read aloud (still with reduced motion). */
function Equalizer() {
  return (
    <span aria-hidden="true" className="flex h-3 items-end gap-[2px]">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-full w-[2px] origin-bottom rounded-full bg-current motion-safe:[animation:kmsa-eq_.9s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.15}s`, transform: "scaleY(.6)" }} />
      ))}
    </span>
  );
}

/**
 * The quiet action bar under an assistant message: Copy (turns into a check), Regenerate (spins, then a
 * ‹ 2/3 › version switcher), thumbs up and down (down asks why, briefly), and an overflow menu with Read
 * aloud and your own actions. A toolbar: one tab stop, arrow keys between buttons.
 */
export function MessageActions({
  text,
  onCopy,
  onRegenerate,
  regenerating: regeneratingProp,
  version = 1,
  versions = 1,
  onVersionChange,
  feedback: feedbackProp,
  onFeedback,
  reasons = DEFAULT_REASONS,
  praise,
  thanks = false,
  thanksMs = 1800,
  readAloud = true,
  onReadAloud,
  more = [],
  onMore,
  className,
}: MessageActionsProps) {
  const bar = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const regenerating = regeneratingProp ?? busy;
  const [ownFeedback, setOwnFeedback] = useState<Feedback>(null);
  const feedback = feedbackProp !== undefined ? feedbackProp : ownFeedback;
  const [popped, setPopped] = useState<"up" | "down" | null>(null);
  // Counts presses that earn a confirm, so each one plays once (0 on first render).
  const [beat, setBeat] = useState(0);
  const [copyBeat, setCopyBeat] = useState(0);
  // Which thumb's panel is open (null: closed), and what it shows.
  const [asking, setAskingFor] = useState<"up" | "down" | null>(null);
  // The thumb whose panel is on screen: kept while the panel folds shut, so its content does not change mid-fold.
  const [shownFor, setShownFor] = useState<"up" | "down">("down");
  if (asking && asking !== shownFor) setShownFor(asking);
  const view = asking ?? shownFor;
  const [phase, setPhase] = useState<"form" | "sending" | "failed" | "thanks">("form");
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const thanksLine = useRef<HTMLParagraphElement>(null);
  const send = useRef<AbortController | null>(null);
  const thanksTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const focusThanks = useRef(false);
  const [status, setStatus] = useState("");
  const [reading, setReading] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const pickerId = useId();
  // What this message is reading aloud. The browser has one voice for the whole page: only the message it reads may stop it.
  const spoken = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => () => {
    if (spoken.current) {
      spoken.current = null;
      speechSynthesis.cancel();
    }
    send.current?.abort();
    clearTimeout(thanksTimer.current);
    clearTimeout(copyTimer.current);
  }, []);

  // The control that had focus is gone once the thank-you shows: its line holds focus until the panel folds.
  useEffect(() => {
    if (phase !== "thanks" || !focusThanks.current) return;
    focusThanks.current = false;
    thanksLine.current?.focus();
  }, [phase]);

  const say = (msg: string) => {
    setStatus("");
    requestAnimationFrame(() => setStatus(msg));
  };

  const copy = async () => {
    try {
      await writeClipboard(text);
    } catch {
      /* clipboard blocked: still report the click */
    }
    setCopied(true);
    setCopyBeat((n) => n + 1);
    say("Copied");
    onCopy?.();
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1600);
  };

  const regenerate = async () => {
    if (!onRegenerate || regenerating) return;
    const r = onRegenerate();
    if (r && typeof (r as Promise<unknown>).then === "function") {
      setBusy(true);
      try {
        await r;
      } finally {
        setBusy(false);
      }
    }
  };

  const setFeedback = (v: Feedback, reason?: FeedbackReason, context?: FeedbackContext) => {
    if (feedbackProp === undefined) setOwnFeedback(v);
    return onFeedback?.(v, reason, context);
  };
  const thumbButton = (which: "up" | "down") => bar.current?.querySelector<HTMLButtonElement>(`[data-ma-thumb="${which}"]`) ?? null;
  // Opens (or closes, with null) the panel. Any send in flight and the thank-you timer end with it. Closing leaves
  // the content as it was so the fold-out shows what was there; the next open starts fresh.
  const setAsking = (which: "up" | "down" | null) => {
    send.current?.abort();
    send.current = null;
    clearTimeout(thanksTimer.current);
    setAskingFor(which);
    if (!which) return;
    setPhase("form");
    setError("");
    setPicked([]);
    setNote("");
  };
  // Closing while focus is in the panel hands it back to the thumb that opened it, so it never drops to the page.
  const dismiss = (which: "up" | "down" | null = asking) => {
    const inside = panel.current?.contains(document.activeElement);
    setAsking(null);
    if (inside && which) {
      const t = thumbButton(which);
      if (t) {
        const i = [...(bar.current?.querySelectorAll("[data-ma]") ?? [])].indexOf(t);
        if (i >= 0) setFocusIndex(i);
        t.focus();
      }
    }
  };
  const thumb = (which: "up" | "down", e?: MouseEvent) => {
    const next = nextFeedback(feedback, which);
    setPopped(next ? which : null);
    if (next) setBeat((n) => n + 1);
    const asks = next === "down" || (next === "up" && !!praise?.length);
    setFeedback(next);
    if (asks) {
      setAsking(which);
      // A keyboard press (detail 0) carries focus into the panel; a pointer press leaves it on the thumb.
      if (e && e.detail === 0) requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("button, textarea")?.focus());
      return;
    }
    setAsking(null);
    if (next === "up") say("Thanks for the feedback");
    else if (next === null) say("Rating cleared");
  };
  const finish = () => {
    if (!thanks) {
      dismiss();
      say("Thanks, that helps us improve");
      return;
    }
    focusThanks.current = !!panel.current?.contains(document.activeElement);
    setPhase("thanks");
    say("Feedback sent. Thank you");
    const which = asking;
    thanksTimer.current = setTimeout(() => dismiss(which), thanksMs);
  };
  const sendReason = async () => {
    if (!asking || phase === "sending" || phase === "thanks") return;
    const ctl = new AbortController();
    send.current?.abort();
    send.current = ctl;
    const result = setFeedback(asking, { reasons: picked, note: asking === "down" ? note.trim() || undefined : undefined }, { signal: ctl.signal });
    if (!result || typeof (result as Promise<unknown>).then !== "function") return finish();
    setPhase("sending");
    setError("");
    say("Sending feedback");
    try {
      await result;
      if (ctl.signal.aborted) return;
      send.current = null;
      finish();
    } catch (err) {
      if (ctl.signal.aborted) return;
      send.current = null;
      const msg = err instanceof Error && err.message ? err.message : "Something went wrong.";
      setError(msg);
      setPhase("failed");
      say(`Couldn't send feedback. ${msg}`);
    }
  };

  const toggleRead = () => {
    const next = !reading;
    setReading(next);
    onReadAloud?.(next);
    if (typeof speechSynthesis === "undefined") return;
    spoken.current = null;
    speechSynthesis.cancel();
    if (next) {
      const u = new SpeechSynthesisUtterance(text);
      // Read to the end, or cut off by another message (some browsers call that an error).
      u.onend = u.onerror = () => {
        if (spoken.current !== u) return;
        spoken.current = null;
        setReading(false);
        onReadAloud?.(false);
      };
      spoken.current = u;
      speechSynthesis.speak(u);
    }
  };

  // Roving focus: one tab stop, arrows between buttons.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(bar.current?.querySelectorAll<HTMLButtonElement>("[data-ma]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (i === -1) return;
    const next = toolbarKey(i, e.key, items.length);
    if (next === null) return;
    e.preventDefault();
    setFocusIndex(next);
    items[next]?.focus();
  };
  let n = 0;
  const rove = () => {
    const idx = n++;
    return { "data-ma": "", tabIndex: idx === focusIndex ? 0 : -1, onFocus: () => setFocusIndex(idx) };
  };

  // Thumbs that open the panel say so (aria-expanded) and point at it while it is theirs.
  const thumbAria = (which: "up" | "down") => (which === "down" || !!praise?.length ? { "aria-expanded": asking === which, "aria-controls": asking === which ? pickerId : undefined } : {});

  const menuItems: MenuItem[] = [...(readAloud ? [{ id: "su-read", label: reading ? "Stop reading" : "Read aloud", icon: <Icon>{I.speak}</Icon> }] : []), ...more];

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <MotionStyle />
      <style href="su-message-actions" precedence="default">
        {CSS}
      </style>
      <div ref={bar} role="toolbar" aria-label="Message actions" onKeyDown={onKeyDown} className="-ml-1.5 flex flex-wrap items-center gap-0.5">
        <BarButton {...rove()} label={copied ? "Copied" : "Copy"} onClick={copy}>
          {copied ? (
            <Confirm beat={copyBeat} ring={false}>
              <Icon className="text-emerald-600 dark:text-emerald-400">{I.check}</Icon>
            </Confirm>
          ) : (
            <Icon>{I.copy}</Icon>
          )}
        </BarButton>
        <BarButton {...rove()} {...thumbAria("up")} label="Good response" aria-pressed={feedback === "up"} data-ma-thumb="up" onClick={(e) => thumb("up", e)}>
          <Confirm beat={popped === "up" && feedback === "up" ? beat : 0}>
            <Icon>{I.up}</Icon>
          </Confirm>
        </BarButton>
        <BarButton {...rove()} {...thumbAria("down")} label="Bad response" aria-pressed={feedback === "down"} data-ma-thumb="down" onClick={(e) => thumb("down", e)}>
          <Confirm beat={popped === "down" && feedback === "down" ? beat : 0} ring={false}>
            <Icon>{I.down}</Icon>
          </Confirm>
        </BarButton>
        {onRegenerate && (
          <BarButton {...rove()} label={regenerating ? "Regenerating" : "Regenerate"} disabled={regenerating} onClick={regenerate}>
            <Icon className={cn(regenerating && "motion-safe:animate-spin")}>{I.regen}</Icon>
          </BarButton>
        )}
        {versions > 1 && (
          <span className="ml-0.5 flex items-center motion-safe:[animation:kmsa-in_var(--su-dur)_var(--su-ease-out)]">
            <BarButton {...rove()} label="Previous version" disabled={version <= 1} onClick={() => onVersionChange?.(stepVersion(version, versions, -1))}>
              <Icon>{I.prev}</Icon>
            </BarButton>
            <span className="min-w-[2.5rem] text-center text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
              {`${version}/${versions}`}
            </span>
            <BarButton {...rove()} label="Next version" disabled={version >= versions} onClick={() => onVersionChange?.(stepVersion(version, versions, 1))}>
              <Icon>{I.next}</Icon>
            </BarButton>
          </span>
        )}
        {reading && (
          <Button {...rove()} variant="ghost" size="sm" onClick={toggleRead} aria-label="Stop reading" className="gap-1.5 text-foreground">
            <Equalizer />
            <span className="text-[13px]">Stop</span>
          </Button>
        )}
        {menuItems.length > 0 && (
          <Menu
            trigger={<Button {...rove()} variant="ghost" size="sm" aria-label="More actions" className="text-muted-foreground hover:text-foreground" icon={<Icon>{I.more}</Icon>} />}
            items={menuItems}
            onSelect={(item) => (item.id === "su-read" ? toggleRead() : onMore?.(item))}
            aria-label="More actions"
          />
        )}
      </div>

      <Fold open={asking !== null} ms={MOTION_FOLD}>
        <div
          ref={panel}
          id={pickerId}
          role="group"
          aria-labelledby={`${pickerId}-t`}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              dismiss();
            } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && (phase === "form" || phase === "failed")) {
              e.preventDefault();
              void sendReason();
            }
          }}
          className="max-w-md rounded-[8px] bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] px-3 py-2.5"
        >
          {phase === "thanks" ? (
            <div data-su-m="arrive" className="flex items-start gap-2 py-0.5">
              <span data-su-m="draw" className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-emerald-600/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
                  <path className="su-m-stroke" pathLength={1} d={THANKS_TICK} />
                </svg>
              </span>
              <p ref={thanksLine} id={`${pickerId}-t`} tabIndex={-1} className="text-[13px] leading-5 text-foreground outline-none">
                {thanks === true ? (
                  <>
                    <span className="font-semibold">Got it.</span> <span className="text-muted-foreground">Thanks for rating this reply.</span>
                  </>
                ) : (
                  thanks
                )}
              </p>
            </div>
          ) : (
            <div key={view} data-su-m={asking ? "arrive" : undefined}>
              <p id={`${pickerId}-t`} className="mb-2 text-[13px] font-semibold text-foreground">
                {view === "up" ? "What worked?" : "What went wrong?"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(view === "up" ? (praise ?? []) : reasons).map((r) => (
                  <Toggle key={r} size="sm" variant="outline" pressed={picked.includes(r)} onPressedChange={() => phase !== "sending" && setPicked((p) => toggleReason(p, r))}>
                    {r}
                  </Toggle>
                ))}
              </div>
              {view === "down" && (
                <Textarea aria-label="Anything else (optional)" placeholder="Anything else? (optional)" rows={2} value={note} readOnly={phase === "sending"} onChange={(e) => setNote(e.target.value)} className="mt-2" />
              )}
              {phase === "failed" && (
                <p className="mt-2 flex items-start gap-1.5 text-[13px] leading-5 text-destructive">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="mt-0.5 size-4 shrink-0">
                    <circle cx="8" cy="8" r="6" />
                    <path d="M8 4.75v3.75M8 11h.01" />
                  </svg>
                  <span>
                    <span className="font-medium">Couldn&apos;t send.</span> {error}
                  </span>
                </p>
              )}
              <div className="mt-2 flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => dismiss()}>
                  {view === "up" ? "Not now" : "Cancel"}
                </Button>
                <Button size="sm" onClick={() => void sendReason()} aria-disabled={phase === "sending" || undefined} className="min-w-16">
                  {phase === "sending" ? (
                    <>
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5 motion-safe:animate-spin">
                        <path d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" />
                      </svg>
                      <span className="sr-only">Sending</span>
                    </>
                  ) : phase === "failed" ? (
                    "Try again"
                  ) : (
                    "Send"
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Fold>
      <span className="sr-only" aria-live="polite">
        {status}
      </span>
    </div>
  );
}

/** One icon button of the bar, named by its tooltip. Extra props (roving focus, aria) go to the button. */
function BarButton({ label, children, onClick, disabled, ...rest }: { label: string; children: ReactNode; onClick: (e: MouseEvent) => void; disabled?: boolean } & Record<`aria-${string}` | `data-${string}`, unknown> & { tabIndex?: number; onFocus?: () => void }) {
  return (
    <Tooltip content={label}>
      <Button {...rest} variant="ghost" size="sm" aria-label={label} disabled={disabled} onClick={onClick} className="text-muted-foreground hover:text-foreground aria-pressed:text-foreground" icon={children} />
    </Tooltip>
  );
}

const MOTION_FOLD = 180;
const THANKS_TICK = "M4.5 8.25l2.25 2.25L11.5 5.5";

export default MessageActions;
