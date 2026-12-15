"use client";
/** @registry name="confirm-morph" type="ui" title="Confirm Morph" description="A destructive button that asks in place: pressing it morphs the same control into a one-line question with Cancel and Confirm, then a spinner, then the result with Undo (or the error with Retry). Optional countdown grace period. Focus moves with each step; Escape, an outside press or the timeout put it back." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/confirm-morph/confirm-morph.tsx via https://uiarc.dev/r/confirm-morph.json (fetched 2026-12-15).

/**
 * ConfirmMorph: one control for an action that needs a yes, where a dialog would be heavy (delete a project, revoke
 * a key, discard a draft). Its faces: rest (the button) → confirming (the question, Cancel, Confirm) → optionally
 * counting (a draining ring and seconds that Cancel can still stop) → pending (spinner) → done (check, Undo) or error
 * (alert, Retry). The surface springs its width to each face (SPRING.glide) while the faces crossfade at their own
 * width, so text never squeezes and nothing beside the control jumps; a face wider than the room truncates its question.
 * Focus follows the morph when it was inside: Confirm while asking, the control while working, Undo or Retry on a result,
 * the button again at rest; a timeout never steals focus. A press within 280ms of opening is ignored, so a double click
 * cannot confirm. The question and results time out (paused while the pointer rests on it or the tab is hidden).
 * Every step is announced in a polite live region. Reduced motion: faces swap and the width changes at once.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION, MotionStyle, SPRING, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { Spinner } from "../spinner";

export type ConfirmMorphState = "idle" | "confirming" | "pending" | "done" | "error";
export type ConfirmMorphMode = "press" | "countdown";

export interface ConfirmMorphProps {
  /** The resting label, e.g. "Delete project". */
  label: ReactNode;
  /** An icon before the resting label. */
  icon?: ReactNode;
  /** The question, e.g. "Delete 3 files?". Default: the label and a question mark. */
  prompt?: ReactNode;
  /** Default "Delete". */
  confirmLabel?: string;
  /** Default "Cancel". */
  cancelLabel?: string;
  /** Beside the spinner while onConfirm runs. Default "Deleting". */
  pendingLabel?: string;
  /** Default "Deleted". */
  doneLabel?: string;
  /** Default "Couldn’t delete". */
  errorLabel?: string;
  /** Default "Retry". */
  retryLabel?: string;
  /** Default "Undo". */
  undoLabel?: string;
  /** Beside the spinner while onUndo runs. Default "Restoring". */
  undoingLabel?: string;
  /** "danger" colours Confirm red (it destroys something); "neutral" uses the accent (important but reversible). Default "danger". */
  tone?: "danger" | "neutral";
  /** "press" runs on Confirm; "countdown" counts `countdown` seconds after Confirm that Cancel or Escape can still stop. Default "press". */
  confirmMode?: ConfirmMorphMode;
  /** Seconds of the countdown. Default 3. */
  countdown?: number;
  /** Text before the seconds. Default: the pending label and "in". */
  countdownLabel?: string;
  /** Runs on confirm. A promise shows the spinner; a rejection shows the error with Retry. */
  onConfirm?: () => void | Promise<unknown>;
  /** Offering it adds Undo to the result. A promise shows the spinner while it runs; a rejection shows the error with Retry. */
  onUndo?: () => void | Promise<unknown>;
  onCancel?: () => void;
  /** Controlled state, with onStateChange. */
  state?: ConfirmMorphState;
  defaultState?: ConfirmMorphState;
  onStateChange?: (state: ConfirmMorphState) => void;
  /** ms before an unanswered question goes back to rest; 0 never. Default 6000. */
  confirmTimeout?: number;
  /** ms a result stays; 0 keeps it. Default 5000. */
  resultTimeout?: number;
  /** A press outside cancels an open question. Default true. */
  cancelOnOutsidePress?: boolean;
  /** 28px or 32px high (36 / 40 on touch screens). Default "md". */
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

type FaceKey = ConfirmMorphState | "counting";

/** A press this soon after the question appears is the tail of the press that opened it (a double click), not an answer. */
const ARM_MS = 280;

