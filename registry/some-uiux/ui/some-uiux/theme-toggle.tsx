"use client";
/** @registry name="theme-toggle" type="ui" title="Theme toggle" description="Light/dark (or light/dark/system) toggle that reveals the new theme with a View Transition: a circle from the click point (the button centre for keyboard), a wipe, or a fade. Sun-to-moon icon morph, plus pill (day-and-night switch track), medallion and labeled looks with an eclipse morph. Instant without View Transitions or under reduced motion. Controlled or uncontrolled (localStorage + .dark on html), SSR-safe, with themeScript() for no flash and transitionTheme() for menus." */

/**
 * Theme Toggle: a button that switches light and dark (optionally through "system") and reveals the new
 * theme with the View Transitions API: a circle growing from the click point (from the button's centre
 * when used with the keyboard), a wipe, or a fade. Browsers without View Transitions, and anyone who
 * prefers reduced motion, get the new theme at once.
 *
 * Controlled with `theme` + `onThemeChange`, or uncontrolled: it then keeps the choice in localStorage
 * (`storageKey`) and sets the `dark` class on <html>. To avoid a flash on load, run `themeScript()` in an
 * inline <script> in <head>, before the page paints.
 */
import { useEffect, useId, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { buttonClass, type ButtonSize } from "./button";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";

export type Theme = "light" | "dark" | "system";
export type RevealVariant = "circle" | "wipe" | "fade";
export interface Point {
  x: number;
  y: number;
}

/* ── Pure helpers ── */

/** Distance from a point to the farthest corner of a w×h viewport: the radius that covers it all. */
export function revealRadius(x: number, y: number, w: number, h: number): number {
  return Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
}

/** Where a click happened, or the centre of the button for keyboard clicks (which report 0,0). */
export function originFromEvent(e: { clientX: number; clientY: number; detail?: number; currentTarget: Element }): Point {
  if (e.detail !== 0 && (e.clientX !== 0 || e.clientY !== 0)) return { x: e.clientX, y: e.clientY };
  return originFromElement(e.currentTarget);
}

/** The centre of an element, or null without one. */
export function originFromElement(el: Element | null | undefined): Point {
  if (!el) return { x: 0, y: 0 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Keyframes for ::view-transition-new(root). The circle grows from the origin; the wipe runs away from the origin's side. */
export function revealKeyframes(variant: RevealVariant, o: Point, w: number, h: number): Keyframe[] {
  const x = Math.round(o.x);
  const y = Math.round(o.y);
  if (variant === "fade") return [{ opacity: 0 }, { opacity: 1 }];
  if (variant === "wipe") {
    const fromLeft = x <= w / 2;
    return [{ clipPath: fromLeft ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0)" }];
  }
  const r = Math.ceil(revealRadius(x, y, w, h));
  return [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }];
}

/** The theme after a click: light ↔ dark, or light → dark → system with `cycle`. */
export function nextTheme(t: Theme, cycle = false, systemDark = false): Theme {
  if (cycle) return t === "light" ? "dark" : t === "dark" ? "system" : "light";
  const dark = t === "dark" || (t === "system" && systemDark);
  return dark ? "light" : "dark";
}

export const resolveTheme = (t: Theme, systemDark: boolean) => (t === "dark" || (t === "system" && systemDark) ? "dark" : "light");

export function themeLabel(next: Theme) {
  return next === "system" ? "Use system theme" : `Switch to ${next} theme`;
}

/**
 * An inline script for <head> that sets the class before first paint, so a saved dark theme never flashes light.
 * `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />`
 */
export function themeScript(storageKey = "theme", darkClass = "dark") {
  const k = JSON.stringify(storageKey);
  const c = JSON.stringify(darkClass);
  return `try{var t=localStorage.getItem(${k});if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add(${c})}catch(e){}`;
}

/* ── The transition ── */

const STYLE_ID = "su-theme-vt";
const CSS = `html[data-su-theme-vt]::view-transition-old(root),html[data-su-theme-vt]::view-transition-new(root){animation:none;mix-blend-mode:normal}html[data-su-theme-vt]::view-transition-new(root){z-index:2}`;

type VTDocument = Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };

const prefersReduced = (doc: Document) => {
  const mm = doc.defaultView?.matchMedia;
  return typeof mm === "function" && mm.call(doc.defaultView, "(prefers-reduced-motion: reduce)").matches;
};

export interface TransitionOptions {
  variant?: RevealVariant;
  /** Where the circle starts, in viewport pixels. Default: the centre of the viewport. */
  origin?: Point;
  /** Default 280ms (`MOTION.slow`). */
  duration?: number;
  easing?: string;
  doc?: Document;
}

/**
 * Runs `apply` (which must change the theme synchronously) inside a view transition and animates the reveal.
 * Resolves "instant" when it applied without animation (no View Transitions, or reduced motion), else "animated".
 */
export async function transitionTheme(apply: () => void, o: TransitionOptions = {}): Promise<"instant" | "animated"> {
  const doc = (o.doc ?? (typeof document !== "undefined" ? document : undefined)) as VTDocument | undefined;
  if (!doc) return "instant";
  if (typeof doc.startViewTransition !== "function" || prefersReduced(doc)) {
    apply();
    return "instant";
  }
  if (!doc.getElementById(STYLE_ID)) {
    const s = doc.createElement("style");
    s.id = STYLE_ID;
    s.textContent = CSS;
    doc.head.append(s);
  }
  const root = doc.documentElement;
  const variant = o.variant ?? "circle";
  root.dataset.suThemeVt = variant;
  const t = doc.startViewTransition.call(doc, apply);
  try {
    await t.ready;
    const win = doc.defaultView!;
    const w = win.innerWidth;
    const h = win.innerHeight;
    root.animate(revealKeyframes(variant, o.origin ?? { x: w / 2, y: h / 2 }, w, h), {
      duration: o.duration ?? MOTION.slow,
      easing: o.easing ?? EASE.out,
      pseudoElement: "::view-transition-new(root)",
    });
    await t.finished;
  } catch {
    /* skipped by a newer transition; the theme is already applied */
  } finally {
    delete root.dataset.suThemeVt;
  }
  return "animated";
}

/* ── Icon ── */

/** Sun when light, moon when dark: the rays turn away and shrink, the core grows, and a mask slides in for the crescent. The moon fills about the same 21 of 24 units as a brand mark (a repo icon beside it), so the two read as one size. */
export function SunMoonIcon({ dark, className }: { dark: boolean; className?: string }) {
  const id = `su-sm-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ease = "transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none";
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-dark={dark || undefined}>
      <mask id={id}>
        <rect width="24" height="24" fill="#fff" />
        <circle cx="17" cy="7" r="5.5" fill="#000" className={ease} style={{ transform: dark ? "translate(0,0)" : "translate(9px,-9px)" }} />
      </mask>
      <circle cx="12" cy="12" r="4.5" fill="currentColor" mask={`url(#${id})`} className={ease} style={{ transformBox: "fill-box", transformOrigin: "center", transform: dark ? "scale(2.3)" : "scale(1)" }} />
      <g
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className={cn("transition-[transform,opacity] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", dark && "opacity-0")}
        style={{ transformBox: "view-box", transformOrigin: "12px 12px", transform: dark ? "rotate(-60deg) scale(.9)" : "none" }}
      >
        <path d="M12 2.5v1.5M12 20v1.5M2.5 12H4M20 12h1.5M5.3 5.3l1 1M17.7 17.7l1 1M5.3 18.7l1-1M17.7 6.3l1-1" />
      </g>
    </svg>
  );
}

/** Rays of the eclipse icon: 8 short strokes between radius 7.6 and 9.8 around the centre, rounded for stable SSR markup. */
const ECLIPSE_RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const round = (v: number) => Math.round(v * 100) / 100;
  return { key: i, x1: round(12 + Math.cos(a) * 7.6), y1: round(12 + Math.sin(a) * 7.6), x2: round(12 + Math.cos(a) * 9.8), y2: round(12 + Math.sin(a) * 9.8) };
});

