"use client";

import { NextLink as Link } from "@/components/docs/next-link";
import { createContext, use, useState, type PointerEvent, type ReactNode } from "react";
import { AuroraText } from "@/components/ui/some-uiux/aurora-text/aurora-text";
import { GradientFloor, pulseGradientFloors } from "@/components/ui/some-uiux/blocks/backgrounds/gradient-floor";
import { GlowEffect } from "@/components/ui/some-uiux/glow-effect/glow-effect";
import { LightRays } from "@/components/ui/some-uiux/light-rays/light-rays";
import { Magnetic } from "@/components/ui/some-uiux/magnetic/magnetic";
import { MarqueeToggle } from "@/components/ui/some-uiux/marquee/marquee";
import { cn } from "@/lib/some-uiux/utils";
import { FOCUS } from "../section";

const CHANNEL = "closing-cta";

/** The stage's one Pause: the rays, the floor, the lit headline and the button's glow all hold with it. */
const Paused = createContext(false);

/** A press anywhere on the stage sends a wave across the lit floor from where it landed. */
function pulseAt(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  pulseGradientFloors((e.clientX - r.left) / r.width, 1, CHANNEL);
}

/**
 * The closing stage: light rays from above, the lit floor under everything (a press lights it up), and a Pause for
 * all of its motion (WCAG 2.2.2). Every piece also holds still offscreen, in a hidden tab and with reduced motion.
 */
export function CtaStage({ children, className }: { children: ReactNode; className?: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <Paused value={paused}>
      <div data-cta-stage="" onPointerDown={pulseAt} className={cn("relative isolate overflow-hidden", className)}>
        <LightRays count={12} color="--su-accent" intensity={1.4} paused={paused} className="absolute! inset-0 -z-10 bg-transparent!" />
        <GradientFloor channel={CHANNEL} height={0.6} intensity={1.3} paused={paused} color={["var(--su-accent,#7c6cff)", "var(--chart-1)", "var(--chart-5)"]} className="absolute! inset-0 -z-10 bg-transparent!" />
        <div className="absolute top-4 right-4 z-10 sm:top-5 sm:right-5">
          <MarqueeToggle playing={!paused} onToggle={() => setPaused((p) => !p)} label="the background motion" className="bg-white/[0.06] shadow-[0_0_0_1px_rgb(255_255_255/0.12)] pointer-coarse:h-11" />
        </div>
        {children}
      </div>
    </Paused>
  );
}

/** The headline's lit phrase, held by the stage's Pause. */
export function CtaAurora({ children }: { children: ReactNode }) {
  const paused = use(Paused);
  return (
    <AuroraText colors={["var(--su-accent,#7c6cff)", "var(--chart-1)", "var(--chart-3)", "var(--chart-5)"]} paused={paused}>
      {children}
    </AuroraText>
  );
}

/** The main action: a pill that leans toward the pointer, with a slow coloured glow behind it. */
export function MagneticAction({ href, children }: { href: string; children: ReactNode }) {
  const paused = use(Paused);
  return (
    <Magnetic strength={0.35} range={64} className="relative">
      <GlowEffect mode="rotate" blur="strong" scale={0.92} intensity={0.85} trigger="always" paused={paused} className="absolute! inset-0 -z-10 rounded-full" />
      <Link
        href={href}
        onPointerEnter={(e) => {
          const box = e.currentTarget.closest("[data-cta-stage]")?.getBoundingClientRect();
          const me = e.currentTarget.getBoundingClientRect();
          if (box) pulseGradientFloors((me.left + me.width / 2 - box.left) / box.width, 0.6, CHANNEL);
        }}
        className={cn(
          "group/cta relative inline-flex h-14 items-center gap-3 rounded-full bg-foreground py-2 pr-2 pl-7 text-[16px] font-semibold text-background transition-transform duration-(--su-dur) ease-(--su-ease-out) active:scale-[0.98]",
          FOCUS,
        )}
      >
        {children}
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-background/15 transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-px group-hover/cta:scale-105">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            <path d="M3.5 8h9M8.5 4l4 4-4 4" />
          </svg>
        </span>
      </Link>
    </Magnetic>
  );
}
