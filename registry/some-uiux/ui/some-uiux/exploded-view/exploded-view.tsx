"use client";
/**
 * Exploded View: a product screen made of stacked layers. Scrolling inside the block tips the screen back, pulls the
 * layers apart in depth with a flat label on a leader line for each one, lifts the layers out one at a time beside a
 * caption, and then closes the stack and stands it up again.
 *
 * One spring follows the scroll; each frame writes the group's rotation, every layer's depth and opacity, and the label
 * positions straight to the DOM. project() repeats the CSS transform maths for one point on each layer's edge, so the
 * labels can stay flat in their own column while their lines still end on the layer.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { createSpring, MotionStyle, type SpringHandle } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { MapArt, NoticeArt, RouteArt, SAMPLE_SIZE, SheetArt } from "./exploded-view-art";

export interface ExplodedLayer {
  id: string;
  /** Short name on the label and the stop button. */
  name: string;
  /** A few words under the name on wide stages. */
  detail?: string;
  /** The caption while this layer is lifted out. */
  body: string;
  /** What the layer draws, laid out at `size` design px. Decorative: it is hidden from assistive tech. */
  art: ReactNode;
}

export interface StopCaption {
  title: string;
  body: string;
}

/** Captions for the two assembled stops: before the layers part, and once they have closed again. */
export interface ExplodedCaptions {
  assembled: StopCaption;
  reassembled: StopCaption;
}

export interface ExplodedViewProps {
  title?: string;
  description?: string;
  /** Bottom to top. Two to six layers read well. */
  layers?: ExplodedLayer[];
  /** Captions for the assembled screen, first and last. */
  captions?: ExplodedCaptions;
  /** Design size of every layer, [width, height] px. */
  size?: [number, number];
  /** Scroll per stop, as a share of the frame height. Default 0.8. */
  length?: number;
  /** Called with the nearest stop whenever it changes. Stop 0 is the closed screen, 1…n are the layers in order, n + 1 is closed again. */
  onStopChange?: (stop: number) => void;
  className?: string;
}

export const SAMPLE_LAYERS: ExplodedLayer[] = [
  { id: "map", name: "Map", detail: "Muted streets, no labels", body: "The map sits at the bottom in quiet greys, so nothing on it competes with the trip drawn above.", art: <MapArt /> },
  { id: "route", name: "Route", detail: "The only accent colour", body: "The ride is one accent line with two stops and a moving dot. Every other part of the screen stays neutral.", art: <RouteArt /> },
  { id: "sheet", name: "Trip sheet", detail: "Within thumb reach", body: "The arrival time, three steps and the courier live in a sheet at the bottom, where a thumb already rests.", art: <SheetArt /> },
  { id: "notice", name: "Notice", detail: "Arrives, then leaves", body: "A short notice drops over the map when something changes and leaves on its own; it never covers the sheet.", art: <NoticeArt /> },
];

export const SAMPLE_CAPTIONS: ExplodedCaptions = {
  assembled: { title: "One tracking screen", body: "Keep scrolling and the four parts of the delivery screen come apart." },
  reassembled: { title: "Stacked again", body: "Each layer does one job, which is why the finished screen reads at a glance." },
};

/** For layers of your own without captions. */
const PLAIN_CAPTIONS: ExplodedCaptions = { assembled: { title: "The whole screen", body: "" }, reassembled: { title: "Back together", body: "" } };

/** Tilt at full separation, degrees. */
const TILT_X = 54;
const TURN_Z = -32;
const PERSPECTIVE = 1800;
const LIFT = 28;
const PROGRESS_SPRING = { stiffness: 150, damping: 26, rest: 0.0005 };
const RAD = Math.PI / 180;

