"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/keycard.tsx (KeycardSwipe)
   and packages/ui/src/styles/keycard.css @dc3ffb7. */

/**
 * Keycard: an access card in a swipe reader. Drag the card through the channel (a long enough drag or a quick flick
 * reads it; a short one springs back), or simply tap it, press Enter or Space: the card makes the whole swipe by itself.
 * The reader lamp turns amber while your check runs, then green for granted or red with a shake for refused, and the
 * plate says so in words that are announced politely. After a few seconds the reader is ready again.
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, rubberBand } from "@/lib/some-uiux/motion-utils";

export type KeycardTone = "slate" | "teal" | "plum";
export type KeycardStatus = "idle" | "reading" | "granted" | "denied";

export interface KeycardLabels {
  idle: string;
  reading: string;
  granted: string;
  denied: string;
  short: string;
}

export interface KeycardProps {
  /** Name printed on the card. */
  holder: string;
  /** Second line on the card: a role, shift or access level. */
  detail?: string;
  /** Small print at the top of the card, e.g. the site or the team. */
  issuer?: string;
  /** Printed bottom right, e.g. the last digits of the card number. */
  code?: string;
  /** Decides each swipe. Return true to grant; a promise keeps the reader amber until it settles. A throw refuses. */
  onSwipe?: () => boolean | Promise<boolean>;
  /** The action, read before the card's own text. Default "Swipe card". */
  label?: string;
  labels?: Partial<KeycardLabels>;
  /** Back to ready after granted or refused, in ms. 0 keeps the result. Default 3000. */
  resetAfter?: number;
  tone?: KeycardTone;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const LABELS: KeycardLabels = {
  idle: "Swipe or tap the card",
  reading: "Reading card…",
  granted: "Access granted",
  denied: "Card refused",
  short: "Swipe the whole card through",
};

const TONE: Record<KeycardTone, string> = {
  slate: "bg-[linear-gradient(135deg,oklch(0.42_0.03_255),oklch(0.26_0.03_260))]",
  teal: "bg-[linear-gradient(135deg,oklch(0.46_0.07_195),oklch(0.28_0.05_210))]",
  plum: "bg-[linear-gradient(135deg,oklch(0.42_0.09_330),oklch(0.26_0.06_310))]",
};

const LED: Record<KeycardStatus, string> = {
  idle: "oklch(0.5 0.01 260)",
  reading: "oklch(0.83 0.16 75)",
  granted: "oklch(0.8 0.17 150)",
  denied: "oklch(0.66 0.21 27)",
};

