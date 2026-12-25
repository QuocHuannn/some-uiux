"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="light-dimmer" type="ui" title="Light Dimmer" description="A photo of a room with a dimmer under it: the same picture taken with the lamps off and with them on, laid over each other, so the slider brings up the real light with its real shadows. A switch that remembers the last level, named levels to jump to, and a plain message when a photo is missing." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/ambient-fader at dae24ee.
   Rewritten for some-uiux: two photos instead of a brightness filter, the kit's slider, a switch that remembers, and levels. */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Slider } from "../slider";

export interface LightLevel {
  label: string;
  /** 0 to 100. */
  value: number;
}

export interface LightDimmerProps {
  /** The room with its lamps full on. */
  lit: string;
  /** The same photo with the lamps off: same tripod, same crop, same size. */
  dark: string;
  /** What the photo shows, whatever the light. */
  alt: string;
  /** The size of both files. */
  width: number;
  height: number;
  /** Names the lamps: the slider's label. */
  label?: string;
  /** 0 (off) to 100. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Once per drag, key press or button, for saving. */
  onValueCommit?: (value: number) => void;
  /** Named levels under the slider. */
  levels?: readonly LightLevel[];
  /** Turns the level into words for the readout and screen readers. Default "Off", "40%". */
  formatValue?: (value: number) => string;
  /** Your own line or buttons under the controls. */
  children?: ReactNode;
  photoClassName?: string;
  className?: string;
}

const clampLevel = (v: number) => (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0);
/** Eyes read a tenth of the light as about a third: the lit photo comes in faster at the low end, so 15% still glows. */
export const glow = (level: number) => (clampLevel(level) / 100) ** 0.6;
const words = (v: number) => (v > 0 ? `${Math.round(v)}%` : "Off");

export function LightDimmer({ lit, dark, alt, width, height, label = "Lights", value, defaultValue = 60, onValueChange, onValueCommit, levels = [], formatValue = words, children, photoClassName, className }: LightDimmerProps) {
  const [own, setOwn] = useState(() => clampLevel(defaultValue));
  const level = clampLevel(value ?? own);
  const on = level > 0;
  /** Where the switch goes back to. */
  const last = useRef(on ? level : clampLevel(defaultValue) || 60);
  /** The slider is on its way: the levels it passes are not remembered, or a drag to off would leave 1%. */
  const sliding = useRef(false);
  useEffect(() => {
    if (level > 0 && !sliding.current) last.current = level;
  }, [level]);
  const [missing, setMissing] = useState<readonly string[]>([]);
  const broken = missing.includes(lit) || missing.includes(dark);
  // A photo can fail before the page's script is there to hear it.
  const check = (src: string) => (el: HTMLImageElement | null) => {
    if (el?.complete && !el.naturalWidth && el.currentSrc) fail(src);
  };
  const fail = (src: string) => setMissing((m) => (m.includes(src) ? m : [...m, src]));

  const change = (next: number) => {
    if (value === undefined) setOwn(next);
    if (next !== level) onValueChange?.(next);
  };
  const settle = (next: number) => {
    sliding.current = false;
    if (next > 0) last.current = next;
    // Stepped down to off by key: the last step is too dark to come back to.
    else if (last.current < 10) last.current = clampLevel(defaultValue) || 60;
    onValueCommit?.(next);
  };
  const jump = (next: number) => {
    change(next);
    if (next !== level) onValueCommit?.(next);
  };

  return (
    <figure data-slot="light-dimmer" className={cn("w-full overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}>
      <div className={cn("relative isolate w-full overflow-hidden bg-muted", photoClassName)} style={photoClassName ? undefined : { aspectRatio: `${width} / ${height}` }}>
        <img key={dark} ref={check(dark)} src={dark} alt={alt} width={width} height={height} draggable={false} onError={() => fail(dark)} className="absolute inset-0 size-full object-cover select-none" />
        {/* The short fade smooths steps of the slider and carries a jump; under a drag it is too quick to notice. */}
        <img key={lit} ref={check(lit)} src={lit} alt="" width={width} height={height} draggable={false} onError={() => fail(lit)} style={{ opacity: glow(level).toFixed(3) }} className="absolute inset-0 size-full object-cover transition-opacity duration-(--su-dur) ease-(--su-ease-out) select-none motion-reduce:transition-none" />
        {broken ? <p className="absolute inset-0 grid place-items-center bg-muted p-6 text-center text-[13.5px] text-muted-foreground">The photo did not load. The dimmer still works.</p> : null}
      </div>
      <figcaption className="grid gap-3 p-4">
        <div className="flex items-end gap-4">
          <Slider
            className="min-w-0 flex-1"
            label={label}
            value={level}
            onValueChange={(v) => {
              sliding.current = true;
              change(v);
            }}
            onValueCommit={settle}
            formatValue={formatValue}
          />
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={label}
            onClick={() => jump(on ? 0 : last.current)}
            className={cn("grid size-9 flex-none cursor-pointer place-items-center rounded-full border transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none pointer-coarse:size-11", on ? "border-transparent bg-primary text-primary-foreground hover:bg-primary/90" : "bg-background text-muted-foreground hover:text-foreground", focusRing)}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-4">
              <path d="M8 2v5.5" />
              <path d="M4.8 4a5 5 0 1 0 6.4 0" />
            </svg>
          </button>
        </div>
        {levels.length ? (
          <div role="group" aria-label={`${label}: levels`} className="flex flex-wrap gap-1.5">
            {levels.map((l) => {
              const here = Math.round(level) === l.value;
              return (
                <button
                  key={l.label}
                  type="button"
                  aria-pressed={here}
                  onClick={() => jump(clampLevel(l.value))}
                  className={cn("h-8 cursor-pointer rounded-full border px-3 text-[13px] transition-colors pointer-coarse:h-10", here ? "border-foreground/50 bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
        ) : null}
        {children}
      </figcaption>
    </figure>
  );
}

export default LightDimmer;
