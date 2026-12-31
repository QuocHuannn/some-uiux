"use client";

import { useEffect, useRef, useState } from "react";
import { UI_SOUNDS, UI_SOUND_RECIPES, UiSoundControl, UiSoundProvider, renderUiSound, uiSoundLength, useUiSound, type UiSoundName } from "@/components/ui/some-uiux/ui-sounds/ui-sounds";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "UI Sounds";

const JOB: Record<UiSoundName, string> = {
  tap: "A button did its job",
  on: "A switch went on",
  off: "A switch went off",
  open: "Something unfolded",
  close: "It folded away",
  tick: "One step along",
  success: "Saved, sent, paid",
  error: "It did not work",
  notify: "Someone wants you",
};

const BARS = 40;
/** All pictures share one scale of time and of loudness, so a short sound looks short and a soft one low. */
const SPAN = Math.max(...UI_SOUNDS.map((n) => uiSoundLength(UI_SOUND_RECIPES[n])));

function useShapes() {
  const [shapes, setShapes] = useState<Partial<Record<UiSoundName, number[]>>>({});
  useEffect(() => {
    let live = true;
    void Promise.all(
      UI_SOUNDS.map(async (name) => {
        const samples = await renderUiSound(UI_SOUND_RECIPES[name], 22050);
        if (!samples) return [name, []] as const;
        const each = (SPAN * 22050) / BARS;
        return [name, Array.from({ length: BARS }, (_, i) => samples.slice(Math.floor(i * each), Math.floor((i + 1) * each)).reduce((m, s) => Math.max(m, Math.abs(s)), 0))] as const;
      }),
    ).then((all) => live && setShapes(Object.fromEntries(all)));
    return () => {
      live = false;
    };
  }, []);
  return shapes;
}

function Tile({ name, shape }: { name: UiSoundName; shape: number[] | undefined }) {
  const { play, enabled, setEnabled } = useUiSound();
  const head = useRef<HTMLSpanElement>(null);
  return (
    <button
      type="button"
      onClick={() => {
        // Pressing one is asking to hear it.
        if (!enabled) setEnabled(true);
        setTimeout(() => play(name));
        head.current?.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { duration: SPAN * 1000 });
        head.current?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: SPAN * 1000 + 250 });
      }}
      className={cn("group rounded-xl border bg-card p-3 text-start shadow-xs transition-[border-color,scale] duration-(--su-dur-fast) cursor-pointer hover:border-foreground/25 active:scale-[.98] motion-reduce:transition-none", focusRing)}
    >
      <span aria-hidden="true" className="relative block h-9">
        {["text-[color-mix(in_oklab,var(--su-accent,var(--chart-1))_60%,var(--card))]", "text-[var(--su-accent,var(--chart-1))] opacity-0"].map((tone, k) => (
          <span key={tone} ref={k ? head : undefined} className={cn("absolute inset-0 flex items-center gap-[1.5px]", tone)}>
            {Array.from({ length: BARS }, (_, i) => (
              <span key={i} className="flex-1 rounded-full bg-current forced-colors:bg-[CanvasText]" style={{ height: `${Math.max(6, Math.min(100, Math.sqrt(shape?.[i] ?? 0) * 165)).toFixed(1)}%` }} />
            ))}
          </span>
        ))}
      </span>
      <span className="mt-2 block text-[13.5px] leading-5 font-medium">{name}</span>
      <span className="block text-[12.5px] leading-snug text-muted-foreground">{JOB[name]}</span>
    </button>
  );
}

function Sheet() {
  const shapes = useShapes();
  const { enabled } = useUiSound();
  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-[13px] text-muted-foreground">{enabled ? "Press one to hear it." : "Press one to hear it. That turns the sound on."}</p>
        <UiSoundControl showState showVolume />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {UI_SOUNDS.map((name) => (
          <Tile key={name} name={name} shape={shapes[name]} />
        ))}
      </div>
    </div>
  );
}

export default function UiSoundsExample() {
  return (
    <UiSoundProvider>
      <Sheet />
    </UiSoundProvider>
  );
}
