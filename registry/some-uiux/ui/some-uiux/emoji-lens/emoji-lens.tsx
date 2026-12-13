/** @registry name="emoji-lens" type="ui" title="Emoji Lens" description="A headline whose letters turn into emoji under the pointer. Lens swells the emoji near the cursor, Pop flips letters one by one, Burst scatters them from a click." */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type EmojiLensMode = "lens" | "pop" | "burst";

export type EmojiLensProps = {
  /** The headline text. Spaces are kept as spaces. */
  text: string;
  /** Emoji assigned to letters in order, cycling. */
  emoji?: string[];
  mode?: EmojiLensMode;
  /** Pointer distance in px within which lens mode reacts. */
  radius?: number;
  /** Hide the system cursor over the headline (lens and pop only). */
  hideCursor?: boolean;
  /** Stop all reactions; the headline renders as plain text. */
  paused?: boolean;
  className?: string;
};

const DEFAULT_EMOJI = ["🤖", "🧠", "⚡", "✨", "🚀", "💡", "🔥", "🌀"];
const POP_HOLD_MS = 900;
const BURST_HOLD_MS = 1200;

export function EmojiLens({
  text,
  emoji = DEFAULT_EMOJI,
  mode = "lens",
  radius = 120,
  hideCursor = false,
  paused = false,
  className,
}: EmojiLensProps) {
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [popped, setPopped] = useState<Set<number>>(() => new Set());
  const [burst, setBurst] = useState<{ x: number; y: number; id: number } | null>(null);
  const [offsets, setOffsets] = useState<{ dx: number; dy: number }[]>([]);
  const timers = useRef<number[]>([]);
  // useSyncExternalStore with a false server snapshot: the first client render matches the server HTML.
  const reduced = useReducedMotion();
  const active = !paused && !reduced;

  const chars = Array.from(text);
  const letterIndexes = chars.map((c, i) => (c.trim() ? i : -1)).filter((i) => i >= 0);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  // Measure letter centres relative to the wrapper in the given pointer space.
  const centres = () => {
    const wrap = wrapRef.current;
    if (!wrap) return [];
    const base = wrap.getBoundingClientRect();
    return letterIndexes.map((i) => {
      const r = letterRefs.current[i]?.getBoundingClientRect();
      return r ? { i, x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 } : { i, x: 0, y: 0 };
    });
  };

  const onMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!active || mode === "burst") return;
    const base = e.currentTarget.getBoundingClientRect();
    const p = { x: e.clientX - base.left, y: e.clientY - base.top };
    setPointer(p);
    if (mode === "pop") {
      const hit = centres().filter((c) => Math.hypot(c.x - p.x, c.y - p.y) < radius * 0.35);
      if (hit.length) {
        setPopped((prev) => {
          const next = new Set(prev);
          hit.forEach((h) => next.add(h.i));
          return next;
        });
        hit.forEach((h) => {
          const t = window.setTimeout(() => {
            setPopped((prev) => {
              const next = new Set(prev);
              next.delete(h.i);
              return next;
            });
          }, POP_HOLD_MS);
          timers.current.push(t);
        });
      }
    }
  };

  const onClick = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!active || mode !== "burst") return;
    const base = e.currentTarget.getBoundingClientRect();
    const p = { x: e.clientX - base.left, y: e.clientY - base.top };
    const next = centres().map((c) => {
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const push = 40 + Math.random() * 30;
      return { dx: (dx / d) * push, dy: (dy / d) * push };
    });
    setOffsets(next);
    setBurst({ x: p.x, y: p.y, id: Date.now() });
    const t = window.setTimeout(() => setBurst(null), BURST_HOLD_MS);
    timers.current.push(t);
  };

  // Lens strength per letter: 0 far away, 1 under the pointer.
  const strengthFor = (i: number, c: { i: number; x: number; y: number }[]) => {
    if (!pointer) return 0;
    const hit = c.find((k) => k.i === i);
    if (!hit) return 0;
    const d = Math.hypot(hit.x - pointer.x, hit.y - pointer.y);
    return Math.max(0, 1 - d / radius);
  };

  const [centreList, setCentreList] = useState<{ i: number; x: number; y: number }[]>([]);
  useLayoutEffect(() => {
    if (pointer && mode === "lens") setCentreList(centres());
  }, [pointer, mode]);

  let emojiCursor = 0;
  return (
    <span
      ref={wrapRef}
      onPointerMove={onMove}
      onPointerLeave={() => setPointer(null)}
      onClick={onClick}
      className={cn(
        "relative inline-block select-none font-semibold leading-none tracking-tight text-foreground",
        hideCursor && mode !== "burst" && active && "cursor-none",
        className,
      )}
      style={{ fontSize: "clamp(2.25rem, 6vw, 4.5rem)" } as CSSProperties}
    >
      {chars.map((c, i) => {
        if (!c.trim()) return <span key={i}>{c}</span>;
        const e = emoji[emojiCursor++ % emoji.length];
        const isPopped = popped.has(i);
        const strength = mode === "lens" && active ? strengthFor(i, centreList) : 0;
        const off = offsets[i];
        const showEmoji =
          !active
            ? false
            : mode === "pop"
              ? isPopped
              : mode === "burst"
                ? burst !== null
                : strength > 0;
        const scale = mode === "lens" ? 0.6 + strength * 1.1 : 1;
        return (
          <span
            key={i}
            ref={(el) => {
              letterRefs.current[i] = el;
            }}
            className="relative inline-block"
          >
            <span
              className="inline-block transition-opacity duration-150"
              style={{ opacity: showEmoji ? 0 : 1 }}
            >
              {c}
            </span>
            <span
              aria-hidden
              className="absolute inset-0 flex items-center justify-center transition-[transform,opacity] duration-300 ease-out"
              style={{
                opacity: showEmoji ? 1 : 0,
                transform:
                  mode === "burst" && burst && off
                    ? `translate(${off.dx}px, ${off.dy}px) scale(1.15)`
                    : mode === "lens"
                      ? `scale(${scale})`
                      : `scale(${showEmoji ? 1 : 0.4})`,
              }}
            >
              {e}
            </span>
          </span>
        );
      })}
      {burst && <span key={burst.id} className="sr-only">Burst</span>}
    </span>
  );
}

export default EmojiLens;
