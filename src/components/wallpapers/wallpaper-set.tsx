"use client";

import { useState, type CSSProperties } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { renderPng, saveBlob } from "./render";
import { cellSize, DESKTOP, encodeState, fileName, paletteById, PHONE, PRESETS, stateOf, THUMB, type Preset } from "./wallpaper-data";

const VARIANTS = [
  { id: "desktop", label: "Desktop", size: DESKTOP },
  { id: "phone", label: "Phone", size: PHONE },
] as const;

const CHIP = cn(
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] font-medium transition-[background-color,color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-10 disabled:cursor-progress disabled:opacity-60",
  focusRing,
);

/**
 * The curated set: each card shows its desktop and phone previews and downloads either size, drawn in the browser
 * from the preset when you ask for it (a few kilobytes of numbers instead of megabytes of files). "Edit" opens it
 * in the maker through the URL hash.
 */
export function WallpaperSet() {
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const download = async (p: Preset, v: (typeof VARIANTS)[number]) => {
    if (busy) return;
    const key = `${p.id}-${v.id}`;
    setBusy(key);
    setStatus(`Drawing ${p.name} for ${v.label.toLowerCase()}…`);
    try {
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      const { w, h } = v.size;
      const blob = await renderPng(stateOf(p, w, h), w, h, cellSize(p.size, w, h));
      saveBlob(blob, fileName(p.name, w, h));
      setStatus(`Saved ${p.name}, ${w} × ${h} PNG.`);
    } catch {
      setStatus(`This browser could not draw ${p.name}.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {PRESETS.map((p, i) => {
          const palette = paletteById(p.palette);
          const ramp = palette?.[p.mode];
          return (
            <li key={p.id} className="group flex flex-col rounded-[22px] bg-foreground/[0.025] p-1.5 ring-1 ring-foreground/[0.06] ring-inset">
              <div className="relative overflow-hidden rounded-[16px] border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export: the previews are already sized WebP files */}
                <img
                  src={`/wallpapers/${p.id}-desktop.webp`}
                  alt={`${p.name}: ${p.alt}`}
                  width={THUMB.desktop.w}
                  height={THUMB.desktop.h}
                  loading={i < 4 ? "eager" : "lazy"}
                  decoding="async"
                  className="aspect-video w-full object-cover transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-safe:group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute bottom-3 left-3 size-[26%] rounded-[10px] bg-no-repeat shadow-[0_0_0_1px_rgb(255_255_255/0.4),0_10px_24px_-8px_rgb(0_0_0/0.55)] [background-position:var(--lx)_var(--ly)] [background-size:520%] [image-rendering:pixelated] motion-safe:transition-[background-position] motion-safe:duration-[1.4s] motion-safe:ease-(--su-ease-out) motion-safe:group-hover:[background-position:calc(var(--lx)+8%)_calc(var(--ly)-4%)]"
                  style={{ backgroundImage: `url(/wallpapers/${p.id}-desktop.webp)`, "--lx": `${p.loupe[0]}%`, "--ly": `${p.loupe[1]}%` } as CSSProperties}
                />
                <div className="absolute right-3 bottom-3 w-[20%] overflow-hidden rounded-[9px] shadow-[0_0_0_1px_rgb(255_255_255/0.35),0_10px_24px_-8px_rgb(0_0_0/0.55)] transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-safe:group-hover:-translate-y-1">
                  {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
                  <img src={`/wallpapers/${p.id}-phone.webp`} alt="" width={THUMB.phone.w} height={THUMB.phone.h} loading="lazy" decoding="async" className="block h-auto w-full" />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-2.5 pt-3 pb-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold tracking-[-0.01em]">{p.name}</h3>
                    {ramp && (
                      <span className="flex items-center -space-x-1" aria-label={`${palette.label} palette, ${p.mode}`} role="img">
                        {ramp.map((c, j) => (
                          <span key={j} className="size-3 rounded-full ring-2 ring-card" style={{ background: c }} />
                        ))}
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {DESKTOP.w}×{DESKTOP.h} · {PHONE.w}×{PHONE.h}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {VARIANTS.map((v) => {
                    const key = `${p.id}-${v.id}`;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => download(p, v)}
                        disabled={busy !== null}
                        aria-label={`Download ${p.name} for ${v.label.toLowerCase()}, ${v.size.w} by ${v.size.h} PNG`}
                        className={cn(CHIP, "border bg-card hover:bg-muted")}
                      >
                        <DownloadIcon spinning={busy === key} />
                        {v.label}
                      </button>
                    );
                  })}
                  <a href={encodeState(stateOf(p, DESKTOP.w, DESKTOP.h))} aria-label={`Edit ${p.name} in the maker`} title="Edit in the maker" className={cn(CHIP, "w-8 justify-center px-0 text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:w-10")}>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-4">
                      <path d="M3 4.5h6M12 4.5h1M3 11.5h1M7 11.5h6" />
                      <circle cx="10.5" cy="4.5" r="1.5" />
                      <circle cx="5.5" cy="11.5" r="1.5" />
                    </svg>
                  </a>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </>
  );
}

function DownloadIcon({ spinning }: { spinning: boolean }) {
  return spinning ? (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5 motion-safe:animate-spin">
      <path d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
      <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
    </svg>
  );
}
