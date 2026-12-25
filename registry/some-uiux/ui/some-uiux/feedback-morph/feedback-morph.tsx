"use client";
/** @registry name="feedback-morph" type="ui" title="Feedback Morph" description="A Feedback button that opens in place into a small form (moods, a note, an attach slot and Send) and closes back into itself. The send is async and reports sending, failed with Retry, and sent with a drawn check." */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { canSend, clampWidth, roomBeside, STATUS_TEXT, type FeedbackStatus } from "./feedback-morph-utils";

export interface FeedbackMood {
  value: string;
  label: string;
  icon: ReactNode;
}
export interface FeedbackValue {
  mood?: string;
  message: string;
}

export interface FeedbackMorphProps {
  /** Resolve when stored, throw when it failed. The signal aborts when the form closes mid-send or unmounts. */
  onSubmit: (value: FeedbackValue, signal: AbortSignal) => Promise<void>;
  label?: string;
  icon?: ReactNode;
  title?: string;
  placeholder?: string;
  /** The mood row; `false` hides it. Picking the selected mood again clears it. */
  moods?: FeedbackMood[] | false;
  /** Your own attach or screenshot button, between the moods and Send. */
  attachment?: ReactNode;
  sentLabel?: string;
  /** How long the check stays, in ms. Default 1600. */
  sentFor?: number;
  failedText?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "top" | "bottom";
  align?: "start" | "end";
  /** The open form's width. Default 320. */
  width?: number;
  className?: string;
}

const face = (mouth: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M6 6.5h.01M10 6.5h.01" strokeWidth="2" />
    {mouth}
  </svg>
);
export const DEFAULT_MOODS: FeedbackMood[] = [
  { value: "love", label: "Love it", icon: face(<path d="M5.25 9.25h5.5a2.75 2.75 0 0 1-5.5 0Z" />) },
  { value: "good", label: "Good", icon: face(<path d="M5.5 9.5a3 3 0 0 0 5 0" />) },
  { value: "okay", label: "Okay", icon: face(<path d="M5.75 10h4.5" />) },
  { value: "bad", label: "Not good", icon: face(<path d="M5.5 11a3 3 0 0 1 5 0" />) },
];
const Bubble = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.75 4.25a1.5 1.5 0 0 1 1.5-1.5h7.5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H7l-2.75 2.5v-2.5a1.5 1.5 0 0 1-1.5-1.5Z" />
  </svg>
);
const Close = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);

const CSS = `
@keyframes su-fbm-in { from { opacity: 0; } to { opacity: 1; } }
.su-fbm-in { animation: su-fbm-in 180ms var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@media (prefers-reduced-motion: reduce) { .su-fbm-in { animation: none; } }
`;

/** The button's face: label with icon, and the sent state with the drawn check, cross-faded. */
function Face({ label, icon, sent, sentLabel }: { label: string; icon: ReactNode; sent: boolean; sentLabel: string }) {
  const fade = "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";
  return (
    <span className="grid">
      <span className={cn(fade, sent && "opacity-0")}>
        <span className="contents [&_svg]:size-4">{icon}</span>
        {label}
      </span>
      <span aria-hidden="true" className={cn(fade, !sent && "opacity-0")}>
        <span key={String(sent)} data-su-m={sent ? "draw" : undefined} className="grid size-4 place-items-center text-emerald-600 dark:text-emerald-400">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
            <circle className="su-m-ring" cx="8" cy="8" r="7" strokeWidth="1.5" opacity="0.3" />
            <path className="su-m-stroke" pathLength={1} d="m4.75 8.25 2.2 2.2 4.3-4.7" />
          </svg>
        </span>
        {sentLabel}
      </span>
    </span>
  );
}

