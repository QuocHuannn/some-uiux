"use client";
/** @registry part-of="data-grid" */
// Original some-uiux design: the floating editor of a grid cell, anchored to the cell itself (not a trigger), with the
// dismiss hooks the grid editors need (stand-in for the anchored popover the upstream tablecn grid uses, @95bb8b1).

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FLOAT_FADE, FLOAT_SURFACE, useFloating } from "@/components/ui/some-uiux/use-floating";
import { cn } from "@/lib/some-uiux/utils";

const TABBABLE = "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

/** A cancellable notice passed to the dismiss hooks: call `preventDefault()` to keep the default from running. */
export interface DataGridPopoverEvent {
  target: EventTarget | null;
  defaultPrevented: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
}

function hookEvent(target: EventTarget | null, source?: Event): DataGridPopoverEvent {
  const e: DataGridPopoverEvent = {
    target,
    defaultPrevented: false,
    preventDefault: () => {
      e.defaultPrevented = true;
    },
    stopPropagation: () => source?.stopPropagation(),
  };
  return e;
}

export interface DataGridPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  side?: "top" | "bottom";
  /** Gap to the anchor, px; negative overlaps it. Default 0. */
  sideOffset?: number;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  /** Escape while open. Default: close. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** A press outside the panel. Default: close. */
  onPointerDownOutside?: (event: DataGridPopoverEvent) => void;
  /** Once placed. Default: focus the first control in the panel. */
  onOpenAutoFocus?: (event: DataGridPopoverEvent) => void;
  /** After it closes. Default: nothing (the grid moves focus itself). */
  onCloseAutoFocus?: (event: DataGridPopoverEvent) => void;
  onKeyDown?: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
}

/**
 * Renders an invisible box over its positioned parent (the cell) as the anchor, and the panel in a portal next to it.
 * The panel gets `--su-anchor-width` (the cell width) for `min-w-(--su-anchor-width)`.
 */
export function DataGridPopover({
  open,
  onOpenChange,
  children,
  side = "bottom",
  sideOffset = 0,
  className,
  style,
  "aria-label": label,
  onEscapeKeyDown,
  onPointerDownOutside,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onKeyDown,
}: DataGridPopoverProps) {
  const {
    triggerRef,
    floatingRef,
    portalHost,
    ready,
    closing,
    style: placed,
  } = useFloating<HTMLDivElement, HTMLDivElement>({ open, side, align: "start", offset: sideOffset, margin: 4 });
  const hooks = useRef({ onOpenChange, onEscapeKeyDown, onPointerDownOutside, onOpenAutoFocus, onCloseAutoFocus });
  useEffect(() => {
    hooks.current = { onOpenChange, onEscapeKeyDown, onPointerDownOutside, onOpenAutoFocus, onCloseAutoFocus };
  });

  useEffect(() => {
    if (!ready) return;
    const panel = floatingRef.current;
    const e = hookEvent(panel);
    hooks.current.onOpenAutoFocus?.(e);
    if (!e.defaultPrevented && panel) (panel.querySelector<HTMLElement>(TABBABLE) ?? panel).focus({ preventScroll: true });
  }, [ready, floatingRef]);

  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open) hooks.current.onCloseAutoFocus?.(hookEvent(null));
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      const target = event.composedPath?.()[0] ?? event.target;
      if (target instanceof Node && floatingRef.current?.contains(target)) return;
      // Presses inside another floating layer opened from this panel (a nested menu, a dialog) do not dismiss.
      if (target instanceof Element && target.closest("[data-su-menu], [data-su-dialog]")) return;
      const e = hookEvent(target, event);
      hooks.current.onPointerDownOutside?.(e);
      if (!e.defaultPrevented) hooks.current.onOpenChange(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      hooks.current.onEscapeKeyDown?.(event);
      if (!event.defaultPrevented) {
        event.preventDefault();
        hooks.current.onOpenChange(false);
      }
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, floatingRef]);

  // The cell's width, measured before the panel is first placed and kept current while it is open.
  const [anchorWidth, setAnchorWidth] = useState<number>();
  useLayoutEffect(() => {
    const anchor = triggerRef.current;
    if (!open || !anchor) return;
    const measure = () => setAnchorWidth(anchor.offsetWidth);
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(anchor);
    return () => ro?.disconnect();
  }, [open, triggerRef]);

  return (
    <>
      <div ref={triggerRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      {portalHost &&
        createPortal(
          <div
            ref={floatingRef}
            role="dialog"
            aria-label={label}
            tabIndex={-1}
            data-grid-cell-editor=""
            data-state={closing ? "closed" : "open"}
            style={{ ...placed, ...style, ["--su-anchor-width" as string]: anchorWidth ? `${anchorWidth}px` : undefined }}
            onKeyDown={onKeyDown}
            className={cn("z-[60] overflow-auto overscroll-contain outline-none", FLOAT_SURFACE, FLOAT_FADE, className)}
          >
            {children}
          </div>,
          portalHost,
        )}
    </>
  );
}
