"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/toggle-lever.tsx and
   packages/ui/src/styles/toggle-lever.css @dc3ffb7. */

/**
 * ToggleLever: an on/off switch as a bat-handle toggle on a small brushed plate. The bat pivots in its bushing and
 * points at the word that is on; a lamp at the end of the plate lights with it. Click or tap to throw it, or push the
 * bat sideways: it follows your finger with some weight, snaps over once it passes the centre detent, and springs back
 * if you let go before. Space and Enter throw it from the keyboard. A real button with role="switch".
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type ToggleLeverSize = "sm" | "md" | "lg";
export type ToggleLeverLamp = "green" | "amber" | "red";

export interface ToggleLeverProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Visible label beside the lever; clicking it throws the lever. Without it, pass aria-label. */
  label?: ReactNode;
  /** A line under the label, read as the switch's description. */
  description?: ReactNode;
  /** sm is the lever and lamp alone, for dense rows; md and lg print the legends. Default "md". */
  size?: ToggleLeverSize;
  /** The engraved words either side. Default "Off" and "On". */
  offLabel?: string;
  onLabel?: string;
  /** Colour of the lamp when on. Default "green". */
  lamp?: ToggleLeverLamp;
  disabled?: boolean;
  /** Submits "on" under this name while on, like a native checkbox. */
  name?: string;
  id?: string;
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

/** Throw width (the bat's swing, px) and bat reach per size. */
const SIZE: Record<ToggleLeverSize, { plate: string; throw: number; reach: number; ball: string; shaft: string; bush: string; print: string; led: string }> = {
  sm: { plate: "h-7 gap-1.5 px-2", throw: 34, reach: 15, ball: "size-2", shaft: "h-[3px]", bush: "size-2.5", print: "", led: "size-1.5" },
  md: { plate: "h-8 gap-2 px-2.5", throw: 44, reach: 20, ball: "size-2.5", shaft: "h-1", bush: "size-3", print: "text-[9.5px]", led: "size-2" },
  lg: { plate: "h-10 gap-2.5 px-3", throw: 58, reach: 27, ball: "size-3.5", shaft: "h-[5px]", bush: "size-4", print: "text-[11px]", led: "size-2.5" },
};

const LAMP: Record<ToggleLeverLamp, string> = {
  green: "oklch(0.8 0.17 150)",
  amber: "oklch(0.83 0.16 75)",
  red: "oklch(0.68 0.21 27)",
};

/** How far past the centre (as a share of the half throw) the bat must be pushed before it snaps over. */
const DETENT = 0.2;
/** Pointer travel below this is a tap, not a push. */
const TAP_PX = 4;
/** Legend ink: the word that is on, and the other one (both ≥ 4.5:1 on the plate). */
const INK_ON = "text-[oklch(0.2_0.01_260)] dark:text-[oklch(0.96_0.005_260)]";
const INK_OFF = "text-[oklch(0.44_0.01_260)] dark:text-[oklch(0.78_0.01_260)] forced-colors:text-[GrayText]";

