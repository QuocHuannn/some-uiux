"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ColorPicker } from "@/components/ui/some-uiux/color-picker/color-picker";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { drawWallpaper, MAX_AREA, renderPng, saveBlob } from "./render";
import {
  CUSTOM,
  cellSize,
  colorsOf,
  decodeState,
  DEFAULT_STATE,
  DITHER_LABELS,
  DITHERS,
  DOT_LABELS,
  DOTS,
  encodeState,
  fileName,
  invertColors,
  MAX_SIDE,
  MIN_SIDE,
  PALETTES,
  PATTERN_LABELS,
  PATTERNS,
  RANGES,
  SIZES,
  type Colors,
  type Dither,
  type DotShape,
  type Mode,
  type Pattern,
  type WallpaperState,
} from "./wallpaper-data";

const COLOR_NAMES = ["Background", "Low light", "Mid light", "High light"] as const;
const LABEL = "text-[0.875rem] font-[560] text-foreground";

/** Which size preset a width and height are, or "custom". */
function sizeId(w: number, h: number): string {
  return SIZES.find((s) => s.w === w && s.h === h)?.id ?? CUSTOM;
}

/** Keeps a custom size inside the sides and the canvas area every browser allocates. */
function fitSize(w: number, h: number, keep: "w" | "h"): { w: number; h: number } {
  const cw = Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(w) || MIN_SIDE));
  const ch = Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(h) || MIN_SIDE));
  if (cw * ch <= MAX_AREA) return { w: cw, h: ch };
  return keep === "w" ? { w: cw, h: Math.floor(MAX_AREA / cw) } : { w: Math.floor(MAX_AREA / ch), h: ch };
}

/**
 * The maker: a live preview of the wallpaper at the chosen size's shape, every setting beside it, and a download of
 * the PNG at that size. The state lives in the URL hash (#maker?…) once you change something, so a link shares the
 * picture; a set card's "Edit" link writes that hash and the maker picks it up and scrolls into view.
 */
