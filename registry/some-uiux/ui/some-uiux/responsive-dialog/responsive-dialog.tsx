"use client";
/** @registry name="responsive-dialog" type="ui" title="Responsive dialog" description="One dialog that is a centred modal on wide screens and a bottom drawer you pull down to dismiss on phones. Same content, same state: turning the phone or resizing the window switches it in place, without losing what was typed." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/responsive-dialog.tsx @9e4685e.
 *
 * ResponsiveDialog: upstream swaps a Dialog for a Drawer below a breakpoint, which remounts the content (a half-typed form is
 * lost when a phone turns). Here one native <dialog> changes its layout instead (`data-mode`): above `breakpoint` a centred
 * panel that fades up 4px; below it a full-width sheet on the bottom edge with a handle, that slides up, follows a finger
 * pulling its header down and closes past 30% of its height or on a flick (the kit Sheet's rule). In the drawer the footer
 * stacks its buttons full width, the last one (the primary action) on top, within thumb reach. Either way: focus is trapped
 * and returns to the trigger, Escape and the backdrop close it, the page behind does not scroll. Reduced motion: opacity only.
 */

import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { shouldDismiss } from "../sheet";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type ResponsiveDialogMode = "dialog" | "drawer";

type Slot = ReactNode | ((close: () => void, mode: ResponsiveDialogMode) => ReactNode);

export interface ResponsiveDialogProps {
  /** The element that opens it (usually a Button). It is cloned with onClick, aria-haspopup and aria-expanded. */
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Content, or a function of `close` and the current mode. */
  children?: Slot;
  /** Actions, primary last (it goes on top in the drawer). Or a function of `close` and the mode. */
  footer?: Slot;
  /** Width of the centred dialog. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Below this viewport width (px) it is a drawer. Default 640. */
  breakpoint?: number;
  /** Force one layout. Default "auto". */
  mode?: "auto" | ResponsiveDialogMode;
  /** Pull the drawer down to close it. Default true. */
  dragToDismiss?: boolean;
  /** Replaces the default body padding ("px-5 py-2"). */
  bodyClassName?: string;
  className?: string;
}

const MOTION = `
[data-su-rdialog]{opacity:1;translate:0 0;transition:opacity var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),translate var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),overlay var(--su-dur,180ms) allow-discrete,display var(--su-dur,180ms) allow-discrete}
[data-su-rdialog]:not([open]){opacity:0;translate:0 4px;transition-duration:var(--su-dur-fast,120ms)}
@starting-style{[data-su-rdialog][open]{opacity:0;translate:0 4px}}
[data-su-rdialog][data-mode=drawer]{translate:0 var(--su-rdialog-drag,0px);transition-duration:var(--su-dur-slow,280ms)}
[data-su-rdialog][data-mode=drawer][data-dragging]{transition:none}
[data-su-rdialog][data-mode=drawer]:not([open]){opacity:1;translate:0 100%;transition-duration:calc(var(--su-dur-slow,280ms)*.67)}
@starting-style{[data-su-rdialog][data-mode=drawer][open]{opacity:1;translate:0 100%}}
[data-su-rdialog]::backdrop{background:rgb(0 0 0/.4);opacity:1;transition:opacity var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),overlay var(--su-dur,180ms) allow-discrete,display var(--su-dur,180ms) allow-discrete}
[data-su-rdialog]:not([open])::backdrop{opacity:0;transition-duration:var(--su-dur-fast,120ms)}
@starting-style{[data-su-rdialog][open]::backdrop{opacity:0}}
@media (prefers-reduced-motion:reduce){
  [data-su-rdialog],[data-su-rdialog][data-mode=drawer],[data-su-rdialog]:not([open]),[data-su-rdialog][data-mode=drawer]:not([open]){translate:0 0!important;transition-property:opacity,overlay,display}
  [data-su-rdialog][data-mode=drawer]:not([open]){opacity:0}
  @starting-style{[data-su-rdialog][data-mode=drawer][open]{opacity:0}}
}
`;

/** True below `breakpoint` px of viewport width. False on the server and during hydration. */
export function useBelow(breakpoint: number): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(`(max-width: ${breakpoint - 0.02}px)`);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    () => window.matchMedia(`(max-width: ${breakpoint - 0.02}px)`).matches,
    () => false,
  );
}

/** Open dialogs lock the page scroll together: it unlocks when the last one closes. */
let locks = 0;
let before = "";
function lockScroll() {
  if (locks++ === 0) {
    before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
  }
}
function unlockScroll() {
  if (--locks === 0) document.documentElement.style.overflow = before;
}

const SIZE = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-2xl" } as const;

