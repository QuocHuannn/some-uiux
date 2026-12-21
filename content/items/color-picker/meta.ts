import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "color-picker",
  title: "Color Picker",
  description: "Pick a colour on a saturation and brightness area with hue and opacity sliders, HEX, RGB or HSL fields, swatches and the eyedropper.",
  section: "Components",
  category: "Forms",
  usedFor: ["Brand and theme settings", "Label and status colours", "Chart series colours", "Design tool panels"],
  examples: [
    { title: "Color Picker", controls: [], registry: ["color-picker"] },
    { title: "Hue wheel", controls: [], registry: ["color-picker"] }
  ],
  registry: ["color-picker"],
  props: [
    {
      title: "ColorPickerPanel",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string", default: "\"#3b82f6\"", description: "\"#rrggbb\", or \"#rrggbbaa\" below full opacity." },
        { name: "alpha", type: "boolean", default: "false", description: "Shows the opacity slider and field." },
        { name: "swatches", type: "string[]", description: "Colours offered as one-press toggle buttons." },
        { name: "defaultFormat", type: "\"hex\" | \"rgb\" | \"hsl\"", default: "\"hex\"", description: "The field format to start with; the format select switches it." },
        { name: "layout", type: "\"area\" | \"wheel\"", default: "\"area\"", description: "wheel puts the hue on a ring with the saturation and brightness square inside it, and drops the hue slider. The ring is one slider: a press inside the hole belongs to the square." },
        { name: "disabled", type: "boolean", default: "false", description: "Dimmed and not editable." }
      ]
    },
    {
      title: "ColorPicker",
      rows: [
        { name: "...panel props", type: "ColorPickerPanelProps", description: "Passed to the panel in the popover." },
        { name: "aria-label", type: "string", default: "\"Colour\"", description: "Names the button; the value is read after it (\"Brand colour: #6366F1\")." },
        { name: "swatchOnly", type: "boolean", default: "false", description: "A square swatch button without the hex text." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "28 or 32px button." }
      ]
    }
  ],
  handles: [
    "Keeps the colour as hue, saturation, brightness and alpha, so the hue survives dragging through grey and black.",
    "Drags the area and sliders with pointer capture (keeps tracking outside the box), and steps them with arrows (Shift for 10), PageUp, PageDown, Home and End.",
    "Edits HEX, RGB or HSL in fields that commit on Enter or blur, step with ArrowUp and ArrowDown, and fall back when the text does not parse.",
    "Marks the matching swatch with a check in black or white ink, whichever reads on it.",
    "Shows the eyedropper only where the browser has one; Escape in it picks nothing.",
    "Turns the hue ring (layout=\"wheel\") with the arrows and the Page keys, wrapping past 360 back to 0, and takes a press only on the ring itself.",
    "Opens from a swatch button in the kit's Popover, which closes on Escape or an outside press and returns focus."
  ],
  states: [
    { state: "First render", moves: "Nothing. The area, thumbs and fields paint at the value", timing: "none" },
    { state: "Drag / keys", moves: "Thumbs and the preview follow at once", timing: "none, at once" },
    { state: "Swatch press", moves: "The swatch dips to 95% while pressed", timing: "120ms, ease out" },
    { state: "Popover", moves: "The panel fades in and out", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "No press dip, no fade", timing: "none" }
  ],
  worksWith: [
    { slug: "popover", title: "Popover", note: "Used by it: ColorPicker opens the panel in a Popover." },
    { slug: "theme-toggle", title: "Theme toggle", note: "Pairs with it in appearance settings." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The area is one focusable slider with aria-roledescription \"2D slider\": left and right change saturation, up and down brightness, and the value text reads both. Hue and opacity are standard sliders with their value in degrees and percent. Every field and the format select are labelled; swatches are toggle buttons named by their hex value, so the pick never rests on colour alone.",
        "The hue ring is the same slider in a circle: 0 to 360 degrees, named Hue, with its degrees in the value text. It comes before the square in the Tab order, as the slider does in the area layout."
      ]
    }
  ],
  whenToUse: ["Settings where any colour is allowed: brand, labels, chart series."],
  whenNotToUse: ["A handful of fixed choices: use swatches in a [Radio group](/docs/radio-group) or a [Segmented control](/docs/segmented-control)."]
};

export default meta;
