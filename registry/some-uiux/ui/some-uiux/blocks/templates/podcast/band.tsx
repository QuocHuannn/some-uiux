"use client";
/** @registry part-of="template-podcast" */
/* One episode as a band across the page: its noise in letters that light while it sounds, and the player when it is open. */
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { EpisodePlayer, clock, useEpisode } from "@/components/ui/some-uiux/episode-player/episode-player";
import { SpoilerDust, SpoilerItem } from "@/components/ui/some-uiux/spoiler-dust/spoiler-dust";
import { letterAt, spell } from "./noise";
import { dayText, minutes, type Episode, type Show } from "./podcast-utils";
import { useFit, type NoisePlayer } from "./use-page";
import { episodePeaks } from "./voices";

export const WRAP = "mx-auto max-w-[80rem] px-4 @min-[44rem]/show:px-10";
export const FAT = "font-(family-name:--display) font-black";
export const LINK = cn("rounded-[3px] underline decoration-current/40 underline-offset-[3px] hover:decoration-current", focusRing);

/** Which letter sounds now, and up to where they have been heard. */
export type Glow = Pick<NoisePlayer, "letter" | "past">;

/** The spelled noise as big as the page allows. Pressing it plays it; each letter lights when it is heard. */
export function Noise({ id, text, label, noise, glow, max = 190 }: { id: string; text: string; label: string; noise: NoisePlayer; glow?: Glow | null; max?: number }) {
  const { ref, size } = useFit<HTMLSpanElement>(text, 54, max, { least: 40 });
  const on = noise.id === id;
  const lit: Glow | null = on ? noise : (glow ?? null);
  return (
    <button type="button" aria-label={on ? `Stop: ${label}` : `Hear it: ${label}`} onClick={() => (on ? noise.stop() : noise.play(id, text))} className={cn("group/noise block w-full cursor-pointer rounded-[min(6px,calc(var(--radius,1rem)*99))] text-start text-(--noise)", focusRing, "focus-visible:outline-(--ink)")}>
      <span ref={ref} dir="ltr" aria-hidden="true" className={cn(FAT, "inline-block max-w-full leading-[0.98] tracking-[-0.02em] whitespace-pre-wrap transition-opacity", size === null && "opacity-0")} style={{ fontSize: size ?? 54 }}>
        {[...text].map((c, i) =>
          c === " " ? (
            " "
          ) : (
            <span key={i} data-now={lit?.letter === i ? "" : undefined} className={cn("inline-block origin-bottom transition-[opacity,scale] duration-75 data-now:scale-y-[1.16] motion-reduce:transform-none", lit && i > lit.past && "opacity-25")}>
              {c}
            </span>
          ),
        )}
      </span>
    </button>
  );
}

export interface Ask {
  id: string;
  /** Second to start from. */
  at?: number;
  play: boolean;
  /** Counts presses, so the same place can be asked for twice. */
  n: number;
}
export interface OnAir {
  id: string;
  title: string;
  playing: boolean;
  toggle: () => void;
}

export function Band({ show, ep, noise, glow, open, place, onPlay, onClose, children }: { show: Show; ep: Episode; noise: NoisePlayer; /** The episode is playing its own noise. */ glow: Glow | null; open: boolean; place: number; onPlay: () => void; onClose: () => void; children?: ReactNode }) {
  const done = place >= ep.seconds - 3;
  const begun = place > 3 && !done;
  return (
    <li id={ep.id} className="su-band bg-(--ground) text-(--ink)" style={{ "--hue": `var(--c${ep.colour})` } as CSSProperties}>
      <article aria-labelledby={`${ep.id}-t`} className={cn(WRAP, "py-5 @min-[44rem]/show:py-7")}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 text-[15px] leading-snug">
          <h3 id={`${ep.id}-t`} tabIndex={-1} className="scroll-mt-5 font-semibold outline-none">
            {ep.number}. {ep.title}
          </h3>
          <p>
            {dayText(ep.day, show.locale)}, {minutes(ep.seconds)}
          </p>
        </div>
        <div className="mt-2">
          <Noise id={ep.id} text={ep.noise} label={ep.heard} noise={noise} glow={glow} />
        </div>
        <div className="mt-3 grid gap-x-12 gap-y-4 @min-[52rem]/show:grid-cols-[minmax(0,1fr)_auto] @min-[52rem]/show:items-end">
          <div className="max-w-[60ch] text-[16.500px] leading-relaxed">
            <p className="text-pretty">{ep.about}</p>
            <SpoilerDust className="mt-1.5">
              <p className="text-pretty">
                It was:{" "}
                <SpoilerItem label={`what it was in episode ${ep.number}`} className="font-semibold">
                  {ep.answer}
                </SpoilerItem>
              </p>
            </SpoilerDust>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {!open && begun && <p className="text-[15px]">You stopped at {clock(place)}</p>}
            {!open && done && <p className="text-[15px]">You’ve heard this one</p>}
            {open ? (
              <Button size="lg" variant="secondary" data-toggle="" onClick={onClose}>
                Close the player
              </Button>
            ) : (
              <Button
                size="lg"
                data-toggle=""
                onClick={onPlay}
                aria-label={begun ? `Carry on with episode ${ep.number} from ${clock(place)}` : `Play episode ${ep.number}`}
                icon={
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M4.500 2.800v10.400c0 .5.5.7.9.5l8-5.200c.3-.2.3-.8 0-1l-8-5.200c-.4-.2-.9 0-.9.500Z" fill="currentColor" />
                  </svg>
                }
              >
                {begun ? "Carry on" : done ? "Play it again" : "Play the episode"}
              </Button>
            )}
          </div>
        </div>
        {children}
      </article>
    </li>
  );
}

