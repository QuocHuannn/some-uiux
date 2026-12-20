"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/video-synced-steps.tsx @2898c0d. */

/**
 * VideoSteps: a looping clip beside the steps it shows. The step list follows playback: the current step is marked,
 * opens its note and fills a thin progress line; clicking a step jumps the clip there. The clip is a muted `<video>`
 * (`src`), or a `scene` you draw yourself that the component plays on its own clock, so a walkthrough can be pure
 * HTML and CSS with no video file. Plays only while on screen and in a visible tab; Play/Pause is always there.
 * Under reduced motion nothing starts by itself, and Play still runs the clip.
 *
 * Changes from the source: the scene clock (no video needed), hidden-tab pause, a capped clock step, focus-safe step
 * buttons that never unmount, RTL progress, kit tokens and Button.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";

export interface VideoStep {
  title: ReactNode;
  description?: ReactNode;
  /** Second of the clip where this step begins. */
  start: number;
}

export interface VideoStepsProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  steps: VideoStep[];
  /** A muted video to sync to. Or pass `scene` and `duration`. */
  src?: string;
  poster?: string;
  /**
   * Draw the clip yourself: called with the current step index. The stage carries `--su-step-progress` (0 to 1 through
   * the step) and `--su-clip-progress` (through the whole clip) for CSS-driven motion inside it.
   */
  scene?: (index: number) => ReactNode;
  /** Length of a `scene` clip in seconds. Ignored for a video. */
  duration?: number;
  /** Accessible description of the clip (a video or scene is otherwise hidden from assistive tech). */
  clipLabel?: string;
  /** `side`: clip beside the list (stacks on narrow screens); `stack`: clip above the list. */
  layout?: "side" | "stack";
  /** Start playing when visible. Off under reduced motion. */
  autoPlay?: boolean;
  /** Classes for the clip frame, e.g. an aspect ratio. */
  clipClassName?: string;
  labels?: { play?: string; pause?: string; steps?: string };
  onStepChange?: (index: number) => void;
}

