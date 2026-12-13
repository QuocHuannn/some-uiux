"use client";
/** @registry name="split-button" type="ui" title="Split button" description="One button that does the usual thing at once, joined to a chevron that opens the other ways to do it: Run ▾, Save ▾, Send ▾. Menu rows can be actions, links, toggles or a choice that changes what the main button does." */

/**
 * Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#combo-button.html @3fe7293.
 * Rewritten for the kit on Button and Dropdown: keyboard, focus and positioning come from Menu.
 */

import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from "../button";
import { Dropdown, DropdownIconButton, type DropdownItem, type DropdownSection } from "../dropdown";
import type { MenuSelectEvent } from "../menu";

export type SplitButtonVariant = Exclude<ButtonVariant, "quiet">;

export interface SplitButtonProps extends Omit<ButtonProps, "children" | "iconRight" | "variant" | "onSelect"> {
  /** Label of the main button. */
  children: ReactNode;
  /** Rows of the menu: actions, links, toggles, radio rows, submenus, in sections or flat (Dropdown rows). */
  items: DropdownItem[] | DropdownSection[];
  /** A menu row was picked. For links, event.preventDefault() cancels the navigation. */
  onSelect?: (item: DropdownItem, event: MenuSelectEvent) => void;
  variant?: SplitButtonVariant;
  /** Names the chevron, its tooltip and the menu. Default "More options"; say what they are ("More run options"). */
  menuLabel?: string;
  /** Turns off only the chevron; the main button keeps working. `disabled` turns off both. */
  menuDisabled?: boolean;
  /** Menu edge aligned to the split button. Default "end" (under the chevron). */
  align?: "start" | "end";
  /** Preferred side; "auto" (default) opens toward the side with more room. */
  side?: "top" | "bottom" | "auto";
  /** Menu width in px, or "trigger" to match the chevron. Default: the content width, 200 to 320px. */
  menuWidth?: number | "trigger";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Classes on the wrapper; `buttonClassName` goes on the main button. */
  className?: string;
  buttonClassName?: string;
}

const CHEVRON_SIZE: Record<ButtonSize, string> = { xs: "size-3", sm: "size-3.5", md: "size-4", lg: "size-[17px]" };

// The seam between the two halves. Chips with a ring (secondary, destructive) draw it with the chevron's own ring;
// the others get a hairline, inset on ghost so it reads as a toolbar divider.
const SEAM: Record<SplitButtonVariant, string> = {
  primary:
    "before:absolute before:inset-y-0 before:left-0 before:w-px before:bg-[color-mix(in_srgb,var(--su-accent-foreground,var(--primary-foreground))_24%,transparent)] disabled:before:hidden",
  secondary: "",
  destructive: "",
  ghost: "before:absolute before:inset-y-1.5 before:left-0 before:w-px before:bg-border",
};

// The chevron stays in its hover look while the menu is open.
const OPEN: Record<SplitButtonVariant, string> = {
  primary: "aria-expanded:bg-[color:var(--su-accent,var(--primary))]/90",
  secondary: "aria-expanded:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] dark:aria-expanded:bg-muted",
  destructive: "aria-expanded:bg-red-500/[0.13] dark:aria-expanded:bg-red-500/18",
  ghost: "aria-expanded:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] aria-expanded:text-foreground",
};

const Chevron = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    className={cn("transition-[rotate] duration-(--su-dur-fast) ease-(--su-ease-out) in-aria-expanded:rotate-180 motion-reduce:transition-none", className)}
  >
    <path d="M4.5 6.5L8 10l3.5-3.5" />
  </svg>
);

/**
 * A main action and a menu of related ones in one control. The main button acts at once (Enter, Space or a click);
 * the chevron is a separate Tab stop that opens the menu (Enter, Space, ↓ or ↑), with Menu's arrows, typeahead,
 * submenus and Escape back to the chevron. While `loading`, the main button keeps focus and ignores clicks and the
 * chevron stays reachable but does not open.
 */
export function SplitButton({
  children,
  items,
  onSelect,
  variant = "primary",
  size = "md",
  menuLabel = "More options",
  menuDisabled = false,
  align = "end",
  side = "auto",
  menuWidth,
  open,
  onOpenChange,
  disabled,
  loading,
  className,
  buttonClassName,
  ...rest
}: SplitButtonProps) {
  const busy = Boolean(loading);
  // Keys that would open the menu; Tab and the rest pass through.
  const blockOpen = (e: { key?: string; preventDefault(): void }) => {
    if (!busy) return;
    if (e.key === undefined || e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp") e.preventDefault();
  };

  return (
    <div data-slot="split-button" className={cn("inline-flex max-w-full flex-none items-stretch", className)}>
      <Button
        variant={variant}
        size={size}
        disabled={disabled}
        loading={loading}
        // Shrinks in a narrow row: the label ends in "…" rather than pushing the chevron out.
        // The focused half sits above the other, so its focus ring is not cut where they meet.
        className={cn(
          "relative min-w-0 flex-initial rounded-r-none focus-visible:z-10 [&>span.relative]:min-w-0 [&>span.relative]:truncate",
          // Ghost labels read as an action, not as dimmed text: full ink, the chevron stays muted.
          variant === "ghost" && "pr-2.5 text-foreground",
          buttonClassName,
        )}
        {...rest}
      >
        {children}
      </Button>
      <Dropdown
        aria-label={menuLabel}
        items={items}
        onSelect={onSelect}
        align={align}
        side={side}
        width={menuWidth}
        open={open}
        onOpenChange={onOpenChange}
        trigger={
          <DropdownIconButton
            variant={variant}
            size={size}
            aria-label={menuLabel}
            tooltip={menuLabel}
            disabled={disabled || menuDisabled}
            aria-disabled={busy || undefined}
            onClick={blockOpen}
            onKeyDown={blockOpen}
            icon={<Chevron className={cn(CHEVRON_SIZE[size], variant === "secondary" && "text-muted-foreground")} />}
            className={cn("relative rounded-l-none focus-visible:z-10", SEAM[variant], OPEN[variant], busy && "cursor-progress opacity-50")}
          />
        }
      />
    </div>
  );
}

export default SplitButton;
