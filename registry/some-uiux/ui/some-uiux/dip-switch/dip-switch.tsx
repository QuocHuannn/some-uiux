"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/dip-switch.tsx and
   packages/ui/src/styles/dip-switch.css @dc3ffb7. */

/**
 * DipSwitch: a bank of tiny slide switches in a moulded housing, ON printed above them, each switch's number under it.
 * The bank is a number: every switch is one bit, and an optional readout shows the whole bank in binary, octal,
 * decimal or hex, so it suits bitmasks people already think of as switches (file modes, device addresses, flags).
 *
 * Each switch is a real button with role="switch". The bank is one Tab stop: Arrow Left / Right move along it, Arrow
 * Up switches the focused one on and Arrow Down off (ON is at the top, as printed), Space or Enter flips it, Home and
 * End jump to the ends. A tap flips one switch; a sideways run across the bank sets every switch it crosses to the
 * state of the first one, like a fingernail along a real bank. Vertical swipes still scroll the page.
 *
 * Changes from the source: one flat component with a `switches` array instead of compound parts, a roving Tab stop with
 * Up/Down for on/off, the sideways run, msb-first order and octal for modes, groups printed apart, a debounced polite
 * readout, a hidden form input, per-switch locks that stay focusable, and theme tokens around the fixed housing colours.
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface DipSwitchItem {
  value: string;
  /** What the switch controls. Its accessible name is its number and this. */
  label: string;
  /** Keeps this one switch where it is; it stays focusable and says it is locked. */
  disabled?: boolean;
}

export type DipSwitchFormat = "binary" | "octal" | "decimal" | "hex";
export type DipSwitchTone = "red" | "blue" | "black";

