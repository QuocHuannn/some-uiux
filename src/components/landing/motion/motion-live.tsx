"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { loadFrames, type ThumbFrame } from "../wall/thumb";

/**
 * The live demo in the Motion band's front tile: the item page's first example (the one its picture shows), each in its
 * own chunk, loaded only when its tile comes to the front. An item missing from this list keeps its picture.
 */
const LIVE: Record<string, ComponentType> = {
  "mesh-gradient": dynamic(() => import("@/content/items/mesh-gradient/examples/0-mesh-gradient")),
  "caustics-background": dynamic(() => import("@/content/items/caustics-background/examples/0-caustics-background")),
  "morphing-text": dynamic(() => import("@/content/items/morphing-text/examples/0-morphing-text")),
  "hero-globe": dynamic(() => import("@/content/items/hero-globe/examples/0-hero-globe")),
  "aurora": dynamic(() => import("@/content/items/aurora/examples/0-aurora")),
  "light-rays": dynamic(() => import("@/content/items/light-rays/examples/0-light-rays")),
  "dither-field": dynamic(() => import("@/content/items/dither-field/examples/0-dither-field")),
  "node-field": dynamic(() => import("@/content/items/node-field/examples/0-node-field")),
  "signal-lines": dynamic(() => import("@/content/items/signal-lines/examples/0-signal-lines")),
  "rain-field": dynamic(() => import("@/content/items/rain-field/examples/0-rain-field")),
  "flickering-grid": dynamic(() => import("@/content/items/flickering-grid/examples/0-flickering-grid")),
  "gradient-floor": dynamic(() => import("@/content/items/gradient-floor/examples/0-gradient-floor")),
  "topo-background": dynamic(() => import("@/content/items/topo-background/examples/0-topo-background")),
  "decode-text": dynamic(() => import("@/content/items/decode-text/examples/0-decode-text")),
  "split-flap-text": dynamic(() => import("@/content/items/split-flap-text/examples/0-split-flap-text")),
  "aurora-text": dynamic(() => import("@/content/items/aurora-text/examples/0-aurora-text")),
  "text-morph": dynamic(() => import("@/content/items/text-morph/examples/0-text-morph")),
  "shimmer-text": dynamic(() => import("@/content/items/shimmer-text/examples/0-shimmer-text")),
  "word-rotate": dynamic(() => import("@/content/items/word-rotate/examples/0-word-rotate")),
  "gradient-text": dynamic(() => import("@/content/items/gradient-text/examples/0-gradient-text")),
  "typewriter": dynamic(() => import("@/content/items/typewriter/examples/0-typewriter")),
  "number-ticker": dynamic(() => import("@/content/items/number-ticker/examples/0-number-ticker")),
  "glass-surface": dynamic(() => import("@/content/items/glass-surface/examples/0-glass-surface")),
  "spring-playground": dynamic(() => import("@/content/items/spring-playground/examples/0-spring-playground")),
  "glow-effect": dynamic(() => import("@/content/items/glow-effect/examples/0-glow-effect")),
  "magic-card": dynamic(() => import("@/content/items/magic-card/examples/0-magic-card")),
  "ascii-image": dynamic(() => import("@/content/items/ascii-image/examples/0-ascii-image")),
  "border-trail": dynamic(() => import("@/content/items/border-trail/examples/0-border-trail")),
  "led-matrix": dynamic(() => import("@/content/items/led-matrix/examples/0-led-matrix")),
  "progressive-blur": dynamic(() => import("@/content/items/progressive-blur/examples/0-progressive-blur")),
  "spotlight": dynamic(() => import("@/content/items/spotlight/examples/0-spotlight")),
  "extruded-text": dynamic(() => import("@/content/items/extruded-text/examples/0-extruded-text")),
  "isometric-grid": dynamic(() => import("@/content/items/isometric-grid/examples/0-isometric-grid")),
  "cube-field": dynamic(() => import("@/content/items/cube-field/examples/0-cube-field")),
  "perspective-grid": dynamic(() => import("@/content/items/perspective-grid/examples/0-perspective-grid")),
  "fan-stack": dynamic(() => import("@/content/items/fan-stack/examples/0-fan-stack")),
  "parallax-card": dynamic(() => import("@/content/items/parallax-card/examples/0-parallax-card")),
  "holographic-sheen": dynamic(() => import("@/content/items/holographic-sheen/examples/0-holographic-sheen")),
  "model-orbit": dynamic(() => import("@/content/items/model-orbit/examples/0-model-orbit")),
};

/** The width the gallery pictures are taken at (scripts/gen-thumbs.mjs), and the box when frames.json is missing. */
const PAGE_W = 720;
const WHOLE: ThumbFrame = [0, 0, PAGE_W, 450];

/**
 * The example laid out as on its preview page (720px wide, padded unless it brings its own padding), then scaled and
 * moved so the part the picture shows (frames.json) fills the tile: the live demo lands exactly on its picture.
 * Inert: it is the picture brought to life, not a second copy of the page's controls. `onReady` fires once it has
 * painted, for the tile to fade it in.
 */
export default function MotionLive({ slug, flush, onReady }: { slug: string; flush: boolean; onReady: () => void }) {
  const Example = LIVE[slug];
  const box = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<ThumbFrame | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    let on = true;
    loadFrames().then((f) => on && setFrame(f[slug] ?? WHOLE));
    return () => {
      on = false;
    };
  }, [slug]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const ready = Boolean(Example && frame && width);
  useEffect(() => {
    if (!ready) return;
    // Two frames: the example's first paint (canvases size themselves in an effect) before the picture gives way.
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(onReady)));
    return () => cancelAnimationFrame(id);
  }, [ready, onReady]);
  if (!Example) return null;
  const [x, y, w] = frame ?? WHOLE;
  const s = width / w;
  return (
    <div ref={box} inert aria-hidden="true" className="absolute inset-0 overflow-hidden bg-background">
      {ready && (
        <div
          className={flush ? undefined : "p-4"}
          style={{ width: PAGE_W, transformOrigin: "0 0", transform: `translate(${-x * s}px, ${-y * s}px) scale(${s})`, "--su-showcase-h": "450px" } as CSSProperties}
        >
          <Example />
        </div>
      )}
    </div>
  );
}