export function WallpaperMaker() {
  const [state, setState] = useState<WallpaperState>(DEFAULT_STATE);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  // "Custom" stays chosen while its width and height still match a preset.
  const [customSize, setCustomSize] = useState(false);
  const touched = useRef(false);
  const section = useRef<HTMLDivElement>(null);
  const ids = useId();

  // Read the hash after mount (never during render, so the server HTML and the first client render agree).
  useEffect(() => {
    const load = () => {
      const next = decodeState(window.location.hash);
      if (!next) return;
      touched.current = false;
      setCustomSize(false);
      setState(next);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    };
    load();
    window.addEventListener("hashchange", load);
    return () => window.removeEventListener("hashchange", load);
  }, []);

  // Write the hash once something was changed here, debounced, without adding history entries.
  useEffect(() => {
    if (!touched.current) return;
    const id = setTimeout(() => window.history.replaceState(null, "", encodeState(state)), 250);
    return () => clearTimeout(id);
  }, [state]);

  const update = (patch: Partial<WallpaperState>) => {
    touched.current = true;
    setState((s) => {
      const next = { ...s, ...patch };
      if (next.palette !== CUSTOM) next.colors = colorsOf(next);
      return next;
    });
  };

  const setMode = (mode: Mode) => {
    touched.current = true;
    setState((s) => (s.palette === CUSTOM ? (s.mode === mode ? s : { ...s, mode, colors: invertColors(s.colors) }) : { ...s, mode, colors: colorsOf({ ...s, mode }) }));
  };

  const setColor = (index: number, hex: string) => {
    touched.current = true;
    setState((s) => {
      const colors = [...colorsOf(s)] as [string, string, string, string];
      colors[index] = hex.slice(0, 7).toLowerCase();
      return { ...s, palette: CUSTOM, colors: colors as Colors };
    });
  };

  const cell = cellSize(state.size, state.w, state.h);
  const current = customSize ? CUSTOM : sizeId(state.w, state.h);
  const colors = colorsOf(state);

  const download = async () => {
    if (busy) return;
    setBusy(true);
    setStatus(`Drawing ${state.w} × ${state.h}…`);
    try {
      // A frame first, so the busy state paints before the main thread is taken for the draw.
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      const blob = await renderPng(state, state.w, state.h, cell);
      saveBlob(blob, fileName(`${state.pattern} ${state.palette} ${state.mode}`, state.w, state.h));
      setStatus(`Saved a ${state.w} × ${state.h} PNG (${(blob.size / 1_048_576).toFixed(1)} MB).`);
    } catch {
      setStatus("This browser could not draw a picture that size. Try a smaller size.");
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}${encodeState(state)}`;
    try {
      await writeClipboard(url);
      setStatus("Link copied. It opens the maker with these settings.");
    } catch {
      setStatus("The clipboard is blocked; the link is in the address bar.");
    }
    touched.current = true;
    window.history.replaceState(null, "", encodeState(state));
  };

  return (
    <div ref={section} className="site-maker site-kit">
      <Preview state={state} cell={cell} />

      <div className="site-maker-do">
        <p>
          {state.w} × {state.h} px · {cell} px dots · PNG
        </p>
        <div>
          <button type="button" className="site-btn" onClick={copyLink}>
            Copy link
          </button>
          <button type="button" className="site-btn" onClick={() => update({ seed: 1 + Math.floor(Math.random() * RANGES.seed.max) })}>
            Shuffle seed
          </button>
          <button type="button" className="site-btn" data-fill="" onClick={download} disabled={busy} aria-describedby={`${ids}-status`}>
            {busy ? "Drawing…" : "Download PNG"}
          </button>
        </div>
        <p id={`${ids}-status`} role="status" aria-live="polite">
          {status}
        </p>
      </div>

      <div className="site-maker-side" aria-label="Pattern, colour, size and dots" role="group">
        <Panel title="Pattern" note={PATTERN_LABELS[state.pattern]}>
          <PatternRadios name={`${ids}-pattern`} state={state} onChange={(pattern) => update({ pattern })} />
        </Panel>

        <Panel title="Colour" note={state.palette === CUSTOM ? "Custom" : PALETTES.find((p) => p.id === state.palette)?.label}>
          <PaletteRadios name={`${ids}-palette`} value={state.palette} mode={state.mode} onChange={(palette) => update({ palette })} />
          <div className="flex items-center justify-between gap-4">
            <SegmentedControl aria-label="Mode" value={state.mode} onValueChange={(v) => setMode(v as Mode)} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} />
            <div className="flex gap-2">
              {COLOR_NAMES.map((name, i) => (
                <span key={name} title={name}>
                  <ColorPicker aria-label={name} swatchOnly size="md" value={colors[i]} onValueChange={(hex) => setColor(i, hex)} />
                </span>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="Size" note={`${state.w} × ${state.h}`}>
          <SegmentedControl
            aria-label="Size"
            value={current}
            onValueChange={(v) => {
              const s = SIZES.find((x) => x.id === v);
              setCustomSize(!s);
              if (s) update({ w: s.w, h: s.h });
            }}
            options={[...SIZES.map((s) => ({ value: s.id, label: s.label })), { value: CUSTOM, label: "Custom" }]}
            className="w-full"
          />
          {current === CUSTOM && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <NumberBox key={`w${state.w}`} id={`${ids}-w`} label="Width" value={state.w} onCommit={(w) => update(fitSize(w, state.h, "w"))} />
                <NumberBox key={`h${state.h}`} id={`${ids}-h`} label="Height" value={state.h} onCommit={(h) => update(fitSize(state.w, h, "h"))} />
              </div>
              <p className="text-[0.875rem] text-muted-foreground">
                {MIN_SIDE} to {MAX_SIDE} px a side, up to 16.7 megapixels.
              </p>
            </>
          )}
        </Panel>

        <Panel title="Dots">
          <SegmentedControl aria-label="Dither" value={state.dither} onValueChange={(v) => update({ dither: v as Dither })} options={DITHERS.map((d) => ({ value: d, label: DITHER_LABELS[d] }))} className="w-full" />
          <SegmentedControl aria-label="Dot shape" value={state.dot} onValueChange={(v) => update({ dot: v as DotShape })} options={DOTS.map((d) => ({ value: d, label: DOT_LABELS[d] }))} className="w-full" />
          <Slider label="Dot size" value={state.size} onValueChange={(size) => update({ size })} {...RANGES.size} formatValue={(v) => `${v}, so ${cellSize(v, state.w, state.h)} px here`} />
          <Slider label="Colour levels" value={state.levels} onValueChange={(levels) => update({ levels })} {...RANGES.levels} formatValue={(v) => (v === 2 ? "2, two-tone" : String(v))} />
        </Panel>
      </div>

      <div className="site-maker-tune">
        <Panel title="Light">
          <Slider label="Feature size" value={state.scale} onValueChange={(scale) => update({ scale })} {...RANGES.scale} formatValue={(v) => `${v.toFixed(2)}×`} />
          <Slider label="Angle" value={state.angle} onValueChange={(angle) => update({ angle })} {...RANGES.angle} largeStep={15} formatValue={(v) => `${v}°`} />
          <Slider label="Flow" value={state.flow} onValueChange={(flow) => update({ flow })} {...RANGES.flow} />
          <Slider label="Brightness" value={state.light} onValueChange={(light) => update({ light })} {...RANGES.light} formatValue={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Seed" value={state.seed} onValueChange={(seed) => update({ seed })} {...RANGES.seed} largeStep={100} />
        </Panel>
      </div>
    </div>
  );
}

function Panel({ title, note, children }: { title: string; /** What is chosen, beside the title. */ note?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={id}>{title}</h3>
        {note && <span>{note}</span>}
      </div>
      {children}
    </section>
  );
}

/** The patterns as native radios, each drawn small in the colours and dots of the moment: what you see is what you pick. */
function PatternRadios({ name, state, onChange }: { name: string; state: WallpaperState; onChange: (pattern: Pattern) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [bg] = colorsOf(state);
  // Size, seed and light leave these pictures as they are: only what tells the patterns apart redraws them.
  const { palette, mode, colors, dot, dither, levels } = state;
  useEffect(() => {
    const draw = requestAnimationFrame(() => {
      for (const cv of list.current?.querySelectorAll("canvas") ?? []) {
        const ctx = cv.getContext("2d", { alpha: false });
        if (ctx) drawWallpaper(ctx, cv.width, cv.height, 2, { ...DEFAULT_STATE, palette, mode, colors, dot, dither, levels, pattern: cv.dataset.pattern as Pattern });
      }
    });
    return () => cancelAnimationFrame(draw);
  }, [palette, mode, colors, dot, dither, levels]);
  return (
    <div ref={list} role="radiogroup" aria-label="Pattern" className="grid grid-cols-4 gap-1.5">
      {PATTERNS.map((p) => (
        <label key={p} title={PATTERN_LABELS[p]} className="site-maker-pick">
          <input type="radio" name={name} value={p} checked={state.pattern === p} onChange={() => onChange(p)} className="sr-only" />
          <span className="sr-only">{PATTERN_LABELS[p]}</span>
          <canvas aria-hidden="true" data-pattern={p} width={176} height={120} style={{ background: bg }} className="aspect-[22/15] w-full" />
        </label>
      ))}
    </div>
  );
}

/**
 * A number field that commits on blur or Enter, so typing "38" on the way to "3840" does not redraw at 38 px. Keyed by
 * its value where it is used, so a committed (clamped) value resets the text.
 */
function NumberBox({ id, label, value, onCommit }: { id: string; label: string; value: number; onCommit: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  const commit = () => {
    const n = Number(text);
    if (Number.isFinite(n) && n > 0) onCommit(n);
    else setText(String(value));
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <Input
        id={id}
        size="sm"
        type="number"
        inputMode="numeric"
        min={MIN_SIDE}
        max={MAX_SIDE}
        value={text}
        suffix="px"
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
        }}
      />
    </div>
  );
}

/** The palettes as native radios (arrow keys move between them), each drawn as its four colours. */
function PaletteRadios({ name, value, mode, onChange }: { name: string; value: string; mode: Mode; onChange: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Palette" className="grid grid-cols-5 gap-1.5">
      {PALETTES.map((p) => (
        <label key={p.id} title={p.label} className="site-maker-pick">
          <input type="radio" name={name} value={p.id} checked={value === p.id} onChange={() => onChange(p.id)} className="sr-only" />
          <span className="sr-only">{p.label}</span>
          <span aria-hidden="true" className="flex h-11">
            {p[mode].map((c) => (
              <span key={c} className="flex-1" style={{ background: c }} />
            ))}
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * The preview: the stage keeps a fixed height (no layout shift), the frame inside it takes the output's shape, and
 * the canvas draws at device pixels with dots of a whole number of device px, matching the download's dots scaled.
 */
function Preview({ state, cell }: { state: WallpaperState; cell: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const ar = state.w / state.h;
  const portrait = ar < 1;

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      // A slim edge on a phone, where the picture stays in view above the controls.
      const pad = el.clientWidth < 640 ? 12 : 24;
      const sw = el.clientWidth - pad * 2;
      const sh = el.clientHeight - pad * 2;
      const w = Math.max(40, Math.min(sw, sh * ar));
      setBox({ w: Math.floor(w), h: Math.floor(w / ar) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ar]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !box) return;
    const raf = requestAnimationFrame(() => {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const W = Math.round(box.w * dpr);
      const H = Math.round(box.h * dpr);
      if (cv.width !== W) cv.width = W;
      if (cv.height !== H) cv.height = H;
      const ctx = cv.getContext("2d", { alpha: false });
      if (!ctx) return;
      drawWallpaper(ctx, W, H, Math.max(2, Math.round((cell * W) / state.w)), state);
    });
    return () => cancelAnimationFrame(raf);
  }, [box, state, cell]);

  const label = `Preview: ${PATTERN_LABELS[state.pattern].toLowerCase()} in ${state.palette === CUSTOM ? "custom colours" : PALETTES.find((p) => p.id === state.palette)?.label}, ${state.mode}, ${state.w} by ${state.h}`;
  return (
    <div
      ref={stage}
      className="site-maker-view"
      data-portrait={portrait || undefined}
    >
      <div
        className={cn("relative overflow-hidden bg-muted shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_24px_48px_-24px_rgb(0_0_0/0.45)]", portrait ? "rounded-[clamp(16px,9%,34px)]" : "rounded-[10px]")}
        style={box ? { width: box.w, height: box.h } : { width: "80%", aspectRatio: String(ar) }}
      >
        <canvas ref={canvas} role="img" aria-label={label} className="absolute inset-0 size-full" />
        {portrait ? <span aria-hidden="true" className="absolute top-[1.6%] left-1/2 h-[2.4%] w-[28%] -translate-x-1/2 rounded-full bg-black/80" /> : null}
      </div>
    </div>
  );
}
