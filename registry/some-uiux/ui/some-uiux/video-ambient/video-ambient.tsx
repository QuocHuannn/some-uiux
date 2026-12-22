"use client";
/** @registry name="video-ambient" type="ui" title="Video Ambient" description="Light from a playing video spilling onto the page around it: wrap any player and a soft glow in the colours of the current frame follows the picture. Sampled from the video itself at a few frames a second, only while it plays in view; one still glow with reduced motion." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/video-ambient at dae24ee. */

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface VideoAmbientProps {
  /** Anything that holds a video element: a player component or a plain <video>. The first one found is used. */
  children: ReactNode;
  /** Turn the light off without unmounting the player. Default true. */
  on?: boolean;
  /** How bright the light is, 0 to 1. Default 0.8. */
  intensity?: number;
  /** Room kept around the player for the light, in px; it fades out inside this room. Never more than 9% of the width. Default 56. */
  spread?: number;
  /** How often the colours are read while the video plays, per second (1 to 30). Default 10. */
  sampleRate?: number;
  className?: string;
}

/** The sampled picture is tiny: stretched over the page it is already a soft gradient, so the blur has little to do. */
const W = 32;
const H = 18;

/**
 * VideoAmbient: draws the current frame onto a 32 by 18 canvas behind the player, blurred and faded at the edges. Each
 * sample is laid over the last one part by part, so a hard cut in the video eases through the light. Nothing is read
 * back from the canvas, so a video from another origin works without CORS headers.
 */
export function VideoAmbient({ children, on = true, intensity = 0.8, spread = 56, sampleRate = 10, className }: VideoAmbientProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = root.current;
    const ctx = canvas.current?.getContext("2d");
    if (!host || !ctx || !on) return;
    const every = 1000 / Math.min(30, Math.max(1, sampleRate));
    let video: HTMLVideoElement | null = null;
    let raf = 0;
    let last = 0;
    let inView = true;
    let lit = false;
    let late: ReturnType<typeof setTimeout> | undefined;

    const lay = (picture: CanvasImageSource, alpha: number) => {
      try {
        ctx.globalAlpha = lit ? alpha : 1;
        ctx.drawImage(picture, 0, 0, W, H);
        lit = true;
        host.dataset.lit = "";
      } catch {
        // A frame that cannot be drawn (a broken poster) leaves the light as it was.
      }
    };
    const sample = (alpha = 1) => {
      if (!video || video.readyState < 2 || !video.videoWidth) return;
      // Until the first play the poster is what shows, and the light comes from that.
      if (video.poster && video.played.length === 0 && video.currentTime === 0) return;
      lay(video, alpha);
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < every) return;
      last = now;
      sample(0.35);
    };
    // The loop runs only while there is something new to see: playing, in view, in a visible tab, motion allowed.
    const sync = () => {
      const run = !!video && !video.paused && !video.ended && inView && !document.hidden && !prefersReducedMotion();
      if (run && !raf) raf = requestAnimationFrame(tick);
      else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const settle = () => {
      sample();
      sync();
    };
    // Loaded is not yet painted: wait for the frame itself where the browser can say so, or the light would start black.
    const onData = () => {
      const v = video;
      if (!v || !("requestVideoFrameCallback" in v)) return sample();
      v.requestVideoFrameCallback(() => v === video && !(lit && prefersReducedMotion()) && sample());
      // A paused video may have shown its first frame before we asked, and then no callback comes.
      clearTimeout(late);
      late = setTimeout(() => !lit && sample(), 250);
    };
    const EVENTS = { play: sync, playing: sync, ended: sync, pause: settle, seeked: settle, loadeddata: onData } as const;
    const attach = () => {
      const next = host.querySelector("video");
      if (next === video) return;
      if (video) for (const [name, fn] of Object.entries(EVENTS)) video.removeEventListener(name, fn);
      video = next;
      if (!video) return sync();
      for (const [name, fn] of Object.entries(EVENTS)) video.addEventListener(name, fn);
      if (video.readyState >= 2) {
        sample();
        onData();
      }
      if (video.poster) {
        const poster = new Image();
        poster.onload = () => !lit && lay(poster, 1);
        poster.src = video.poster;
      }
      sync();
    };

    attach();
    // A player may swap its video element for a new source.
    const mo = new MutationObserver(attach);
    mo.observe(host, { childList: true, subtree: true });
    const io = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      sync();
    });
    io.observe(host);
    document.addEventListener("visibilitychange", sync);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(late);
      mo.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      if (video) for (const [name, fn] of Object.entries(EVENTS)) video.removeEventListener(name, fn);
      delete host.dataset.lit;
    };
  }, [on, sampleRate]);

  return (
    <div className="@container w-full">
      <div
        ref={root}
        data-su-video-ambient=""
        className={cn("group/ambient relative isolate p-(--su-spread)", className)}
        style={{ "--su-spread": `min(${Math.max(0, spread)}px, 9cqw)` } as CSSProperties}
      >
        {/* The light ends inside the room it is given: the mask fades it on all four sides, so nothing is cut off and the page never scrolls sideways. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-0 transition-opacity duration-500 ease-(--su-ease-out) group-data-lit/ambient:opacity-(--su-light) motion-reduce:transition-none print:hidden"
          style={
            {
              "--su-light": Math.min(1, Math.max(0, intensity)),
              maskImage: "linear-gradient(90deg, #0000, #000 calc(var(--su-spread) * 1.5), #000 calc(100% - var(--su-spread) * 1.5), #0000), linear-gradient(#0000, #000 calc(var(--su-spread) * 1.5), #000 calc(100% - var(--su-spread) * 1.5), #0000)",
              maskComposite: "intersect",
            } as CSSProperties
          }
        >
          <canvas ref={canvas} width={W} height={H} className="size-full [filter:blur(calc(var(--su-spread)*0.35))_saturate(1.7)_brightness(1.1)]" />
        </div>
        {children}
      </div>
    </div>
  );
}

export default VideoAmbient;
