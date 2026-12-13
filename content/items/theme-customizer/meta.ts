import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "theme-customizer",
  title: "Theme Customizer",
  description:
    "Pick a theme preset, light or dark, a corner radius and a font scale, and see it live in a scoped preview without recolouring the rest of the page. Copy the result as shadcn CSS variables for globals.css. 22 presets: the kit's Neutral, 14 adapted from open-source themes, and 7 style presets (Frosted Glass, Soft Clay, Swiss Grid, Bauhaus, Art Deco, Terminal, Risograph).",
  section: "Blocks",
  category: "Layout",
  usedFor: ["Theme settings in an app", "A theme playground on a docs site", "Let customers brand their workspace", "Generate globals.css variables"],
  examples: [{ title: "Theme customizer", controls: [], registry: ["theme-customizer"] }],
  registry: ["theme-customizer"],
  props: [
    {
      title: "ThemeCustomizer",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "ThemeSettings { preset, mode, radius, scale }", default: "DEFAULT_THEME_SETTINGS", description: "The settings, controlled or not. radius is in rem; scale is the root font size as a factor of 16px." },
        { name: "presets", type: "ThemePreset[]", default: "THEME_PRESETS", description: "{ id, name, radius, light, dark } with tokens named without \"--\". Picking a preset snaps the radius to its own." },
        { name: "defaults", type: "ThemeSettings", default: "DEFAULT_THEME_SETTINGS", description: "What Reset goes back to." },
        { name: "css / onCopy", type: "boolean / (css) => void", default: "true", description: "Copy CSS and the Show CSS viewer, and a callback after copying." },
        { name: "title / className", type: "ReactNode / string", default: "\"Theme\"", description: "The panel heading and classes on the panel." },
      ],
    },
    {
      title: "ThemeScope and helpers",
      rows: [
        { name: "ThemeScope", type: "{ settings, presets?, ...div props }", description: "A div that wears the theme: the preset's variables for the mode, --radius, the .dark class and color-scheme. The font scale is previewed with CSS zoom." },
        { name: "applyTheme(el, preset, settings)", type: "function", description: "The same on any element, e.g. document.documentElement for the whole app; sets the root font size for the scale." },
        { name: "themeCss(preset, { radius, scale })", type: "function", description: "The CSS to paste: :root for light, .dark for dark, and html { font-size } when the scale is not 16px." },
        { name: "themeVars / findPreset / nearestRadius", type: "functions", description: "The variables for one mode as a style object, a preset by id, and a radius snapped to THEME_RADII (None, S 0.375, M 0.625, L 0.875, XL 1.25rem; M is the kit default)." },
      ],
    },
  ],
  handles: [
    "Shows each preset as a thumbnail drawn in its own colours for the current mode: page, card, text and primary.",
    "Moves through presets with the arrow keys, Home and End (a radio group with one tab stop).",
    "Scopes the theme to one element, so a preview can be dark on a light page and the page itself is untouched.",
    "Builds the CSS from the same data as the preview, so what you copy is what you saw.",
  ],
  states: [
    { state: "Preset change", moves: "The scope's colours and radius change at once; the radius control jumps to the preset's own", timing: "none" },
    { state: "Copy CSS", moves: "The button reads Copied with a check, and it is announced", timing: "1.6s" },
    { state: "Show CSS", moves: "The CSS folds open under the buttons in a scrollable code block", timing: "180ms, ease out" },
  ],
  worksWith: [
    { slug: "theme-toggle", title: "Theme Toggle", note: "The quick light and dark switch; the customizer is the full settings panel." },
    { slug: "settings-layout", title: "Settings", note: "Put the panel on an Appearance page." },
    { slug: "code-block", title: "Code Block", note: "Shows the generated CSS with a copy button." },
  ],
  notes: [
    {
      title: "Presets and licence",
      paragraphs: [
        "14 presets are adapted from open-source themes (Apache-2.0; see THIRD_PARTY_NOTICES.md): brand-named presets are left out, three are renamed (Blue Minimal, Cocoa, Moss Grove), only the colour tokens are kept, and foreground and destructive colours were nudged where a pair fell under WCAG AA 4.5:1. Neutral is the kit's own theme.",
        "The 7 style presets (Frosted Glass, Soft Clay, Swiss Grid, Bauhaus, Art Deco, Terminal, Risograph) are built from open-source style specimens (MIT; see THIRD_PARTY_NOTICES.md): each style's palette and corner radius as shadcn tokens, light and dark. Every text pair (foreground, muted, primary, secondary, accent, sidebar, destructive as text) is at 4.5:1 or more, and the focus ring and chart colours at 3:1 or more against the page and card. Effects such as blur, paper grain or soft clay shadows are not colour tokens, so the presets carry only the palette and radius of each style: for the frosted look itself, put [Glass Surface](/docs/glass-surface) panels on a Frosted Glass page, and add [Grain Texture](/docs/grain-texture) under Risograph.",
      ],
    },
    {
      title: "Scopes and dark utilities",
      paragraphs: [
        "A dark scope inside a light page works fully: it carries the .dark class. A light scope inside a dark page gets light tokens, but `dark:` utilities of its children still match the page's .dark, so keep scoped previews to token classes, and use applyTheme() on <html> to theme the real app.",
        "Radius reaches the parts that use the radius scale (rounded-md, rounded-xl…). Kit items with fixed pixel corners keep them.",
      ],
    },
  ],
  whenToUse: ["Letting users or customers pick a look for their workspace.", "Trying presets on a real screen before you commit them to globals.css."],
  whenNotToUse: ["Only light and dark: use [Theme Toggle](/docs/theme-toggle).", "Per-component colour pickers: use [Color Picker](/docs/color-picker)."],
};

export default meta;
