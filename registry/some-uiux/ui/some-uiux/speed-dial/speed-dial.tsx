"use client";
/** @registry name="speed-dial" type="ui" title="Speed dial" description="A floating action button that fans out a few related actions: up, down, left or right, with labels beside them or as tooltips. Opens on click or hover, arrow keys walk the actions, Escape and a click outside close it." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/speed-dial.tsx @9e4685e.
 *
 * SpeedDial: a round trigger (aria-haspopup="menu") and a menu of actions laid out from it toward `side`. The actions are
 * always in the DOM, so they can transition; while closed the menu is `inert` and invisible. Opening with the keyboard
 * (Enter, Space, or the arrow that points toward `side`) moves focus to the nearest action; the arrows along the axis walk
 * the actions (wrapping), Home and End jump, Escape closes and returns focus to the trigger, Tab closes and moves on.
 * Choosing an action closes the dial. `activation="hover"` also opens it while a mouse rests on it and closes it shortly
 * after the mouse leaves; touch and keyboard still use the trigger. Motion: the actions pop out from the trigger one after
 * another (30ms apart, --su-dur, ease-out) and fold back in reverse; the plus turns into a cross. Reduced motion: they fade.
 */

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Tooltip } from "../tooltip";

export type SpeedDialSide = "top" | "bottom" | "left" | "right";

export interface SpeedDialAction {
  id: string;
  /** Names the action: shown beside it (`labels="visible"`) or as its tooltip, and always its accessible name. */
  label: string;
  icon: ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  /** "danger" draws the action in red. */
  tone?: "default" | "danger";
}

export interface SpeedDialProps {
  /** Actions, nearest the trigger first. Three to six read best. */
  actions: SpeedDialAction[];
  /** Which way the actions fan out. Default "top". */
  side?: SpeedDialSide;
  /**
   * "visible" puts a label chip beside each action (top and bottom only); "tooltip" shows it on hover and focus.
   * Left and right dials always use tooltips. Default "visible".
   */
  labels?: "visible" | "tooltip";
  /** Which side of the actions the visible labels sit on. Default "start" (to the left in a left-to-right page). */
  labelSide?: "start" | "end";
  /** "hover" also opens it while a mouse rests on it. Default "click". */
  activation?: "click" | "hover";
  /** Accessible name and tooltip-free title of the trigger. Default "Quick actions". */
  label?: string;
  /** Trigger icon. Default a plus that turns into a cross when open. Pass your own to keep it still. */
  icon?: ReactNode;
  /** "md": a 48px trigger and 40px actions; "sm": 40px and 32px. Default "md". */
  size?: "sm" | "md";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
}

const SIZE = {
  sm: { fab: 40, action: 32, gap: 8, icon: "[&_svg]:size-4", actionIcon: "[&_svg]:size-3.5" },
  md: { fab: 48, action: 40, gap: 10, icon: "[&_svg]:size-5", actionIcon: "[&_svg]:size-4" },
} as const;

/** Where the menu sits relative to the trigger, and which way an action slides in from. */
const MENU: Record<SpeedDialSide, string> = {
  top: "bottom-full flex-col-reverse",
  bottom: "top-full flex-col",
  left: "right-full top-1/2 -translate-y-1/2 flex-row-reverse",
  right: "left-full top-1/2 -translate-y-1/2 flex-row",
};
const FROM: Record<SpeedDialSide, string> = {
  top: "translate-y-2",
  bottom: "-translate-y-2",
  left: "translate-x-2",
  right: "-translate-x-2",
};

/** The arrow keys that walk away from the trigger and back toward it. */
export function dialKeys(side: SpeedDialSide, rtl = false): { out: string; back: string } {
  if (side === "top") return { out: "ArrowUp", back: "ArrowDown" };
  if (side === "bottom") return { out: "ArrowDown", back: "ArrowUp" };
  const leftward = (side === "left") !== rtl;
  return leftward ? { out: "ArrowLeft", back: "ArrowRight" } : { out: "ArrowRight", back: "ArrowLeft" };
}

