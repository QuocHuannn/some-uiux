"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DotRipple } from "@/components/ui/some-uiux/blocks/backgrounds/dot-ripple";
import { GlowEffect } from "@/components/ui/some-uiux/glow-effect/glow-effect";
import { WordRotate } from "@/components/ui/some-uiux/text-animation/word-rotate";

/*
 * One pause for the whole first screen (WCAG 2.2.2): the scene's Pause button sets it, and the rotating word, the
 * shader backdrop and the glow behind the scene read it, so nothing in the hero keeps moving once it is pressed. Each piece
 * also stops on its own offscreen, in a hidden tab and with reduced motion.
 */

const Ctx = createContext<{ paused: boolean; setPaused: (p: boolean) => void }>({ paused: false, setPaused: () => {} });

export function HeroMotion({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  return <Ctx.Provider value={{ paused, setPaused }}>{children}</Ctx.Provider>;
}

export const useHeroMotion = () => useContext(Ctx);

export function HeroWord({ words, className }: { words: string[]; className?: string }) {
  const { paused } = useHeroMotion();
  return <WordRotate words={words} interval={2400} paused={paused} wordClassName={className} />;
}

/** True once the page has loaded and the browser has had an idle moment: the hero's canvases wait for it. */
function useIdle() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let idle = 0;
    const start = () => {
      idle = typeof requestIdleCallback === "function" ? requestIdleCallback(() => setOn(true), { timeout: 2500 }) : window.setTimeout(() => setOn(true), 1200);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle);
      else clearTimeout(idle);
    };
  }, []);
  return on;
}

/**
 * The hero's surface: the kit's Dot Ripple, two slow ripples crossing a dot grid in the accent (the ink and the mask that
 * thins it under the copy are in the stage CSS). A mouse adds a ripple where it points and a click or tap sends a ring
 * out from where it lands (touch never stirs it, so a swipe only scrolls). The hero's content is its children, so the
 * pointer reaches it everywhere. The grid stays still and invisible until the page has loaded and gone idle, then fades
 * in (a still frame under reduced motion); it stops offscreen, in a hidden tab and with the hero's Pause. Canvas 2D at
 * 30 frames a second and DPR 2 at most, so no WebGL is needed; without a canvas the still CSS light under it shows alone.
 */
export function HeroRipple({ className, children }: { className?: string; children: ReactNode }) {
  const { paused } = useHeroMotion();
  const on = useIdle();
  return (
    <DotRipple
      color="--su-hero-ink"
      cell={18}
      dot={0.55}
      wavelength={180}
      intensity={0.8}
      speed={0.8}
      mask="none"
      pulse
      paused={paused || !on}
      className={`su-hero-ripple ${on ? "su-ripple-on" : ""} ${className ?? ""}`}
    >
      {children}
    </DotRipple>
  );
}

const MeshGradient = dynamic(() => import("@/components/ui/some-uiux/mesh-gradient/mesh-gradient").then((m) => m.MeshGradient), { ssr: false });

/**
 * The hero's moving light: the kit's Mesh Gradient (one WebGL canvas at 1× pixel ratio), slow, in the theme's colours
 * mixed far into the page colour, fading out towards the bottom. Its code loads only once the page has loaded and the
 * browser is idle, so the first screen's script stays as it was; until then (and without WebGL) the hero's still CSS
 * mesh shows. It pauses offscreen, in a hidden tab and with the hero's Pause, and is one still frame under reduced motion.
 */
export function HeroShader({ colors }: { colors: string[] }) {
  const { paused } = useHeroMotion();
  const on = useIdle();
  if (!on) return null;
  return (
    <div className="absolute inset-0 animate-in duration-1000 fade-in motion-reduce:animate-none">
      <MeshGradient colors={colors} strength={0.42} speed={0.3} distortion={0.7} swirl={0.15} mask="top" paused={paused} className="absolute! inset-0" />
    </div>
  );
}

export function HeroGlow({ colors }: { colors: string[] }) {
  const { paused } = useHeroMotion();
  return <GlowEffect mode="breathe" blur={64} scale={1.04} duration={7} intensity={0.55} colors={colors} paused={paused} />;
}
