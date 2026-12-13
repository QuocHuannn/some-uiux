"use client";
/** @registry name="security-checkpoint" type="ui" title="Security Checkpoint" description="A guard card for a security or guardrails feature: traffic streams in from the left, allowed requests pass behind the card and carry on, blocked ones stop at its edge on a marked dot. Theme-aware, pauses offscreen, still under reduced motion." */

// Adapted from nolly-studio/cult-ui (MIT, © 2023 Jordan-Gilliam) apps/www/registry/default/ui/security-checkpoint.tsx @d71b142.

import { useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION_GATE, useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

/** One lane of traffic: "allow" passes behind the card, "block" stops at its edge. */
export type CheckpointLane = "allow" | "block";

export interface SecurityCheckpointProps {
  /** Bold first words of the card's header. Default "Guardrails". */
  title?: string;
  /** The rest of the header. Default "Security checkpoint". */
  subtitle?: string;
  /** The card's message. */
  message?: ReactNode;
  /** A mark before the header. Default a shield. */
  icon?: ReactNode;
  /** The lanes, top to bottom (2 to 8). Default six, alternating allow and block. */
  lanes?: CheckpointLane[];
  /** Colour of allowed traffic: a theme token ("primary", "ring", "chart-1"…), a CSS variable or any CSS colour. Default the accent. Blocked traffic is always the destructive colour. */
  color?: string;
  /** Playback speed. 1 = a request crosses in about 3 seconds. */
  speed?: number;
  paused?: boolean;
  /** Accessible description. Default describes the card and the traffic. */
  label?: string;
  className?: string;
}

export const DEFAULT_LANES: CheckpointLane[] = ["allow", "block", "allow", "block", "allow", "block"];

const TOKENS = new Set(["foreground", "primary", "ring", "muted-foreground", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]);
const colorOf = (c: string | undefined) => {
  if (!c) return "var(--su-cp-accent)";
  const v = c.trim();
  return v.startsWith("--") ? `var(${v})` : TOKENS.has(v) ? `var(--${v})` : v;
};

function Shield() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 1.75 13.25 3.6v4.1c0 3.1-2.2 5.5-5.25 6.55C4.95 13.2 2.75 10.8 2.75 7.7V3.6Z" />
      <path d="m5.7 8 1.6 1.6L10.4 6.4" />
    </svg>
  );
}

/** A small deterministic 0–1 hash, so lane timings are the same on the server and the client. */
function hash01(n: number, seed: number): number {
  let x = (Math.imul(n + 1, 374761393) + Math.imul(seed, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return ((x >>> 0) % 10000) / 10000;
}

/** Seconds for lane `i` to carry one request across, and its start offset, steady for a lane and varied between lanes. */
export function laneTiming(i: number, speed = 1): { duration: number; delay: number } {
  const s = Math.min(4, Math.max(0.25, speed || 1));
  const duration = (2.6 + hash01(i, 7) * 1.4) / s;
  return { duration: +duration.toFixed(2), delay: +(0.9 + hash01(i, 3) * duration).toFixed(2) };
}

/**
 * A checkpoint for a security or guardrails feature card. Lanes of traffic run in from the left: allowed requests
 * pass behind the card and carry on to the right, blocked ones stop at its left edge on a marked dot. The card names
 * the guard and what it checks. Decorative: one image to assistive tech, with a label that says what it shows.
 * CSS motion (transforms and opacity) that pauses offscreen and in hidden tabs; reduced motion shows the still scene.
 */
export function SecurityCheckpoint({
  title = "Guardrails",
  subtitle = "Security checkpoint",
  message = "Every request is screened for prompt injection, leaked keys and abuse before it reaches a model.",
  icon,
  lanes = DEFAULT_LANES,
  color,
  speed = 1,
  paused,
  label,
  className,
}: SecurityCheckpointProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root, paused);
  const rows = lanes.slice(0, 8);
  const blocked = rows.filter((l) => l === "block").length;
  const text = typeof message === "string" ? ` ${message}` : "";
  const described = label ?? `${title} ${subtitle}.${text} ${rows.length - blocked} lanes of requests pass through; ${blocked} are stopped at the checkpoint.`;

  return (
    <div
      ref={root}
      data-su-ill="security-checkpoint"
      data-live={live}
      role="img"
      aria-label={described}
      className={cn("relative isolate grid min-h-[200px] w-full place-items-center overflow-hidden select-none", className)}
      style={{ ["--su-cp-color" as string]: colorOf(color) } as CSSProperties}
    >
      <style href="su-ill-security-checkpoint" precedence="default">
        {MOTION_GATE}
      </style>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-center gap-[18px]">
        {rows.map((lane, i) => {
          const { duration, delay } = laneTiming(i, speed);
          // An allowed request crosses the whole width, a blocked one only up to the card: slow the long trip so both read at one pace.
          const timing = { animationDuration: `${lane === "allow" ? +(duration * 1.7).toFixed(2) : duration}s`, animationDelay: `${delay}s` };
          return (
            <div key={i} data-cp-lane={lane} className="relative h-0.5" style={{ ["--su-cp-i" as string]: i } as CSSProperties}>
              <div data-cp-track className="absolute inset-y-0 left-0 overflow-hidden rounded-full">
                <div data-cp-line className="absolute inset-0 rounded-full" />
                <div data-cp-packet className="absolute inset-0" style={timing} />
              </div>
              {lane === "block" && (
                <span data-cp-stop className="absolute top-1/2 size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-destructive">
                  <span data-cp-hit className="absolute inset-0 rounded-full bg-destructive" style={timing} />
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div
        data-cp-card
        aria-hidden="true"
        className="relative flex w-(--su-cp-card) flex-col gap-3 rounded-[14px] border border-border bg-card px-5 py-4 shadow-[0_1px_3px_rgb(0_0_0/0.05),0_6px_16px_rgb(0_0_0/0.05)] dark:shadow-[0_1px_3px_rgb(0_0_0/0.3),0_6px_16px_rgb(0_0_0/0.4)]"
      >
        <div className="flex items-center gap-2">
          <span className="grid size-5 shrink-0 place-items-center text-(--su-cp-color) [&_svg]:size-4">{icon ?? <Shield />}</span>
          <span className="min-w-0 flex-1 text-[14px] leading-5 tracking-[-0.01em] text-foreground">
            <strong className="font-semibold">{title}</strong> <span className="text-muted-foreground">{subtitle}</span>
          </span>
          <span className="flex shrink-0 items-center gap-[3px]">
            {[0, 1, 2].map((d) => (
              <span key={d} data-cp-dot className="size-[5px] rounded-full bg-foreground" style={{ animationDelay: `${d * 0.18}s`, opacity: 1 - d * 0.3 }} />
            ))}
          </span>
        </div>
        <div className="border-l border-border pl-3.5 text-[13px] leading-[19px] tracking-[-0.005em] text-muted-foreground">{message}</div>
      </div>
    </div>
  );
}

export default SecurityCheckpoint;
