"use client";
/** @registry name="record-player" type="ui" title="Record Player" description="Plays a sound file as one side of a record. Lift the arm and put the needle down where you want to listen, press a groove, or use the plain slider and the list of tracks beside it. The gaps between tracks are where they are in the file, the arm creeps in as it plays, and nothing loads before the first play." */
/* Adapted from clankclankclankclank/react-juice (MIT, Copyright (c) 2026 React Juice) src/components/juice/needle-drop.tsx at 61a0bf1.
   Rewritten for some-uiux: tracks with their gaps drawn true to time, a track list, loading and failure, one player at a
   time on the page, and an arm that only moves on animation frames while it travels. */

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { clock, spoken } from "../episode-player/episode-utils";
import { useEpisode, type Episode, type EpisodeSource } from "../episode-player/use-episode";
import { useLive } from "../illustrations/use-in-view";
import { Slider } from "../slider";
import { armTurn, CENTER, DECK, DISC, grooveAt, INNER, LABEL, OUTER, PIVOT, radiusOf, REST, shareAt, swingOf, swingTo, trackAt, type RecordTrack } from "./record-player-utils";

export { useEpisode as useRecord, type Episode as RecordSound, type EpisodeSource as RecordSource } from "../episode-player/use-episode";
export type { RecordTrack } from "./record-player-utils";

export interface RecordPlayerProps {
  /** The sound of one side: a URL, or a function that returns one, called on the first play. Leave it out with `player`. */
  src?: EpisodeSource;
  /** Your own `useRecord()`, so other parts of the page can play and pause it too. */
  player?: Episode;
  title: string;
  artist?: ReactNode;
  /** Length in seconds. Known in advance, the tracks have their place on the record before it has loaded. */
  duration: number;
  /** What is on this side, in order. */
  tracks?: readonly RecordTrack[];
  /** Picture for the round label in the middle, cut to a circle. */
  cover?: string;
  /** Turns a minute. Default 33. */
  rpm?: number;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  onPlayingChange?: (playing: boolean) => void;
  onEnded?: () => void;
  className?: string;
}

const PlayGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
    <path d="M8 5.1v13.8c0 .7.77 1.13 1.37.76l11-6.9a.9.9 0 0 0 0-1.52l-11-6.9A.9.9 0 0 0 8 5.1Z" fill="currentColor" />
  </svg>
);
const PauseGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
    <rect x="6" y="4.5" width="4.25" height="15" rx="1.4" fill="currentColor" />
    <rect x="13.75" y="4.5" width="4.25" height="15" rx="1.4" fill="currentColor" />
  </svg>
);

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

/** The record: its grooves, the gaps between tracks and the label. Turned by the player. */
function Disc({ tracks, duration, cover }: { tracks: readonly RecordTrack[]; duration: number; cover?: string }) {
  const gaps = duration > 0 ? tracks.filter((t) => t.start > 0 && t.start < duration).map((t) => grooveAt(t.start / duration)) : [];
  return (
    <svg viewBox="-90 -90 180 180" aria-hidden="true" className="absolute inset-0 size-full">
      <circle r={DISC} fill="#17161a" />
      <circle r={DISC - 0.7} fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.8" />
      {Array.from({ length: 14 }, (_, i) => OUTER - i * ((OUTER - INNER) / 13)).map((r, i) => (
        // Broken circles, so the turning can be seen.
        <circle key={r} r={r} fill="none" stroke="#fff" strokeOpacity={i % 3 ? 0.07 : 0.13} strokeWidth="0.9" strokeDasharray={i % 2 ? undefined : `${(r * 4.6).toFixed(1)} ${(r * 1.683).toFixed(1)}`} transform={`rotate(${i * 47})`} />
      ))}
      {gaps.map((r) => (
        <g key={r} fill="none">
          <circle r={r} stroke="#100f13" strokeWidth="3.6" />
          <circle r={r} stroke="#fff" strokeOpacity="0.55" strokeWidth="0.7" />
        </g>
      ))}
      <circle r={LABEL + 1.5} fill="#0c0b0e" />
      {cover ? (
        <image href={cover} x={-LABEL} y={-LABEL} width={LABEL * 2} height={LABEL * 2} preserveAspectRatio="xMidYMid slice" style={{ clipPath: `circle(${LABEL}px at ${LABEL}px ${LABEL}px)` }} />
      ) : (
        <g>
          <circle r={LABEL} fill="var(--su-accent, var(--primary))" />
          <g fill="none" stroke="var(--primary-foreground)" strokeWidth="2.4" strokeLinecap="round">
            <path d="M-13 -16H13" />
            <path d="M-8 -10H8" strokeOpacity="0.6" />
            <path d="M-21 6A22 22 0 0 0 21 6" strokeOpacity="0.4" />
          </g>
        </g>
      )}
      <circle r="2.8" fill="#d5d8dc" stroke="#0004" strokeWidth="0.6" />
    </svg>
  );
}

