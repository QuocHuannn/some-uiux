"use client";
/** @registry name="cooldown-button" type="ui" title="Cooldown Button" description="A button for actions that cost something each time (resend a code, retry a payment, ping a person) that waits longer after each attempt, shows the countdown and the reason in place, and locks with a clear message once the attempts run out. The wait is an absolute deadline kept for the tab's session, so a reload does not reset it and a hidden tab does not drift; the button keeps its width and stays focusable while it waits, and a press during the wait says how long is left." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/cooldown-button/cooldown-button.tsx @51b9077. */

/**
 * CooldownButton: press, the action runs, then the button counts down (30 s, then 60 s, then 120 s by default; the last
 * step repeats) with a draining band behind the label. Until the saved state is read after mount it ignores presses, so a
 * fast click cannot slip past a cooldown that a reload should have kept. A failed action does not count as an attempt.
 *
 * Changes from the source: the kit Button look, spinner and motion; the stored deadline is checked (a value from the future,
 * as after a clock change or edited storage, is capped at the longest step); the draining band is WAAPI and still under
 * reduced motion; a press while waiting or locked shakes once and says why, instead of doing nothing silently; the reason
 * shows only while waiting and the attempts left only near the end; ready and locked are announced once.
 */

import { useCallback, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { buttonClass, type ButtonSize, type ButtonVariant } from "../button";
import { Spinner } from "../spinner";

interface Stored {
  attempts: number;
  until: number;
}

const PREFIX = "su-cooldown:";

/** Reads a stored cooldown. Anything malformed is ignored; a deadline further out than `longest` ms is capped to it. */
export function readCooldown(key: string, now: number, longest: number): Stored | null {
  try {
    const raw = typeof sessionStorage === "undefined" ? null : sessionStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return null;
    const { attempts, until } = v as Record<string, unknown>;
    if (typeof attempts !== "number" || !Number.isSafeInteger(attempts) || attempts < 0 || typeof until !== "number" || !Number.isFinite(until) || until < 0) return null;
    return { attempts, until: Math.min(until, now + longest) };
  } catch {
    return null;
  }
}

function writeCooldown(key: string, state: Stored) {
  try {
    sessionStorage.setItem(PREFIX + key, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the cooldown still holds for this page.
  }
}

/** Forgets a cooldown, for example once the code was verified and the flow starts over. */
export function clearCooldown(key: string) {
  try {
    sessionStorage.removeItem(PREFIX + key);
  } catch {
    // Nothing to clear.
  }
}

/** Seconds to wait after the nth attempt (1-based); the last step repeats. Bad steps count as 0. */
export const cooldownFor = (attempt: number, steps: readonly number[]) => {
  const s = steps[Math.min(Math.max(1, attempt), steps.length) - 1];
  return typeof s === "number" && Number.isFinite(s) && s > 0 ? s : 0;
};

/** 65_000 → "1:05"; 3_725_000 → "1:02:05". Rounds up, so it never shows 0:00 while waiting. */
export function formatWait(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** Every visible and spoken string. `{time}`, `{left}`, `{max}` are filled in. */
export const COOLDOWN_MESSAGES = {
  waiting: "Resend in {time}",
  pending: "Sending…",
  reason: "It was just sent. Give it a moment to arrive.",
  attemptsLeft: "{left} of {max} tries left.",
  pressedWaiting: "You can try again in {time}.",
  ready: "You can try again now.",
  exhausted: "That's the limit for now. If it still hasn't arrived, contact support.",
  failed: "That didn't go through. Try again.",
};
export type CooldownMessages = typeof COOLDOWN_MESSAGES;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));

export interface CooldownButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "children"> {
  /** Stable key for this action ("resend-code:+84…"). The cooldown is kept under it for the tab's session. */
  cooldownKey: string;
  /** The action. A promise shows the pending label; a rejection does not count as an attempt. */
  onAction: () => unknown;
  /** Seconds to wait after each attempt; the last value repeats. Default 30, 60, 120. */
  cooldowns?: readonly number[];
  /** Attempts before the button locks for the session. Default 5. */
  maxAttempts?: number;
  /** Count the page opening as the first attempt (the code was sent on arrival). */
  startCoolingDown?: boolean;
  /** Show "N of M tries left" once this few remain. Default 2. */
  warnAt?: number;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  messages?: Partial<CooldownMessages>;
  /** Class for the wrapper holding the button and its hint. */
  className?: string;
  /** Class for the button itself. */
  buttonClassName?: string;
}

export function CooldownButton({ cooldownKey, onAction, cooldowns = [30, 60, 120], maxAttempts = 5, startCoolingDown = false, warnAt = 2, variant = "secondary", size = "md", children, messages, className, buttonClassName, ...rest }: CooldownButtonProps) {
  const t = { ...COOLDOWN_MESSAGES, ...messages };
  const [state, setState] = useState<Stored | null>(null);
  const [now, setNow] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const band = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // Kept in a ref so an inline `cooldowns={[…]}` array does not re-run the restore effect.
  const steps = useRef(cooldowns);
  useEffect(() => {
    steps.current = cooldowns;
  });
  const hintId = useId();

  const commit = useCallback(
    (attempts: number) => {
      const at = Date.now();
      const next = { attempts, until: at + cooldownFor(attempts, steps.current) * 1000 };
      writeCooldown(cooldownKey, next);
      setState(next);
      setNow(at);
    },
    [cooldownKey],
  );

  // Read the saved state after mount; until then the button ignores presses.
  useEffect(() => {
    const at = Date.now();
    const saved = readCooldown(cooldownKey, at, Math.max(0, ...steps.current.map((s) => cooldownFor(1, [s]))) * 1000);
    if (saved) {
      setState(saved);
      setNow(at);
    } else if (startCoolingDown) commit(1);
    else setState({ attempts: 0, until: 0 });
  }, [cooldownKey, startCoolingDown, commit]);

  const max = Math.max(1, Math.floor(maxAttempts));
  const exhausted = !!state && state.attempts >= max;
  const remaining = state && !exhausted ? Math.max(0, state.until - now) : 0;
  const waiting = remaining > 0;
  const left = Math.max(0, max - (state?.attempts ?? 0));

  // Tick against the stored deadline, so a throttled background tab cannot drift; announce once when it ends.
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (state && at >= state.until) setStatus(t.ready);
    }, 250);
    return () => window.clearInterval(timer);
  }, [waiting, state, t.ready]);

  // The band drains from the time already passed, so a reload resumes it where it was.
  useEffect(() => {
    const el = band.current;
    if (!el || !waiting || !state) return;
    const total = cooldownFor(state.attempts, steps.current) * 1000 || remaining;
    const from = Math.min(1, remaining / total);
    if (prefersReducedMotion()) {
      el.style.transform = `scaleX(${from})`;
      return;
    }
    const anim = el.animate([{ transform: `scaleX(${from})` }, { transform: "scaleX(0)" }], { duration: remaining, easing: "linear", fill: "forwards" });
    return () => anim.cancel();
    // Re-run only when a new wait starts, not on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.until, waiting]);

  const inert = !state || waiting || exhausted || pending;

  const press = async () => {
    if (!state) return;
    if (waiting || exhausted) {
      if (!prefersReducedMotion()) button.current?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-3px)" }, { transform: "translateX(2.5px)" }, { transform: "translateX(-1px)" }, { transform: "translateX(0)" }], { duration: 320, easing: "ease-out" });
      setStatus(exhausted ? t.exhausted : fill(t.pressedWaiting, { time: formatWait(remaining) }));
      return;
    }
    if (pending) return;
    setError("");
    setStatus("");
    setPending(true);
    try {
      await onAction();
      commit(state.attempts + 1);
      if (state.attempts + 1 >= max) setStatus(t.exhausted);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t.failed);
    } finally {
      setPending(false);
    }
  };

  const shown = pending ? "pending" : waiting ? "waiting" : "idle";
  const waitLabel = fill(t.waiting, { time: formatWait(waiting ? remaining : cooldownFor(Math.min(max, (state?.attempts ?? 0) + 1), cooldowns) * 1000) });

  return (
    <div data-slot="cooldown-button" data-state={exhausted ? "exhausted" : shown} className={cn("inline-grid max-w-full justify-items-start gap-1.5", className)}>
      <button
        ref={button}
        type="button"
        aria-disabled={inert || undefined}
        aria-busy={pending || undefined}
        aria-describedby={hintId}
        onClick={() => void press()}
        className={cn(buttonClass(variant, size), "relative overflow-hidden tabular-nums", inert && !pending && "cursor-not-allowed opacity-60", pending && "cursor-progress", buttonClassName)}
        {...rest}
      >
        {waiting && <span ref={band} aria-hidden="true" className="pointer-events-none absolute inset-0 origin-left bg-[color-mix(in_srgb,currentColor_9%,transparent)]" />}
        {/* All labels share one cell, so the width never changes as it counts. */}
        <span className="relative grid">
          {(["idle", "waiting", "pending"] as const).map((k) => (
            <span key={k} aria-hidden={shown !== k || undefined} className={cn("col-start-1 row-start-1 inline-flex items-center justify-center gap-[inherit]", shown !== k && "invisible")}>
              {k === "idle" && children}
              {k === "waiting" && waitLabel}
              {k === "pending" && (
                <>
                  <Spinner className="size-[1.1em]" label="" />
                  {t.pending}
                </>
              )}
            </span>
          ))}
        </span>
      </button>
      <div id={hintId} className="grid gap-1 text-[12.5px] leading-snug empty:hidden">
        {exhausted ? (
          <p className="text-red-700 dark:text-red-300">{t.exhausted}</p>
        ) : waiting ? (
          <p className="text-muted-foreground">
            {t.reason}
            {left <= warnAt && <span className="text-amber-800 dark:text-amber-200"> {fill(t.attemptsLeft, { left, max })}</span>}
          </p>
        ) : state && state.attempts > 0 && left <= warnAt ? (
          <p className="text-amber-800 dark:text-amber-200">{fill(t.attemptsLeft, { left, max })}</p>
        ) : null}
        {error && (
          <p role="alert" className="text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </div>
      <span role="status" className="sr-only">
        {status}
      </span>
    </div>
  );
}
