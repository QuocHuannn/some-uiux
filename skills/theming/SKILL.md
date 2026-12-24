---
name: some-uiux-theming
description: Theme some-uiux with the shadcn tokens it already reads - colours, dark mode, the single accent (--su-accent), status tones, chart and agent colours, radius, fonts, the 22 theme presets and per-region themes. Use when matching some-uiux to a brand, adding dark mode, recolouring a section, or when components look off-theme.
---

# Theming some-uiux

some-uiux reads the shadcn/ui theme tokens. Set your theme the shadcn way and every item follows. There is no some-uiux theme provider to install.

## Tokens it reads

| Token | Used for |
| --- | --- |
| `--background` / `--foreground` | Page and text. Most hairlines and quiet fills are mixed from `--foreground`, so they follow the theme. |
| `--card` / `--popover` | Cards, panels, dialogs, popovers. |
| `--muted` / `--muted-foreground` | Quiet fills and secondary text. |
| `--primary` / `--primary-foreground` | Primary buttons and checked controls. |
| `--su-accent` / `--su-accent-foreground` | The one highlight of Button, Progress, Switch, Checkbox, Segmented Control and the `accent` tone. Falls back to `--primary`. |
| `--chart-1` … `--chart-5` | Chart series and shader/background colours. |
| `--su-brand` | The light in the glow items (Hero Aurora, Aurora Text, shader and pattern backgrounds). Falls back to `--chart-1`; set it when chart 1 is not the brand colour. |
| `--ring` | Focus rings. |
| `--radius` | `rounded-md/lg/xl` through shadcn's radius scale. |
| `--font-sans` / `--font-mono` | Text, and code and numbers (`font-mono`). |
| `--font-heading` | Section and page headings. Without it they use the surrounding font. |

## Dark mode

Components use Tailwind's `dark:` variant on a `.dark` class. The global CSS needs shadcn's variant:

```css
@custom-variant dark (&:is(.dark *));
```

No switch yet? `@some-uiux/theme-toggle` keeps the choice in `localStorage`, sets `.dark` on `<html>`, and its `themeScript()` runs before the first paint so the page does not flash:

```tsx
import type { ReactNode } from "react";
import { ThemeToggle, themeScript } from "@/components/ui/some-uiux/theme-toggle";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
      </head>
      <body>
        <header className="flex justify-end p-3">
          <ThemeToggle />
        </header>
        {children}
      </body>
    </html>
  );
}
```

## Recolour a region with one variable

Set `--su-accent` (and its foreground) on any element; everything inside follows. Nothing changes until you set it.

```tsx
import { Button } from "@/components/ui/some-uiux/button";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Switch } from "@/components/ui/some-uiux/switch";

export function BrandedPanel() {
  return (
    <section className="grid gap-3 [--su-accent:oklch(0.54_0.23_292)] [--su-accent-foreground:oklch(0.985_0_0)] dark:[--su-accent:oklch(0.72_0.17_292)]">
      <Button>Deploy</Button>
      <Progress label="Build" value={64} />
      <Switch defaultChecked label="Notify me" />
    </section>
  );
}
```

For the whole app, put it in CSS: `:root { --su-accent: …; --su-accent-foreground: …; } .dark { --su-accent: …; }`.

## Status tones

Status components take `tone`: `neutral`, `accent`, `success`, `warning`, `danger` (Badge, Tag, Alert and Progress also `info`). Each tone is tuned for light and dark. Use the prop, not colour classes.

## Presets

`@some-uiux/theme-customizer` ships 22 presets (neutral, blue-minimal, violet-bloom, amber-minimal, ocean-breeze, sage-garden, cocoa, moss-grove, graphite, solar-dusk, quantum-rose, neo-brutalism, cosmic-night, vintage-paper, tangerine, frosted-glass, soft-clay, swiss-grid, bauhaus-primary, art-deco-gold, terminal-green, risograph-ink) and pure helpers:

```tsx
"use client";
import { useState } from "react";
import { ThemeCustomizer, ThemeScope, THEME_PRESETS, findPreset, themeCss, DEFAULT_THEME_SETTINGS, type ThemeSettings } from "@/components/ui/some-uiux/theme-customizer/theme-customizer";
import { Button } from "@/components/ui/some-uiux/button";

export function ThemePlayground() {
  const [settings, setSettings] = useState<ThemeSettings>({ ...DEFAULT_THEME_SETTINGS, preset: "ocean-breeze" });
  const css = themeCss(findPreset(THEME_PRESETS, settings.preset), settings);
  return (
    <div className="grid gap-4 md:grid-cols-[320px_1fr]">
      <ThemeCustomizer value={settings} onValueChange={setSettings} />
      <ThemeScope settings={settings} className="rounded-xl border p-6">
        <Button>Preview button</Button>
        <pre className="mt-4 max-h-48 overflow-auto text-xs">{css}</pre>
      </ThemeScope>
    </div>
  );
}
```

- `ThemeScope` themes one subtree (a preview, an embedded widget) without touching `<html>`.
- `themeCss(preset, settings)` returns the `:root` / `.dark` block to paste into `globals.css`; that is the way to ship a preset.
- `applyTheme(document.documentElement, preset, settings)` applies one at runtime.

## Agent and chart colours

- Agents take colours from `AGENT_PALETTE` in `lib/some-uiux/status.ts`, in order, the same in every view. Pin one with `actor.color` (a hex: text on it picks its ink from it).
- Data series use `--chart-1` … `--chart-5`. Set them on `:root` or on a container to restyle every chart inside.

## Variants and overrides

- Core parts export their look as `cva` maps (`buttonVariants`, `progressVariants`, `alertVariants`, `statusDotVariants`, `switchVariants`, `checkboxVariants`, `segmentedThumbVariants`). The files are yours: add a variant there.
- `className` always wins: `cn` is `clsx` + `tailwind-merge`, so `className="rounded-full bg-emerald-600"` replaces the component's own `rounded-*` and `bg-*`.

## Pitfalls

- Keep text pairs at WCAG AA (4.5:1). When you change `--primary`, `--muted-foreground` or `--su-accent`, check the foreground on top of it in both modes.
- Do not hard-code hex colours in components; use tokens so dark mode and presets keep working.
- `ThemeScope` uses CSS `zoom` for its font scale; for the real app set the root font size (`themeCss` writes it when `scale` is not 1).
- Fonts: set `--font-sans` / `--font-mono` / `--font-heading` in the theme. The kit never loads fonts itself.
