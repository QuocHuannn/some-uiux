"use client";
/** @registry part-of="error-pages" */
/**
 * A 404 whose 0 is a tunnel: take either side of it and pull it open, and you walk through five hours of cut-paper
 * landscape, from night to a house in the morning, which is your home page. It is a link that lies on the 0, so a press,
 * Enter and "open in a new tab" work as on any link. Escape turns round, on a pull and on the walk; a second press skips
 * the walk. An illustration for NotFoundPage (`scene`), whose own link home is always there next to it.
 */
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { isSettled, SPRING, stepSpring, type SpringState } from "@/lib/some-uiux/motion-utils";
import { paintTunnel, TUNNEL_COLORS, tunnelBox } from "./tunnel-scene";

export interface NotFoundTunnelProps {
  /** Where home is. Default "/". */
  href?: string;
  /** You have arrived: go home with your router. Without it the browser follows `href`. */
  onHome?: () => void;
  /** How long the walk takes, ms. Default 2200. */
  duration?: number;
  /** Six hex colours: five hours from night to sunrise, then the morning at home. */
  colors?: readonly string[];
  /** The link's name for screen readers. Default "Go back home". */
  label?: string;
  /** The line under the picture. null hides it. */
  hint?: string | null;
  className?: string;
  /** Set a `height` here; by default the picture is as high as 44% of its width, between 170 and 320px. */
  style?: CSSProperties;
}

/** Pulled this far, letting go walks home. */
const GO = 0.55;
/** How far the 0 opens for a pointer over it or for focus. */
const PEEK = 0.07;
/** The page is still here this long after you arrived, ms: the picture starts over. */
const STAY = 2400;
const REST: SpringState = { x: 0, v: 0 };

type Live = Required<Pick<NotFoundTunnelProps, "duration" | "href" | "colors">> & Pick<NotFoundTunnelProps, "onHome">;

