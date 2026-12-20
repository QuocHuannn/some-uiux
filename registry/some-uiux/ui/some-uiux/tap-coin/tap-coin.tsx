"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/blocks/web3/tap-coin.tsx @2898c0d. */

/**
 * TapCoin: a big round coin that answers every tap. It tips toward the point you pressed, sinks a little, shows a
 * reeded rim as it tilts and springs back flat when you let go; each tap floats a "+N" up from the finger. Several
 * fingers can tap at once. Enter and Space tap the middle. Out of taps (`disabled`) it stays focusable, ignores the
 * tap and gives a small shake, so focus never drops to the page.
 *
 * The count itself lives outside: `onTap(amount)` fires once per tap, and the app keeps the total (see the examples
 * for a balance on the kit Odometer). Reduced motion: the coin stays flat and the "+N" fades in place.
 *
 * Changes from the source: kit tokens and metals, a spring-back on release, a moving shadow, a decline shake instead of
 * a disabled button that drops focus, the tilt written to CSS variables (no re-render per move) and pointer capture
 * released on cancel or loss.
 */

import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SPRING, springEasing } from "@/lib/some-uiux/motion-utils";

export type TapCoinMetal = "gold" | "silver" | "primary";

export interface TapCoinProps extends Omit<ComponentPropsWithoutRef<"button">, "children" | "onClick" | "value" | "disabled"> {
  /** Called once per tap (pointer, touch or key) with `amount`. Not called while `disabled`. */
  onTap?: (amount: number) => void;
  /** What one tap adds; shown in the floating label. */
  amount?: number;
  /** Text of the floating label. Default "+1". */
  formatAmount?: (amount: number) => string;
  /** The coin's face: an icon, a mark or a number. */
  children?: ReactNode;
  /** Diameter in px. The coin never grows wider than its container. */
  size?: number;
  /** Most the coin tips toward the press, in degrees. */
  maxTilt?: number;
  /** The metal. `primary` follows the theme's primary colour. */
  metal?: TapCoinMetal;
  /** Out of taps: the coin stays focusable, says aria-disabled, ignores taps and shakes once per attempt. */
  disabled?: boolean;
}

type Float = { id: number; x: number; y: number; text: string };

const MAX_FLOATS = 20;
const BACK = springEasing(SPRING.pop);

const METAL: Record<TapCoinMetal, string> = {
  gold: "[--su-coin:var(--color-amber-400)] [--su-coin-ink:var(--color-amber-950)]",
  silver: "[--su-coin:var(--color-zinc-300)] [--su-coin-ink:var(--color-zinc-800)] dark:[--su-coin:var(--color-zinc-400)]",
  primary: "[--su-coin:var(--primary)] [--su-coin-ink:var(--primary-foreground)]",
};

const CSS = `
@keyframes su-coin-float{0%{opacity:0;transform:translate(-50%,-50%) scale(.7)}15%{opacity:1;transform:translate(-50%,-90%) scale(1.06)}100%{opacity:0;transform:translate(-50%,-270%) scale(1)}}
@keyframes su-coin-fade{0%,100%{opacity:0}20%,70%{opacity:1}}
@keyframes su-coin-shake{0%,100%{translate:0}20%{translate:-7px}45%{translate:6px}70%{translate:-3px}}
[data-su-coin] [data-coin-body]{transform:rotateX(var(--su-coin-rx,0deg)) rotateY(var(--su-coin-ry,0deg)) scale(var(--su-coin-s,1));transform-style:preserve-3d;transition:transform ${BACK.ms}ms ${BACK.css}}
[data-su-coin][data-pressed] [data-coin-body]{transition:transform 110ms cubic-bezier(.2,.8,.3,1)}
[data-su-coin] [data-coin-shadow]{transform:translate(var(--su-coin-sx,0px),var(--su-coin-sy,0px)) scale(var(--su-coin-s,1));transition:transform ${BACK.ms}ms ${BACK.css}}
[data-su-coin][data-pressed] [data-coin-shadow]{transition:transform 110ms cubic-bezier(.2,.8,.3,1)}
[data-su-coin][data-shake] [data-coin-body]{animation:su-coin-shake 360ms cubic-bezier(.36,.07,.19,.97)}
[data-su-coin-float]{animation:su-coin-float 900ms cubic-bezier(.2,.7,.3,1) forwards;transform:translate(-50%,-50%)}
@media (prefers-reduced-motion:reduce){
[data-su-coin] [data-coin-body],[data-su-coin] [data-coin-shadow]{transform:none!important;transition:none!important;animation:none!important}
[data-su-coin-float]{animation:su-coin-fade 900ms linear forwards}
}
`;

