"use client";

import { useState } from "react";
import { Icon } from "@/components/site/icons";
import { groundVars, type Ground } from "@/components/site/thing";
import { renderPng, saveBlob } from "./render";
import { cellSize, DESKTOP, encodeState, fileName, paletteById, PHONE, PRESETS, stateOf, THUMB, type Preset } from "./wallpaper-data";

const VARIANTS = [
  { id: "desktop", label: "Desktop", size: DESKTOP },
  { id: "phone", label: "Phone", size: PHONE },
] as const;

/** Each palette's own colour as a ground: the hue of its middle light, and how vivid it is. */
const GROUNDS: Record<string, [hue: number, vividness: number]> = { violet: [285, 0.9], sea: [190, 0.9], ember: [40, 0.95], sand: [72, 0.7], dusk: [5, 0.85], moss: [130, 0.9], signal: [22, 0.9], glacier: [245, 0.7], graphite: [0, 0], paper: [85, 0.35] };
export const paletteGround = (palette: string): Ground => {
  const [h, v] = GROUNDS[palette] ?? [0, 0];
  return { l: [h, v, "o"], d: [h, v, "o"] };
};

/**
 * The curated set: each wallpaper on its own ground with its desktop and phone previews, and either size to download, drawn
 * in the browser from the preset when you ask for it (a few kilobytes of numbers instead of megabytes of files). "Edit"
 * opens it in the maker through the URL hash.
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
      <ul className="site-papers">
        {PRESETS.map((p, i) => {
          const palette = paletteById(p.palette);
          const ramp = palette?.[p.mode];
          return (
            <li key={p.id} className="site-g" style={groundVars(paletteGround(p.palette))}>
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export: the previews are already sized WebP files */}
                <img src={`/wallpapers/${p.id}-desktop.webp`} alt={`${p.name}: ${p.alt}`} width={THUMB.desktop.w} height={THUMB.desktop.h} loading={i < 4 ? "eager" : "lazy"} decoding="async" />
                {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
                <img src={`/wallpapers/${p.id}-phone.webp`} alt="" width={THUMB.phone.w} height={THUMB.phone.h} loading="lazy" decoding="async" />
              </div>
              <div>
                <h3>{p.name}</h3>
                {ramp && (
                  <span className="flex gap-1" aria-label={`${palette.label} palette, ${p.mode}`} role="img">
                    {ramp.map((c, j) => (
                      <span key={j} className="size-3.5 rounded-[4px] shadow-[inset_0_0_0_1px_var(--site-line)]" style={{ background: c }} />
                    ))}
                  </span>
                )}
                <span className="ml-auto flex gap-1.5">
                  {VARIANTS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => download(p, v)}
                      disabled={busy !== null}
                      aria-label={`Download ${p.name} for ${v.label.toLowerCase()}, ${v.size.w} by ${v.size.h} PNG`}
                      title={`${v.size.w} × ${v.size.h} PNG`}
                      className="site-btn"
                    >
                      <DownloadIcon spinning={busy === `${p.id}-${v.id}`} />
                      {v.label}
                    </button>
                  ))}
                  <a href={encodeState(stateOf(p, DESKTOP.w, DESKTOP.h))} aria-label={`Edit ${p.name} in the maker`} title="Edit in the maker" className="site-ib">
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
                      <path d="M4 7.5h9M18 7.5h2M4 16.5h2M11 16.5h9" />
                      <circle cx="15.5" cy="7.5" r="2.5" />
                      <circle cx="8.5" cy="16.5" r="2.5" />
                    </svg>
                  </a>
                </span>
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

/** An arrow down onto a line; while the picture is drawn, a turning arc of the same size. */
const DownloadIcon = ({ spinning }: { spinning: boolean }) =>
  spinning ? (
    <span className="motion-safe:animate-spin">
      <Icon name="again" />
    </span>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
      <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
    </svg>
  );