/** Runs the picture on `node`, with the link `zero` laid over the 0. It draws only while something moves. */
function mountTunnel(root: HTMLElement, node: HTMLCanvasElement, zero: HTMLAnchorElement, live: { current: Live }) {
  const c = node.getContext("2d");
  if (!c) return null;
  const less = matchMedia("(prefers-reduced-motion: reduce)");
  const off = new AbortController();
  const { signal } = off;
  let [W, H, frame, last] = [0, 0, 0, 0];
  let stay: ReturnType<typeof setTimeout> | undefined;
  // How far each 0 is open: every one follows the 0 before it, so a pull runs down the tunnel.
  const opens: SpringState[] = Array.from({ length: TUNNEL_COLORS.length }, () => REST);
  let lean = REST;
  let [eye, look] = [0, 0];
  let [over, focus] = [false, false];
  /** The hand that pulls, and the side it took. */
  let hand: { id: number; from: number; side: number; far: number; moved: boolean } | null = null;
  /** "rest"; "out": on the way home; "back": turned round; "home": arrived. */
  let state: "rest" | "out" | "back" | "home" = "rest";
  let walk = 0;
  let pulled = false;

  const set = (next: typeof state) => {
    state = next;
    root.dataset.state = next;
  };
  const target = () => {
    if (state === "out" || state === "home") return 1;
    if (hand?.moved) {
      // Pulled wider than it can, or pushed together, it gives way less and less.
      if (hand.far > 1) return 1 + 0.05 * (1 - Math.exp(-(hand.far - 1) * 3));
      if (hand.far < 0) return -0.12 * (1 - Math.exp(hand.far * 2.5));
      return hand.far;
    }
    return over || focus ? PEEK : 0;
  };
  const paint = () => {
    if (!W) return;
    const box = tunnelBox(W, H, opens[0]!.x);
    paintTunnel(c, { width: W, height: H, opens: opens.map((o) => o.x), walk, eye, lean: lean.x, ink: getComputedStyle(root).color, colors: live.current.colors });
    Object.assign(zero.style, { left: `${box.left}px`, top: `${box.y}px`, width: `${box.zero}px`, height: `${box.high}px`, borderRadius: `${Math.min(box.zero, box.high) / 2}px` });
  };
  const arrive = () => {
    set("home");
    const { onHome, href } = live.current;
    if (onHome) onHome();
    else {
      const to = new URL(href, location.href);
      location.assign(to);
      // The next page is loading: home stays in view until it is there.
      if (to.origin + to.pathname + to.search !== location.origin + location.pathname + location.search) return;
    }
    // A link to this very page, or an app that stays: the picture goes back to its start.
    stay = setTimeout(() => {
      const fade = less.matches ? null : node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" });
      const over = () => {
        restart();
        fade?.cancel();
        if (!less.matches) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280 }).finished?.catch(() => {});
      };
      if (fade) fade.finished.then(over, () => {});
      else over();
    }, STAY);
  };
  const restart = () => {
    clearTimeout(stay);
    opens.fill(REST);
    lean = REST;
    [walk, hand] = [0, null];
    set("rest");
    paint();
    wake();
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(last ? now - last : 16, 64);
    last = now;
    const calm = less.matches;
    const to = target();
    // Under the hand it follows at once; by itself it takes its time.
    const spring = hand?.moved ? { stiffness: 900, damping: 60 } : SPRING.glide;
    const speed = opens[0]!.v;
    let still = true;
    opens.forEach((o, i) => {
      const goal = i ? opens[i - 1]!.x : to;
      const cfg = { ...(i ? { stiffness: 520, damping: 40 } : spring), rest: 0.002 };
      const next = calm ? { x: goal, v: 0 } : stepSpring(o, goal, dt, cfg);
      const done = isSettled(next, goal, cfg);
      opens[i] = done ? { x: goal, v: 0 } : next;
      still &&= done;
    });
    // The 4s are pushed: they lean with the speed, and swing back.
    const push = clampTo(speed * 0.035, 0.16);
    const swing = { stiffness: 260, damping: 15, rest: 0.002 };
    lean = calm ? REST : stepSpring(lean, push, dt, swing);
    if (Math.abs(push) < 0.002 && isSettled(lean, 0, swing)) lean = REST;
    else still = false;
    const goal = state === "rest" && !hand ? look : 0;
    eye = calm ? 0 : eye + (goal - eye) * (1 - Math.exp(-dt / 160));
    if (Math.abs(goal - eye) < 0.002) eye = calm ? 0 : goal;
    else still = false;

    // The walk starts while the 0 is still opening, and can turn round.
    if (state === "out" && (walk || opens[0]!.x > 0.5)) walk = Math.min(1, walk + dt / Math.max(1, live.current.duration));
    if (state === "back") {
      walk = Math.max(0, walk - (dt * 2.5) / Math.max(1, live.current.duration));
      if (!walk) set("rest");
    }
    paint();
    if (state === "out" && walk >= 1) return arrive();
    if (!still || state === "out" || state === "back") wake();
    else last = 0;
  };
  const wake = () => {
    if (!frame && !signal.aborted && state !== "home") frame = requestAnimationFrame(tick);
  };

  /** Home, by the tunnel. With reduced motion there is no walk. */
  const go = () => {
    if (state === "home") return;
    // A second press is in a hurry.
    if (less.matches || state === "out") {
      opens.fill({ x: 1, v: 0 });
      walk = 1;
      paint();
      return arrive();
    }
    set("out");
    wake();
  };
  const cancel = () => {
    if (hand) {
      if (zero.hasPointerCapture(hand.id)) zero.releasePointerCapture(hand.id);
      // The click that ends this pull is not a press.
      pulled = hand.moved;
      hand = null;
    } else if (state === "out") set("back");
    wake();
  };

  zero.addEventListener(
    "pointerdown",
    (e) => {
      pulled = false;
      if (e.button || !e.isPrimary || state !== "rest") return;
      const r = zero.getBoundingClientRect();
      // The side that you take is the side that you pull.
      hand = { id: e.pointerId, from: e.clientX, side: e.clientX < r.left + r.width / 2 ? -1 : 1, far: 0, moved: false };
    },
    { signal },
  );
  root.addEventListener(
    "pointermove",
    (e) => {
      const r = root.getBoundingClientRect();
      if (e.pointerType !== "touch") {
        look = clampTo(((e.clientX - r.left) / r.width) * 2 - 1, 1);
        over = e.target === zero;
      }
      if (hand && e.pointerId === hand.id) {
        // The picture may be drawn at another scale than its layout.
        const reach = tunnelBox(W, H, 0).reach * (r.width / W);
        const by = (e.clientX - hand.from) * hand.side;
        if (!hand.moved && Math.abs(by) > 5) {
          hand.moved = true;
          zero.setPointerCapture(hand.id);
        }
        hand.far = by / reach + PEEK;
      }
      wake();
    },
    { signal },
  );
  root.addEventListener("pointerleave", () => ((over = false), (look = 0), wake()), { signal });
  addEventListener(
    "pointerup",
    (e) => {
      if (!hand || e.pointerId !== hand.id) return;
      const { moved, far } = hand;
      hand = null;
      // After a pull, the click that follows is not a press.
      pulled = moved;
      if (moved && far > GO) go();
      wake();
    },
    { signal },
  );
  for (const type of ["pointercancel", "lostpointercapture"] as const) zero.addEventListener(type, (e) => void (hand?.id === e.pointerId && cancel()), { signal });
  addEventListener("blur", () => void (hand && cancel()), { signal });
  addEventListener("keydown", (e) => void (e.key === "Escape" && (hand || state === "out") && cancel()), { signal });
  zero.addEventListener("focus", () => ((focus = zero.matches(":focus-visible")), wake()), { signal });
  zero.addEventListener("blur", () => ((focus = false), wake()), { signal });
  // Someone who comes back with the back button finds the page as it was at first.
  addEventListener("pageshow", (e) => void (e.persisted && restart()), { signal });

  const measure = () => {
    [W, H] = [root.clientWidth, root.clientHeight];
    const dpr = Math.min(devicePixelRatio || 1, 2);
    [node.width, node.height] = [Math.round(W * dpr), Math.round(H * dpr)];
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  };
  const size = new ResizeObserver(() => void ((root.clientWidth !== W || root.clientHeight !== H) && measure()));
  size.observe(root);
  // The number is drawn in the text colour, which changes with the theme.
  const theme = new MutationObserver(() => paint());
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paint, { signal });
  set("rest");
  measure();
  return {
    /** Whether the click that just came ended a pull. */
    pulled: () => pulled,
    go,
    paint,
    stop() {
      off.abort();
      cancelAnimationFrame(frame);
      clearTimeout(stay);
      size.disconnect();
      theme.disconnect();
    },
  };
}

