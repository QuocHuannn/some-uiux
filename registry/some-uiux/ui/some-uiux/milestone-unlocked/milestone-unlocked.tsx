"use client";
/** @registry name="milestone-unlocked" type="ui" title="Milestone Unlocked" description="A celebration for a milestone someone just earned, that never gets in their way: a dialog where the medal pops in over a burst of rays and a short confetti shower inside the card, the name, what it marks, when it was earned and what comes next. One press, Escape or a click outside closes it and focus goes back; reduced motion shows it still. With MilestoneMedal for earned and locked badges with progress." */
/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/milestone-unlocked.tsx and milestone-badge.tsx @bf4d489. */

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Dialog } from "../dialog";
import { Confetti, type ConfettiHandle } from "../confetti/confetti";

export type MedalTier = "bronze" | "silver" | "gold" | "accent";

/* The tier colours, light to dark, as Tailwind theme variables with their values spelled out: an app that installs only
   this item may not emit those variables. */
const TIER: Record<MedalTier, [string, string, string]> = {
  bronze: ["var(--color-orange-300, oklch(83.7% 0.128 66.29))", "var(--color-orange-600, oklch(64.6% 0.222 41.116))", "var(--color-orange-900, oklch(40.8% 0.123 38.172))"],
  silver: ["var(--color-slate-100, oklch(96.8% 0.007 247.896))", "var(--color-slate-400, oklch(70.4% 0.04 256.788))", "var(--color-slate-700, oklch(37.2% 0.044 257.287))"],
  gold: ["var(--color-amber-200, oklch(92.4% 0.12 95.746))", "var(--color-amber-500, oklch(76.9% 0.188 70.08))", "var(--color-amber-800, oklch(47.3% 0.137 46.201))"],
  accent: ["color-mix(in oklab, var(--su-accent, var(--primary)) 45%, white)", "var(--su-accent, var(--primary))", "color-mix(in oklab, var(--su-accent, var(--primary)) 70%, black)"],
};

/* A hexagon with softened corners, in a 100 × 100 box. */
const HEX = "M43 6.6a14 14 0 0 1 14 0l27.9 16.1a14 14 0 0 1 7 12.1v30.4a14 14 0 0 1-7 12.1L57 93.4a14 14 0 0 1-14 0L15.1 77.3a14 14 0 0 1-7-12.1V34.8a14 14 0 0 1 7-12.1Z";

export interface MilestoneMedalProps {
  /** The glyph in the middle (an SVG using currentColor). */
  icon: ReactNode;
  tier?: MedalTier;
  /** Not earned yet: grey, with `progress` as a ring around it. */
  locked?: boolean;
  /** How far along a locked milestone is, 0 to 1. */
  progress?: number;
  /** Width in px. Default 64. */
  size?: number;
  /** The accessible name. Without it the medal is decorative. */
  label?: string;
  className?: string;
}

/** A hexagonal medal in bronze, silver, gold or your accent; locked medals are grey and can show how far along they are. */
export function MilestoneMedal({ icon, tier = "gold", locked = false, progress, size = 64, label, className }: MilestoneMedalProps) {
  const id = useId().replace(/:/g, "");
  const [light, mid, dark] = TIER[tier];
  const ring = locked && progress !== undefined ? Math.min(1, Math.max(0, progress)) : null;
  const name = label ? (locked ? `${label}, locked${ring !== null ? `, ${Math.round(ring * 100)} percent there` : ""}` : label) : undefined;
  return (
    <span role={name ? "img" : undefined} aria-label={name} aria-hidden={name ? undefined : true} className={cn("relative inline-grid flex-none place-items-center", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: light }} />
            <stop offset="0.55" style={{ stopColor: mid }} />
            <stop offset="1" style={{ stopColor: dark }} />
          </linearGradient>
          <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: mid }} />
            <stop offset="1" style={{ stopColor: dark }} />
          </linearGradient>
        </defs>
        {ring !== null && (
          <>
            <circle cx="50" cy="50" r="49" fill="none" stroke="currentColor" strokeWidth="3" className="text-border" />
            <circle cx="50" cy="50" r="49" fill="none" stroke="var(--su-accent, var(--primary))" strokeWidth="3" strokeLinecap="round" pathLength={100} strokeDasharray={`${ring * 100} 100`} transform="rotate(-90 50 50)" />
          </>
        )}
        <g transform={ring !== null ? "translate(50 50) scale(0.8) translate(-50 -50)" : undefined}>
          {locked ? (
            <>
              <path d={HEX} className="fill-muted stroke-border" strokeWidth="2" />
              <path d={HEX} transform="translate(50 50) scale(0.8) translate(-50 -50)" className="fill-background/60 dark:fill-background/30" />
            </>
          ) : (
            <>
              <path d={HEX} fill={`url(#${id}-rim)`} />
              <path d={HEX} transform="translate(50 50) scale(0.8) translate(-50 -50)" fill={`url(#${id}-face)`} />
              {/* A soft highlight across the top of the face. */}
              <path d="M30 26c11-7 29-7 40 0" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </g>
      </svg>
      <span className={cn("relative grid place-items-center [&>svg]:size-full", locked ? "text-muted-foreground" : tier === "accent" ? "text-[color:var(--su-accent-foreground,var(--primary-foreground))]" : "text-white drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]")} style={{ width: size * (ring !== null ? 0.3 : 0.36), height: size * (ring !== null ? 0.3 : 0.36) }}>
        {icon}
      </span>
    </span>
  );
}

