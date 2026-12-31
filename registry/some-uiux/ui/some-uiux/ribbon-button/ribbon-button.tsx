"use client";
/** @registry name="ribbon-button" type="ui" title="Ribbon Button" description="The button of a last step, tied up with a bow. Pull either end and the loops slip through the knot until it opens and the work runs; or press it, or use Enter, and it unties itself. If the work fails the bow ties itself again and the reason stands under it." */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Spinner } from "../spinner";
import { Bow, HALF, PARTS, RESTING, tailLine, tiedPaths, VIEW, WIDTH, type BowPaths } from "./bow";

export type RibbonButtonStatus = "idle" | "working" | "done" | "error";

export interface RibbonButtonProps {
  /** What it does: "Publish the album". Up to three short lines. */
  children: ReactNode;
  /** Runs once the knot is open. Return false or a reason to refuse; throwing refuses too. A promise keeps it working. */
  onFinish?: () => unknown;
  /** Controlled state. Leave it out and the button follows `onFinish` itself. */
  status?: RibbonButtonStatus;
  defaultStatus?: RibbonButtonStatus;
  /** Called with each state the button goes through by itself. */
  onStatusChange?: (status: RibbonButtonStatus) => void;
  workingLabel?: ReactNode;
  doneLabel?: ReactNode;
  /** Why it failed, with `status="error"`. Default "That did not work. Try again." */
  error?: string;
  /** Under the button while there is nothing to report. */
  hint?: ReactNode;
  /** Any CSS colour. Default `--su-ribbon`, else `--chart-1`. */
  ribbonColor?: string;
  disabled?: boolean;
  className?: string;
}

/** From the knot to the end edge of the button, px. */
const KNOT = 74;
const SPREAD = { duration: 460, easing: "cubic-bezier(.3,.7,.2,1)" };
const REST = tiedPaths(RESTING);
const LOOK: Record<keyof BowPaths, string> = {
  backL: "fill-(--su-ribbon-back)",
  backR: "fill-(--su-ribbon-back)",
  tailL: "fill-(--su-ribbon-low)",
  tailR: "fill-(--su-ribbon-low)",
  tailSheenL: "fill-white/20",
  tailSheenR: "fill-white/20",
  frontL: "fill-(--su-ribbon)",
  frontR: "fill-(--su-ribbon)",
  sheenL: "fill-white/30",
  sheenR: "fill-white/30",
  foldL: "fill-black/30",
  foldR: "fill-black/30",
  looseBack: "fill-(--su-ribbon-back)",
  looseFront: "fill-(--su-ribbon)",
};
/** What lies under what. */
const ORDER = ["tailL", "tailSheenL", "tailR", "tailSheenR", "backL", "backR", "frontL", "sheenL", "foldL", "frontR", "sheenR", "foldR", "looseBack", "looseFront"] as const satisfies readonly (typeof PARTS)[number][];
const waits = (v: unknown): v is PromiseLike<unknown> => typeof (v as PromiseLike<unknown> | undefined)?.then === "function";
const line = (p: ReturnType<typeof tailLine>) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
const GRIPS = [line(tailLine(RESTING, 0)), line(tailLine(RESTING, 1))] as const;

