"use client";
/** @registry name="blocked-button" type="ui" title="Blocked Button" description="A button that is not ready yet, and says why. It stays focusable, shows the first reason on hover and focus, and when pressed takes you to the field that needs work and carries the reason there. The hint goes the moment it is fixed." */
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/disabled-reason/disabled-reason.tsx at 5752467.
   Rewritten for some-uiux; the behaviour is in use-blockers.tsx. */

import { cn } from "@/lib/some-uiux/utils";
import { Button, type ButtonProps } from "../button";
import { joinHandlers, useBlockers, type Blocker, type BlockerEntry } from "./use-blockers";

export type { Blocker, BlockerEntry } from "./use-blockers";

export interface BlockedButtonProps extends Omit<ButtonProps, "disabled" | "ref"> {
  /** What is in the way, in the order to fix it. Falsy entries are skipped; an empty list makes it a normal button. */
  blockers: readonly BlockerEntry[];
  /** Called when it is pressed while blocked, with the reason that was shown. */
  onBlocked?: (blocker: Blocker) => void;
  /** Read out when the last reason goes away after a press. Default "Ready". */
  readyText?: string;
}

/**
 * A Button that explains itself instead of going grey and silent. While `blockers` has entries it is aria-disabled, never
 * disabled: Tab reaches it, its description holds the first reason, and a press (or Enter in a field of its form) goes to
 * the control that fixes it. Once the list is empty it is a plain Button.
 */
export function BlockedButton({ blockers, onBlocked, readyText, variant = "primary", iconRight, className, onClick, loading, "aria-describedby": describedBy, ...rest }: BlockedButtonProps) {
  const { blocked, attempt, controlProps, hint } = useBlockers({ blockers, onBlocked, readyText });
  return (
    <>
      <Button
        data-slot="blocked-button"
        data-blocked={blocked || undefined}
        loading={loading}
        {...rest}
        {...controlProps}
        {...joinHandlers(rest, controlProps)}
        aria-describedby={[describedBy, controlProps["aria-describedby"]].filter(Boolean).join(" ") || undefined}
        variant={blocked ? "secondary" : variant}
        onClick={(e) => {
          if (attempt()) return e.preventDefault();
          onClick?.(e);
        }}
        className={cn("relative", blocked && "cursor-help bg-transparent text-muted-foreground shadow-none dark:bg-transparent", className)}
        iconRight={
          <>
            {iconRight}
            {/* The dashed edge lies over the button, so its size is the same in both states. */}
            <span className={cn("pointer-events-none absolute inset-0 rounded-[inherit] border border-dashed border-foreground/35 transition-opacity duration-(--su-dur) motion-reduce:transition-none", !blocked && "opacity-0")} />
          </>
        }
      />
      {hint}
    </>
  );
}

export default BlockedButton;