const clampTo = (n: number, most: number) => Math.min(most, Math.max(-most, n));

export function NotFoundTunnel({ href = "/", onHome, duration = 2200, colors = TUNNEL_COLORS, label = "Go back home", hint = "Pull the zero open, or press it, to walk home", className, style }: NotFoundTunnelProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const zero = useRef<HTMLAnchorElement>(null);
  const run = useRef<ReturnType<typeof mountTunnel>>(null);
  // Read as it goes, so new settings do not start it again.
  const live = useRef<Live>({ href, onHome, duration, colors });
  // Six colours, or the kit's own.
  const palette = colors.length === TUNNEL_COLORS.length ? colors : TUNNEL_COLORS;
  useLayoutEffect(() => {
    live.current = { href, onHome, duration, colors: palette };
  });
  useLayoutEffect(() => {
    run.current = mountTunnel(root.current!, canvas.current!, zero.current!, live);
    return () => run.current?.stop();
  }, []);
  const key = palette.join();
  useEffect(() => run.current?.paint(), [key]);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // A new tab stays a new tab.
    if (!run.current || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    // A pull ends in a click too; the keyboard's click has no detail.
    if (e.detail && run.current.pulled()) return;
    run.current.go();
  };

  return (
    <div className={cn("w-full", className)}>
      <div ref={root} data-slot="not-found-tunnel" className="group/tunnel relative isolate h-[clamp(170px,44cqw,320px)] w-full overflow-hidden rounded-3xl text-foreground" style={style}>
        <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
        <a
          ref={zero}
          href={href}
          draggable={false}
          aria-label={label}
          onClick={onClick}
          onDragStart={(e) => e.preventDefault()}
          className={cn("absolute inset-y-[10%] left-1/3 w-1/3 cursor-ew-resize touch-pan-y rounded-full select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]", focusRing, "group-data-[state=home]/tunnel:outline-none! group-data-[state=out]/tunnel:outline-none!")}
        />
      </div>
      {hint !== null && <p className="mt-2 text-center text-[12.5px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
