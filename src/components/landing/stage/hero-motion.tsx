"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { useSiteTheme } from "@/components/site/client-hooks";
import { DotRipple } from "@/components/ui/some-uiux/blocks/backgrounds/dot-ripple";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { listWords, wordPlace } from "@/components/ui/some-uiux/text-animation/word-rotate";
import { cn } from "@/lib/some-uiux/utils";
import { thumbUrl } from "@/lib/thumbs";
import type { SiteType } from "../data";

/*
 * The hero is one machine with one state: which kind of site is chosen. The headline's last words, the chips, the
 * window and the prompt all read it, so they always speak of the same template. It moves on by itself until the
 * visitor chooses a kind or takes the prompt; it waits while the pointer or focus is on a part of it, offscreen, in a hidden tab, with the
 * hero's Pause (WCAG 2.2.2) and with reduced motion.
 */

/** How long a site stays in the window. */
const STAY_MS = 5600;
/** A picture slower than this does not hold a press on a chip back. */
const PATIENCE_MS = 400;
/** The hero picture's drawn width: the 720px file on a phone and at 1x, the 1080px one on a sharp desktop screen. */
export const SHOT_SIZES = "(min-width: 1024px) 620px, 236px";

interface HeroState {
  sites: SiteType[];
  /** The chosen site, and the one before it (null until the first change). */
  at: number;
  prev: number | null;
  /** The site asked for: `at`, or the one a press is fetching the picture of. */
  want: number;
  /** Nothing moves on by itself: Pause was pressed, a kind was chosen, or the prompt was used. */
  stopped: boolean;
  /** Everything that moves in the hero is held. */
  paused: boolean;
  reduced: boolean;
  pick: (i: number) => void;
  toggle: () => void;
  /** The visitor is taking the site in the window: it no longer moves on by itself. */
  stay: () => void;
  /** Spread on the parts a visitor works in: the site stays put while the pointer or focus is there. */
  hold: { onPointerEnter: () => void; onPointerLeave: () => void; onFocus: (e: FocusEvent) => void; onBlur: () => void };
}

const Ctx = createContext<HeroState | null>(null);

export function useHero(): HeroState {
  const state = useContext(Ctx);
  if (!state) throw new Error("The hero's parts must be inside HeroMotion.");
  return state;
}

/** True once the page has loaded and the browser has had an idle moment: the hero's motion waits for it. */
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

export function HeroMotion({ sites, className, children }: { sites: SiteType[]; className?: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const theme = useSiteTheme();
  const idle = useIdle();
  const [{ at, prev }, set] = useState<{ at: number; prev: number | null }>({ at: 0, prev: null });
  const [paused, setPaused] = useState(false);
  const [chosen, setChosen] = useState(false);
  // Apart, so a pointer passing over does not let go of a site the keyboard is still on.
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  const held = over || focused;
  const { live, reduced } = useLive(root, paused);

  /** Puts a site in the window. Its picture is fetched first (the file the window will draw), so it lands complete. */
  const show = useCallback(
    async (i: number, patience?: number) => {
      const { slug, n } = sites[i];
      const img = new Image();
      img.sizes = SHOT_SIZES;
      img.srcset = `${thumbUrl(`${slug}/${n}-${theme}-sm.webp`)} 720w, ${thumbUrl(`${slug}/${n}-${theme}.jpg`)} 1080w`;
      const loaded = img.decode().catch(() => {});
      await (patience ? Promise.race([loaded, new Promise((done) => setTimeout(done, patience))]) : loaded);
    },
    [sites, theme],
  );

  const running = idle && live && !chosen && !held && sites.length > 1;
  useEffect(() => {
    if (!running) return;
    let gone = false;
    const next = (at + 1) % sites.length;
    const ready = show(next);
    const id = window.setTimeout(async () => {
      await ready;
      if (!gone) set({ at: next, prev: at });
    }, STAY_MS);
    return () => {
      gone = true;
      clearTimeout(id);
    };
  }, [running, at, show, sites.length]);

  /** The latest press wins when two pictures are on their way; its chip answers at once. */
  const presses = useRef(0);
  const [asked, setAsked] = useState<number | null>(null);
  const pick = async (i: number) => {
    setChosen(true);
    setAsked(i);
    const press = ++presses.current;
    await show(i, PATIENCE_MS);
    if (press !== presses.current) return;
    setAsked(null);
    set((s) => (s.at === i ? s : { at: i, prev: s.at }));
  };

  const stopped = paused || chosen;
  const state: HeroState = {
    sites,
    at,
    prev,
    want: asked ?? at,
    stopped,
    paused,
    reduced,
    pick: (i) => void pick(i),
    toggle: () => {
      setPaused(!stopped);
      setChosen(false);
      // Play means now, though the pointer or focus is still on the button.
      setOver(false);
      setFocused(false);
    },
    stay: () => setChosen(true),
    hold: {
      onPointerEnter: () => setOver(true),
      onPointerLeave: () => setOver(false),
      // Keyboard focus only: a clicked button keeps the focus long after the visitor has moved on.
      onFocus: (e) => setFocused(e.target.matches(":focus-visible")),
      onBlur: () => setFocused(false),
    },
  };

  return (
    <Ctx.Provider value={state}>
      <div ref={root} className={cn("relative isolate overflow-hidden", className)}>
        {/* The kit's Dot Ripple under everything: a quiet surface, drawn once the page is idle, still when paused. The
            stage CSS holds its ink and the mask that thins it under the copy. It is a layer of its own, not a wrapper:
            while it is held it holds every CSS animation inside it, which would keep the hero's entrance waiting. */}
        <DotRipple
          color="--su-hero-ink"
          cell={18}
          dot={0.55}
          wavelength={180}
          intensity={0.8}
          speed={0.6}
          mask="none"
          pulse
          paused={paused || !idle}
          className={cn("su-hero-ripple absolute! inset-0 -z-10", idle && "su-ripple-on")}
        />
        {children}
      </div>
    </Ctx.Provider>
  );
}

/**
 * The end of the headline: the chosen kind of site. The slot keeps the widest phrase's width, so the line never moves;
 * assistive tech reads the whole list once and never hears it change.
 */
export function HeroWord({ className }: { className?: string }) {
  const { sites, at, prev } = useHero();
  const phrases = sites.map((s) => s.phrase);
  return (
    <>
      <span className="sr-only">{listWords(phrases)}</span>
      <span aria-hidden="true" data-hero-word="" className="-my-[.3em] inline-grid overflow-hidden py-[.12em] align-bottom">
        {phrases.map((p, i) => {
          const place = wordPlace(i, at, prev);
          return (
            <span key={p} data-place={place} className={cn("su-hero-word py-[.18em] whitespace-nowrap [grid-area:1/1]", className)}>
              {p}
            </span>
          );
        })}
      </span>
    </>
  );
}