/** Name and caption of stop i: 0 the assembled screen, 1…n the layers, n + 1 back together. */
function stopText(layers: ExplodedLayer[], captions: ExplodedCaptions, i: number) {
  if (i <= 0) return { name: captions.assembled.title, body: captions.assembled.body };
  if (i > layers.length) return { name: captions.reassembled.title, body: captions.reassembled.body };
  return { name: layers[i - 1].name, body: layers[i - 1].body };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** A point of a layer (centre-relative design px, depth z) as the CSS draws it: rotateZ, then rotateX, then perspective. */
function project(x: number, y: number, z: number, e: number, tilt = TILT_X, turn = TURN_Z): [number, number] {
  const az = turn * e * RAD;
  const ax = tilt * e * RAD;
  const x1 = x * Math.cos(az) - y * Math.sin(az);
  const y1 = x * Math.sin(az) + y * Math.cos(az);
  const y2 = y1 * Math.cos(ax) - z * Math.sin(ax);
  const z2 = y1 * Math.sin(ax) + z * Math.cos(ax);
  const k = PERSPECTIVE / (PERSPECTIVE - z2);
  return [x1 * k, y2 * k];
}

export function ExplodedView(props: ExplodedViewProps) {
  // The sample screen shows when neither layers nor captions are given.
  const data = orSample(props, { layers: SAMPLE_LAYERS, captions: SAMPLE_CAPTIONS });
  return <ExplodedViewView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function ExplodedViewView({ data, sample }: { data: ExplodedViewProps; sample: boolean }) {
  const {
    title = sample ? "How the tracking screen stacks" : "How the screen stacks",
    description = sample ? "A delivery screen in four layers. Scroll inside the frame to take it apart and see what each layer is for." : undefined,
    layers = NONE,
    captions = PLAIN_CAPTIONS,
    size = SAMPLE_SIZE,
    length = 0.8,
    onStopChange,
    className,
  } = data;
  const uid = useId();
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const layerEls = useRef<(HTMLDivElement | null)[]>([]);
  const outlineEls = useRef<(HTMLDivElement | null)[]>([]);
  const labelEls = useRef<(HTMLDivElement | null)[]>([]);
  const lineEls = useRef<(SVGLineElement | null)[]>([]);
  const dotEls = useRef<(SVGCircleElement | null)[]>([]);
  const spring = useRef<SpringHandle | null>(null);
  const stopRef = useRef(0);
  const [stop, setStop] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [scrolled, setScrolled] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [narrow, setNarrow] = useState(false);
  const n = layers.length;
  const last = n + 1;
  const [w, h] = size;
  const latest = useRef({ layers, captions, onStopChange });
  useLayoutEffect(() => {
    latest.current = { layers, captions, onStopChange };
  });

  /** Draws progress p (0 … n + 1 stops). */
  const draw = useCallback(
    (p: number) => {
      const st = stage.current;
      const g = group.current;
      if (!st || !g) return;
      const vw = st.clientWidth;
      const vh = st.clientHeight;
      const slim = vw < 520;
      // A narrow stage turns the stack less, so it stays tall instead of shrinking.
      const tilt = slim ? 58 : TILT_X;
      const turn = slim ? -16 : TURN_Z;
      const e = Math.min(smooth(clamp01(p)), smooth(clamp01(last - p)));
      const gap = (Math.min(h, w * 2.2) * (slim ? 0.42 : 0.34)) / Math.max(1, n - 1) + 36;
      const depth = (i: number, ee: number) => (i - (n - 1) / 2) * gap * ee;
      // Fit: the flat screen and the fully separated stack (plus the label column) must both fit the stage.
      const labelW = slim ? Math.min(108, vw * 0.3) : Math.min(200, vw * 0.32);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < n; i++) {
        for (const [cx, cy] of [
          [-w / 2, -h / 2],
          [w / 2, -h / 2],
          [w / 2, h / 2],
          [-w / 2, h / 2],
        ]) {
          const [x, y] = project(cx, cy, depth(i, 1) + LIFT, 1, tilt, turn);
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
      }
      const pad = 20;
      const fitOpen = Math.min((vw - labelW - pad * 2) / (maxX - minX), (vh - pad * 2) / (maxY - minY));
      const fitFlat = Math.min(1, (vw - pad * 2) / w, (vh - pad * 2 - 30) / h);
      const fit = Math.max(0.1, fitFlat * (1 - e) + Math.min(fitFlat, fitOpen) * e);
      // Centre the separated stack in the space left of the labels.
      const ox = (-(minX + maxX) / 2) * fit * e - (labelW / 2) * e;
      const oy = (-(minY + maxY) / 2) * fit * e - 15 * (1 - e);
      g.style.transform = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px) scale(${fit.toFixed(4)}) perspective(${PERSPECTIVE}px) rotateX(${(tilt * e).toFixed(3)}deg) rotateZ(${(turn * e).toFixed(3)}deg)`;

      const focus = (i: number) => smooth(clamp01(1 - Math.abs(p - (i + 1)) * 1.4));
      let any = 0;
      for (let i = 0; i < n; i++) any = Math.max(any, focus(i));
      const anchors: { i: number; x: number; y: number }[] = [];
      for (let i = 0; i < n; i++) {
        const f = focus(i);
        const z = depth(i, e) + LIFT * f * e;
        const el = layerEls.current[i];
        if (el) {
          el.style.transform = `translateZ(${z.toFixed(2)}px)`;
          el.style.opacity = (1 - 0.68 * any * (1 - f) * e).toFixed(3);
        }
        const ol = outlineEls.current[i];
        if (ol) ol.style.opacity = (e * (0.35 + 0.65 * f)).toFixed(3);
        const [ax, ay] = project(w / 2, -h * 0.18, z, e, tilt, turn);
        anchors.push({ i, x: vw / 2 + ox + ax * fit, y: vh / 2 + oy + ay * fit });
      }
      // Labels sit in a column on the right at the anchor height, pushed apart so they never overlap.
      const minGap = slim ? 26 : 42;
      const sorted = [...anchors].sort((a, b) => a.y - b.y);
      const ys = sorted.map((a) => a.y);
      for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + minGap);
      const over = ys.length ? ys[ys.length - 1] - (vh - 24) : 0;
      if (over > 0) for (let k = 0; k < ys.length; k++) ys[k] -= over;
      for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + minGap);
      const lx = vw - labelW + 8;
      sorted.forEach((a, k) => {
        const lab = labelEls.current[a.i];
        const line = lineEls.current[a.i];
        // Labels come in bottom to top as the stack opens.
        const show = clamp01((e - 0.35 - a.i * (0.4 / Math.max(1, n))) / 0.25);
        if (lab) {
          lab.style.transform = `translate(${lx.toFixed(1)}px, ${(ys[k] - 10).toFixed(1)}px)`;
          lab.style.opacity = show.toFixed(3);
        }
        const dot = dotEls.current[a.i];
        if (dot) {
          dot.setAttribute("cx", a.x.toFixed(1));
          dot.setAttribute("cy", a.y.toFixed(1));
          dot.style.opacity = show.toFixed(3);
        }
        if (line) {
          line.setAttribute("x1", a.x.toFixed(1));
          line.setAttribute("y1", a.y.toFixed(1));
          line.setAttribute("x2", (lx - 6).toFixed(1));
          line.setAttribute("y2", ys[k].toFixed(1));
          line.style.opacity = show.toFixed(3);
        }
      });

      const near = Math.max(0, Math.min(last, Math.round(p)));
      if (near !== stopRef.current) {
        setDir(near > stopRef.current ? 1 : -1);
        stopRef.current = near;
        setStop(near);
        const text = stopText(latest.current.layers, latest.current.captions, near);
        setAnnounce(`${text.name}. ${text.body}`);
        latest.current.onStopChange?.(near);
      }
    },
    [n, last, w, h],
  );

  const progressOf = useCallback(() => {
    const rg = box.current;
    if (!rg) return 0;
    const max = rg.scrollHeight - rg.clientHeight;
    return max > 0 ? (rg.scrollTop / max) * last : 0;
  }, [last]);

  useLayoutEffect(() => {
    const sp = createSpring(progressOf(), { config: PROGRESS_SPRING, onUpdate: (v) => draw(reduced ? Math.round(v) : v) });
    spring.current = sp;
    draw(reduced ? Math.round(sp.value) : sp.value);
    const st = stage.current;
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (st) setNarrow(st.clientWidth < 520);
            draw(reduced ? Math.round(sp.value) : sp.value);
          });
    if (st) ro?.observe(st);
    return () => {
      sp.stop();
      ro?.disconnect();
      spring.current = null;
    };
  }, [draw, progressOf, reduced]);

  useEffect(() => {
    const rg = box.current;
    if (!rg) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setScrolled(true);
        const p = progressOf();
        spring.current?.set(reduced ? Math.round(p) : p);
      });
    };
    rg.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      rg.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [progressOf, reduced]);

  const goTo = (i: number) => {
    const rg = box.current;
    if (!rg) return;
    const max = rg.scrollHeight - rg.clientHeight;
    rg.scrollTo({ top: (i / last) * max, behavior: reduced ? "auto" : "smooth" });
  };

  const current = Math.min(stop, last);
  const layerIndex = current - 1;
  const frameH = "h-[clamp(540px,86vh,720px)]";

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container relative w-full overflow-hidden rounded-2xl border bg-card", className)}>
      <MotionStyle />
      <div ref={box} tabIndex={0} role="region" aria-label={`${title}, scroll to separate the layers`} className={cn("relative overflow-y-auto overscroll-y-auto [scrollbar-width:thin] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", frameH)}>
        <div style={{ height: `${100 + last * length * 100}%` }}>
          <div className={cn("sticky top-0 grid grid-rows-[auto_minmax(0,1fr)_auto] @[880px]:grid-cols-[minmax(260px,0.78fr)_minmax(0,1.22fr)] @[880px]:grid-rows-[minmax(0,1fr)_auto]", frameH)}>
            <div className="px-5 pt-5 @[880px]:col-start-1 @[880px]:row-start-1 @[880px]:px-8 @[880px]:pt-8">
              <h2 id={`${uid}-title`} className="text-xl font-semibold tracking-tight text-balance @[880px]:text-3xl">
                {title}
              </h2>
              {description && <p className="mt-1.5 max-w-[46ch] text-sm text-pretty text-muted-foreground @[880px]:mt-3 @[880px]:text-[15px]">{description}</p>}
            </div>

            <div ref={stage} aria-hidden="true" inert className="relative min-h-0 overflow-hidden @[880px]:col-start-2 @[880px]:row-span-2 @[880px]:row-start-1">
              <div className="absolute top-1/2 left-1/2 [transform-style:preserve-3d] will-change-transform" ref={group} style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: "scale(0.5)" }}>
                {layers.map((l, i) => (
                  <div
                    key={l.id}
                    ref={(el) => {
                      layerEls.current[i] = el;
                    }}
                    className="absolute inset-0 [transform-style:preserve-3d]"
                  >
                    {l.art}
                    <div
                      ref={(el) => {
                        outlineEls.current[i] = el;
                      }}
                      className={cn(
                        "pointer-events-none absolute inset-0 rounded-[38px] border-[1.5px] opacity-0 transition-colors duration-(--su-dur) ease-(--su-ease-out)",
                        i === layerIndex ? "border-primary" : "border-[color-mix(in_srgb,var(--foreground)_28%,transparent)] border-dashed",
                      )}
                    />
                  </div>
                ))}
              </div>
              <svg className="pointer-events-none absolute inset-0 size-full overflow-visible">
                {layers.map((l, i) => (
                  <line
                    key={l.id}
                    ref={(el) => {
                      lineEls.current[i] = el;
                    }}
                    strokeWidth="1"
                    className={cn("opacity-0 transition-[stroke] duration-(--su-dur)", i === layerIndex ? "stroke-primary" : "stroke-[color-mix(in_srgb,var(--foreground)_30%,transparent)]")}
                  />
                ))}
                {layers.map((l, i) => (
                  <circle
                    key={`d${l.id}`}
                    ref={(el) => {
                      dotEls.current[i] = el;
                    }}
                    r="2.5"
                    className={cn("opacity-0 transition-[fill] duration-(--su-dur)", i === layerIndex ? "fill-primary" : "fill-[color-mix(in_srgb,var(--foreground)_40%,transparent)]")}
                  />
                ))}
              </svg>
              {layers.map((l, i) => (
                <div
                  key={l.id}
                  ref={(el) => {
                    labelEls.current[i] = el;
                  }}
                  className="absolute top-0 left-0 flex max-w-[200px] items-start gap-1.5 opacity-0"
                >
                  <span className={cn("mt-[5px] size-2 flex-none rounded-full transition-colors duration-(--su-dur)", i === layerIndex ? "bg-primary" : "bg-[color-mix(in_srgb,var(--foreground)_28%,transparent)]")} />
                  <span className="min-w-0">
                    <span className={cn("block truncate text-[13px] font-medium leading-[18px] transition-colors duration-(--su-dur)", i === layerIndex ? "text-foreground" : "text-muted-foreground")}>{l.name}</span>
                    {l.detail && !narrow && <span className="block truncate text-[11.5px] leading-4 text-muted-foreground">{l.detail}</span>}
                  </span>
                </div>
              ))}
              <p className={cn("pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border bg-background/90 px-2.5 py-1 text-xs whitespace-nowrap text-muted-foreground shadow-xs transition-opacity duration-(--su-dur-slow)", scrolled && "opacity-0")}>
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <rect x="4.5" y="1.5" width="7" height="11" rx="3.5" />
                  <path d="M8 4v2.5M5.5 14.5h5" />
                </svg>
                Scroll to take it apart
              </p>
            </div>

            <div className="flex flex-col gap-3 border-t px-5 pt-4 pb-5 @[880px]:col-start-1 @[880px]:row-start-2 @[880px]:border-t-0 @[880px]:px-8 @[880px]:pb-8">
              <div className="min-h-[92px] @[880px]:min-h-[112px]">
                <div key={current} style={{ animation: reduced ? "su-exploded-view-fade 160ms ease-out" : `su-exploded-view-${dir > 0 ? "up" : "down"} 300ms cubic-bezier(0.2, 0, 0, 1)` }}>
                  <p className="font-mono text-[11px] text-muted-foreground tabular-nums">{current === 0 ? "Assembled" : current === last ? "Reassembled" : `Layer ${current} of ${n}`}</p>
                  <h3 className="mt-0.5 text-base font-semibold tracking-tight @[880px]:text-lg">{stopText(layers, captions, current).name}</h3>
                  <p className="mt-1 text-sm text-pretty text-muted-foreground">{stopText(layers, captions, current).body}</p>
                </div>
              </div>
              <p className="sr-only" aria-live="polite">
                {announce}
              </p>
              <ol className="sr-only">
                {layers.map((l) => (
                  <li key={l.id}>
                    {l.name}: {l.body}
                  </li>
                ))}
              </ol>
              <div role="group" aria-label="Stops" className="flex gap-1">
                {Array.from({ length: last + 1 }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={stopText(layers, captions, i).name}
                    aria-current={i === current ? "step" : undefined}
                    onClick={() => goTo(i)}
                    className={cn(
                      "grid h-11 min-w-0 flex-1 cursor-pointer place-items-center rounded-lg border font-mono text-xs tabular-nums transition-colors duration-(--su-dur-fast) @[880px]:h-9 @[880px]:flex-none @[880px]:px-2.5 @[880px]:min-w-9",
                      i === current ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:bg-muted",
                      focusRing,
                    )}
                  >
                    {i === 0 || i === last ? (
                      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3.5" y="2.5" width="9" height="11" rx="2" />
                        {i === last && <path d="M6 8.2l1.5 1.5L10.5 6.5" strokeLinecap="round" />}
                      </svg>
                    ) : (
                      i
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ExplodedView;