/**
 * The eclipse morph used by the pill, medallion and labeled looks: the rays turn and draw back into the disc while a
 * shadow disc glides in on a diagonal to carve the crescent, and two small stars come out. Adapted from Knowns UI's
 * theme-morph-toggle (MIT).
 */
export function EclipseIcon({ dark, className }: { dark: boolean; className?: string }) {
  const id = `su-ec-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const glide = "transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none";
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" data-dark={dark || undefined} className={cn("overflow-visible", className)}>
      <mask id={id}>
        <rect width="24" height="24" fill="#fff" />
        <circle cx="16.2" cy="7.8" r="5.7" fill="#000" className={glide} style={{ transform: dark ? "translate(0px, 0px)" : "translate(10px, -10px)" }} />
      </mask>
      <g
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        className={cn("transition-[transform,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", dark ? "opacity-0" : "opacity-100")}
        style={{ transformOrigin: "12px 12px", transform: dark ? "rotate(-45deg) scale(0.84)" : "none" }}
      >
        {ECLIPSE_RAYS.map((r) => (
          <line
            key={r.key}
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            pathLength={1}
            strokeDasharray="1"
            className="transition-[stroke-dashoffset] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none"
            style={{ strokeDashoffset: dark ? 1 : 0 }}
          />
        ))}
      </g>
      <circle cx="12" cy="12" r="4.7" fill="currentColor" mask={`url(#${id})`} className={glide} style={{ transformOrigin: "12px 12px", transform: dark ? "scale(1.64) rotate(-14deg)" : "none" }} />
      <g
        fill="currentColor"
        className={cn("transition-[opacity,transform] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", dark ? "opacity-95" : "opacity-0")}
        style={{ transformOrigin: "18.8px 6.4px", transform: dark ? "none" : "scale(0.82)" }}
      >
        <path d="M18.6 3.6c.15 1.15.6 1.6 1.75 1.75-1.15.15-1.6.6-1.75 1.75-.15-1.15-.6-1.6-1.75-1.75 1.15-.15 1.6-.6 1.75-1.75Z" />
        <circle cx="20.6" cy="9.2" r="0.7" />
      </g>
    </svg>
  );
}

