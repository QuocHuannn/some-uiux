import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "theming",
  title: "Theming",
  description: "some-uiux reads the shadcn/ui theme tokens, so your colours and dark mode carry over. A small palette covers agent colours.",
  section: "Docs",
  category: "",
  usedFor: ["Dark mode", "Light and dark themes", "Brand colours from your shadcn/ui theme", "Agent colour palette"],
  examples: [],
  registry: [],
  props: [],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Theme tokens",
      paragraphs: [
        "Every token with its Tailwind class and its light and dark value is on [Color](/docs/color). The type scale is on [Typography](/docs/typography)."
      ]
    },
    {
      title: "Dark mode",
      paragraphs: [
        "Components use Tailwind’s `dark:` variant on a `.dark` class, as shadcn projects do. This site keeps the choice in a cookie, `su-theme` (`light` or `dark`; no cookie means follow the system), and sets the class from a small inline script before the first paint, so pages stay static and never flash. The [Theme Toggle](/docs/theme-toggle) follows the same contract.",
        "CSS Copy",
        "@custom-variant dark (&:is(.dark *));"
      ]
    },
    {
      title: "Accent and agent colours",
      paragraphs: [
        "Agents and data series take their colours from one palette in `lib/some-uiux/status.ts`, the same in every view. The first colour doubles as the quiet accent some blocks use for a single highlight. Change the palette to restyle all of them.",
        "#6366f1#0ea5e9#8b5cf6#14b8a6#ec4899#06b6d4#3b82f6"
      ]
    },
    {
      title: "Radius and fonts",
      paragraphs: [
        "some-uiux uses one fixed radius family (8, 12 and 16 px) so its pieces look the same side by side; your `--radius` still applies to your own shadcn components. Text uses your page font, and code and numbers use Tailwind’s `font-mono`, so setting `--font-sans` and `--font-mono` in your theme is enough."
      ]
    },
    {
      title: "Logos",
      paragraphs: [
        "Agents show their provider’s logo, picked from `model` (“Opus 5.5” is Claude, “GPT-5” is OpenAI). Tools show a brand logo picked from their label, or a generic glyph. Pass `icon` to override either. See `lib/some-uiux/icons/LICENSES.md` for the logos’ sources and terms."
      ]
    },
    {
      title: "Reduced motion",
      paragraphs: [
        "Every animation respects `prefers-reduced-motion`: loops stop on a still frame and transitions become instant. Animations that run every frame use transforms only, and live views pause when they scroll out of sight."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
