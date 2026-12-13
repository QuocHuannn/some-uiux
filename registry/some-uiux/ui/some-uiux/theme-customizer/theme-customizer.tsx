"use client";
/**
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) kit/customizer/customizer-panel-body.tsx
 * and kit/customizer/presets.ts @89c1565. Presets from jnsahaj/tweakcn (Apache-2.0) and joeseesun/qiaomu-ui-learn-agy (MIT),
 * see ./theme-presets.ts.
 *
 * ThemeCustomizer: a panel that picks a preset, light or dark, a corner radius and a font scale, and hands out the CSS to
 * keep the look. ThemeScope writes the chosen shadcn variables onto one element, so a preview (or one section of a page)
 * takes the theme without touching the rest of the document; applyTheme() does the same for the whole app.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Fold } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";
import { CodeBlock } from "../code-block/code-block";
import {
  DEFAULT_THEME_SETTINGS,
  THEME_PRESETS,
  THEME_RADII,
  THEME_SCALES,
  findPreset,
  nearestRadius,
  themeCss,
  themeVars,
  type ThemePreset,
  type ThemeSettings,
} from "./theme-presets";

export * from "./theme-presets";

/* ── Scope ── */

export interface ThemeScopeProps extends HTMLAttributes<HTMLDivElement> {
  settings: ThemeSettings;
  presets?: readonly ThemePreset[];
}

/**
 * The element that wears the theme: the preset's variables for the mode, --radius, the .dark class and color-scheme.
 * The font scale is previewed with CSS zoom, so px-sized parts scale too. Children read the tokens as usual (bg-card,
 * text-muted-foreground…). Put it at the root of a preview; a light scope inside a dark page still matches `dark:`
 * utilities, so use applyTheme() on <html> for the real app.
 */
export function ThemeScope({ settings, presets = THEME_PRESETS, className, style, children, ...rest }: ThemeScopeProps) {
  const preset = findPreset(presets, settings.preset);
  const vars = themeVars(preset, settings.mode, settings.radius) as CSSProperties;
  return (
    <div
      data-theme-scope={preset.id}
      {...rest}
      className={cn(settings.mode === "dark" && "dark", "bg-background text-foreground", className)}
      style={{ ...vars, colorScheme: settings.mode, zoom: settings.scale === 1 ? undefined : settings.scale, ...style }}
    >
      {children}
    </div>
  );
}

/* ── Panel ── */

export interface ThemeCustomizerProps {
  /** The settings, controlled. */
  value?: ThemeSettings;
  defaultValue?: ThemeSettings;
  onValueChange?: (value: ThemeSettings) => void;
  /** Presets to offer, first one is the default. Default THEME_PRESETS (Neutral, 14 adapted from tweakcn, 7 style presets). */
  presets?: readonly ThemePreset[];
  /** What Reset goes back to. Default DEFAULT_THEME_SETTINGS. */
  defaults?: ThemeSettings;
  /** Show Copy CSS and the CSS viewer. Default true. */
  css?: boolean;
  /** Called with the CSS after it was copied. */
  onCopy?: (css: string) => void;
  /** The panel heading. Default "Theme". */
  title?: ReactNode;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Sun = () => (
  <svg {...svg}>
    <circle cx="8" cy="8" r="2.75" />
    <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" />
  </svg>
);
const Moon = () => (
  <svg {...svg}>
    <path d="M13.25 9.6A5.5 5.5 0 0 1 6.4 2.75a5.5 5.5 0 1 0 6.85 6.85Z" />
  </svg>
);
const Reset = () => (
  <svg {...svg}>
    <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77M2.75 2.75v2.5h2.5" />
  </svg>
);
const Copy = () => (
  <svg {...svg}>
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);
const Check = () => (
  <svg {...svg}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...svg} className={cn("size-3.5 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-180")}>
    <path d="m4 6 4 4 4-4" />
  </svg>
);

/** A preset in its own colours for the current mode: its page, with the primary in the middle and a second colour in the corner. */
function PresetChip({ preset, mode }: { preset: ThemePreset; mode: "light" | "dark" }) {
  const t = mode === "dark" ? preset.dark : preset.light;
  // The preset's own colours are data here, not styling.
  return (
    <span aria-hidden="true" className="relative grid size-5 flex-none place-items-center overflow-hidden rounded-[6px] border" style={{ background: t.background, borderColor: t.border }}>
      <span className="size-2.5 rounded-full" style={{ background: t.primary }} />
      <span className="absolute right-0 bottom-0 size-2 rounded-tl-[4px]" style={{ background: t["chart-2"] ?? t.accent }} />
    </span>
  );
}

