"use client";
/** @registry name="floating-button-group" type="ui" title="Floating Button Group" description="A toolbar of separate soft buttons in a quiet or raised tray: one shared highlight morphs from button to button as the pointer or arrow keys move, settles darker while pressed, and fades when the pointer leaves. Separators, mode buttons (aria-pressed), labels that change without resizing, and tooltips with shortcut hints for icon-only buttons." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/floating-button-group/floating-button-group.tsx via https://uiarc.dev/r/floating-button-group.json (fetched 2026-12-15).

/**
 * FloatingButtonGroup: a role="toolbar" with one Tab stop (roving tabindex). Arrow keys along the orientation move
 * between the enabled buttons and wrap, Home and End jump to the ends, Enter and Space act. One highlight is the
 * toolbar's only hover and focus fill: it morphs in position and size to the button under the pointer (gliding on the
 * indicator spring), lands at once for keyboard moves, sinks a little while a button is pressed, and fades when the
 * pointer leaves. Buttons with `pressed` keep a quiet tint while their mode is on. Every label an item can show
 * (`reserveLabels`) is laid out invisibly in one cell, so "Share" can become "Copied" and nothing moves. Icon-only
 * buttons are named by their label and show it in a tooltip, with the shortcut hint when given (the key itself is not
 * bound here). A row wider than its container scrolls sideways inside the tray. Reduced motion: the highlight jumps,
 * labels swap at once.
 */

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn, localRect } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, useIndicator } from "@/lib/some-uiux/motion";
import { Tooltip } from "../tooltip";

export type FloatingButtonGroupVariant = "muted" | "floating";
export type FloatingButtonGroupSize = "sm" | "md";
export type FloatingButtonGroupOrientation = "horizontal" | "vertical";

export interface FloatingButtonGroupAction {
  type?: "action";
  /** Stable key, also passed to onAction. */
  id: string;
  /** Visible label, and the accessible name when only the icon shows. */
  label: string;
  icon?: ReactNode;
  /** Only the icon; the label moves into a tooltip. Overrides the group's iconOnly. */
  iconOnly?: boolean;
  onSelect?: () => void;
  /** Stays focusable, does nothing. */
  disabled?: boolean;
  /** A mode it switches on (Present, Lock): sets aria-pressed and keeps a quiet tint while on. */
  pressed?: boolean;
  /** A hint shown in the tooltip, e.g. "⌘Z". Not bound by the component. */
  shortcut?: string;
  /** Other labels it can switch to, e.g. ["Copied"]; the button keeps the widest width. */
  reserveLabels?: readonly string[];
}

export interface FloatingButtonGroupSeparator {
  type: "separator";
  id?: string;
}

export type FloatingButtonGroupItem = FloatingButtonGroupAction | FloatingButtonGroupSeparator;

export interface FloatingButtonGroupProps {
  items: readonly FloatingButtonGroupItem[];
  /** Names the toolbar, e.g. "Board actions". */
  label: string;
  /** "muted" sits quietly on a page; "floating" raises the tray with a shadow, for a toolbar over content. Default "muted". */
  variant?: FloatingButtonGroupVariant;
  /** 28px or 32px buttons (36 / 40 on touch screens). Default "md". */
  size?: FloatingButtonGroupSize;
  orientation?: FloatingButtonGroupOrientation;
  /** Every item shows only its icon. Items with their own iconOnly win. */
  iconOnly?: boolean;
  /** Side of the tooltips. Default top for a row, right for a column. */
  tooltipSide?: "top" | "bottom" | "left" | "right";
  /** Called with the item id after the item's own onSelect. */
  onAction?: (id: string) => void;
  className?: string;
}

const isAction = (item: FloatingButtonGroupItem): item is FloatingButtonGroupAction => item.type !== "separator";

