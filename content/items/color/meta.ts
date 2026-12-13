import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "color",
  title: "Color",
  description: "Every colour token by role, with its CSS variable, Tailwind class and light and dark value, and how to set an accent.",
  section: "Docs",
  category: "",
  usedFor: ["Colour tokens", "Set an accent colour", "Dark mode values"],
  examples: [],
  registry: [],
  props: [],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "How the tokens are layered",
      paragraphs: [
        "some-uiux adds no colour system of its own on top of your theme. Components read the shadcn-style tokens you already have, and only reach past them for status colours and chart series. Four layers, from the ones you own to the ones we default."
      ]
    },
    {
      title: "Try an accent",
      paragraphs: [
        "An accent re-points only `--primary`, `--primary-foreground` and `--ring`, so every block on this site recolours at once, light and dark. The choice is the same control as the one at the bottom of the page. Copy the CSS for the scope you want and paste it after your `some-uiux.css` import.",
        "Accent",
        "Copy for",
        "some-uiux components Whole theme",
        "Neutral Copy theme CSS",
        "Deploy Cancel AccentSolid",
        "Build",
        "64%",
        "Notify me",
        "*theme.cssCSS",
        "WrapCopy*",
        "/* Neutral is the default: there is nothing to override. */"
      ]
    },
    {
      title: "Text and foreground",
      paragraphs: [
        "Colour of text and icons. Quiet fills and hairlines in the blocks are mixed from --foreground, so they follow it.",
        "4 rows4 rows",
        "Compact Default Roomy",
        "Columns"
      ]
    },
    {
      title: "Background and surface",
      paragraphs: [
        "The page and the layers on it: cards, popovers and quiet fills.",
        "4 rows4 rows",
        "Compact Default Roomy",
        "Columns"
      ]
    },
    {
      title: "Border and focus",
      paragraphs: [
        "Hairlines, field outlines and the focus ring.",
        "3 rows3 rows",
        "Compact Default Roomy",
        "Columns"
      ]
    },
    {
      title: "Accent",
      paragraphs: [
        "The one highlight colour. Components read --su-accent and fall back to --primary.",
        "4 rows4 rows",
        "Compact Default Roomy",
        "Columns"
      ]
    },
    {
      title: "Status",
      paragraphs: [
        "Meaning colours for info, success, warning and danger. They come from the Tailwind palette, not from theme variables.",
        "8 rows8 rows",
        "Compact Default Roomy",
        "Columns"
      ]
    },
    {
      title: "Chart",
      paragraphs: [
        "Series colours in order. Unset, the chart uses the defaults shown; set --chart-1 to --chart-5 to restyle every chart.",
        "5 rows5 rows",
        "Compact Default Roomy",
        "Columns"
      ]
    },
    {
      title: "Related",
      paragraphs: [
        "[Theming](/docs/theming) covers dark mode and installing the tokens. [Variants & colours](/docs/variants) shows recolouring a single region. [Typography](/docs/typography) documents the type scale."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