export function TapCoin({
  onTap,
  amount = 1,
  formatAmount = (n) => `+${n}`,
  children,
  size = 176,
  maxTilt = 16,
  metal = "gold",
  disabled = false,
  className,
  style,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  "aria-label": ariaLabel = "Tap the coin",
  ...rest
}: TapCoinProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const pointers = useRef(new Set<number>());
  const nextId = useRef(0);
  const shakeTimer = useRef<number | undefined>(undefined);
  const keyTimer = useRef<number | undefined>(undefined);
  const [floats, setFloats] = useState<Float[]>([]);

  useEffect(
    () => () => {
      window.clearTimeout(shakeTimer.current);
      window.clearTimeout(keyTimer.current);
    },
    [],
  );

  const setPose = (rx: number, ry: number, pressed: boolean) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--su-coin-rx", `${rx}deg`);
    el.style.setProperty("--su-coin-ry", `${ry}deg`);
    el.style.setProperty("--su-coin-sx", `${(-ry * 0.6).toFixed(1)}px`);
    el.style.setProperty("--su-coin-sy", `${(rx * 0.6).toFixed(1)}px`);
    el.style.setProperty("--su-coin-s", pressed ? "0.95" : "1");
    el.toggleAttribute("data-pressed", pressed);
  };

  const decline = () => {
    const el = ref.current;
    if (!el) return;
    el.removeAttribute("data-shake");
    // Restart the shake on every refused tap.
    void el.offsetWidth;
    el.setAttribute("data-shake", "");
    window.clearTimeout(shakeTimer.current);
    shakeTimer.current = window.setTimeout(() => el.removeAttribute("data-shake"), 380);
  };

  const emit = (x: number, y: number) => {
    onTap?.(amount);
    const id = nextId.current++;
    setFloats((list) => [...list, { id, x, y, text: formatAmount(amount) }].slice(-MAX_FLOATS));
  };

  const release = (id: number) => {
    if (!pointers.current.delete(id)) return;
    if (pointers.current.size === 0) setPose(0, 0, false);
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (e.defaultPrevented || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (disabled) return decline();
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    pointers.current.add(e.pointerId);
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    // Tip toward the press: the pressed side goes down, away from the viewer.
    const dx = Math.max(-1, Math.min(1, (x / r.width - 0.5) * 2));
    const dy = Math.max(-1, Math.min(1, (y / r.height - 0.5) * 2));
    setPose(-dy * maxTilt, dx * maxTilt, true);
    emit(x, y);
  };

  const keyTap = () => {
    const el = ref.current;
    if (!el) return;
    if (disabled) return decline();
    const r = el.getBoundingClientRect();
    setPose(0, 0, true);
    window.clearTimeout(keyTimer.current);
    keyTimer.current = window.setTimeout(() => pointers.current.size === 0 && setPose(0, 0, false), 120);
    emit(r.width / 2, r.height / 2);
  };

  return (
    <span
      className={cn("relative inline-block shrink-0 max-w-full aspect-square", METAL[metal], className)}
      style={{ width: size, perspective: size * 4, ...style } as CSSProperties}
    >
      <style href="su-tap-coin" precedence="default">
        {CSS}
      </style>
      <button
        ref={ref}
        type="button"
        data-su-coin=""
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        onPointerDown={down}
        onPointerUp={(e) => {
          onPointerUp?.(e);
          release(e.pointerId);
        }}
        onPointerCancel={(e) => {
          onPointerCancel?.(e);
          release(e.pointerId);
        }}
        onLostPointerCapture={(e) => {
          onLostPointerCapture?.(e);
          release(e.pointerId);
        }}
        onClick={(e: MouseEvent<HTMLButtonElement>) => {
          // Pointer taps were handled on pointerdown; a keyboard (or assistive) click has detail 0.
          if (e.detail === 0) keyTap();
        }}
        className={cn(
          "group/coin relative block size-full touch-manipulation select-none rounded-full outline-none [-webkit-tap-highlight-color:transparent]",
          "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-background",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
        )}
        {...rest}
      >
        {/* The shadow on the table; it slides away from the side that tips down. */}
        <span aria-hidden="true" data-coin-shadow="" className="pointer-events-none absolute inset-x-[8%] -bottom-[7%] h-[16%] rounded-[50%] bg-foreground/15 blur-md dark:bg-black/50" />
        <span aria-hidden="true" data-coin-body="" className={cn("absolute inset-0 rounded-full", disabled && "grayscale-[.6] opacity-60")}>
          {/* Reeded rim, set back so it shows as the coin tips. */}
          <span
            className="absolute -inset-[2.5%] rounded-full"
            style={{
              background:
                "repeating-conic-gradient(from 0deg, color-mix(in oklch, var(--su-coin) 82%, white) 0deg 2deg, color-mix(in oklch, var(--su-coin) 55%, black) 2deg 4deg)",
              transform: `translateZ(${-Math.round(size * 0.04)}px)`,
            }}
          />
          {/* Face: a domed metal with a raised ring and a stamped centre. */}
          <span
            className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full font-semibold"
            style={{
              color: "color-mix(in oklch, var(--su-coin-ink) 88%, var(--su-coin))",
              fontSize: size * 0.26,
              background:
                "radial-gradient(circle at 34% 28%, color-mix(in oklch, var(--su-coin) 62%, white), var(--su-coin) 52%, color-mix(in oklch, var(--su-coin) 72%, black))",
              boxShadow: `inset 0 0 0 ${size * 0.045}px color-mix(in oklch, var(--su-coin) 78%, black), inset 0 0 0 ${size * 0.06}px color-mix(in oklch, var(--su-coin) 70%, white), inset 0 ${size * 0.02}px ${size * 0.05}px rgb(0 0 0 / 0.18)`,
            }}
          >
            <span className="relative flex size-[56%] items-center justify-center rounded-full shadow-[inset_0_2px_3px_rgb(0_0_0/0.22),0_1px_0_rgb(255_255_255/0.45)] [&_svg]:size-[52%] [&_svg]:drop-shadow-[0_1px_0_rgb(255_255_255/0.4)]">
              {children}
            </span>
            {/* The shine. */}
            <span className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(ellipse_at_30%_22%,rgb(255_255_255/0.42),transparent_46%)]" />
          </span>
        </span>
      </button>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
        {floats.map((f) => (
          <span
            key={f.id}
            data-su-coin-float=""
            className="absolute whitespace-nowrap font-semibold tabular-nums text-foreground [text-shadow:0_1px_2px_var(--background)]"
            style={{ left: f.x, top: f.y, fontSize: Math.max(15, Math.round(size * 0.1)) }}
            onAnimationEnd={() => setFloats((list) => list.filter((item) => item.id !== f.id))}
          >
            {f.text}
          </span>
        ))}
      </span>
    </span>
  );
}

export default TapCoin;