export function RibbonButton({ children, onFinish, status: statusProp, defaultStatus = "idle", onStatusChange, workingLabel = "Working", doneLabel = "Done", error = "That did not work. Try again.", hint, ribbonColor, disabled, className }: RibbonButtonProps) {
  const [own, setOwn] = useState<{ status: RibbonButtonStatus; reason?: string }>({ status: defaultStatus });
  const status = statusProp ?? own.status;
  const open = status === "working" || status === "done";
  // A button that is disabled as it works would drop the focus.
  const off = disabled && !open;
  const [first] = useState(open);

  const svg = useRef<SVGSVGElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const parts = useRef<Partial<Record<string, SVGPathElement | null>>>({});
  const knot = useRef<SVGGElement>(null);
  const bands = useRef<(SVGGElement | null)[]>([null, null]);
  const grips = useRef<(SVGPathElement | null)[]>([null, null]);
  const bow = useRef<Bow>(null);
  const loop = useRef({ raf: 0, last: 0, seen: true });
  const letGo = useRef<((how: "drop" | "cancel") => void) | null>(null);
  const retie = useRef(0);
  const wantOpen = useRef(open);
  const cb = useRef<() => void>(() => {});

  const draw = useCallback(() => {
    const b = bow.current;
    if (!b) return;
    const d = b.paths();
    for (const p of PARTS) parts.current[p]?.setAttribute("d", d[p]);
    if (svg.current) svg.current.style.opacity = b.opacity < 1 ? String(b.opacity) : "";
    const tied = b.mode !== "loose" && b.mode !== "gone";
    if (knot.current) {
      knot.current.style.display = tied ? "" : "none";
      knot.current.setAttribute("transform", `scale(${(1 - 0.22 * b.drawn).toFixed(3)})`);
    }
    grips.current.forEach((g, i) => {
      if (!g) return;
      const e = b.end(i as 0 | 1);
      g.style.display = tied || b.mode === "loose" ? "" : "none";
      if (tied) g.setAttribute("d", `M0 14L${e[0].toFixed(1)} ${e[1].toFixed(1)}`);
    });
  }, []);

  /** The band round the button: away over the edges, or back from them. */
  const band = useCallback((on: boolean, still: boolean) => {
    bands.current.forEach((el) => {
      if (!el) return;
      const to = on ? "scaleY(1)" : "scaleY(0)";
      const from = getComputedStyle(el).transform;
      el.style.transform = to;
      el.getAnimations().forEach((a) => a.cancel());
      if (!still) el.animate([{ transform: from === "none" ? "scaleY(1)" : from }, { transform: to }], { duration: on ? 240 : 200, easing: on ? "cubic-bezier(.22,1,.36,1)" : "cubic-bezier(.5,0,.8,.4)" });
    });
  }, []);

  /** One step of the ribbon; the work runs in the step in which the knot gives. */
  const advance = useCallback(
    (dt: number) => {
      const b = bow.current;
      if (!b) return "still";
      const state = b.step(dt);
      if (state === "open") {
        b.open();
        band(false, false);
        cb.current();
      }
      draw();
      return state;
    },
    [band, draw],
  );

  const wake = useCallback(() => {
    const l = loop.current;
    if (l.raf || !l.seen) return;
    l.last = performance.now();
    const frame = (now: number) => {
      l.raf = 0;
      const state = advance(Math.min(0.034, Math.max(0.001, (now - l.last) / 1000)));
      l.last = now;
      if (state !== "still" && l.seen && !l.raf) l.raf = requestAnimationFrame(frame);
    };
    l.raf = requestAnimationFrame(frame);
  }, [advance]);

  /** Makes the bow what the state says: tied while there is something left to do. */
  const settle = useCallback(() => {
    clearTimeout(retie.current);
    const b = bow.current;
    if (!b) return;
    const still = prefersReducedMotion() || !loop.current.seen;
    const tied = b.mode !== "loose" && b.mode !== "gone";
    if (wantOpen.current === !tied) return;
    letGo.current?.("cancel");
    if (wantOpen.current) {
      if (still) b.gone();
      else b.open();
      band(false, still);
    } else {
      b.tie(still);
      band(true, still);
    }
    draw();
    wake();
  }, [band, draw, wake]);

  useLayoutEffect(() => {
    bow.current = new Bow();
    if (wantOpen.current) {
      bow.current.gone();
      band(false, true);
    }
    draw();
    const l = loop.current;
    // Pressed and out of sight before it was untied: the work does not wait for the ribbon.
    const rush = () => {
      if (bow.current?.mode !== "auto") return;
      bow.current.gone();
      band(false, true);
      draw();
      cb.current();
    };
    const io = new IntersectionObserver(([e]) => {
      l.seen = !!e?.isIntersecting;
      if (l.seen) return wake();
      cancelAnimationFrame(l.raf);
      l.raf = 0;
      rush();
    });
    const onHide = () => document.hidden && rush();
    document.addEventListener("visibilitychange", onHide);
    if (root.current) io.observe(root.current);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      letGo.current?.("cancel");
      clearTimeout(retie.current);
      cancelAnimationFrame(l.raf);
      l.raf = 0;
    };
  }, [band, draw, wake]);

  const shown = useRef(open);
  useEffect(() => {
    wantOpen.current = open;
    if (shown.current === open) return;
    shown.current = open;
    clearTimeout(retie.current);
    if (open) return settle();
    // The ink leaves first, then the bow is tied over the button again.
    retie.current = window.setTimeout(settle, prefersReducedMotion() ? 0 : 220);
    return () => clearTimeout(retie.current);
  }, [open, settle]);

  // Taken away in mid-pull, or while it unties itself: nothing runs.
  useEffect(() => {
    if (!disabled) return;
    letGo.current?.("cancel");
    if (bow.current?.mode !== "auto") return;
    bow.current.mode = "tied";
    wake();
  }, [disabled, wake]);

  const finish = async () => {
    const mine = statusProp === undefined;
    const to = (next: RibbonButtonStatus, reason?: string) => {
      setOwn({ status: next, reason });
      onStatusChange?.(next);
    };
    let result: unknown;
    try {
      result = onFinish?.();
      if (waits(result)) {
        if (mine) to("working");
        result = await result;
      }
    } catch (err) {
      result = (err instanceof Error && err.message) || false;
    }
    if (mine) {
      if (result === false || typeof result === "string") to("error", result || undefined);
      else to("done");
    }
    if (!root.current) return;
    // Whoever holds the state may say no: then the bow comes back by itself.
    clearTimeout(retie.current);
    retie.current = window.setTimeout(settle, 520);
  };
  useLayoutEffect(() => {
    cb.current = () => void finish();
  });

  const press = (side: 0 | 1 = 1) => {
    const b = bow.current;
    if (!b || disabled || open || (b.mode !== "tied" && b.mode !== "held")) return;
    if (prefersReducedMotion()) {
      b.gone();
      band(false, true);
      draw();
      cb.current();
      return;
    }
    b.play(side);
    wake();
  };

  const local = (e: { clientX: number; clientY: number }) => {
    const el = root.current!;
    const box = svg.current!.getBoundingClientRect();
    const k = layoutScale(el);
    return [(e.clientX - box.left) / k.x - VIEW.left, (e.clientY - box.top) / k.y - VIEW.top] as const;
  };

  const onGrab = (e: ReactPointerEvent<SVGPathElement>, side: 0 | 1) => {
    const b = bow.current;
    if (!b || disabled || open || letGo.current || e.button !== 0 || b.mode !== "tied") return;
    e.preventDefault();
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    grip.style.cursor = "grabbing";
    const at = local(e);
    const from = b.end(side);
    let far = 0;
    const still = prefersReducedMotion();
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const p = local(ev);
      far = Math.max(far, Math.hypot(p[0] - at[0], p[1] - at[1]));
      if (far < 4) return;
      const to = [from[0] + p[0] - at[0], from[1] + p[1] - at[1]] as const;
      if (b.mode === "tied") b.grab(side, ...to);
      else b.drag(...to);
      wake();
    };
    const end = (how: "drop" | "cancel") => {
      letGo.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", stop);
      window.removeEventListener("keydown", key, true);
      grip.style.cursor = "";
      // A flick can be over before a frame has seen it.
      if (how === "drop" && b.mode === "held") advance(1 / 240);
      b.drop();
      if (still && b.mode === "loose") b.gone();
      if (how === "drop" && far < 4) press(side);
      else wake();
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      if (ev.type === "pointerup") move(ev);
      end(ev.type === "pointerup" ? "drop" : "cancel");
    };
    const stop = () => end("cancel");
    const key = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      end("cancel");
    };
    letGo.current = end;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", stop);
    window.addEventListener("keydown", key, true);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    // A key held down is one press, also when the work is refused meanwhile.
    if (e.repeat && e.key === "Enter") e.preventDefault();
    // It takes a moment to untie itself: long enough to change one's mind.
    if (e.key !== "Escape" || bow.current?.mode !== "auto") return;
    e.preventDefault();
    e.stopPropagation();
    bow.current.mode = "tied";
    wake();
  };

  const reason = statusProp === undefined ? (own.reason ?? error) : error;
  const failed = status === "error";
  // A long label gets a third line instead of an ellipsis.
  const long = typeof children === "string" && children.length > 24;
  const words = "absolute inset-y-0 start-0 flex min-w-0 items-center gap-2.5 ps-6 pe-6 text-start text-[16px] leading-5 font-semibold tracking-[-0.012em]";

  return (
    <div
      ref={root}
      data-slot="ribbon-button"
      data-status={status}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse" || disabled || prefersReducedMotion()) return;
        bow.current?.nudge();
        wake();
      }}
      className={cn("relative w-full max-w-[340px] min-w-[250px]", className)}
      style={{ "--su-ribbon": ribbonColor ?? "var(--chart-1)", "--su-ribbon-low": "color-mix(in oklab, var(--su-ribbon) 90%, black)", "--su-ribbon-back": "color-mix(in oklab, var(--su-ribbon) 66%, black)" } as CSSProperties}
    >
      <button
        type="button"
        disabled={off}
        aria-disabled={open || undefined}
        aria-busy={status === "working" || undefined}
        onClick={() => press()}
        onKeyDown={onKeyDown}
        className={cn(
          "relative block w-full forced-colors:border overflow-hidden rounded-[min(20px,calc(var(--radius,1rem)*99))] bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/.05),0_10px_24px_-14px_rgb(0_0_0/.28)] select-none dark:bg-[color-mix(in_oklab,var(--foreground)_7%,var(--card))]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          open ? "cursor-default" : "cursor-pointer",
          focusRing,
        )}
        style={{ height: HALF * 2 }}
      >
        <span className={words} style={{ insetInlineEnd: KNOT + 72, paddingInlineEnd: 0 }} aria-hidden={open || undefined}>
          <span className={cn("break-words", long ? "line-clamp-3 text-[14px] leading-[18px]" : "line-clamp-2")}>{children}</span>
        </span>
        {/* The ink runs out from under the knot. */}
        <span
          aria-hidden={!open || undefined}
          className="absolute inset-0 bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] [--su-at:calc(100%-74px)] motion-reduce:transition-none rtl:[--su-at:74px]"
          style={{ clipPath: open ? "circle(130% at var(--su-at) 50%)" : "circle(0% at var(--su-at) 50%)", transition: `clip-path ${open ? SPREAD.duration : 260}ms ${SPREAD.easing}` }}
        >
          <span className={cn(words, "end-0")}>
            {status === "working" ? (
              <Spinner className="size-[18px] flex-none" label="" />
            ) : (
              <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-[18px] flex-none">
                <path d="M4 9.5l3.5 3.5L14.5 5.5" pathLength={1} strokeDasharray="1" strokeDashoffset={status === "done" ? 0 : 1} className="transition-[stroke-dashoffset] delay-150 duration-300 motion-reduce:transition-none" />
              </svg>
            )}
            <span className="truncate">{status === "working" ? workingLabel : doneLabel}</span>
          </span>
        </span>
      </button>

      {/* The knot is as far from the end edge in both directions of writing; the bow round it is not mirrored. */}
      <span className="pointer-events-none absolute top-0 w-0" style={{ insetInlineEnd: KNOT }}>
        {/* touch-action has no effect on the paths themselves, so it is set here. */}
        <svg ref={svg} aria-hidden="true" width={VIEW.width} height={VIEW.height} viewBox={`${-VIEW.left} ${-VIEW.top} ${VIEW.width} ${VIEW.height}`} className={cn("pointer-events-none absolute touch-none overflow-visible [filter:drop-shadow(0_1px_1px_rgb(0_0_0/.18))_drop-shadow(0_4px_5px_rgb(0_0_0/.14))]", off && "opacity-50")} style={{ top: HALF - VIEW.top, left: -VIEW.left }}>
          {([-1, 1] as const).map((half, i) => (
            <g
              key={half}
              ref={(el) => {
                bands.current[i] = el;
              }}
              style={{ transformOrigin: `0 ${half * HALF}px`, transform: first ? "scaleY(0)" : undefined }}
            >
              <rect x={-WIDTH / 2} y={half < 0 ? -HALF : 0} width={WIDTH} height={HALF} className="fill-(--su-ribbon-low)" />
              <rect x={-WIDTH / 2 + 3} y={half < 0 ? -HALF : 0} width="3" height={HALF} className="fill-white/20" />
            </g>
          ))}
          {ORDER.map((p) => (
            <path
              key={p}
              ref={(el) => {
                parts.current[p] = el;
              }}
              d={first ? "" : REST[p]}
              className={LOOK[p]}
            />
          ))}
          <g ref={knot} style={{ display: first ? "none" : undefined }}>
            <path d="M-7.5 -6.5C-7 -10.5 7 -10.5 7.5 -6.5C9 -2 9 4 7.5 7.5C6 10.5 -6 10.5 -7.5 7.5C-9 4 -9 -2 -7.5 -6.5Z" className="fill-(--su-ribbon)" />
            <path d="M-7.5 7.5C-6 10.5 6 10.5 7.5 7.5C8.2 5.9 8.6 3.9 8.7 1.800C5 6 -5 6 -8.7 1.800C-8.6 3.9 -8.2 5.9 -7.5 7.5Z" className="fill-black/20" />
            <path d="M-4.5 -6.5C-2 -8 2 -8 4.5 -6.5C2.5 -5 -2.5 -5 -4.5 -6.5Z" className="fill-white/40" />
          </g>
          {([0, 1] as const).map((side) => (
            <path
              key={side}
              ref={(el) => {
                grips.current[side] = el;
              }}
              d={GRIPS[side]}
              onPointerDown={(e) => onGrab(e, side)}
              fill="none"
              stroke="transparent"
              strokeWidth="26"
              strokeLinecap="round"
              className={cn(open || disabled ? "pointer-events-none" : "cursor-grab [pointer-events:stroke]")}
              style={{ display: first ? "none" : undefined }}
            />
          ))}
        </svg>
      </span>

      {/* The ends hang into this space. */}
      <div className="flex min-h-9 items-center pt-2 text-[12.5px] leading-4" style={{ paddingInlineEnd: KNOT + 42 }}>
        {failed ? <p className="text-red-700 dark:text-red-300">{reason}</p> : hint && !open ? <p className="text-muted-foreground">{hint}</p> : null}
      </div>
      <p role="status" className="sr-only">
        {failed ? reason : status === "working" ? workingLabel : status === "done" ? doneLabel : ""}
      </p>
    </div>
  );
}

export default RibbonButton;