export function ToggleLever({
  checked,
  defaultChecked = false,
  onCheckedChange,
  label,
  description,
  size = "md",
  offLabel = "Off",
  onLabel = "On",
  lamp = "green",
  disabled = false,
  name,
  id: idProp,
  "aria-label": ariaLabel,
  className,
  style,
}: ToggleLeverProps) {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const auto = useId();
  const id = idProp ?? auto;
  const labelId = `${id}-label`;
  const descId = `${id}-desc`;
  const s = SIZE[size];
  // While pushed: the bat's swing from -1 (off) to 1 (on). Null when it rests.
  const [push, setPush] = useState<number | null>(null);
  const drag = useRef<null | { id: number; x: number; from: number; rtl: boolean; moved: boolean; flipped: boolean }>(null);
  const swallow = useRef(false);
  const button = useRef<HTMLButtonElement>(null);

  const commit = (next: boolean) => {
    if (checked === undefined) setOwn(next);
    onCheckedChange?.(next);
  };
  const set = (next: boolean) => {
    if (disabled || next === on) return;
    commit(next);
  };
  // A form reset throws the lever back to defaultChecked, as it does a native checkbox (disabled or not).
  const latest = useRef({ on, defaultChecked, commit });
  useEffect(() => {
    latest.current = { on, defaultChecked, commit };
  });
  useEffect(() => {
    const form = button.current?.form;
    if (!form) return;
    const onReset = () => {
      const l = latest.current;
      if (l.on !== l.defaultChecked) l.commit(l.defaultChecked);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    swallow.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, from: on ? 1 : -1, rtl: getComputedStyle(e.currentTarget).direction === "rtl", moved: false, flipped: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if ((e.buttons & 1) === 0) {
      drag.current = null;
      setPush(null);
      return;
    }
    const dx = (e.clientX - d.x) * (d.rtl ? -1 : 1);
    if (!d.moved) {
      if (Math.abs(dx) < TAP_PX) return;
      d.moved = true;
      swallow.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointers cannot be captured; the push still works while the pointer stays on the lever.
      }
    }
    if (d.flipped) return;
    // The bat is heavy: it moves at 85% of the hand.
    const t = Math.max(-1, Math.min(1, d.from + (dx * 0.85) / (s.throw / 2)));
    if (Math.sign(t) !== Math.sign(d.from) && Math.abs(t) >= DETENT) {
      d.flipped = true;
      setPush(null);
      set(d.from < 0);
      return;
    }
    setPush(t);
  };
  const endPush = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setPush(null);
  };

  const swing = push ?? (on ? 1 : -1);
  const lever = (
    <button
      ref={button}
      id={id}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label ? undefined : ariaLabel}
      aria-labelledby={label ? labelId : undefined}
      aria-describedby={description ? descId : undefined}
      disabled={disabled}
      data-su-toggle-lever=""
      data-state={on ? "on" : "off"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPush}
      onPointerCancel={endPush}
      onLostPointerCapture={(e) => {
        if (e.target === e.currentTarget) endPush(e);
      }}
      onClick={(e) => {
        // A push already decided; only a plain tap or a key (detail 0) throws it here.
        if (swallow.current && e.detail !== 0) {
          swallow.current = false;
          return;
        }
        set(!on);
      }}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center rounded-md [touch-action:pan-y] select-none",
        "bg-[linear-gradient(to_bottom,oklch(0.93_0.004_260),oklch(0.84_0.005_260))] dark:bg-[linear-gradient(to_bottom,oklch(0.4_0.006_260),oklch(0.31_0.006_260))]",
        "shadow-[inset_0_1px_0_rgb(255_255_255/0.7),inset_0_-1px_0_rgb(0_0_0/0.18),0_0_0_1px_oklch(0.7_0.006_260),0_1px_2px_rgb(0_0_0/0.2)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),inset_0_-1px_0_rgb(0_0_0/0.4),0_0_0_1px_oklch(0.22_0.006_260),0_1px_2px_rgb(0_0_0/0.4)]",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
        "disabled:cursor-not-allowed disabled:opacity-55 forced-colors:border forced-colors:border-[ButtonText]",
        s.plate,
      )}
    >
      {size !== "sm" && (
        <span aria-hidden className={cn("leading-none font-bold tracking-[0.12em] uppercase [text-shadow:0_1px_0_rgb(255_255_255/0.5)] dark:[text-shadow:0_-1px_0_rgb(0_0_0/0.5)]", s.print, on ? INK_OFF : INK_ON)}>
          {offLabel}
        </span>
      )}
      <span aria-hidden className="relative h-full rtl:-scale-x-100" style={{ width: s.throw }}>
        <span
          dir="ltr"
          className={cn(
            "absolute top-1/2 left-1/2 flex origin-left items-center drop-shadow-[0_1px_0.5px_rgb(0_0_0/0.45)]",
            push === null ? "transition-transform duration-(--su-dur-slow) ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none" : "transition-none",
          )}
          style={{ width: s.reach, transform: `translateY(-50%) scaleX(${swing})` }}
        >
          {/* High contrast themes drop gradients: the bat and bushing are painted in ButtonText there. */}
          <span className={cn("-me-px flex-1 rounded-full bg-[linear-gradient(to_bottom,oklch(0.96_0.003_260),oklch(0.72_0.005_260))] shadow-[0_0_0_0.5px_oklch(0.5_0.006_260)] forced-colors:bg-[ButtonText] forced-colors:bg-none forced-colors:forced-color-adjust-none", s.shaft)} />
          <span className={cn("shrink-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,white,oklch(0.92_0.003_260)_55%)] shadow-[inset_0_0_0_0.5px_oklch(0.55_0.006_260)] forced-colors:bg-[ButtonText] forced-colors:bg-none forced-colors:forced-color-adjust-none", s.ball)} />
        </span>
        <span
          className={cn(
            "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_50%_35%,rgb(255_255_255/0.7),transparent_60%),oklch(0.62_0.006_260)] dark:bg-[radial-gradient(circle_at_50%_35%,rgb(255_255_255/0.35),transparent_60%),oklch(0.26_0.006_260)]",
            "shadow-[inset_0_0_0_1px_oklch(0.5_0.006_260),0_1px_0_rgb(255_255_255/0.5)] forced-colors:bg-[ButtonText] forced-colors:bg-none forced-colors:forced-color-adjust-none",
            s.bush,
          )}
        />
      </span>
      {size !== "sm" && (
        <span aria-hidden className={cn("leading-none font-bold tracking-[0.12em] uppercase [text-shadow:0_1px_0_rgb(255_255_255/0.5)] dark:[text-shadow:0_-1px_0_rgb(0_0_0/0.5)]", s.print, on ? INK_ON : INK_OFF)}>
          {onLabel}
        </span>
      )}
      <span
        aria-hidden
        className={cn(
          "shrink-0 rounded-full transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none forced-colors:forced-color-adjust-none",
          on ? "forced-colors:bg-[Highlight]!" : "forced-colors:border forced-colors:border-[ButtonText] forced-colors:bg-[Canvas]!",
          s.led,
        )}
        style={
          on
            ? { background: LAMP[lamp], boxShadow: `0 0 6px ${LAMP[lamp]}, inset 0 1px 1px rgb(255 255 255 / 0.6)` }
            : { background: "oklch(0.5 0.01 260)", boxShadow: "inset 0 -1px 1px rgb(0 0 0 / 0.35), 0 1px 0 rgb(255 255 255 / 0.4)" }
        }
      />
    </button>
  );

  const input = name ? <input type="hidden" name={name} value="on" disabled={disabled || !on} /> : null;
  if (!label && !description)
    return (
      <span className={cn("inline-flex", className)} style={style}>
        {lever}
        {input}
      </span>
    );
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5", className)} style={style}>
      <label
        id={labelId}
        htmlFor={id}
        // A touch push ends without a click, so the "push already decided" flag may still be up: a label click is a fresh press.
        onClick={() => {
          swallow.current = false;
        }}
        className={cn("col-start-1 text-[13.5px] font-medium", disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer")}
      >
        {label}
      </label>
      <div className="col-start-2 row-span-2 row-start-1">
        {lever}
        {input}
      </div>
      {description && (
        <p id={descId} className="col-start-1 text-[12.5px] text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