export function FloatingButtonGroup({ items, label, variant = "muted", size = "md", orientation = "horizontal", iconOnly: groupIconOnly = false, tooltipSide, onAction, className }: FloatingButtonGroupProps) {
  const tray = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLButtonElement>());
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [pressing, setPressing] = useState(false);
  const [tabStop, setTabStop] = useState<string | null>(null);

  const actions = items.filter(isAction);
  const byId = new Map(actions.map((a) => [a.id, a]));
  const enabled = (id: string | null) => !!id && !!byId.get(id) && !byId.get(id)?.disabled;
  // The pointer wins over keyboard focus while it is in the tray; a disabled item under the pointer hands back to focus.
  const activeId = enabled(hoverId) ? hoverId : focusId && byId.has(focusId) ? focusId : null;
  const stop = enabled(tabStop) ? tabStop : (actions.find((a) => !a.disabled)?.id ?? null);
  const vertical = orientation === "vertical";
  const side = tooltipSide ?? (vertical ? "right" : "top");
  const idsKey = actions.map((a) => a.id).join("|");

  const { ref: hiRef, place } = useIndicator<HTMLSpanElement>();
  const shown = useRef<string | null>(null);
  /** Arrow keys, Home and End land the highlight at once; only pointer moves glide. */
  const keyboardMove = useRef(false);

  const placeOn = (id: string | null, instant: boolean) => {
    const root = tray.current;
    const node = id ? nodes.current.get(id) : undefined;
    if (!root || !node) return false;
    const r = localRect(node, root);
    // The highlight lives in the tray's scrolled content, so a row that scrolls sideways adds its scroll offset.
    place({ x: r.left - root.clientLeft + root.scrollLeft, y: r.top - root.clientTop + root.scrollTop, w: r.width, h: r.height }, instant);
    return true;
  };

  useLayoutEffect(() => {
    const ok = placeOn(activeId, !shown.current || keyboardMove.current);
    shown.current = ok ? activeId : null;
    // placeOn reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  // A late font or a reflow moves the buttons; the highlight follows without travel. A row that scrolls fades the edge
  // where more buttons wait (physical sides, so it holds in right-to-left too), written straight to the tray's style.
  useEffect(() => {
    const root = tray.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const fade = () => {
      const hidden = root.scrollWidth - root.clientWidth;
      const x = root.scrollLeft;
      const rtl = getComputedStyle(root).direction === "rtl";
      // LTR scrolls 0..hidden; RTL scrolls -hidden..0.
      const left = hidden > 1 && (rtl ? -x < hidden - 1 : x > 1);
      const right = hidden > 1 && (rtl ? x < -1 : x < hidden - 1);
      // Only while it overflows: a mask would also clip the floating tray's shadow.
      root.style.maskImage = left || right ? `linear-gradient(to right, transparent, #000 ${left ? 28 : 0}px, #000 calc(100% - ${right ? 28 : 0}px), transparent)` : "";
    };
    const ro = new ResizeObserver(() => {
      if (shown.current) placeOn(shown.current, true);
      fade();
    });
    ro.observe(root);
    nodes.current.forEach((n) => ro.observe(n));
    root.addEventListener("scroll", fade, { passive: true });
    fade();
    return () => {
      ro.disconnect();
      root.removeEventListener("scroll", fade);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  // A native listener: React bubbles pointer events through portals, so moving onto a tooltip would not count as leaving.
  useEffect(() => {
    const root = tray.current;
    if (!root) return;
    const leave = () => {
      setHoverId(null);
      setPressing(false);
    };
    root.addEventListener("pointerleave", leave);
    return () => root.removeEventListener("pointerleave", leave);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = Array.from(tray.current?.querySelectorAll<HTMLButtonElement>("[data-fbg-item]") ?? []);
    const i = all.findIndex((n) => n === document.activeElement);
    if (i < 0) return;
    const rtl = !vertical && getComputedStyle(tray.current!).direction === "rtl";
    const next = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    const prev = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    const usable = (n: HTMLButtonElement) => n.getAttribute("aria-disabled") !== "true";
    let target: HTMLButtonElement | undefined;
    if (e.key === "Home") target = all.find(usable);
    else if (e.key === "End") target = [...all].reverse().find(usable);
    else if (e.key === next || e.key === prev) {
      const step = e.key === next ? 1 : -1;
      for (let k = 1; k <= all.length; k++) {
        const c = all[(((i + step * k) % all.length) + all.length) % all.length]!;
        if (usable(c)) {
          target = c;
          break;
        }
      }
    } else return;
    e.preventDefault();
    if (!target) return;
    // The keyboard takes the highlight back until the pointer moves again.
    keyboardMove.current = true;
    setHoverId(null);
    target.focus();
  };

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (tray.current?.contains(e.relatedTarget as Node | null)) return;
    setFocusId(null);
    setPressing(false);
  };

  const md = size === "md";
  const floating = variant === "floating";

  return (
    <div
      ref={tray}
      role="toolbar"
      aria-label={label}
      aria-orientation={orientation}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      className={cn(
        "relative isolate inline-flex max-w-full flex-none flex-nowrap",
        // A row longer than its container scrolls inside the tray (focus brings each button into view) instead of the page.
        vertical
          ? "flex-col items-stretch"
          : "items-center overflow-x-auto overscroll-x-contain scroll-px-7 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        md ? "gap-1 rounded-[12px] p-1" : "gap-[3px] rounded-[10px] p-[3px]",
        floating
          ? "bg-popover text-muted-foreground shadow-[0_0_0_1px_var(--border),0_12px_32px_-12px_rgb(0_0_0/0.22),0_2px_6px_-2px_rgb(0_0_0/0.08)] dark:shadow-[0_0_0_1px_var(--border),0_12px_32px_-10px_rgb(0_0_0/0.6)]"
          : "bg-[color-mix(in_srgb,var(--foreground)_4.5%,transparent)] text-muted-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_4%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]",
        className,
      )}
    >
      <MotionStyle />
      {/* The highlight paints above the buttons' own fill (a pressed tint) and below their content. */}
      <span
        ref={hiRef}
        aria-hidden="true"
        data-on={activeId ? "" : undefined}
        data-pressing={pressing && activeId ? "" : undefined}
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-[1] opacity-0 transition-[opacity,scale,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) data-[on]:opacity-100 motion-reduce:transition-none",
          md ? "rounded-[8px]" : "rounded-[7px]",
          "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] data-[pressing]:scale-[.965] data-[pressing]:bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)] motion-reduce:data-[pressing]:scale-100",
          "dark:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)] dark:data-[pressing]:bg-[color-mix(in_srgb,var(--foreground)_16%,transparent)]",
        )}
      />
      {items.map((item, position) => {
        if (!isAction(item))
          return (
            <span
              key={item.id ?? `separator-${position}`}
              role="separator"
              aria-orientation={vertical ? "horizontal" : "vertical"}
              className={cn("flex-none self-center rounded-full bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)]", vertical ? (md ? "my-0.5 h-px w-4" : "my-0.5 h-px w-3.5") : md ? "mx-0.5 h-4 w-px" : "mx-0.5 h-3.5 w-px")}
            />
          );
        const { id, label: itemLabel, icon, onSelect, disabled = false, pressed, shortcut, reserveLabels = [] } = item;
        const only = !!icon && (item.iconOnly ?? groupIconOnly);
        const ghosts = only ? [] : Array.from(new Set([itemLabel, ...reserveLabels]));
        const button = (
          <button
            ref={(n) => {
              if (n) nodes.current.set(id, n);
              else nodes.current.delete(id);
            }}
            type="button"
            data-fbg-item=""
            data-active={activeId === id ? "" : undefined}
            aria-label={only ? itemLabel : undefined}
            aria-pressed={pressed}
            aria-disabled={disabled || undefined}
            tabIndex={stop === id ? 0 : -1}
            onPointerMove={(e) => {
              if (e.pointerType === "mouse" || e.pointerType === "pen") {
                keyboardMove.current = false;
                setHoverId(id);
              }
            }}
            onPointerDown={(e) => {
              if (disabled || e.button !== 0) return;
              keyboardMove.current = false;
              setHoverId(id);
              setPressing(true);
            }}
            onPointerUp={() => setPressing(false)}
            onPointerCancel={() => setPressing(false)}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !e.repeat && !disabled) setPressing(true);
            }}
            onKeyUp={(e) => {
              if (e.key === "Enter" || e.key === " ") setPressing(false);
            }}
            onFocus={(e) => {
              setTabStop(id);
              let keyboard = false;
              try {
                keyboard = e.currentTarget.matches(":focus-visible");
              } catch {
                keyboard = false;
              }
              setFocusId(keyboard ? id : null);
            }}
            onClick={() => {
              if (disabled) return;
              onSelect?.();
              onAction?.(id);
            }}
            className={cn(
              "inline-flex flex-none cursor-pointer items-center justify-center font-medium whitespace-nowrap select-none touch-manipulation",
              "transition-[color,background-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
              "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              md ? "h-8 min-w-8 rounded-[8px] px-3 text-[13.5px] pointer-coarse:h-10 pointer-coarse:min-w-10" : "h-7 min-w-7 rounded-[7px] px-2.5 text-[12.5px] pointer-coarse:h-9 pointer-coarse:min-w-9",
              icon && !only && (md ? "ps-2.5" : "ps-2"),
              only && (md ? "w-8 px-0 pointer-coarse:w-10" : "w-7 px-0 pointer-coarse:w-9"),
              vertical && !only && "w-full justify-start",
              vertical && only && "self-center",
              "data-[active]:text-foreground aria-pressed:text-foreground aria-pressed:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_11%,transparent)] dark:aria-pressed:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_22%,transparent)]",
              "aria-disabled:cursor-not-allowed aria-disabled:opacity-45",
            )}
          >
            <span className={cn("relative z-[2] inline-grid items-center", vertical ? "justify-items-start" : "justify-items-center")}>
              {ghosts.map((t) => (
                <span key={t} aria-hidden="true" className={cn("invisible col-start-1 row-start-1 inline-flex items-center whitespace-nowrap", md ? "gap-1.5" : "gap-1")}>
                  {icon && <span className={md ? "size-4" : "size-3.5"} />}
                  <span>{t}</span>
                </span>
              ))}
              <span className={cn("col-start-1 row-start-1 inline-flex items-center whitespace-nowrap", md ? "gap-1.5" : "gap-1")}>
                {icon && (
                  <span aria-hidden="true" className={cn("inline-flex flex-none [&>svg]:size-full", md ? "size-4" : "size-3.5")}>
                    {icon}
                  </span>
                )}
                {!only && <SwapText value={itemLabel}>{itemLabel}</SwapText>}
              </span>
            </span>
          </button>
        );
        // Tooltips wrap the button in an inline box; the highlight measures the button itself, so nothing shifts.
        if (!only && !shortcut) return <Fragment key={id}>{button}</Fragment>;
        return (
          <Tooltip
            key={id}
            side={side}
            className={vertical ? (only ? "self-center" : "flex") : undefined}
            content={
              <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
                {itemLabel}
                {shortcut && <kbd className="font-sans tabular-nums opacity-60">{shortcut}</kbd>}
              </span>
            }
          >
            {button}
          </Tooltip>
        );
      })}
    </div>
  );
}

export default FloatingButtonGroup;
