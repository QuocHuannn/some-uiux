"use client";
/** @registry name="animated-underline" type="ui" title="Animated Underline" description="Link underlines that move: one that grows out from the centre, one that slides in from the start and leaves through the end, one that runs off and draws itself back, and one that rises into a highlight behind the words. They follow hover and keyboard focus, wrap across lines, and stay drawn on touch screens so links remain recognisable." */
import type { AnchorHTMLAttributes, AnimationEvent, ButtonHTMLAttributes, CSSProperties, FocusEvent, HTMLAttributes, PointerEvent, ReactNode, Ref } from "react";
/*
 * Adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/text/underline-center.tsx,
 * underline-comes-in-goes-out.tsx, underline-goes-out-comes-in.tsx and underline-to-background.tsx @adde0de.
 */

import { cn, focusRing } from "@/lib/some-uiux/utils";

export type UnderlineVariant = "center" | "slide" | "redraw" | "fill";

interface BaseProps {
  children: ReactNode;
  /** "center" grows from the middle; "slide" comes in from the start and leaves through the end; "redraw" is drawn at rest, runs off and draws back on hover; "fill" rises into a highlight behind the words. Default "slide". */
  variant?: UnderlineVariant;
  /** Which end "slide" and "redraw" enter from: "start" is the left edge, "end" mirrors it (use it for right-to-left text). Default "start". */
  from?: "start" | "end";
  /** Line thickness as a share of the font size. Default 0.08. */
  thickness?: number;
  /** Line colour, any CSS colour. Default the text colour. */
  color?: string;
  /** Text colour while "fill" is up. Default the page background, so the words read on a text-coloured fill. */
  fillTextColor?: string;
  /** Keep the line drawn (or the fill up), e.g. on the link to the current page. */
  active?: boolean;
  /** On touch screens, where nothing hovers, rest "center" and "slide" with the line drawn so links stay recognisable. Turn it off for nav items that mark the current page another way. Default true. */
  touchRest?: boolean;
  className?: string;
  style?: CSSProperties;
}

export type AnimatedUnderlineProps =
  | (BaseProps & { as?: "a"; ref?: Ref<HTMLAnchorElement> } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseProps>)
  | (BaseProps & { as: "button"; ref?: Ref<HTMLButtonElement> } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseProps>)
  | (BaseProps & { as: "span"; ref?: Ref<HTMLSpanElement> } & Omit<HTMLAttributes<HTMLSpanElement>, keyof BaseProps>);

/** The three element kinds share every prop this component reads; only the element type of the events differs. */
type AnyUnderlineProps = BaseProps & {
  as?: "a" | "button" | "span";
  ref?: Ref<HTMLSpanElement>;
  onPointerEnter?: (e: PointerEvent<HTMLElement>) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onAnimationEnd?: (e: AnimationEvent<HTMLElement>) => void;
} & Omit<HTMLAttributes<HTMLSpanElement>, keyof BaseProps | "onPointerEnter" | "onFocus" | "onAnimationEnd">;

/**
 * The line is a background on the inline text, cloned onto every line box (box-decoration-break), so a link that
 * wraps draws a line under each of its lines. Background size and position are paint-only (no layout); the
 * one-shot "redraw" is a keyframe run started by script on pointer enter or keyboard focus and cleared when it ends,
 * so leaving halfway never cuts it short and re-entering mid-run does not restart it. Hover rules only apply where the
 * device can hover; on touch screens "center" and "slide" rest with the line drawn and nothing animates.
 */
