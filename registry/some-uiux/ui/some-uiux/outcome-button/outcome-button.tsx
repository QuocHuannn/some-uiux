"use client";
/** @registry name="outcome-button" type="ui" title="Outcome Button" description="A button that widens on hover or focus to say what a press will do: Send, to 214 guests. Its room is kept free, so nothing beside it moves. On touch screens and phones the outcome is always there, on a second line." */
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/consequence-button/consequence-button.tsx at 5752467.
   Rewritten for some-uiux in CSS alone: no measuring, the full width is reserved, and touch shows the outcome from the start
   instead of asking for two taps. */

import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button, type ButtonProps } from "../button";

export interface OutcomeButtonProps extends Omit<ButtonProps, "iconRight" | "children"> {
  /** What it does, one or two words. */
  children: ReactNode;
  /** What a press will lead to: how many, how much, where to, until when. It is part of the button's name. */
  outcome: ReactNode;
  /** The edge that stays put while it widens. "start" in running layouts, "end" when it closes a row. Default "start". */
  align?: "start" | "end";
  /** Keep the outcome in view, for a step that deserves it. */
  open?: boolean;
  /** Classes for the box that holds the room. */
  wrapperClassName?: string;
}

/* The slot is a grid column that goes from 0fr to 1fr. An invisible copy in the same cell holds the full width. */
const CSS = `
[data-su-outcome] { display: inline-grid; max-width: 100%; vertical-align: middle; }
[data-su-outcome] > * { grid-area: 1 / 1; min-width: 0; max-width: 100%; }
[data-su-outcome-slot] { display: inline-grid; grid-template-columns: 0fr; transition: grid-template-columns var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(.22,1,.36,1)); }
[data-su-outcome] button > span { min-width: 0; }
[data-su-outcome-slot] > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; opacity: 0; transition: opacity var(--su-dur-fast, 120ms) linear; }
[data-su-outcome] button:hover [data-su-outcome-slot], [data-su-outcome] button:focus-visible [data-su-outcome-slot], [data-su-outcome-open] [data-su-outcome-slot] { grid-template-columns: 1fr; }
[data-su-outcome] button:hover [data-su-outcome-slot] { transition-delay: 90ms; }
[data-su-outcome] button:hover [data-su-outcome-slot] > span, [data-su-outcome] button:focus-visible [data-su-outcome-slot] > span, [data-su-outcome-open] [data-su-outcome-slot] > span { opacity: 1; transition: opacity var(--su-dur, 180ms) linear 150ms; }
@media (hover: none), (max-width: 639px) {
  [data-su-outcome] button { height: auto; min-height: 48px; padding-block: 7px; }
  [data-su-outcome-label] { flex-direction: column; align-items: center; text-align: center; }
  [data-su-outcome-label="icon"] { align-items: flex-start; text-align: start; }
  [data-su-outcome-slot] { grid-template-columns: 1fr; transition: none; }
  [data-su-outcome-slot] > span { opacity: 1 !important; white-space: normal; padding-inline-start: 0 !important; }
  [data-su-outcome-dot] { display: none; }
}
@media (prefers-reduced-motion: reduce) { [data-su-outcome-slot], [data-su-outcome-slot] > span { transition: none !important; } }
`;

export function OutcomeButton({ children, outcome, align = "start", open = false, wrapperClassName, className, icon, ...rest }: OutcomeButtonProps) {
  const face = (
    <span data-su-outcome-label={icon ? "icon" : ""} className="flex min-w-0 items-center leading-snug">
      <span>{children}</span>
      <span data-su-outcome-slot="" className="max-w-full text-[0.93em] font-normal">
        <span className="ps-2">
          <span data-su-outcome-dot="" aria-hidden="true" className="pe-2 opacity-60">
            ·
          </span>
          <span className="sr-only">, </span>
          <span className="opacity-80">{outcome}</span>
        </span>
      </span>
    </span>
  );
  return (
    <span data-su-outcome="" data-su-outcome-open={open ? "" : undefined} data-slot="outcome-button" className={cn(align === "end" ? "justify-items-end" : "justify-items-start", wrapperClassName)}>
      <style href="su-outcome-button" precedence="default">
        {CSS}
      </style>
      <Button {...rest} icon={icon} className={cn("max-w-full", className)}>
        {face}
      </Button>
      {/* Holds the room the open button needs. */}
      <span aria-hidden="true" data-su-outcome-open="" inert className="invisible h-0 overflow-hidden">
        <Button {...rest} ref={undefined} id={undefined} name={undefined} onClick={undefined} type="button" tabIndex={-1} icon={icon} className={cn("max-w-full", className)}>
          {face}
        </Button>
      </span>
    </span>
  );
}

export default OutcomeButton;
