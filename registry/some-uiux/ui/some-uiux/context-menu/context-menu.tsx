"use client";
/** @registry name="context-menu" type="ui" title="Context menu" description="The menu under the pointer: right-click, Shift+F10 or the menu key, and a long press on touch. Built on Menu, so it has the same sections, checkable rows, submenus and typeahead." */

import { cloneElement, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactElement, type SyntheticEvent, type TouchEvent as ReactTouchEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Menu, type MenuProps } from "../menu";

/** How long a finger rests before the menu opens, and how far it may drift (px) before that counts as a scroll. */
export const LONG_PRESS_MS = 500;
export const LONG_PRESS_SLOP = 8;

export interface LongPress {
  start(x: number, y: number): void;
  move(x: number, y: number): void;
  cancel(): void;
  /** True while a press is counting down. */
  pending(): boolean;
}

/** A press that fires `fire(x, y)` after `delay` unless it ends, or drifts past `slop`, first. Pure, so it can be tested with fake timers. */
export function createLongPress(fire: (x: number, y: number) => void, delay = LONG_PRESS_MS, slop = LONG_PRESS_SLOP): LongPress {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let origin = { x: 0, y: 0 };
  const cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  return {
    start(x, y) {
      cancel();
      origin = { x, y };
      timer = setTimeout(() => {
        timer = null;
        fire(origin.x, origin.y);
      }, delay);
    },
    move(x, y) {
      if (timer !== null && Math.hypot(x - origin.x, y - origin.y) > slop) cancel();
    },
    cancel,
    pending: () => timer !== null,
  };
}

export interface ContextMenuProps extends Omit<MenuProps, "trigger" | "openOn" | "side" | "align" | "width"> {
  /** The region that opens the menu. One element: it is cloned with the handlers, so it must pass props and a ref to a DOM node. */
  children: ReactElement;
  /** Long press on touch and pen. Default true. */
  longPress?: boolean;
  /**
   * Peek: while the menu is open the region lifts out of the page, which blurs and dims behind it, and a long press
   * presses the region in as it charges. For messages, cards and photos where the menu is about one thing.
   */
  peek?: boolean;
}

/** Most the region presses in during a long press, and how far it lifts while peeking. */
const PRESS_SCALE = 0.965;
const LIFT_SCALE = 1.03;

/**
 * Peek layer, drawn straight into <body> under the menu panel (z 60): a blurred, dimmed backdrop and an inert copy of
 * the region at its place, lifted. The source is hidden while the copy stands in for it; focus never moves. The page
 * does not scroll under it, so the copy cannot drift from its source.
 * The peek (lift over a blurred page, press-in while charging) is adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu)
 * content/context-menu-peek/context-menu-peek.tsx @bbef4bc, rebuilt on the kit's Menu.
 */
function openPeek(source: HTMLElement) {
  const reduced = prefersReducedMotion();
  const box = source.getBoundingClientRect();
  const cs = getComputedStyle(source);
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.dataset.suPeek = "";
  layer.style.cssText = "position:fixed;inset:0;z-index:55;touch-action:none;overscroll-behavior:contain";
  const backdrop = document.createElement("div");
  // Forced colours would paint the dim as opaque Canvas and hide the page; keep it a dim there too.
  backdrop.style.cssText =
    "position:absolute;inset:0;background:color-mix(in oklab, var(--background) 45%, transparent);backdrop-filter:blur(10px) saturate(1.1);-webkit-backdrop-filter:blur(10px) saturate(1.1);forced-color-adjust:none";
  const copy = source.cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  copy.setAttribute("inert", "");
  copy.style.cssText += `;position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;margin:0;box-sizing:border-box;transform-origin:center;transform:scale(${LIFT_SCALE});color:${cs.color};font:${cs.font};direction:${cs.direction};box-shadow:0 18px 48px -12px rgb(0 0 0 / 0.35),0 4px 12px -4px rgb(0 0 0 / 0.18);pointer-events:none`;
  layer.append(backdrop, copy);
  document.body.append(layer);
  const prevOpacity = source.style.opacity;
  source.style.opacity = "0";
  const block = (e: Event) => e.preventDefault();
  layer.addEventListener("wheel", block, { passive: false });
  layer.addEventListener("touchmove", block, { passive: false });
  // A resize (rotation, a window drag) moves the source; the copy follows it.
  const place = () => {
    const b = source.getBoundingClientRect();
    Object.assign(copy.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
  };
  window.addEventListener("resize", place);
  if (!reduced) {
    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.slow, easing: EASE.out });
    copy.animate([{ transform: "scale(1)", boxShadow: "none" }, {}], { duration: MOTION.pop, easing: EASE.pop });
  }
  return () => {
    window.removeEventListener("resize", place);
    const finish = () => {
      layer.remove();
      source.style.opacity = prevOpacity;
    };
    if (reduced || !layer.isConnected) return finish();
    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.base, easing: EASE.out, fill: "forwards" });
    const settle = copy.animate([{}, { transform: "scale(1)", boxShadow: "none" }], { duration: MOTION.base, easing: EASE.out, fill: "forwards" });
    settle.onfinish = finish;
    settle.oncancel = finish;
  };
}