function Row({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-2">
      <span id={id} className="text-[12.5px] font-medium text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

export function ThemeCustomizer({
  value,
  defaultValue,
  onValueChange,
  presets = THEME_PRESETS,
  defaults = DEFAULT_THEME_SETTINGS,
  css = true,
  onCopy,
  title = "Theme",
  className,
}: ThemeCustomizerProps) {
  const ids = { preset: useId(), mode: useId(), radius: useId(), scale: useId(), code: useId() };
  const [own, setOwn] = useState<ThemeSettings>(defaultValue ?? defaults);
  const settings = value ?? own;
  const [showCss, setShowCss] = useState(false);
  const [copied, setCopied] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const copiedTimer = useRef(0);
  const preset = findPreset(presets, settings.preset);
  const cssText = themeCss(preset, settings);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const set = (patch: Partial<ThemeSettings>) => {
    const next = { ...settings, ...patch };
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  // A preset comes with the radius it was designed for; the Radius control can still change it afterwards.
  const pick = (p: ThemePreset) => set({ preset: p.id, radius: nearestRadius(p.radius) });

  const onGridKey = (e: KeyboardEvent) => {
    const i = presets.findIndex((p) => p.id === preset.id);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    const to = e.key === "Home" ? 0 : e.key === "End" ? presets.length - 1 : step ? (i + step + presets.length) % presets.length : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(presets[to]);
    grid.current?.querySelector<HTMLButtonElement>(`[data-preset="${CSS.escape(presets[to].id)}"]`)?.focus();
  };

  const copy = async () => {
    await writeClipboard(cssText);
    setCopied(true);
    onCopy?.(cssText);
    window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const radiusOptions = THEME_RADII.map((r) => ({
    value: String(r.value),
    label: (
      <>
        {r.label}
        <span className="sr-only">, {r.value} rem</span>
      </>
    ),
  }));
  const radiusValue = String(nearestRadius(settings.radius));

  return (
    <section aria-label={typeof title === "string" ? title : "Theme"} className={cn("flex w-full flex-col gap-5 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm sm:p-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        <Button variant="ghost" size="xs" icon={<Reset />} onClick={() => set(defaults)}>
          Reset
        </Button>
      </div>

      <Row label="Preset" id={ids.preset}>
        <div ref={grid} role="radiogroup" aria-labelledby={ids.preset} onKeyDown={onGridKey} className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-1.5">
          {presets.map((p) => {
            const on = p.id === preset.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-preset={p.id}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(p)}
                className={cn(
                  "flex h-9 min-w-0 items-center gap-1.5 rounded-[10px] border px-2 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11",
                  on ? "border-foreground/60 bg-muted/60 shadow-[0_0_0_1px_var(--foreground)]" : "hover:bg-muted/60",
                  focusRing,
                )}
              >
                <PresetChip preset={p} mode={settings.mode} />
                <span className="truncate text-[12px] font-medium">{p.name}</span>
              </button>
            );
          })}
        </div>
      </Row>

      <Row label="Mode" id={ids.mode}>
        <SegmentedControl
          aria-label="Mode"
          value={settings.mode}
          onValueChange={(v) => set({ mode: v as ThemeSettings["mode"] })}
          options={[
            { value: "light", label: "Light", icon: <Sun /> },
            { value: "dark", label: "Dark", icon: <Moon /> },
          ]}
          className="w-full"
        />
      </Row>

      <Row label="Radius" id={ids.radius}>
        <SegmentedControl aria-label="Radius" value={radiusValue} onValueChange={(v) => set({ radius: Number(v) })} options={radiusOptions} className="w-full" />
      </Row>

      <Row label="Font scale" id={ids.scale}>
        <SegmentedControl
          aria-label="Font scale"
          value={String(settings.scale)}
          onValueChange={(v) => set({ scale: Number(v) })}
          options={THEME_SCALES.map((s) => ({ value: String(s.value), label: s.label }))}
          className="w-full"
        />
      </Row>

      {css && (
        <div className="grid grid-cols-1 gap-2 border-t pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" icon={copied ? <Check /> : <Copy />} onClick={() => void copy()} className="flex-1">
              {copied ? "Copied" : "Copy CSS"}
            </Button>
            <Button variant="ghost" size="sm" iconRight={<Chevron open={showCss} />} aria-expanded={showCss} aria-controls={showCss ? ids.code : undefined} onClick={() => setShowCss((s) => !s)}>
              {showCss ? "Hide CSS" : "Show CSS"}
            </Button>
          </div>
          <p className="text-[12px] leading-relaxed text-muted-foreground">Paste it into globals.css over the shadcn variables to make this the default.</p>
          <span role="status" className="sr-only">
            {copied ? "Theme CSS copied" : ""}
          </span>
          <Fold open={showCss}>
            <div id={ids.code} className="pt-1">
              <CodeBlock code={cssText} language="css" filename="globals.css" maxHeight={260} wrapToggle={false} />
            </div>
          </Fold>
        </div>
      )}
    </section>
  );
}