/* ── Component ── */

/** "ghost": the icon button. "pill": a day/night switch track. "medallion": a round icon button. "labeled": the icon and the theme's name. */
export type ThemeToggleAppearance = "ghost" | "pill" | "medallion" | "labeled";

/** Pill track size. The knob is the track's inner height (minus the 1px border and 3px padding each side) and travels w - h. */
const PILL: Record<"sm" | "md" | "lg", { w: number; h: number; icon: string }> = {
  sm: { w: 52, h: 28, icon: "size-3.5" },
  md: { w: 60, h: 32, icon: "size-4" },
  lg: { w: 68, h: 36, icon: "size-[18px]" },
};
const MEDALLION: Record<"sm" | "md" | "lg", string> = {
  sm: "size-8 [&_svg]:size-4 pointer-coarse:size-9",
  md: "size-9 [&_svg]:size-[18px] pointer-coarse:size-10",
  lg: "size-11 [&_svg]:size-5",
};
const LABELED: Record<"sm" | "md" | "lg", string> = {
  sm: "h-7 gap-1.5 px-2.5 text-[12px] [&_svg]:size-3.5 pointer-coarse:h-9",
  md: "h-8 gap-2 px-3 text-[13px] [&_svg]:size-4 pointer-coarse:h-10",
  lg: "h-9 gap-2 px-3.5 text-[13.5px] [&_svg]:size-[17px] pointer-coarse:h-11",
};
const THEME_NAME: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