const CSS = `
[data-su-ul] {
  --su-ul-h: calc(var(--su-ul-t, .08) * 1em);
  background-image: linear-gradient(var(--su-ul-c, currentColor), var(--su-ul-c, currentColor));
  background-repeat: no-repeat;
  background-size: 0% var(--su-ul-h);
  background-position: 0% 100%;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
  text-decoration: none;
  transition: background-size var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(.22,1,.36,1));
}
[data-su-ul][data-variant="center"] { background-position: 50% 100%; }
[data-su-ul][data-variant="slide"] { background-position: var(--su-ul-far) 100%; }
[data-su-ul][data-variant="redraw"] { background-size: 100% var(--su-ul-h); background-position: var(--su-ul-near) 100%; }
/* The fill reaches .14em past the words on each side (padding, cancelled by a negative margin); the resting line does not. */
[data-su-ul][data-variant="fill"] {
  padding-inline: .14em;
  margin-inline: -.14em;
  border-radius: .1em;
  background-position: 50% 100%;
  background-size: calc(100% - .28em) var(--su-ul-h);
  transition: background-size var(--su-dur-glide, 410ms) var(--su-ease-glide, cubic-bezier(.2,.9,.3,1));
}
/* The words change colour on an inner span, so the fill (currentColor of the element) keeps its colour. */
[data-su-ul] > [data-su-ul-text] { transition: color var(--su-dur, 180ms) var(--su-ease-out, ease-out); }
[data-su-ul][data-variant="center"]:focus-visible, [data-su-ul][data-variant="center"][data-active],
[data-su-ul][data-variant="slide"]:focus-visible, [data-su-ul][data-variant="slide"][data-active] { background-size: 100% var(--su-ul-h); background-position-x: var(--su-ul-near); }
[data-su-ul][data-variant="center"]:focus-visible, [data-su-ul][data-variant="center"][data-active] { background-position-x: 50%; }
[data-su-ul][data-variant="fill"]:focus-visible, [data-su-ul][data-variant="fill"][data-active] { background-size: 100% 100%; }
[data-su-ul][data-variant="fill"]:focus-visible > [data-su-ul-text], [data-su-ul][data-variant="fill"][data-active] > [data-su-ul-text] { color: var(--su-ul-ink, var(--background)); }
[data-su-ul][data-variant="redraw"][data-play] { animation: su-ul-redraw 620ms var(--su-ease-out, cubic-bezier(.22,1,.36,1)); }
@keyframes su-ul-redraw {
  0% { background-size: 100% var(--su-ul-h); background-position-x: var(--su-ul-far); }
  42% { background-size: 0% var(--su-ul-h); background-position-x: var(--su-ul-far); }
  50% { background-size: 0% var(--su-ul-h); background-position-x: var(--su-ul-near); }
  100% { background-size: 100% var(--su-ul-h); background-position-x: var(--su-ul-near); }
}
@media (hover: hover) {
  [data-su-ul][data-variant="center"]:hover, [data-su-ul][data-variant="slide"]:hover { background-size: 100% var(--su-ul-h); background-position-x: var(--su-ul-near); }
  [data-su-ul][data-variant="center"]:hover { background-position-x: 50%; }
  [data-su-ul][data-variant="fill"]:hover { background-size: 100% 100%; }
  [data-su-ul][data-variant="fill"]:hover > [data-su-ul-text] { color: var(--su-ul-ink, var(--background)); }
}
@media (hover: none) {
  [data-su-ul][data-variant="center"]:not([data-touch-rest="false"]), [data-su-ul][data-variant="slide"]:not([data-touch-rest="false"]) { background-size: 100% var(--su-ul-h); transition: none; }
}
@media (prefers-reduced-motion: reduce) {
  [data-su-ul], [data-su-ul] > [data-su-ul-text] { transition: none !important; animation: none !important; }
}
/* Forced colours drop background images, so every drawn state becomes a plain underline in the system link colour. */
@media (forced-colors: active) {
  [data-su-ul] { text-decoration-color: currentColor; text-decoration-thickness: var(--su-ul-h); text-underline-offset: .14em; }
  [data-su-ul][data-variant="redraw"], [data-su-ul][data-variant="fill"], [data-su-ul]:focus-visible, [data-su-ul][data-active] { text-decoration-line: underline; }
}
@media (forced-colors: active) and (hover: hover) {
  [data-su-ul]:hover { text-decoration-line: underline; }
}
@media (forced-colors: active) and (hover: none) {
  [data-su-ul][data-variant="center"]:not([data-touch-rest="false"]), [data-su-ul][data-variant="slide"]:not([data-touch-rest="false"]) { text-decoration-line: underline; }
}
`;

/**
 * Text with a moving underline. Renders the link (default), button or span itself, so hover and focus are its own
 * and the whole hit area triggers it. Keyboard focus shows the line (or the fill) as well as the focus ring.
 */
export function AnimatedUnderline(props: AnimatedUnderlineProps) {
  // Widened once: the union only narrows the element type, and every attribute below is valid on all three.
  const wide: AnyUnderlineProps = props as AnyUnderlineProps;
  const { as = "a", ref, children, variant = "slide", from = "start", thickness = 0.08, color, fillTextColor, active, touchRest = true, className, style, onPointerEnter, onFocus, onAnimationEnd, ...rest } = wide;
  // Rendered as a span for typing; `as` picks the real element.
  const Tag = as as "span";
  const mirrored = from === "end";

  const play = (el: HTMLElement) => {
    // Under reduced motion the run never plays, so it would never end and clear itself: do not start one.
    if (variant !== "redraw" || active || el.hasAttribute("data-play") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.setAttribute("data-play", "");
  };

  return (
    <Tag
      {...(as === "button" ? { type: "button" } : null)}
      {...rest}
      ref={ref}
      data-su-ul=""
      data-variant={variant}
      data-active={active ? "" : undefined}
      data-touch-rest={touchRest ? undefined : "false"}
      className={cn(as === "button" && "cursor-pointer appearance-none border-0 bg-transparent p-0 font-[inherit] text-[length:inherit]", "rounded-[2px]", focusRing, className)}
      style={
        {
          ...style,
          "--su-ul-t": thickness,
          "--su-ul-c": color,
          "--su-ul-ink": fillTextColor,
          // The end a line enters from (near) and leaves through (far).
          "--su-ul-near": mirrored ? "100%" : "0%",
          "--su-ul-far": mirrored ? "0%" : "100%",
        } as CSSProperties
      }
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" || e.pointerType === "pen") play(e.currentTarget);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        if (e.currentTarget.matches(":focus-visible")) play(e.currentTarget);
        onFocus?.(e);
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.removeAttribute("data-play");
        onAnimationEnd?.(e);
      }}
    >
      <style href="su-animated-underline" precedence="default">
        {CSS}
      </style>
      <span data-su-ul-text="">{children}</span>
    </Tag>
  );
}

export default AnimatedUnderline;