/** The player of the open episode. It stays in the page while the visitor searches, so the sound goes on. */
export function Deck({ show, ep, ask, place, getSound, onPlace, onAir, onGlow, onStart }: { show: Show; ep: Episode; ask: Ask; place: number; getSound: (ep: Episode) => string | Promise<string>; onPlace: (seconds: number) => void; onAir: (state: OnAir | null) => void; onGlow: (glow: Glow | null) => void; onStart: () => void }) {
  const done = place >= ep.seconds - 3;
  const player = useEpisode({ src: () => getSound(ep), duration: ep.seconds, defaultTime: ask.at ?? (done ? 0 : place), onTimeChange: onPlace });
  const { playing, toggle, seek, play } = player;
  const live = useRef({ onAir, onGlow, onStart });
  useEffect(() => {
    live.current = { onAir, onGlow, onStart };
  });
  // Runs for every press on "Play" or on a moment, also when this episode was open already.
  useEffect(() => {
    if (ask.at !== undefined) seek(ask.at);
    if (ask.play) play();
  }, [ask, seek, play]);
  useEffect(() => {
    if (playing) live.current.onStart();
    live.current.onAir({ id: ep.id, title: ep.title, playing, toggle });
  }, [playing, toggle, ep.id, ep.title]);
  // While the episode plays the noise it is about, the letters above light with it.
  const own = playing ? ep.lines.find((l) => l.noise && l.text === ep.noise && player.time >= l.start && player.time < l.start + 0.15 + spell(l.text).seconds) : undefined;
  const t = own ? player.time - own.start - 0.15 : -1;
  const letters = own ? spell(own.text).letters : [];
  const letter = own ? (letters[letterAt(letters, t)]?.i ?? -1) : -1;
  const past = own ? letters.findLastIndex((l) => l.at <= t) : -2;
  useEffect(() => {
    live.current.onGlow(past > -2 ? { letter, past } : null);
  }, [letter, past]);
  useEffect(
    () => () => {
      live.current.onAir(null);
      live.current.onGlow(null);
    },
    [],
  );
  const peaks = useMemo(() => ep.peaks ?? episodePeaks(ep), [ep]);
  const here = Math.floor(player.time);
  return (
    <div data-deck={ep.id} className="su-show-in mt-5 grid gap-x-12 gap-y-4 @min-[60rem]/show:grid-cols-[minmax(0,40rem)_minmax(0,1fr)]">
      <EpisodePlayer
        player={player}
        title={ep.title}
        show={show.name}
        meta={`Episode ${ep.number}`}
        headingLevel={4}
        peaks={peaks}
        chapters={ep.chapters}
        transcript={ep.lines.map((l) => ({ start: l.start, text: l.text, speaker: l.noise ? "The noise" : show.hosts.find((h) => h.id === l.who)?.name.split(" ")[0] }))}
        panelHeight={232}
        className="max-w-none"
      />
      <div className="max-w-[44ch] text-[15.500px] leading-relaxed @min-[60rem]/show:pt-2">
        <p>The transcript gives the answer away near the end. The chapters don’t, except the last one.</p>
        <p className="mt-4">
          <CopyButton variant="secondary" size="md" label={here > 0 ? `Copy a link to ${clock(here)}` : "Copy a link"} copiedLabel="Copied" value={() => `${location.href.split("#")[0]}#${ep.id}${here > 0 ? `/${here}` : ""}`} />
        </p>
        {show.soundNote && !ep.src && <p className="mt-4 opacity-80">{show.soundNote}</p>}
      </div>
    </div>
  );
}