export interface ThemeToggleProps {
  /** Controlled theme. */
  theme?: Theme;
  /** Called with the next theme, inside the transition: change the theme synchronously here. */
  onThemeChange?: (theme: Theme) => void;
  /** Uncontrolled: the theme before anything is saved. Default "system". */
  defaultTheme?: Theme;
  /** Uncontrolled: localStorage key. Default "theme". */
  storageKey?: string;
  /** Uncontrolled: the class set on <html> for dark. Default "dark". */
  darkClass?: string;
  /** Reveal style. Default "circle". */
  variant?: RevealVariant;
  /** Reveal length in ms. Default 450. */
  duration?: number;
  /** Cycle light → dark → system instead of flipping light ↔ dark. */
  cycle?: boolean;
  size?: Extract<ButtonSize, "sm" | "md" | "lg">;
  /**
   * Look of the control. Default "ghost" (the icon button). "pill" is a two-state switch (role switch, light ↔ dark;
   * it ignores `cycle`), "medallion" a round button and "labeled" a button with the theme's name; the last three use
   * the eclipse icon.
   */
  appearance?: ThemeToggleAppearance;
  className?: string;
}

function useSystemDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const m = matchMedia("(prefers-color-scheme: dark)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the OS scheme is read after mount so the server and first client render agree
    setDark(m.matches);
    const on = () => setDark(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return dark;
}

const readStored = (key: string, fallback: Theme): Theme => {
  try {
    const v = localStorage.getItem(key);
    return v === "light" || v === "dark" || v === "system" ? v : fallback;
  } catch {
    return fallback;
  }
};

export function ThemeToggle({ theme, onThemeChange, defaultTheme = "system", storageKey = "theme", darkClass = "dark", variant = "circle", duration = 450, cycle = false, size = "md", appearance = "ghost", className }: ThemeToggleProps) {
  const controlled = theme !== undefined;
  const [own, setOwn] = useState<Theme>(defaultTheme);
  const [mounted, setMounted] = useState(false);
  const systemDark = useSystemDark();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is read after mount so the server and first client render agree
    setMounted(true);
    if (!controlled) setOwn(readStored(storageKey, defaultTheme));
  }, [controlled, storageKey, defaultTheme]);

  const current = controlled ? theme : own;
  const dark = resolveTheme(current, systemDark) === "dark";

  // Uncontrolled: keep <html> in step with the theme, including OS changes while on "system".
  useEffect(() => {
    if (controlled || !mounted) return;
    document.documentElement.classList.toggle(darkClass, dark);
  }, [controlled, mounted, dark, darkClass]);

  const next = nextTheme(current, cycle && appearance !== "pill", systemDark);

  const apply = () => {
    if (controlled) {
      flushSync(() => onThemeChange?.(next));
      return;
    }
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* private mode */
    }
    document.documentElement.classList.toggle(darkClass, resolveTheme(next, systemDark) === "dark");
    flushSync(() => setOwn(next));
    onThemeChange?.(next);
  };

  const click = (e: MouseEvent<HTMLButtonElement>) => {
    void transitionTheme(apply, { variant, duration, origin: originFromEvent(e) });
  };

  const shownDark = mounted && dark;

  if (appearance === "pill") {
    const g = PILL[size];
    return (
      <button
        type="button"
        role="switch"
        aria-checked={shownDark}
        aria-label="Dark theme"
        onClick={click}
        data-theme={mounted ? current : undefined}
        style={{ width: g.w, height: g.h }}
        className={cn(
          "relative inline-flex shrink-0 cursor-pointer items-center overflow-hidden rounded-full border p-[3px]",
          "transition-[background-color,border-color,box-shadow,transform] duration-(--su-dur-slow) ease-(--su-ease-out) active:scale-[.97] motion-reduce:transition-none",
          focusRing,
          shownDark
            ? "border-indigo-400/25 bg-slate-950 shadow-[inset_0_2px_6px_rgb(0_0_0/0.7),inset_0_-1px_0_rgb(255_255_255/0.08)]"
            : "border-sky-300/65 bg-sky-100 shadow-[inset_0_2px_5px_rgb(14_165_233/0.16),inset_0_-1px_1px_rgb(255_255_255/0.95)]",
          className,
        )}
      >
        <svg
          viewBox="0 0 28 24"
          fill="currentColor"
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-1.5 h-5 w-6 text-indigo-200/80 transition-[opacity,transform] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none",
            shownDark ? "translate-y-0 opacity-100" : "-translate-y-1.5 opacity-0",
          )}
        >
          <path d="M8 5.5c.14 1 .54 1.4 1.54 1.54-1 .14-1.4.54-1.54 1.54-.14-1-.54-1.4-1.54-1.54 1-.14 1.4-.54 1.54-1.54Z" />
          <circle cx="15.5" cy="9.5" r="0.9" opacity="0.7" />
          <circle cx="6.5" cy="15.5" r="0.85" opacity="0.6" />
          <circle cx="13.5" cy="17.2" r="1.1" opacity="0.85" />
        </svg>
        <svg
          viewBox="0 0 28 24"
          fill="currentColor"
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute right-1.5 h-5 w-6 text-white transition-[opacity,transform] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none",
            shownDark ? "translate-y-1.5 opacity-0" : "translate-y-0 opacity-100",
          )}
        >
          <path d="M9.5 17.5h11a3.2 3.2 0 0 0 .4-6.37A4.6 4.6 0 0 0 12 9.4a3.6 3.6 0 0 0-2.5 8.1Z" />
        </svg>
        <span
          aria-hidden="true"
          style={{ width: g.h - 8, height: g.h - 8, transform: shownDark ? `translateX(${g.w - g.h}px)` : "none" }}
          className={cn(
            "relative z-[1] grid place-items-center rounded-full border",
            "transition-[transform,background-color,border-color,box-shadow,color] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
            shownDark
              ? "border-indigo-300/20 bg-slate-800 text-indigo-200 shadow-[0_2px_6px_rgb(0_0_0/0.6),inset_0_1px_0_rgb(255_255_255/0.16)]"
              : "border-amber-200/80 bg-white text-amber-500 shadow-[0_2px_6px_rgb(245_158_11/0.24),0_1px_2px_rgb(0_0_0/0.08),inset_0_1px_0_rgb(255_255_255/1)]",
          )}
        >
          <EclipseIcon dark={shownDark} className={g.icon} />
        </span>
      </button>
    );
  }

  if (appearance === "medallion" || appearance === "labeled") {
    const labeled = appearance === "labeled";
    return (
      <button
        type="button"
        onClick={click}
        aria-label={labeled ? undefined : mounted ? themeLabel(next) : "Toggle theme"}
        data-theme={mounted ? current : undefined}
        className={cn(
          "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-card font-medium text-foreground",
          "shadow-[0_1px_2px_rgb(0_0_0/0.06),inset_0_1px_0_rgb(255_255_255/0.7)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.4),inset_0_1px_0_rgb(255_255_255/0.06)]",
          "transition-[background-color,border-color,color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted active:scale-[.97] motion-reduce:transition-none",
          focusRing,
          labeled ? LABELED[size] : MEDALLION[size],
          className,
        )}
      >
        <span className={cn("grid transition-colors duration-(--su-dur-slow) ease-(--su-ease-out)", shownDark ? "text-indigo-500 dark:text-indigo-300" : "text-amber-500")}>
          <EclipseIcon dark={shownDark} />
        </span>
        {labeled && (
          <span className="inline-block min-w-[3.25em] text-left">
            {mounted ? THEME_NAME[current] : "Theme"}
            {mounted && <span className="sr-only">. {themeLabel(next)}</span>}
          </span>
        )}
        {!labeled && mounted && current === "system" && <span aria-hidden="true" className="absolute right-1.5 bottom-1.5 size-1 rounded-full bg-current opacity-70" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={click}
      aria-label={mounted ? themeLabel(next) : "Toggle theme"}
      data-theme={mounted ? current : undefined}
      className={buttonClass("ghost", size, true, cn("relative", className))}
    >
      <SunMoonIcon dark={mounted && dark} />
      {mounted && current === "system" && <span aria-hidden="true" className="absolute right-1 bottom-1 size-1 rounded-full bg-current opacity-70" />}
    </button>
  );
}

export default ThemeToggle;