/** Share of the channel a drag must cover to read the card, and the flick speed (px/ms) that reads it however short. */
const SWIPE_SHARE = 0.6;
const FLICK = 0.55;
/** A drag shorter than this share springs back without a hint. */
const HINT_SHARE = 0.2;

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Keycard({
  holder,
  detail,
  issuer,
  code,
  onSwipe,
  label = "Swipe card",
  labels: labelsProp,
  resetAfter = 3000,
  tone = "slate",
  disabled = false,
  className,
  style,
}: KeycardProps) {
  const labels = { ...LABELS, ...labelsProp };
  const [status, setStatus] = useState<KeycardStatus>("idle");
  const [hint, setHint] = useState(false);
  const [said, setSaid] = useState("");
  const statusId = useId();
  const track = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLButtonElement>(null);
  const x = useRef(0);
  const busy = useRef(false);
  const alive = useRef(true);
  const timer = useRef(0);
  const drag = useRef<null | { id: number; start: number; base: number; samples: { x: number; t: number }[]; moved: boolean }>(null);
  const swallow = useRef(false);

  useEffect(() => {
    alive.current = true;
    const el = card.current;
    return () => {
      alive.current = false;
      window.clearTimeout(timer.current);
      el?.getAnimations().forEach((a) => a.cancel());
    };
  }, []);

  const travel = () => Math.max(0, (track.current?.clientWidth ?? 0) - (card.current?.offsetWidth ?? 0));
  const dir = () => (track.current && getComputedStyle(track.current).direction === "rtl" ? -1 : 1);

  const place = (to: number) => {
    x.current = to;
    if (card.current) card.current.style.transform = `translateX(${to * dir()}px)`;
  };
  /** Stops a glide where the card is drawn now (mid-glide `x` already holds the glide's target), so nothing jumps. */
  const settle = () => {
    const el = card.current;
    if (!el?.getAnimations().length) return;
    const at = new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 * dir();
    el.getAnimations().forEach((a) => a.cancel());
    place(at);
  };
  /** Glide the card to `to`; resolves when it gets there (at once under reduced motion or with nothing to move). */
  const glide = async (to: number, ms: number, easing: string) => {
    const el = card.current;
    if (!el) return;
    settle();
    const from = x.current;
    place(to);
    if (reduced() || from === to) return;
    const anim = el.animate([{ transform: `translateX(${from * dir()}px)` }, { transform: `translateX(${to * dir()}px)` }], { duration: ms, easing });
    await anim.finished.catch(() => undefined);
  };

  const say = (text: string) => setSaid((s) => (s.replace(/\u00a0+$/, "") === text ? s + "\u00a0" : text));

  const swipe = async () => {
    if (busy.current || disabled) return;
    busy.current = true;
    window.clearTimeout(timer.current);
    setHint(false);
    setStatus("reading");
    say(labels.reading);
    // The decision starts now; the card's trip through the reader does not hold it up.
    const decision = (async () => {
      try {
        return (await onSwipe?.()) ?? true;
      } catch {
        return false;
      }
    })();
    await glide(travel(), MOTION.travel, EASE.out);
    const ok = await decision;
    if (!alive.current) return;
    setStatus(ok ? "granted" : "denied");
    say(ok ? labels.granted : labels.denied);
    // The card comes back out of the reader, slower than it went through; a refused card shakes on the way.
    await glide(0, 520, EASE.inOut);
    if (!ok && !reduced() && card.current) {
      await card.current
        .animate(
          [0, -7, 6, -4, 2, 0].map((d) => ({ transform: `translateX(${d}px)` })),
          { duration: 360, easing: "ease-out" },
        )
        .finished.catch(() => undefined);
    }
    busy.current = false;
    if (resetAfter > 0 && alive.current) timer.current = window.setTimeout(() => setStatus("idle"), resetAfter);
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || busy.current || drag.current || e.button !== 0) return;
    swallow.current = false;
    drag.current = { id: e.pointerId, start: e.clientX, base: 0, samples: [], moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if ((e.buttons & 1) === 0) {
      drag.current = null;
      void glide(0, MOTION.slow, EASE.spring);
      return;
    }
    if (!d.moved) {
      if (Math.abs(e.clientX - d.start) < 6) return;
      d.moved = true;
      swallow.current = true;
      // Caught while springing home: carry on from where the card is, not from the start of the channel.
      settle();
      d.base = x.current;
      d.start = e.clientX;
      d.samples.push({ x: d.base, t: e.timeStamp });
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointers cannot be captured; the drag works while the pointer stays on the card.
      }
    }
    const raw = d.base + (e.clientX - d.start) * dir();
    const max = travel();
    // Resistance past either end instead of a hard stop.
    place(raw < 0 ? -rubberBand(-raw, 24) : raw > max ? max + rubberBand(raw - max, 24) : raw);
    d.samples.push({ x: x.current, t: e.timeStamp });
    if (d.samples.length > 6) d.samples.shift();
  };
  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const speed = (last.x - first.x) / Math.max(1, last.t - first.t);
    const max = travel();
    if (x.current >= max * SWIPE_SHARE || (speed > FLICK && x.current > 12)) {
      void swipe();
      return;
    }
    if (x.current > max * HINT_SHARE) {
      setHint(true);
      say(labels.short);
    }
    void glide(0, MOTION.slow, EASE.spring);
  };
  const cancelDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    void glide(0, MOTION.slow, EASE.spring);
  };

  const text = hint && status === "idle" ? labels.short : labels[status];

  return (
    <div
      ref={track}
      data-su-keycard=""
      data-status={status}
      className={cn("relative w-full max-w-sm pb-12", disabled && "opacity-60", className)}
      style={style}
    >
      <button
        ref={card}
        type="button"
        aria-describedby={statusId}
        aria-disabled={disabled || status === "reading" || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={cancelDrag}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget && drag.current?.moved) cancelDrag();
        }}
        onClick={(e) => {
          // A drag already decided; a tap or a key (detail 0) makes the whole swipe.
          if (swallow.current && e.detail !== 0) {
            swallow.current = false;
            return;
          }
          void swipe();
        }}
        className={cn(
          "relative flex aspect-[1.586] w-[72%] flex-col justify-between overflow-hidden rounded-xl p-3.5 text-start text-white select-none sm:p-4",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(0_0_0/0.3),0_12px_24px_-12px_rgb(0_0_0/0.55)] [touch-action:pan-y]",
          "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid forced-colors:border forced-colors:border-[ButtonText]",
          disabled ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing",
          TONE[tone],
        )}
      >
        <span className="sr-only">{label}: </span>
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,rgb(255_255_255/0.12),transparent_55%)]" />
        <span className="relative flex items-start justify-between gap-2">
          {issuer && <span className="text-[10px] font-semibold tracking-[0.14em] text-white/90 uppercase">{issuer}</span>}
          <span aria-hidden className="ms-auto grid size-8 shrink-0 place-items-center rounded-full bg-white/15 text-[12px] font-semibold">
            {holder
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0])
              .join("")}
          </span>
        </span>
        <span className="relative flex flex-col gap-0.5 pb-[13%]">
          <span className="truncate text-[15px] leading-tight font-semibold">{holder}</span>
          {(detail || code) && (
            <span className="flex items-baseline justify-between gap-2 text-[11.5px] text-white/80">
              <span className="truncate">{detail}</span>
              {code && <span className="shrink-0 font-mono tabular-nums">{code}</span>}
            </span>
          )}
        </span>
        {/* The magnetic stripe: the part that rides inside the reader's channel. */}
        <span aria-hidden className="absolute inset-x-0 bottom-0.5 h-[9%] bg-[oklch(0.16_0.01_260)]" />
      </button>

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 z-10 flex h-[4.25rem] items-end rounded-lg px-4 pb-3",
          "bg-[linear-gradient(to_bottom,oklch(0.8_0.09_85),oklch(0.66_0.1_75))] dark:bg-[linear-gradient(to_bottom,oklch(0.74_0.08_82),oklch(0.62_0.085_72))]",
          "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.45),inset_0_-1px_0_rgb(0_0_0/0.25),0_1px_2px_rgb(0_0_0/0.3),0_10px_20px_-12px_rgb(0_0_0/0.5)]",
        )}
      >
        <span aria-hidden className="absolute inset-x-0 top-0 h-2 rounded-t-lg bg-[oklch(0.2_0.01_260)] shadow-[inset_0_2px_3px_rgb(0_0_0/0.6)]" />
        <span id={statusId} className="flex min-w-0 items-center gap-2 text-[11px] font-bold tracking-[0.12em] text-[oklch(0.22_0.03_70)] uppercase [text-shadow:0_1px_0_rgb(255_255_255/0.35)]">
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
            style={{ background: LED[status], boxShadow: status === "idle" ? "inset 0 -1px 1px rgb(0 0 0 / 0.4)" : `0 0 8px ${LED[status]}` }}
          />
          <span className="min-w-0 truncate">{text}</span>
        </span>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