/**
 * A menu for a region: right-click opens it at the pointer, Shift+F10 or the menu key opens it at the region, and
 * a long press does the same on a touch screen (iOS never sends a contextmenu event for it). It is Menu with
 * openOn="contextmenu", so rows, sections, checked rows, submenus and keyboard navigation are Menu's.
 */
export function ContextMenu({ children, longPress = true, peek = false, ...menu }: ContextMenuProps) {
  const press = useRef<LongPress | null>(null);
  /** Peek: the element that opened the menu, the press-in animation, and whether the menu is open. */
  const source = useRef<HTMLElement | null>(null);
  const squeeze = useRef<Animation | null>(null);
  /** A long press opened the menu and its finger is still down: the release must not click or focus the region. */
  const fired = useRef(false);
  const [own, setOwn] = useState(false);
  const open = menu.open ?? own;
  useEffect(
    () => () => {
      press.current?.cancel();
      squeeze.current?.cancel();
    },
    [],
  );
  useEffect(() => {
    const el = source.current;
    if (!peek || !open || !el?.isConnected) return;
    squeeze.current?.cancel();
    return openPeek(el);
  }, [peek, open]);
  const release = () => {
    squeeze.current?.cancel();
    squeeze.current = null;
  };
  const remember = (e: SyntheticEvent<HTMLElement>) => {
    source.current = e.currentTarget;
  };
  const props = children.props as { className?: string; onTouchEnd?: (e: ReactTouchEvent<HTMLElement>) => void; onPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void; onPointerMove?: (e: ReactPointerEvent<HTMLElement>) => void; onPointerUp?: (e: ReactPointerEvent<HTMLElement>) => void; onPointerCancel?: (e: ReactPointerEvent<HTMLElement>) => void };

  const region = longPress
    ? // eslint-disable-next-line react-hooks/refs -- props handed to cloneElement, the handlers run on pointer events
      cloneElement(children as ReactElement<Record<string, unknown>>, {
        // iOS shows its own callout on a long press; without this it covers the menu.
        className: cn("[-webkit-touch-callout:none]", props.className),
        ...(peek && { onContextMenuCapture: remember, onKeyDownCapture: remember }),
        onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
          props.onPointerDown?.(e);
          // Every new press starts clean, so a long press whose lift never reached the region cannot eat a later tap.
          fired.current = false;
          if (e.pointerType === "mouse" || e.defaultPrevented) return;
          const target = e.currentTarget;
          press.current?.cancel();
          if (peek && !prefersReducedMotion()) {
            release();
            // Presses in over the hold, so the finger feels the menu charging; the lift takes over when it opens.
            squeeze.current = target.animate([{ transform: "scale(1)" }, { transform: `scale(${PRESS_SCALE})` }], { duration: LONG_PRESS_MS, easing: EASE.out, fill: "forwards" });
          }
          press.current = createLongPress((x, y) => {
            fired.current = true;
            // The menu listens for contextmenu, so hand it one at the finger.
            target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y }));
          });
          press.current.start(e.clientX, e.clientY);
        },
        onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
          props.onPointerMove?.(e);
          press.current?.move(e.clientX, e.clientY);
          // The press drifted into a scroll: let go of the squeeze too.
          if (squeeze.current && !press.current?.pending()) release();
        },
        onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
          props.onPointerUp?.(e);
          press.current?.cancel();
          release();
        },
        onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
          props.onPointerCancel?.(e);
          press.current?.cancel();
          release();
        },
        // Lifting the finger after a long press would send the region a mousedown and a click, which pulls focus out of
        // the open menu (Escape and the arrows then do nothing). Cancelling the touchend drops those compatibility events.
        onTouchEnd: (e: ReactTouchEvent<HTMLElement>) => {
          props.onTouchEnd?.(e);
          if (!fired.current) return;
          fired.current = false;
          if (e.cancelable) e.preventDefault();
        },
      })
    : peek
      ? // eslint-disable-next-line react-hooks/refs -- props handed to cloneElement, the handlers run on events
        cloneElement(children as ReactElement<Record<string, unknown>>, { onContextMenuCapture: remember, onKeyDownCapture: remember })
      : children;

  return (
    <Menu
      {...menu}
      trigger={region}
      openOn="contextmenu"
      onOpenChange={(v) => {
        if (menu.open === undefined) setOwn(v);
        menu.onOpenChange?.(v);
      }}
    />
  );
}

export default ContextMenu;