export interface DipSwitchProps {
  /** The switches, left to right, 1 to 16 of them. */
  switches: DipSwitchItem[];
  /** The values of the switches that are on (controlled). */
  value?: string[];
  defaultValue?: string[];
  /** Called with the values that are on, in bank order. */
  onValueChange?: (value: string[]) => void;
  /** Accessible name of the bank. */
  label: string;
  /** Which end is the lowest bit. "lsb-first" (switch 1 is bit 0, the hardware habit) or "msb-first" (reads like the written number). */
  bitOrder?: "lsb-first" | "msb-first";
  /** Print a gap after every n switches: 3 for octal digits, 4 for hex digits. 0 for none. */
  groupSize?: number;
  /** Show the bank as a number beside it. Default "none". */
  readout?: DipSwitchFormat | "none";
  /** Word printed above the readout. Default "Value". */
  readoutLabel?: string;
  /** Your own text for the readout, from the bank's number. */
  formatReadout?: (n: number) => string;
  /** List each switch's number, label and state beside the bank. Default true. */
  legend?: boolean;
  /** Colour of the plastic housing. Default "red". */
  tone?: DipSwitchTone;
  /** Printed above the switches. Default "ON". */
  onLabel?: string;
  /** Read the readout out politely a moment after the bank stops changing. Default true when there is a readout. */
  announce?: boolean;
  /** Submits the bank's number with a form, as a hidden input. */
  name?: string;
  /** Locks every switch. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const HOUSING: Record<DipSwitchTone, { body: string; edge: string }> = {
  red: { body: "oklch(0.52 0.17 27)", edge: "oklch(0.36 0.12 27)" },
  blue: { body: "oklch(0.47 0.13 258)", edge: "oklch(0.32 0.09 258)" },
  black: { body: "oklch(0.3 0.01 260)", edge: "oklch(0.18 0.01 260)" },
};

/** The bank's number: each switch that is on adds its bit. */
export function dipNumber(switches: readonly DipSwitchItem[], on: readonly string[], bitOrder: "lsb-first" | "msb-first" = "lsb-first"): number {
  const n = switches.length;
  return switches.reduce((sum, s, i) => (on.includes(s.value) ? sum + 2 ** (bitOrder === "lsb-first" ? i : n - 1 - i) : sum), 0);
}

/** The default readout text for a bank of `bits` switches. */
export function formatDip(n: number, format: DipSwitchFormat, bits: number): string {
  if (format === "binary") return `0b${n.toString(2).padStart(bits, "0")}`;
  if (format === "octal") return n.toString(8).padStart(Math.max(1, Math.ceil(bits / 3)), "0");
  if (format === "hex") return `0x${n.toString(16).toUpperCase().padStart(Math.max(1, Math.ceil(bits / 4)), "0")}`;
  return String(n);
}

export function DipSwitch({
  switches: all,
  value,
  defaultValue = [],
  onValueChange,
  label,
  bitOrder = "lsb-first",
  groupSize = 0,
  readout = "none",
  readoutLabel = "Value",
  formatReadout,
  legend = true,
  tone = "red",
  onLabel = "ON",
  announce,
  name,
  disabled = false,
  className,
  style,
}: DipSwitchProps) {
  const switches = all.slice(0, 16);
  const [own, setOwn] = useState<string[]>(defaultValue);
  const on = value ?? own;
  const [active, setActive] = useState(0);
  const focus = Math.min(active, Math.max(0, switches.length - 1));
  const [said, setSaid] = useState("");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const run = useRef<null | { id: number; start: number; x: number; y: number; state: boolean; painting: boolean }>(null);
  const swallowClick = useRef(false);

  const n = dipNumber(switches, on, bitOrder);
  const text = readout === "none" ? "" : formatReadout ? formatReadout(n) : formatDip(n, readout, switches.length);
  const speak = announce ?? readout !== "none";

  // Read the readout once the bank has been still for a moment, never on first render.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!speak || !text) return;
    const t = window.setTimeout(() => setSaid(`${readoutLabel} ${text}`), 700);
    return () => window.clearTimeout(t);
  }, [text, speak, readoutLabel]);

  const locked = (i: number) => disabled || !!switches[i]?.disabled;

  // The latest state for input that arrives faster than React renders (two clicks in one frame both count), and the
  // state last committed, which is what the app actually accepted.
  const latest = useRef(on);
  const committed = useRef(on);
  useLayoutEffect(() => {
    latest.current = on;
    committed.current = on;
  });

  /** Set several switches at once; returns the values on, in bank order. */
  const apply = (indices: number[], state: boolean) => {
    const targets = indices.filter((i) => !locked(i)).map((i) => switches[i].value);
    if (!targets.length) return;
    const now = latest.current;
    const next = switches.map((s) => s.value).filter((v) => (targets.includes(v) ? state : now.includes(v)));
    if (next.length === now.length && next.every((v) => now.includes(v))) return;
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
    // Controlled: after React has flushed this input, fall back to what the app committed, so a change it refused
    // (by not updating `value`) does not become the base of the next one.
    if (value !== undefined) queueMicrotask(() => (latest.current = committed.current));
  };
  const isOn = (i: number) => on.includes(switches[i]?.value);
  const isOnNow = (i: number) => latest.current.includes(switches[i]?.value);

  const move = (i: number) => {
    const to = Math.max(0, Math.min(switches.length - 1, i));
    setActive(to);
    buttons.current[to]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const k = e.key;
    if (k === "ArrowRight") move(i + 1);
    else if (k === "ArrowLeft") move(i - 1);
    else if (k === "Home") move(0);
    else if (k === "End") move(switches.length - 1);
    else if (k === "ArrowUp") apply([i], true);
    else if (k === "ArrowDown") apply([i], false);
    else return;
    e.preventDefault();
  };

  /* A sideways run: the first switch decides the state, every switch the pointer crosses takes it. */
  const indexAt = (x: number) => {
    let best = -1;
    let dist = Infinity;
    buttons.current.forEach((b, i) => {
      if (!b) return;
      const r = b.getBoundingClientRect();
      const d = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return dist <= 12 ? best : -1;
  };
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    if (e.button !== 0) return;
    // A new gesture: a click swallowed after the last run may never have arrived (the run ended off the buttons).
    swallowClick.current = false;
    run.current = { id: e.pointerId, start: i, x: e.clientX, y: e.clientY, state: !isOnNow(i), painting: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = run.current;
    if (!r || r.id !== e.pointerId) return;
    // The press ended somewhere this bank never heard about (released off it before a run began): forget it, or the
    // next plain hover would paint the bank.
    if ((e.buttons & 1) === 0) {
      run.current = null;
      return;
    }
    const dx = e.clientX - r.x;
    if (!r.painting) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - r.y)) return;
      r.painting = true;
      swallowClick.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointers cannot be captured; the run still works while the pointer stays over the bank.
      }
      apply([r.start], r.state);
    }
    const i = indexAt(e.clientX);
    if (i < 0) return;
    const lo = Math.min(r.start, i);
    const hi = Math.max(r.start, i);
    apply(Array.from({ length: hi - lo + 1 }, (_, k) => lo + k), r.state);
    if (i !== focus) setActive(i);
  };
  const endRun = (e: PointerEvent<HTMLDivElement>) => {
    if (run.current?.id === e.pointerId) run.current = null;
  };

  const housing = HOUSING[tone];
  // The legend prints one column per group when the bank is wide enough (owner, group, anyone), else two columns.
  const legendRows = groupSize > 0 ? groupSize : Math.ceil(switches.length / 2);

  return (
    <div
      role="group"
      aria-label={label}
      data-su-dip-switch=""
      className={cn("@container flex max-w-full flex-col gap-4", className)}
      style={{ ["--su-dip-body" as string]: housing.body, ["--su-dip-edge" as string]: housing.edge, ["--su-dip-rows" as string]: legendRows, ...style }}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div
          onPointerMove={onPointerMove}
          onPointerUp={endRun}
          onPointerCancel={endRun}
          className={cn(
            "relative inline-flex max-w-full flex-col gap-1 rounded-[7px] px-2 pt-1.5 pb-1 text-[oklch(0.97_0.01_90)] [touch-action:pan-y] select-none",
            "bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--su-dip-body)_86%,white),var(--su-dip-body)_38%,var(--su-dip-edge))]",
            "shadow-[inset_0_1px_0_rgb(255_255_255/0.28),inset_0_-1px_0_rgb(0_0_0/0.3),0_1px_2px_rgb(0_0_0/0.25),0_10px_22px_-12px_rgb(0_0_0/0.55)]",
            disabled && "opacity-60",
          )}
        >
          <span aria-hidden className="flex items-center gap-1 ps-1 text-[10px] leading-none font-bold tracking-[0.14em]">
            <span className="size-0 border-x-[3px] border-b-[5px] border-x-transparent border-b-current" />
            {onLabel}
          </span>
          <div className="flex">
            {switches.map((s, i) => {
              const checked = isOn(i);
              const gap = groupSize > 0 && i > 0 && i % groupSize === 0;
              return (
                <button
                  key={s.value}
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  aria-label={`${i + 1}. ${s.label}`}
                  aria-disabled={locked(i) || undefined}
                  tabIndex={i === focus ? 0 : -1}
                  data-state={checked ? "on" : "off"}
                  onFocus={() => setActive(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  onPointerDown={(e) => onPointerDown(e, i)}
                  onClick={(e) => {
                    // Swallow only the pointer click that ends a run; Space or Enter (detail 0) always counts.
                    if (swallowClick.current && e.detail !== 0) {
                      swallowClick.current = false;
                      return;
                    }
                    apply([i], !isOnNow(i));
                  }}
                  className={cn(
                    "group/dip flex w-7 flex-col items-center gap-1 rounded-[4px] pt-0.5 pb-0.5 outline-none",
                    "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[oklch(0.97_0.01_90)] focus-visible:outline-solid",
                    locked(i) ? "cursor-not-allowed" : "cursor-pointer",
                    gap && "ms-2",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "relative block h-11 w-[18px] rounded-[3px] bg-[oklch(0.17_0.01_260)] p-[2px]",
                      "shadow-[inset_0_2px_3px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.18)]",
                    )}
                  >
                    <span
                      className={cn(
                        "block h-[18px] w-full rounded-[2px] transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                        "bg-[linear-gradient(to_bottom,oklch(0.99_0.004_90),oklch(0.9_0.008_90))] shadow-[inset_0_-2px_0_oklch(0.74_0.01_90),0_1px_1px_rgb(0_0_0/0.5)]",
                        "group-active/dip:brightness-95",
                        checked ? "translate-y-0" : "translate-y-[22px]",
                        locked(i) && "opacity-70",
                      )}
                    />
                  </span>
                  <span aria-hidden className="text-[10px] leading-none font-bold tabular-nums">
                    {i + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {text && (
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{readoutLabel}</span>
            <span className="font-mono text-2xl leading-none font-semibold tabular-nums">{text}</span>
          </div>
        )}
      </div>

      {legend && (
        <ol aria-hidden className="grid gap-x-6 gap-y-1 text-[13px] @xl:auto-cols-[minmax(0,1fr)] @xl:grid-flow-col @xl:grid-rows-[repeat(var(--su-dip-rows),auto)]">
          {switches.map((s, i) => {
            const checked = isOn(i);
            return (
              <li key={s.value} className="flex min-w-0 items-baseline gap-2.5">
                <span className="w-4 shrink-0 text-right font-mono text-[11px] text-muted-foreground tabular-nums">{i + 1}</span>
                <span className={cn("min-w-0 flex-1 truncate", !checked && "text-muted-foreground")}>{s.label}</span>
                <span className={cn("w-7 shrink-0 font-mono text-[11px] font-semibold", checked ? "text-foreground" : "text-muted-foreground")}>{checked ? onLabel : "OFF"}</span>
              </li>
            );
          })}
        </ol>
      )}

      {name && <input type="hidden" name={name} value={n} disabled={disabled} />}
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