/** A centred dialog on wide screens and a bottom drawer on phones, in one element. */
export function ResponsiveDialog({
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "md",
  breakpoint = 640,
  mode: modeProp = "auto",
  dragToDismiss = true,
  bodyClassName,
  className,
}: ResponsiveDialogProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const set = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const close = () => set(false);
  const below = useBelow(breakpoint);
  const mode: ResponsiveDialogMode = modeProp === "auto" ? (below ? "drawer" : "dialog") : modeProp;
  const drawer = mode === "drawer";

  const ref = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const drag = useRef<{ y: number; ly: number; t: number; v: number; h: number; id: number } | null>(null);
  const titleId = useId();
  const descId = useId();
  const dialogId = useId();

  useIsoLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement as HTMLElement | null;
      d.style.removeProperty("--su-rdialog-drag");
      d.showModal();
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && d.open) {
      d.close();
      returnTo.current?.focus?.({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    lockScroll();
    return unlockScroll;
  }, [open]);

  const canDrag = drawer && dragToDismiss;
  const down = (e: ReactPointerEvent<HTMLElement>) => {
    const d = ref.current;
    if (!canDrag || !d || e.button !== 0 || (e.target as Element).closest("button, a, input, textarea, select")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, ly: e.clientY, t: e.timeStamp, v: 0, h: d.offsetHeight, id: e.pointerId };
    d.setAttribute("data-dragging", "");
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const s = drag.current;
    const d = ref.current;
    if (!s || !d || s.id !== e.pointerId) return;
    const dt = e.timeStamp - s.t;
    if (dt > 0) s.v = (e.clientY - s.ly) / dt;
    s.t = e.timeStamp;
    s.ly = e.clientY;
    d.style.setProperty("--su-rdialog-drag", `${Math.max(0, e.clientY - s.y)}px`);
  };
  const up = (e: ReactPointerEvent<HTMLElement>) => {
    const s = drag.current;
    const d = ref.current;
    if (!s || !d || s.id !== e.pointerId) return;
    drag.current = null;
    d.removeAttribute("data-dragging");
    const dy = parseFloat(d.style.getPropertyValue("--su-rdialog-drag")) || 0;
    if (e.type === "pointerup" && shouldDismiss(dy, s.h, s.v)) set(false);
    else d.style.removeProperty("--su-rdialog-drag");
  };

  const render = (slot: Slot) => (typeof slot === "function" ? slot(close, mode) : slot);
  const tp = trigger?.props as { onClick?: (e: unknown) => void } | undefined;

  return (
    <>
      {trigger
        ? cloneElement(trigger as ReactElement<Record<string, unknown>>, {
            "aria-haspopup": "dialog",
            "aria-expanded": open,
            "aria-controls": open ? dialogId : undefined,
            onClick: (e: { defaultPrevented?: boolean }) => {
              tp?.onClick?.(e);
              if (!e.defaultPrevented) set(true);
            },
          })
        : null}
      <style href="su-rdialog" precedence="default">
        {MOTION}
      </style>
      <dialog
        ref={ref}
        id={dialogId}
        data-su-rdialog=""
        data-mode={mode}
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onCancel={(e) => {
          e.preventDefault();
          set(false);
        }}
        // Closed natively (a <form method="dialog"> inside, or dialog.close() from your code): bring the state along, so
        // aria-expanded, the scroll lock and the next open stay right. It is put back before the app is asked: the app may
        // keep it open, or show a question that has to come out on top. A yes closes it as usual.
        onClose={(e) => {
          if (!open || e.currentTarget.open) return;
          e.currentTarget.showModal();
          set(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) set(false);
        }}
        className={cn(
          "flex-col overflow-hidden bg-popover p-0 text-start text-[13.5px] font-normal text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35)] open:flex",
          drawer
            ? "inset-x-0 bottom-0 mx-0 mt-auto mb-0 max-h-[88dvh] w-full max-w-none rounded-t-2xl border-t pb-[env(safe-area-inset-bottom)]"
            : cn("m-auto max-h-[min(85dvh,48rem)] w-[calc(100%-2rem)] rounded-2xl border", SIZE[size]),
          className,
        )}
      >
        <div
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className={cn("flex-none", canDrag && "cursor-grab touch-none select-none active:cursor-grabbing")}
        >
          {drawer && <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-border" />}
          <div className={cn("flex items-start gap-3 px-5 pb-2", drawer ? "pt-3" : "pt-5")}>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-base font-semibold tracking-tight">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-1 leading-relaxed text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Close"
              onClick={close}
              className="-mt-1 -mr-2"
              icon={
                <svg viewBox="0 0 16 16">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              }
            />
          </div>
        </div>
        {children !== undefined && <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", bodyClassName ?? "px-5 py-2")}>{render(children)}</div>}
        {footer !== undefined && (
          <div
            className={cn(
              "mt-2 flex flex-none gap-2 border-t bg-muted/30 px-5 py-3",
              drawer ? "flex-col-reverse *:w-full" : "justify-end",
            )}
          >
            {render(footer)}
          </div>
        )}
      </dialog>
    </>
  );
}

export default ResponsiveDialog;