export function RecordPlayer({ src = "", player: outside, title, artist, duration: length, tracks = [], cover, rpm = 33, headingLevel = 3, onPlayingChange, onEnded, className }: RecordPlayerProps) {
  const own = useEpisode({ src, duration: length, onPlayingChange, onEnded });
  const player = outside ?? own;
  const { duration, status, playing } = player;
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";

  const root = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const arm = useRef<SVGGElement>(null);
  const { live } = useLive(root);

  /** Seconds under the needle or the thumb while either is held. */
  const [held, setHeld] = useState<number | null>(null);
  /** The arm is in the hand; null `at` means beside the record. */
  const [lifted, setLifted] = useState<{ at: number | null } | null>(null);
  const time = Math.min(duration, held ?? player.time);
  const current = trackAt(tracks, lifted?.at ?? time);
  const resting = status === "ended" || (!playing && player.time <= 0.05);

  // The arm: a spring for its swing. It is up while it travels and down once it is there.
  const swing = useRef<SpringHandle | null>(null);
  const grip = useRef<{ id: number; was: boolean; swing: number } | null>(null);
  const place = (at: number, up: boolean) => {
    const el = arm.current;
    if (!el) return;
    el.style.transform = `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${armTurn(at).toFixed(3)}deg) scale(${up ? 1.03 : 1})`;
    el.dataset.up = String(up);
  };
  useLayoutEffect(() => {
    const spring = createSpring(REST, { config: { stiffness: 90, damping: 17, rest: 0.3 }, onUpdate: (v) => place(v, true), onRest: (v) => place(v, false) });
    swing.current = spring;
    return () => spring.stop();
  }, []);
  const goal = resting ? REST : swingOf(grooveAt(duration > 0 ? time / duration : 0));
  useLayoutEffect(() => {
    const spring = swing.current;
    if (!spring || grip.current) return;
    // Playing moves it a hair at a time: only a real jump lifts it.
    if (!spring.running && Math.abs(goal - spring.value) < 0.4) {
      spring.jump(goal);
      place(goal, false);
    } else spring.set(goal);
  }, [goal, lifted]);

  // The motor: the record gets up to speed and runs out instead of starting and stopping dead.
  const spin = useRef<{ turn: Animation; motor: SpringHandle } | null>(null);
  useEffect(() => {
    const el = disc.current;
    if (!el || typeof el.animate !== "function") return;
    const turn = el.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 60000 / rpm, iterations: Infinity });
    turn.pause();
    const motor = createSpring(0, { config: { stiffness: 30, damping: 11, rest: 0.01 }, onUpdate: (v) => (turn.playbackRate = Math.max(0, v)), onRest: (v) => v === 0 && turn.pause() });
    spin.current = { turn, motor };
    return () => {
      motor.stop();
      turn.cancel();
      spin.current = null;
    };
  }, [rpm]);
  const turning = playing && status !== "loading" && !lifted;
  useEffect(() => {
    const s = spin.current;
    if (!s) return;
    if (!live) {
      s.motor.stop();
      s.turn.pause();
      return;
    }
    if (turning) s.turn.play();
    if (s.motor.value !== Number(turning)) s.motor.set(Number(turning));
  }, [turning, live, rpm]);

  const putDown = (seconds: number) => {
    // The very last groove is silence: land just before it.
    player.seek(Math.min(seconds, Math.max(0, duration - 0.5)));
    player.play();
  };

  const spot = (e: MouseEvent) => {
    const r = deck.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * DECK.w, y: ((e.clientY - r.top) / r.height) * DECK.h };
  };
  const carry = (e: PointerEvent) => {
    const g = grip.current;
    if (!g) return;
    const { x, y } = spot(e);
    g.swing = swingTo(x, y);
    swing.current?.jump(g.swing);
    place(g.swing, true);
    const share = shareAt(radiusOf(g.swing));
    setLifted({ at: share === null ? null : share * duration });
  };
  const lift = (e: PointerEvent<SVGGElement>) => {
    if (e.button || grip.current || !(duration > 0)) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { id: e.pointerId, was: playing, swing: swing.current?.value ?? REST };
    // A needle in the air makes no sound.
    player.pause();
    setLifted({ at: resting ? null : time });
  };
  const land = (e: PointerEvent<SVGGElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    setLifted(null);
    if (e.type === "pointercancel") {
      if (g.was) player.play();
      return;
    }
    const share = shareAt(radiusOf(g.swing));
    if (share === null) player.seek(0);
    else putDown(share * duration);
  };
  /** A press on the grooves puts the needle there; one on the label plays or pauses. A click, so scrolling past plays nothing. */
  const pressDisc = (e: MouseEvent) => {
    const { x, y } = spot(e);
    const r = Math.hypot(x - CENTER.x, y - CENTER.y);
    if (r > DISC) return;
    if (r <= LABEL) player.toggle();
    else putDown((shareAt(r) ?? 0) * duration);
  };

  const failed = status === "error";
  const loading = status === "loading";
  const line = failed ? "The record did not load. Press Play to try again." : lifted ? (lifted.at === null ? "Beside the record. Let go to put the arm back." : `Let go to play from ${clock(lifted.at)}${tracks[current] ? `, ${tracks[current].title}` : ""}`) : null;

  return (
    <section ref={root} aria-label={title} data-slot="record-player" className={cn("@container w-full rounded-2xl border bg-card text-card-foreground", className)}>
      <div className="grid gap-5 p-4 @xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @xl:items-center @xl:gap-7 @xl:p-6">
        {/* Everything the deck does, the controls beside it do as well. */}
        <div ref={deck} aria-hidden="true" dir="ltr" className="relative mx-auto w-full max-w-[380px] rounded-xl bg-[color-mix(in_oklab,var(--foreground)_7%,var(--card))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_9%,transparent)] select-none" style={{ aspectRatio: `${DECK.w} / ${DECK.h}` }}>
          <div
            onClick={pressDisc}
            className="absolute cursor-pointer rounded-full shadow-[0_3px_10px_rgb(0_0_0/0.35)]"
            style={{ left: pct(CENTER.x - DISC, DECK.w), top: pct(CENTER.y - DISC, DECK.h), width: pct(DISC * 2, DECK.w), aspectRatio: 1 }}
          >
            <div className="absolute inset-0 overflow-hidden rounded-full">
              <div ref={disc} data-disc="" className="absolute inset-0">
                <Disc tracks={tracks} duration={duration} cover={cover} />
              </div>
            </div>
            {/* The light on the grooves stays where it is while the record turns. */}
            <svg viewBox="-90 -90 180 180" className="pointer-events-none absolute inset-0 size-full" fill="#fff">
              {[-50, 130].map((a) => (
                <path key={a} d={`M${LABEL + 2} -5L86 -14A87 87 0 0 1 86 14L${LABEL + 2} 5Z`} fillOpacity="0.1" transform={`rotate(${a})`} />
              ))}
              {[-34, 146].map((a) => (
                <path key={a} d={`M${LABEL + 2} -2L87 -5A87 87 0 0 1 87 5L${LABEL + 2} 2Z`} fillOpacity="0.07" transform={`rotate(${a})`} />
              ))}
            </svg>
          </div>
          <svg viewBox={`0 0 ${DECK.w} ${DECK.h}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
            <circle cx={PIVOT.x} cy={PIVOT.y} r="17" fill="color-mix(in oklab, var(--foreground) 20%, var(--card))" />
            {/* The rest the arm lies in. */}
            <rect x="-5" y="-3" width="10" height="6" rx="2" fill="color-mix(in oklab, var(--foreground) 34%, var(--card))" transform={`translate(${PIVOT.x} ${PIVOT.y}) rotate(${armTurn(REST)}) translate(0 66)`} />
            <g
              ref={arm}
              data-up="false"
              onPointerDown={lift}
              onPointerMove={carry}
              onPointerUp={land}
              onPointerCancel={land}
              className="pointer-events-auto cursor-grab touch-none transition-[filter] duration-(--su-dur) [filter:drop-shadow(1px_2px_1.5px_rgb(0_0_0/0.45))] active:cursor-grabbing data-[up=true]:[filter:drop-shadow(5px_8px_4px_rgb(0_0_0/0.38))] motion-reduce:transition-none"
              style={{ transform: `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${armTurn(REST)}deg)` }}
            >
              <path d="M0 -20V112" stroke="transparent" strokeWidth="32" strokeLinecap="round" />
              <rect x="-7" y="-28" width="14" height="16" rx="3.5" fill="#83888f" />
              <path d="M0 -13V86Q0 96 -3 103" fill="none" stroke="#cfd3d8" strokeWidth="4.6" strokeLinecap="round" />
              <path d="M-1.2 -11V84" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
              <circle r="8.5" fill="#bcc1c7" />
              <circle r="3.4" fill="#666c73" />
              <g transform="translate(-3.4 102) rotate(14)">
                <rect x="-6" y="-3" width="12" height="23" rx="3" fill="#2a2a2f" />
                <rect x="-6" y="13" width="12" height="7" rx="2" fill="var(--su-accent, var(--primary))" stroke="#fff" strokeOpacity="0.5" strokeWidth="0.7" />
                <path d="M6 5H11.5" stroke="#cfd3d8" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            </g>
          </svg>
        </div>

        <div className="min-w-0">
          <Heading className="text-[19px] leading-snug font-semibold text-balance">{title}</Heading>
          {artist ? <p className="text-[13.5px] text-muted-foreground">{artist}</p> : null}
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              aria-label={playing ? `Pause ${title}` : status === "ended" ? `Play ${title} again` : `Play ${title}`}
              onClick={player.toggle}
              className={cn("relative grid size-11 flex-none cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground transition-[background-color,scale] duration-(--su-dur-fast) hover:bg-primary/90 active:scale-95 motion-reduce:transform-none", focusRing)}
            >
              {playing ? <PauseGlyph /> : <PlayGlyph />}
              {loading ? <span aria-hidden="true" className="absolute -inset-1 animate-spin rounded-full border-2 border-primary/25 border-t-primary motion-reduce:animate-none" /> : null}
            </button>
            {/* Time runs left to right here in every language, like the slider. */}
            <div dir="ltr" className="min-w-0 flex-1">
              <Slider
                aria-label={`Position in ${title}`}
                size="sm"
                min={0}
                max={Math.max(1, Math.round(duration))}
                step={1}
                largeStep={15}
                value={Math.round(time)}
                formatValue={(v) => `${spoken(v)} of ${spoken(duration)}${tracks.length ? `, ${tracks[trackAt(tracks, v)]?.title}` : ""}`}
                onValueChange={setHeld}
                onValueCommit={(v) => {
                  // A press that moved nothing keeps the exact place.
                  if (v !== Math.round(player.time)) player.seek(v);
                  setHeld(null);
                }}
              />
              <div className="flex justify-between text-[12px] text-muted-foreground tabular-nums">
                <span>{clock(time)}</span>
                <span>{clock(duration)}</span>
              </div>
            </div>
          </div>
          <p role={failed ? "alert" : undefined} className={cn("mt-1 min-h-5 text-[12.5px] leading-5 text-pretty", failed ? "text-destructive" : "text-muted-foreground")}>
            {line ?? (loading ? "Finding the groove" : null)}
          </p>
          {tracks.length ? (
            <ol className="mt-1 -mb-1.5">
              {tracks.map((t, i) => {
                const here = i === current && (!resting || lifted?.at != null);
                const end = tracks[i + 1]?.start ?? duration;
                return (
                  <li key={`${t.start}-${t.title}`} className="border-t">
                    <button
                      type="button"
                      aria-current={here || undefined}
                      onClick={() => putDown(t.start)}
                      className={cn("grid min-h-10 w-full cursor-pointer grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2 rounded-sm py-1.5 text-start text-[13.5px] leading-snug transition-colors pointer-coarse:min-h-11", here ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
                    >
                      <span className="tabular-nums">{i + 1}</span>
                      <span className="text-pretty">{t.title}</span>
                      <span className="font-normal tabular-nums">{clock(Math.round(end) - Math.round(t.start))}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default RecordPlayer;