const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none">
    <circle cx="8" cy="8" r="7" className="su-m-ring origin-center fill-emerald-600 [transform-box:fill-box] dark:fill-emerald-500" />
    <path className="su-m-stroke stroke-white dark:stroke-emerald-950" pathLength={1} d="M5 8.3 7 10.2l4-4.3" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Alert = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-4 flex-none text-red-600 dark:text-red-400">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 5v3.5M8 10.9v.1" />
  </svg>
);

/** A timer that can be held (pointer resting on the control, hidden tab) and picks up where it stopped. */
function usePausableTimer(ms: number, key: unknown, onDone: () => void, held: boolean) {
  const done = useRef(onDone);
  useLayoutEffect(() => {
    done.current = onDone;
  });
  const left = useRef(ms);
  useEffect(() => {
    left.current = ms;
  }, [ms, key]);
  useEffect(() => {
    if (!ms || held) return;
    const start = performance.now();
    const t = window.setTimeout(() => done.current(), left.current);
    return () => {
      window.clearTimeout(t);
      left.current = Math.max(0, left.current - (performance.now() - start));
    };
  }, [ms, key, held]);
}

export function ConfirmMorph({
  label,
  icon,
  prompt,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  pendingLabel = "Deleting",
  doneLabel = "Deleted",
  errorLabel = "Couldn’t delete",
  retryLabel = "Retry",
  undoLabel = "Undo",
  undoingLabel = "Restoring",
  tone = "danger",
  confirmMode = "press",
  countdown = 3,
  countdownLabel,
  onConfirm,
  onUndo,
  onCancel,
  state: stateProp,
  defaultState = "idle",
  onStateChange,
  confirmTimeout = 6000,
  resultTimeout = 5000,
  cancelOnOutsidePress = true,
  size = "md",
  disabled = false,
  className,
}: ConfirmMorphProps) {
  const uid = useId();
  const promptId = `${uid}-prompt`;
  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const faceEl = useRef<HTMLDivElement>(null);

  const [own, setOwn] = useState<ConfirmMorphState>(defaultState);
  const state = stateProp ?? own;
  const [working, setWorking] = useState<"confirm" | "undo">("confirm");
  const [counting, setCounting] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const faceKey: FaceKey = state === "confirming" && counting ? "counting" : state;

  const live = useRef({ state, onStateChange, controlled: stateProp !== undefined });
  useLayoutEffect(() => {
    live.current = { state, onStateChange, controlled: stateProp !== undefined };
  });
  const moveFocus = useRef(false);
  const run = useRef(0);
  const askedAt = useRef(0);

  /** Focus follows the control between faces only when it was inside (or lost to the body by a removed button). */
  const keepFocus = useCallback(() => {
    const el = root.current;
    moveFocus.current = !!el && (el.contains(document.activeElement) || document.activeElement === document.body);
  }, []);

  const go = useCallback(
    (next: ConfirmMorphState) => {
      if (next !== "confirming") setCounting(false);
      if (next === live.current.state) return;
      keepFocus();
      if (next === "confirming") askedAt.current = performance.now();
      if (!live.current.controlled) setOwn(next);
      live.current.state = next;
      live.current.onStateChange?.(next);
    },
    [keepFocus],
  );

  // A controlled parent can move the state; the countdown never survives that.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state !== "confirming") setCounting(false);
  }

  const toIdle = useCallback(() => {
    run.current++;
    go("idle");
  }, [go]);

  const perform = useCallback(
    async (kind: "confirm" | "undo") => {
      const handler = kind === "confirm" ? onConfirm : onUndo;
      const token = ++run.current;
      setWorking(kind);
      setCounting(false);
      let result: void | Promise<unknown> | undefined;
      try {
        result = handler?.();
      } catch {
        go("error");
        setAnnouncement(errorLabel);
        return;
      }
      if (result && typeof result.then === "function") {
        keepFocus();
        go("pending");
        setAnnouncement(kind === "confirm" ? pendingLabel : undoingLabel);
        try {
          await result;
        } catch {
          if (token !== run.current) return;
          go("error");
          setAnnouncement(errorLabel);
          return;
        }
        if (token !== run.current) return;
      }
      if (kind === "undo") {
        go("idle");
        setAnnouncement("Undone");
        return;
      }
      go("done");
      setAnnouncement(onUndo ? `${doneLabel}. ${undoLabel} is available.` : doneLabel);
    },
    [doneLabel, errorLabel, go, keepFocus, onConfirm, onUndo, pendingLabel, undoLabel, undoingLabel],
  );

  const cancel = useCallback(() => {
    onCancel?.();
    toIdle();
    setAnnouncement("Cancelled");
  }, [onCancel, toIdle]);

  /* Timeouts: the question and the result go back to rest, held while the pointer rests on the control or the tab is hidden. */
  const [hover, setHover] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  const timeout = faceKey === "confirming" ? confirmTimeout : faceKey === "done" || faceKey === "error" ? resultTimeout : 0;
  usePausableTimer(timeout, faceKey, () => (live.current.state === "confirming" ? cancel() : toIdle()), hover || hidden);

  /* Countdown: seconds tick down from the answer, then the action runs; Cancel or Escape stops it. */
  const [seconds, setSeconds] = useState(countdown);
  const performRef = useRef(perform);
  useLayoutEffect(() => {
    performRef.current = perform;
  });
  useEffect(() => {
    if (!counting) return;
    const start = performance.now();
    const tick = window.setInterval(() => setSeconds(Math.max(1, countdown - Math.floor((performance.now() - start) / 1000))), 200);
    const end = window.setTimeout(() => void performRef.current("confirm"), countdown * 1000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(end);
    };
  }, [counting, countdown]);

  /** Cancel in the question: the same guard, so a double click on the button does not close what it opened. */
  const cancelPress = () => {
    if (performance.now() - askedAt.current >= ARM_MS) cancel();
  };

  const answer = () => {
    if (performance.now() - askedAt.current < ARM_MS) return;
    if (confirmMode === "countdown") {
      keepFocus();
      setSeconds(countdown);
      setCounting(true);
      setAnnouncement(`${countdownLabel ?? `${pendingLabel} in`} ${countdown} seconds`);
      return;
    }
    void perform("confirm");
  };

  // An outside press answers the question with no.
  useEffect(() => {
    if (state !== "confirming" || !cancelOnOutsidePress) return;
    const down = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) cancel();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [cancel, cancelOnOutsidePress, state]);

  /* The shape: the surface springs its width to the current face; at rest it is auto. */
  const spring = useRef<SpringHandle | null>(null);
  const restWidth = useRef(0);
  const [leaving, setLeaving] = useState<{ key: FaceKey; width: number; n: number } | null>(null);
  const shown = useRef(faceKey);
  useLayoutEffect(() => {
    const s = surface.current;
    const f = faceEl.current;
    if (!s || !f) return;
    spring.current ??= createSpring(0, {
      config: SPRING.glide,
      onUpdate: (v) => {
        s.style.width = `${Math.max(0, v)}px`;
      },
      onRest: () => {
        s.style.width = "";
        if (faceEl.current) faceEl.current.style.width = "";
        restWidth.current = s.offsetWidth;
      },
    });
    if (shown.current === faceKey) {
      restWidth.current = s.offsetWidth;
      return;
    }
    const prev = shown.current;
    shown.current = faceKey;
    const sp = spring.current;
    const from = sp.running ? sp.value : restWidth.current;
    // The face's width with the surface free: its natural width, or the room there is.
    s.style.width = "";
    f.style.width = "";
    const to = f.offsetWidth;
    const reduced = prefersReducedMotion();
    setLeaving(reduced ? null : { key: prev, width: from, n: performance.now() });
    if (reduced || !from || Math.abs(from - to) < 0.5) {
      sp.jump(to);
      s.style.width = "";
      restWidth.current = s.offsetWidth;
      return;
    }
    // Hold the face at its width while the surface reveals it, so text never reflows mid-spring.
    f.style.width = `${to}px`;
    sp.jump(from);
    sp.set(to);
  }, [faceKey]);
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => setLeaving(null), MOTION.fast);
    return () => window.clearTimeout(t);
  }, [leaving]);
  useEffect(() => () => spring.current?.stop(), []);

  // Focus moves with the morph: Confirm while asking, the control while counting or working, Undo or Retry on a result.
  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const target = faceEl.current?.querySelector<HTMLElement>("[data-autofocus]:not(:disabled)");
    (target ?? root.current)?.focus({ preventScroll: true });
  }, [faceKey]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      if (state === "confirming") {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      } else if (state === "done" || state === "error") {
        e.preventDefault();
        e.stopPropagation();
        toIdle();
      }
      return;
    }
    // Enter answers yes from anywhere in the question except its own buttons (Cancel keeps meaning Cancel).
    if (e.key === "Enter" && state === "confirming" && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      if (counting) void perform("confirm");
      else answer();
    }
  };

  const md = size === "md";
  const inner = cn(
    "inline-flex flex-none cursor-pointer items-center justify-center rounded-[6px] px-2.5 font-medium whitespace-nowrap touch-manipulation select-none",
    "transition-[background-color,color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.96] motion-reduce:transition-none motion-reduce:active:scale-100",
    "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    md ? "h-6 pointer-coarse:h-8" : "h-5 pointer-coarse:h-7",
  );
  const secondary = cn(inner, "text-muted-foreground hover:bg-[color-mix(in_srgb,var(--muted)_80%,transparent)] hover:text-foreground");
  const confirmCls = cn(
    inner,
    tone === "danger"
      ? "bg-red-500/[0.1] text-red-700 hover:bg-red-500/[0.16] dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/22"
      : "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] hover:bg-[color:var(--su-accent,var(--primary))]/90",
  );
  const status = "inline-flex min-w-0 items-center gap-2 px-2.5 font-medium tabular-nums";
  const shownPrompt = prompt ?? <>{label}?</>;

  const renderFace = (key: FaceKey, current: boolean): ReactNode => {
    const auto = current ? { "data-autofocus": "" } : {};
    switch (key) {
      case "confirming":
        return (
          <>
            <span id={current ? promptId : undefined} className="max-w-64 min-w-0 truncate ps-2 pe-1.5 font-medium">
              {shownPrompt}
            </span>
            <button type="button" className={secondary} onClick={cancelPress}>
              {cancelLabel}
            </button>
            <button type="button" className={confirmCls} onClick={answer} onKeyDown={(e) => e.repeat && e.preventDefault()} {...auto}>
              {confirmLabel}
            </button>
          </>
        );
      case "counting":
        return (
          <>
            <span className={cn(status, "text-muted-foreground")}>
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4 flex-none -rotate-90">
                <circle cx="8" cy="8" r="6.25" strokeWidth="1.75" className="stroke-border" />
                <circle
                  cx="8"
                  cy="8"
                  r="6.25"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  className={cn("animate-[su-confirm-morph-drain_var(--su-cm-secs)_linear_both] motion-reduce:animate-none", tone === "danger" ? "stroke-red-600 dark:stroke-red-400" : "stroke-[color:var(--su-accent,var(--primary))]")}
                  style={{ "--su-cm-secs": `${countdown}s` } as CSSProperties}
                />
              </svg>
              <span className="truncate">
                {countdownLabel ?? `${pendingLabel} in`}{" "}
                <span key={seconds} className="su-m-text text-foreground">
                  {seconds}
                </span>
              </span>
            </span>
            <button type="button" className={secondary} onClick={cancel} {...auto}>
              {cancelLabel}
            </button>
          </>
        );
      case "pending":
        return (
          <span className={cn(status, "pr-3.5 text-muted-foreground")}>
            <Spinner className="size-4" label="" />
            <span className="truncate">{working === "undo" ? undoingLabel : pendingLabel}</span>
          </span>
        );
      case "done":
        return (
          <>
            <span data-su-m={current ? "draw" : undefined} className={cn(status, !onUndo && "pr-3.5")}>
              <Check />
              <span className="truncate">{doneLabel}</span>
            </span>
            {onUndo && (
              <button type="button" className={cn(secondary, "text-foreground")} onClick={() => void perform("undo")} {...auto}>
                {undoLabel}
              </button>
            )}
          </>
        );
      case "error":
        return (
          <>
            <span data-su-m={current ? "shake" : undefined} className={status}>
              <Alert />
              <span className="truncate">{errorLabel}</span>
            </span>
            <button type="button" className={cn(secondary, "text-foreground")} onClick={() => void perform(working)} {...auto}>
              {retryLabel}
            </button>
          </>
        );
      default:
        return (
          <button
            type="button"
            data-trigger=""
            disabled={disabled}
            onClick={() => {
              setAnnouncement(typeof shownPrompt === "string" ? shownPrompt : `${typeof label === "string" ? label : "Confirm"}?`);
              go("confirming");
            }}
            className={cn(
              "inline-flex h-full min-w-0 cursor-pointer items-center gap-2 font-medium whitespace-nowrap outline-none touch-manipulation select-none disabled:cursor-not-allowed",
              md ? "px-3.5" : "px-3",
              "[&_svg]:size-4 [&_svg]:flex-none",
            )}
            {...auto}
          >
            {icon && (
              <span aria-hidden="true" className="contents text-muted-foreground">
                {icon}
              </span>
            )}
            <span className="truncate">{label}</span>
          </button>
        );
    }
  };

  const faceCls = (key: FaceKey) => cn("flex h-full min-w-0 items-center gap-0.5 whitespace-nowrap", key !== "idle" && "px-1");

  return (
    <div
      ref={root}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      aria-busy={state === "pending" || undefined}
      data-state={state}
      data-face={faceKey}
      className={cn("group/cm relative inline-flex max-w-full min-w-0 rounded-[9px] align-middle outline-none", className)}
    >
      <MotionStyle />
      <div
        ref={surface}
        className={cn(
          "relative flex max-w-full min-w-0 overflow-clip bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] dark:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))]",
          md ? "h-8 rounded-[9px] text-[13.5px] pointer-coarse:h-10" : "h-7 rounded-[8px] text-[12.5px] pointer-coarse:h-9",
          "transition-[background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          "has-[[data-trigger]:active:not(:disabled)]:scale-[.97] motion-reduce:has-[[data-trigger]:active]:scale-100",
          "has-[[data-trigger]:hover:not(:disabled)]:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] dark:has-[[data-trigger]:hover:not(:disabled)]:bg-muted",
          "has-[[data-trigger]:disabled]:opacity-50",
          // The ring is the surface's own outline, so the clip never cuts it: around the button at rest, around the control while it works.
          "has-[[data-trigger]:focus-visible]:outline-solid has-[[data-trigger]:focus-visible]:outline-2 has-[[data-trigger]:focus-visible]:outline-offset-2 has-[[data-trigger]:focus-visible]:outline-ring",
          "group-focus-visible/cm:outline-solid group-focus-visible/cm:outline-2 group-focus-visible/cm:outline-offset-2 group-focus-visible/cm:outline-ring",
        )}
      >
        <div
          key={faceKey}
          ref={faceEl}
          role={faceKey === "confirming" ? "group" : undefined}
          aria-labelledby={faceKey === "confirming" ? promptId : undefined}
          className={cn(faceCls(faceKey), leaving && "animate-[su-confirm-morph-in_var(--su-dur)_var(--su-ease-out)_30ms_backwards] motion-reduce:animate-none")}
        >
          {renderFace(faceKey, true)}
        </div>
        {leaving && leaving.key !== faceKey && (
          <div
            key={`leave-${leaving.n}`}
            inert
            aria-hidden="true"
            style={{ width: leaving.width || undefined }}
            className={cn(faceCls(leaving.key), "pointer-events-none absolute inset-y-0 start-0 animate-[su-confirm-morph-out_var(--su-dur-fast)_var(--su-ease-out)_both]")}
          >
            {renderFace(leaving.key, false)}
          </div>
        )}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}

export default ConfirmMorph;