export function VideoSteps({
  steps,
  src,
  poster,
  scene,
  duration = 12,
  clipLabel,
  layout = "side",
  autoPlay = true,
  clipClassName,
  labels,
  onStepChange,
  className,
  ...rest
}: VideoStepsProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Scene clock, in seconds; the source of truth while there is no video.
  const clock = useRef(0);
  const userPaused = useRef(!autoPlay);
  const visible = useRef(false);
  const reported = useRef(-1);
  const onStep = useRef(onStepChange);
  useEffect(() => {
    onStep.current = onStepChange;
  });

  const ordered = useMemo(() => [...steps].sort((a, b) => a.start - b.start), [steps]);

  /** Marks the step at time `t` and writes the progress variables. */
  const sync = useCallback(
    (t: number, length: number) => {
      let index = 0;
      ordered.forEach((s, i) => t >= s.start && (index = i));
      if (index !== reported.current) {
        reported.current = index;
        setActive(index);
        onStep.current?.(index);
      }
      const from = ordered[index]?.start ?? 0;
      const to = ordered[index + 1]?.start ?? length;
      const p = Math.min(1, Math.max(0, (t - from) / Math.max(0.001, to - from)));
      listRef.current?.style.setProperty("--su-step-progress", p.toFixed(4));
      stageRef.current?.style.setProperty("--su-step-progress", p.toFixed(4));
      stageRef.current?.style.setProperty("--su-clip-progress", (t / Math.max(0.001, length)).toFixed(4));
    },
    [ordered],
  );

  // One loop for both kinds of clip: it reads the video's time, or advances the scene clock.
  useEffect(() => {
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const v = videoRef.current;
      if (src && v) sync(v.currentTime, Number.isFinite(v.duration) ? v.duration : duration);
      else {
        // Capped step: a tab that comes back does not jump the clip.
        const dt = last ? Math.min(64, now - last) / 1000 : 0;
        clock.current = (clock.current + dt) % duration;
        sync(clock.current, duration);
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    if (playing) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, src, duration, sync]);

  const play = useCallback(() => {
    const v = videoRef.current;
    if (src && v) void v.play().catch(() => setPlaying(false));
    setPlaying(true);
  }, [src]);
  const pause = useCallback(() => {
    videoRef.current?.pause();
    setPlaying(false);
  }, []);

  // Plays only while a quarter of it is on screen and the tab is visible; reduced motion never starts it by itself.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) userPaused.current = true;
    const apply = () => (visible.current && !document.hidden && !userPaused.current ? play() : pause());
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = !!e?.isIntersecting;
        apply();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", apply);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, [play, pause]);

  // A video's own events keep the list right when it is seeked or ends a loop while paused.
  useEffect(() => {
    const v = videoRef.current;
    if (!src || !v) return;
    const update = () => sync(v.currentTime, Number.isFinite(v.duration) ? v.duration : duration);
    v.addEventListener("seeked", update);
    v.addEventListener("loadedmetadata", update);
    update();
    return () => {
      v.removeEventListener("seeked", update);
      v.removeEventListener("loadedmetadata", update);
    };
  }, [src, duration, sync]);

  const toggle = () => {
    userPaused.current = playing;
    if (playing) pause();
    else play();
  };

  const seek = (start: number) => {
    const v = videoRef.current;
    if (src && v) v.currentTime = start + 0.01;
    else {
      clock.current = start + 0.001;
      sync(clock.current, duration);
    }
    // Keeps playing if it was; a paused clip shows the step's first frame.
    if (!userPaused.current && visible.current && !document.hidden) play();
  };

  const PlayIcon = playing ? Pause : Play;

  return (
    <div
      ref={rootRef}
      data-slot="video-steps"
      data-layout={layout}
      className={cn(layout === "side" ? "grid items-center gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-8" : "flex flex-col gap-4", className)}
      {...rest}
    >
      <figure className="relative m-0">
        <div ref={stageRef} className={cn("relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-muted", clipClassName)} style={{ "--su-step-progress": 0, "--su-clip-progress": 0 } as CSSProperties}>
          {src ? (
            <video ref={videoRef} src={src} poster={poster} muted loop playsInline preload="metadata" aria-hidden="true" tabIndex={-1} className="size-full object-cover" />
          ) : (
            <div aria-hidden="true" inert className="size-full">
              {scene?.(active)}
            </div>
          )}
        </div>
        {clipLabel && <figcaption className="sr-only">{clipLabel}</figcaption>}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? (labels?.pause ?? "Pause the walkthrough") : (labels?.play ?? "Play the walkthrough")}
          className="absolute end-2.5 bottom-2.5 grid size-8 cursor-pointer place-items-center rounded-full bg-background/85 text-foreground shadow-sm outline-none backdrop-blur transition-colors hover:bg-background focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-3.5"
        >
          <PlayIcon aria-hidden="true" className={playing ? "" : "translate-x-px rtl:-translate-x-px"} fill="currentColor" />
        </button>
      </figure>

      <ol ref={listRef} aria-label={labels?.steps ?? "Steps"} className="flex flex-col gap-1.5" style={{ "--su-step-progress": 0 } as CSSProperties}>
        {ordered.map((step, i) => {
          const on = i === active;
          return (
            <li key={`${step.start}-${i}`}>
              <button
                type="button"
                onClick={() => seek(step.start)}
                aria-current={on ? "step" : undefined}
                className={cn(
                  "group relative flex w-full cursor-pointer items-start gap-3 overflow-hidden rounded-lg border px-3 py-2.5 text-start outline-none transition-colors duration-300 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  on ? "border-border bg-card text-foreground shadow-xs" : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums transition-colors",
                    on ? "bg-primary text-primary-foreground" : i < active ? "bg-muted text-foreground" : "bg-muted",
                  )}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-6">{step.title}</span>
                  {step.description ? (
                    <span className="grid grid-rows-[0fr] text-[12.5px] leading-5 text-muted-foreground opacity-0 transition-[grid-template-rows,opacity] duration-300 group-aria-[current=step]:grid-rows-[1fr] group-aria-[current=step]:opacity-100 motion-reduce:transition-none">
                      <span className="overflow-hidden">{step.description}</span>
                    </span>
                  ) : null}
                </span>
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-primary rtl:origin-right group-aria-[current=step]:scale-x-(--su-step-progress)" />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default VideoSteps;