export interface Milestone {
  name: string;
  /** What it marks: "Seven days of practice in a row." */
  description?: ReactNode;
  icon: ReactNode;
  tier?: MedalTier;
  /** When it was earned, "YYYY-MM-DD" or an ISO time. Shown as "Earned Dec 20, 2026". */
  earnedAt?: string;
}

export interface MilestoneUnlockedProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  milestone: Milestone;
  /** A line about what comes next: "Next: 30 days". */
  next?: ReactNode;
  /** The closing button's label. Default "Nice". */
  closeLabel?: string;
  /** A second action, such as sharing. It does not close the dialog unless you do. */
  action?: { label: string; onClick: () => void; icon?: ReactNode };
  /** A short confetti shower inside the card. Skipped with reduced motion. Default true. */
  confetti?: boolean;
  /** Small line above the name. Default "New milestone". */
  eyebrow?: string;
}

const earned = (at: string) => {
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(at) ? `${at}T12:00:00Z` : at);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: /^\d{4}-\d{2}-\d{2}$/.test(at) ? "UTC" : undefined });
};

/**
 * The celebration lives in the kit's modal Dialog: focus moves to the closing button, Escape and the backdrop close it,
 * and focus returns to whatever opened it. It only opens when you open it; it never chains a second dialog.
 */
export function MilestoneUnlocked({ open, onOpenChange, milestone, next, closeLabel = "Nice", action, confetti = true, eyebrow = "New milestone" }: MilestoneUnlockedProps) {
  const stage = useRef<HTMLDivElement>(null);
  const medal = useRef<HTMLDivElement>(null);
  const rays = useRef<HTMLDivElement>(null);
  const burst = useRef<ConfettiHandle>(null);
  const date = milestone.earnedAt ? earned(milestone.earnedAt) : null;

  useEffect(() => {
    if (!open) return;
    const box = burst.current;
    const anims: Animation[] = [];
    let t: ReturnType<typeof setTimeout> | undefined;
    // After the dialog has laid out, so the medal and the canvas have their size.
    const raf = requestAnimationFrame(() => {
      if (prefersReducedMotion()) return;
      const m = medal.current;
      const r = rays.current;
      if (m?.animate) anims.push(m.animate([{ transform: "scale(0.55) rotate(-8deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: MOTION.pop, easing: EASE.pop, delay: 80, fill: "backwards" }));
      if (r?.animate) anims.push(r.animate([{ transform: "scale(0.6) rotate(-20deg)", opacity: 0 }, { transform: "scale(1) rotate(0deg)", opacity: 1 }], { duration: MOTION.celebrate, easing: EASE.out, delay: 120, fill: "backwards" }));
      if (confetti) t = setTimeout(() => void box?.fire(), 220);
    });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      anims.forEach((a) => a.cancel());
      box?.reset();
    };
  }, [open, confetti]);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={milestone.name}
      description={eyebrow}
      footer={
        <>
          {action && (
            <Button variant="secondary" icon={action.icon} onClick={action.onClick}>
              {action.label}
            </Button>
          )}
          <Button data-autofocus onClick={() => onOpenChange(false)}>
            {closeLabel}
          </Button>
        </>
      }
    >
      <div ref={stage} className="relative isolate -mx-5 -mt-2 grid place-items-center overflow-hidden px-5 pb-2 pt-6">
        {confetti && <Confetti ref={burst} options={{ count: 70, spread: 75, velocity: 15, gravity: 0.55, decay: 0.92, ticks: 150, origin: { x: 0.5, y: 0.45 }, scalar: 0.9 }} className="pointer-events-none absolute inset-0 -z-10 size-full" />}
        <div ref={rays} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-6 -z-20 size-40 -translate-x-1/2 -translate-y-4">
          <svg viewBox="0 0 160 160" className="size-full">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d="M80 80 L74 0 L86 0 Z" transform={`rotate(${i * 30} 80 80)`} fill={TIER[milestone.tier ?? "gold"][1]} opacity={i % 2 ? 0.1 : 0.18} />
            ))}
          </svg>
        </div>
        <div ref={medal}>
          <MilestoneMedal icon={milestone.icon} tier={milestone.tier} size={104} />
        </div>
        <div className="mt-4 grid justify-items-center gap-1.5 text-center">
          {milestone.description && <p className="max-w-[30ch] text-[13.5px] leading-relaxed text-muted-foreground">{milestone.description}</p>}
          {date && <p className="rounded-full border border-border px-2.5 py-0.5 text-[11.5px] text-muted-foreground">Earned {date}</p>}
          {next && <p className="mt-1 text-[12.5px] text-foreground/80">{next}</p>}
        </div>
      </div>
    </Dialog>
  );
}

export default MilestoneUnlocked;