/** Next enabled index from `from` by `step` (wrapping), or -1 when none is enabled. */
export function nextEnabled(disabled: boolean[], from: number, step: 1 | -1): number {
  const n = disabled.length;
  for (let k = 1; k <= n; k++) {
    const i = (((from + step * k) % n) + n) % n;
    if (!disabled[i]) return i;
  }
  return -1;
}

const Plus = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M10 4v12M4 10h12" />
  </svg>
);

/** Floating action button that fans out a few related actions. */
export function SpeedDial({
  actions,
  side = "top",
  labels = "visible",
  labelSide = "start",
  activation = "click",
  label = "Quick actions",
  icon,
  size = "md",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  className,
}: SpeedDialProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = (openProp ?? own) && !disabled;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const focusOnOpen = useRef<number | null>(null);
  const id = useId();
  const s = SIZE[size];
  const vertical = side === "top" || side === "bottom";
  const showLabels = labels === "visible" && vertical;
  const disabledFlags = actions.map((a) => !!a.disabled);

  const setOpen = useCallback(
    (v: boolean) => {
      if (openProp === undefined) setOwn(v);
      onOpenChange?.(v);
    },
    [openProp, onOpenChange],
  );

  // Focus the requested action once the menu is no longer inert.
  useEffect(() => {
    if (!open || focusOnOpen.current === null) return;
    const i = focusOnOpen.current;
    focusOnOpen.current = null;
    items.current[i]?.focus({ preventScroll: true });
  }, [open]);

  // Outside press closes; so does focus leaving the dial (Tab away, a click elsewhere that takes focus).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onFocusIn = (e: FocusEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open, setOpen]);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const openAndFocus = (i: number) => {
    if (i < 0) return;
    if (open) items.current[i]?.focus({ preventScroll: true });
    else {
      focusOnOpen.current = i;
      setOpen(true);
    }
  };

  const rtl = () => !!root.current && getComputedStyle(root.current).direction === "rtl";

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const { out } = dialKeys(side, rtl());
    if (e.key === out) {
      e.preventDefault();
      openAndFocus(nextEnabled(disabledFlags, -1, 1));
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = items.current.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const { out, back } = dialKeys(side, rtl());
    let to = -1;
    if (e.key === out) to = nextEnabled(disabledFlags, at, 1);
    else if (e.key === back) to = nextEnabled(disabledFlags, at, -1);
    else if (e.key === "Home") to = nextEnabled(disabledFlags, -1, 1);
    else if (e.key === "End") to = nextEnabled(disabledFlags, actions.length, -1);
    else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      trigger.current?.focus();
      return;
    } else if (e.key === "Tab") {
      // Leave from the trigger, so Tab lands on whatever follows the dial and Shift+Tab on what precedes it.
      trigger.current?.focus();
      setOpen(false);
      return;
    }
    if (to < 0) return;
    e.preventDefault();
    items.current[to]?.focus();
  };

  const select = (a: SpeedDialAction) => {
    if (a.disabled) return;
    const hadFocus = root.current?.contains(document.activeElement);
    setOpen(false);
    if (hadFocus) trigger.current?.focus({ preventScroll: true });
    a.onSelect?.();
  };

  const hoverIn = (e: ReactPointerEvent) => {
    if (activation !== "hover" || e.pointerType !== "mouse" || disabled) return;
    clearTimeout(hoverTimer.current);
    if (!open) hoverTimer.current = setTimeout(() => setOpen(true), 120);
  };
  const hoverOut = (e: ReactPointerEvent) => {
    if (activation !== "hover" || e.pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      if (!root.current?.contains(document.activeElement) || !document.activeElement?.matches(":focus-visible")) setOpen(false);
    }, 280);
  };

  // Center the action column (or row) on the trigger; the labels hang off the far side.
  const inset = (s.fab - s.action) / 2;
  const labelsAtStart = labelSide === "start";
  const menuStyle: CSSProperties = vertical
    ? { [labelsAtStart ? "insetInlineEnd" : "insetInlineStart"]: inset, gap: s.gap, paddingBlock: s.gap }
    : { gap: s.gap, paddingInline: s.gap };

  const menuId = `${id}-menu`;
  const n = actions.length;

  return (
    <div
      ref={root}
      data-state={open ? "open" : "closed"}
      onPointerEnter={hoverIn}
      onPointerLeave={hoverOut}
      className={cn("relative inline-flex", className)}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={disabled}
        onClick={(e) => {
          clearTimeout(hoverTimer.current);
          // A keyboard click (detail 0) lands on the nearest action; a pointer click leaves focus on the trigger.
          if (!open && e.detail === 0) openAndFocus(nextEnabled(disabledFlags, -1, 1));
          else setOpen(!open);
        }}
        onKeyDown={onTriggerKey}
        style={{ width: s.fab, height: s.fab }}
        className={cn(
          "relative z-[1] grid flex-none cursor-pointer place-items-center rounded-full",
          "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))]",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.16),0_8px_20px_-6px_rgb(0_0_0/0.35)]",
          "transition-[scale,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) not-disabled:hover:bg-[color:var(--su-accent,var(--primary))]/90 not-disabled:active:scale-[.96]",
          "disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
          s.icon,
          focusRing,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "grid place-items-center transition-[rotate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
            !icon && open && "rotate-45",
          )}
        >
          {icon ?? <Plus />}
        </span>
      </button>

      <div
        id={menuId}
        role="menu"
        aria-label={label}
        aria-orientation={vertical ? "vertical" : "horizontal"}
        inert={!open}
        onKeyDown={onMenuKey}
        style={menuStyle}
        className={cn("absolute z-10 flex", MENU[side], vertical && (labelsAtStart ? "items-end" : "items-start"), !open && "pointer-events-none")}
      >
        {actions.map((a, i) => {
          // Nearest first on the way out; on the way back the farthest leaves first.
          const delay = open ? i * 30 : (n - 1 - i) * 20;
          const item = (
            <button
              key={a.id}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              aria-label={showLabels ? undefined : a.label}
              aria-disabled={a.disabled || undefined}
              onClick={() => select(a)}
              style={{ transitionDelay: `${delay}ms` }}
              className={cn(
                "group/sd flex cursor-pointer items-center gap-2.5 rounded-full outline-none aria-disabled:cursor-not-allowed",
                !labelsAtStart && "flex-row-reverse",
                // Visibility switches on at once (so the nearest action can take focus right away) and off at the end of the exit.
                "duration-(--su-dur) ease-(--su-ease-out)",
                open
                  ? "visible translate-x-0 translate-y-0 scale-100 opacity-100 transition-[opacity,translate,scale]"
                  : cn("invisible scale-75 opacity-0 transition-[opacity,translate,scale,visibility]", FROM[side]),
                "motion-reduce:translate-x-0 motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:[transition-delay:0ms!important]",
              )}
            >
              {showLabels && (
                <span
                  className={cn(
                    "rounded-[8px] bg-popover px-2 py-1 text-[12.5px] leading-4 font-medium whitespace-nowrap text-popover-foreground",
                    "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_4px_12px_-4px_rgb(0_0_0/0.2)]",
                    "group-aria-disabled/sd:opacity-50",
                    a.tone === "danger" && "text-red-700 dark:text-red-300",
                  )}
                >
                  {a.label}
                </span>
              )}
              <span
                aria-hidden="true"
                style={{ width: s.action, height: s.action }}
                className={cn(
                  "grid flex-none place-items-center rounded-full bg-popover text-foreground",
                  "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_6px_16px_-6px_rgb(0_0_0/0.3)]",
                  "transition-[background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out)",
                  "group-hover/sd:bg-[color-mix(in_srgb,var(--muted)_70%,var(--popover))] group-aria-disabled/sd:opacity-50 group-aria-disabled/sd:group-hover/sd:bg-popover",
                  "group-focus-visible/sd:outline-solid group-focus-visible/sd:outline-2 group-focus-visible/sd:outline-offset-2 group-focus-visible/sd:outline-ring",
                  a.tone === "danger" && "text-red-700 dark:text-red-300",
                  s.actionIcon,
                )}
              >
                {a.icon}
              </span>
            </button>
          );
          return showLabels ? (
            item
          ) : (
            <Tooltip key={a.id} content={a.label} side={vertical ? (labelsAtStart ? "left" : "right") : "top"} disabled={!open}>
              {item}
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}

export default SpeedDial;