function MoodRow({ moods, value, onChange }: { moods: FeedbackMood[]; value?: string; onChange: (v: string | undefined) => void }) {
  const name = useId();
  const ref = useRef<HTMLDivElement>(null);
  const index = moods.findIndex((m) => m.value === value);
  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = moods[(Math.max(0, index) + d + moods.length) % moods.length]!;
    onChange(next.value);
    ref.current?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus();
  };
  return (
    <div ref={ref} role="radiogroup" aria-label="How was it?" onKeyDown={onKeyDown} className="relative inline-grid auto-cols-fr grid-flow-col rounded-[10px] bg-muted p-0.5 [&_button]:px-2">
      <span
        aria-hidden="true"
        style={{ width: `calc((100% - 4px) / ${moods.length})`, translate: `calc(${Math.max(0, index)} * 100%) 0`, opacity: index < 0 ? 0 : 1 }}
        className="absolute inset-y-0.5 left-0.5 rounded-[8px] bg-card shadow-[0_0_0_1px_var(--border),0_1px_3px_rgb(0_0_0/0.08)] transition-[translate,opacity] duration-(--su-dur-fast) ease-(--su-ease-inout) motion-reduce:transition-none dark:bg-[color-mix(in_srgb,var(--foreground)_12%,var(--card))]"
      />
      {moods.map((m, i) => {
        const on = m.value === value;
        return (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={on}
            data-value={m.value}
            name={name}
            tabIndex={on || (index < 0 && i === 0) ? 0 : -1}
            onClick={() => onChange(on ? undefined : m.value)}
            className={cn("relative z-10 inline-flex h-6 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-8 [&_svg]:size-3.5", on ? "text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
          >
            {m.icon}
            <span className="sr-only">{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function FeedbackMorph({
  onSubmit,
  label = "Feedback",
  icon = Bubble,
  title,
  placeholder = "What would make this better?",
  moods = DEFAULT_MOODS,
  attachment,
  sentLabel = "Thanks",
  sentFor = 1600,
  failedText = "Couldn't send. Your note is kept, try again.",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = "bottom",
  align = "start",
  width = 320,
  className,
}: FeedbackMorphProps) {
  const id = useId();
  const heading = title ?? label;
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  /** The box at its open size; false is the button's size, where it starts and ends. */
  const [grown, setGrown] = useState(open);
  if (open ? !grown && prefersReducedMotion() : grown) setGrown(open);
  const [animate, setAnimate] = useState(false);
  const [status, setStatus] = useState<FeedbackStatus>("idle");
  const [mood, setMood] = useState<string | undefined>();
  const [message, setMessage] = useState("");
  /** The sizes of the button and the open box, measured as it opens; null while the box is not on the page. */
  const [box, setBox] = useState(open ? { bw: 0, bh: 0, w: width, h: 0 } : null);
  const mounted = box !== null;
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const note = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);
  const sentTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const outside = useRef(false);

  const setOpen = useCallback(
    (v: boolean) => {
      if (openProp === undefined) setOwn(v);
      onOpenChange?.(v);
    },
    [openProp, onOpenChange],
  );

  const measure = useCallback(() => {
    const b = btn.current;
    if (!b) return;
    const r = b.getBoundingClientRect();
    setBox((p) => ({ h: p?.h ?? 0, bw: b.offsetWidth, bh: b.offsetHeight, w: clampWidth(width, roomBeside(r, window.innerWidth, align), b.offsetWidth) }));
  }, [width, align]);

  // Open: mount at the button's size, then grow on the next frame. Close: shrink, then unmount.
  useLayoutEffect(() => {
    if (open) {
      measure();
      let f = requestAnimationFrame(() => {
        f = requestAnimationFrame(() => setGrown(true));
      });
      return () => cancelAnimationFrame(f);
    }
    const t = setTimeout(() => setBox(null), prefersReducedMotion() ? 0 : 420);
    return () => clearTimeout(t);
  }, [open, measure]);

  // The form's height drives the box. Its size animates from the first report on, so a box open from the start does not grow in.
  useLayoutEffect(() => {
    const f = form.current;
    if (!f) return;
    const read = () => setBox((p) => (!p || p.h === f.offsetHeight ? p : { ...p, h: f.offsetHeight }));
    read();
    const ro = new ResizeObserver(() => {
      read();
      setAnimate(true);
    });
    ro.observe(f);
    return () => ro.disconnect();
  }, [mounted]);

  // Focus into the note once the form can take it (it is inert until it grows), back to the button on close (not after a
  // click outside).
  const ready = open && grown && mounted;
  const wasReady = useRef(ready);
  useEffect(() => {
    if (ready && !wasReady.current) {
      wasReady.current = true;
      note.current?.focus({ preventScroll: true });
    }
    if (open) return;
    if (wasReady.current && !outside.current) btn.current?.focus({ preventScroll: true });
    outside.current = false;
    wasReady.current = false;
  }, [open, ready]);

  // Closing mid-send aborts it and keeps the note.
  useEffect(() => {
    if (open) return;
    if (abort.current) {
      abort.current.abort();
      abort.current = null;
      setStatus((s) => (s === "sending" ? "idle" : s));
    }
  }, [open]);
  useEffect(
    () => () => {
      abort.current?.abort();
      clearTimeout(sentTimer.current);
    },
    [],
  );

  // Escape and a click outside close it, keeping the draft.
  useEffect(() => {
    if (!open) return;
    const key = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const down = (e: PointerEvent) => {
      if (wrap.current?.contains(e.target as Node)) return;
      outside.current = true;
      setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down);
    };
  }, [open, setOpen]);

  const send = async () => {
    if (!canSend(message, mood, status)) return;
    const ac = new AbortController();
    abort.current = ac;
    setStatus("sending");
    try {
      await onSubmit({ mood, message }, ac.signal);
      if (ac.signal.aborted) return;
      abort.current = null;
      setStatus("sent");
      setOpen(false);
      sentTimer.current = setTimeout(() => {
        setStatus("idle");
        setMood(undefined);
        setMessage("");
      }, sentFor);
    } catch {
      if (ac.signal.aborted) return;
      abort.current = null;
      setStatus("failed");
    }
  };

  const sent = status === "sent";
  const anchor = { [side === "top" ? "bottom" : "top"]: 0, [align === "end" ? "right" : "left"]: 0 } as const;
  const sizeMs = animate && !prefersReducedMotion();

  return (
    <div ref={wrap} data-state={open ? "open" : "closed"} data-status={status} className={cn("relative inline-flex", className)}>
      <MotionStyle />
      <style href="su-feedback-morph" precedence="default">
        {CSS}
      </style>
      <Button
        ref={btn}
        variant="secondary"
        aria-expanded={open}
        aria-controls={open ? `${id}-form` : undefined}
        onClick={() => {
          if (sent) return;
          setOpen(!open);
        }}
      >
        <Face label={label} icon={icon} sent={sent} sentLabel={sentLabel} />
      </Button>
      {box && (
        <div
          data-feedback-surface=""
          className="absolute z-30 overflow-hidden bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_10px_28px_-14px_rgb(0_0_0/0.28),0_1px_2px_rgb(0_0_0/0.05)] dark:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] dark:shadow-[0_0_0_1px_var(--border),0_12px_32px_-14px_rgb(0_0_0/0.7)]"
          style={{ ...anchor, width: grown ? box.w : box.bw, height: grown ? box.h : box.bh, borderRadius: grown ? 12 : 9, transition: sizeMs ? `width 280ms var(--su-ease-inout), height 280ms var(--su-ease-inout), border-radius 280ms var(--su-ease-inout)${grown ? "" : ", opacity 0ms"}` : "none", transitionDelay: sizeMs && !grown ? "120ms" : "0ms" }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute flex items-center justify-center px-3.5 text-[13.5px] font-medium transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none"
            style={{ ...anchor, width: box.bw, height: box.bh, opacity: grown ? 0 : 1, transitionDelay: grown ? "0ms" : "240ms" }}
          >
            <Face label={label} icon={icon} sent={false} sentLabel={sentLabel} />
          </div>
          <form
            ref={form}
            id={`${id}-form`}
            aria-label={heading}
            inert={!grown}
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="absolute flex flex-col gap-2.5 p-3 transition-opacity motion-reduce:transition-none"
            style={{ ...anchor, width: box.w, opacity: grown ? 1 : 0, transitionDuration: grown ? "180ms" : "120ms", transitionDelay: grown ? "120ms" : "0ms" }}
          >
            <div className="flex items-center justify-between gap-2 pl-0.5">
              <span className="text-[13px] font-medium">{heading}</span>
              <Button variant="ghost" size="sm" icon={Close} aria-label="Close" onClick={() => setOpen(false)} />
            </div>
            <Textarea
              ref={note}
              autosize
              minRows={3}
              maxRows={6}
              aria-label={heading}
              placeholder={placeholder}
              value={message}
              readOnly={status === "sending"}
              invalid={status === "failed"}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            {status === "failed" && (
              <p role="alert" className="su-fbm-in -mt-1 px-0.5 text-[12.5px] leading-snug text-red-600 dark:text-red-400">
                {failedText}
              </p>
            )}
            <div className="flex items-center gap-1.5">
              {moods !== false && <MoodRow moods={moods} value={mood} onChange={setMood} />}
              {attachment}
              <Button type="submit" size="sm" className="ml-auto" loading={status === "sending"} disabled={!canSend(message, mood, status) && status !== "sending"}>
                {status === "failed" ? "Retry" : "Send"}
              </Button>
            </div>
          </form>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {STATUS_TEXT[status]}
      </span>
    </div>
  );
}
