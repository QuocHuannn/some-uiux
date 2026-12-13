import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "glass-surface",
  title: "Glass Surface",
  description: "A frosted, translucent surface for panels, toolbars and popovers that float over a photo, a gradient or scrolling content. Pick a material, add a tint from your theme, and it turns solid when the reader asks for less transparency.",
  section: "Components",
  category: "Effects",
  usedFor: ["Panel over a hero photo", "Sticky header over a feed", "Floating composer or toolbar", "Popover over a canvas or map"],
  examples: [
    {
      title: "Glass Surface",
      controls: ["Material", "Thin Regular Thick", "Tint", "None Primary Chart 2", "Backdrop", "Photo Colour Content", "Translucent"],
      registry: ["glass-surface"],
    },
    {
      title: "Floating bars over a feed",
      controls: [],
      registry: ["glass-surface"],
    },
  ],
  registry: ["glass-surface"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The content. Text stays in the foreground colour; the wash under it keeps body copy readable on busy pictures." },
        { name: "material", type: "\"thin\" | \"regular\" | \"thick\"", default: "\"regular\"", description: "How frosted. thin: 10px blur under a light wash, the most of the backdrop shows. regular: 20px. thick: 32px under a heavy wash, for long text." },
        { name: "tint", type: "string", description: "A colour cast mixed into the wash: a theme token (\"primary\", \"chart-2\"), a CSS variable (\"--brand\") or any CSS colour." },
        { name: "tintStrength", type: "number", default: "0.14", description: "Share of the tint in the wash, 0 to 0.5. Keep it low: the text colour does not change." },
        { name: "saturate", type: "number", default: "1.6", description: "Colour boost of the blurred backdrop, 1 to 2, so colours read through the frost instead of turning grey." },
        { name: "translucent", type: "boolean", default: "true", description: "false gives a solid surface in the same tint. The same solid surface is used with prefers-reduced-transparency and in browsers without backdrop-filter." },
        { name: "edge", type: "boolean", default: "true", description: "A hairline border and a soft light along the top edge, so the surface separates from a backdrop of the same tone." },
        { name: "elevation", type: "\"none\" | \"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "Drop shadow under the surface." },
        { name: "as", type: "\"div\" | \"section\" | \"aside\" | \"header\" | \"footer\" | \"nav\" | \"figure\"", default: "\"div\"", description: "The element to render, so a glass header is a real header landmark." },
        { name: "className / style / …", type: "-", description: "On the root, with any other HTML attribute (aria-*, role, id). Set radius, padding and layout with className; the default radius is rounded-2xl." },
        { name: "GLASS_MATERIALS", type: "Record<material, { blur, wash }>", description: "The blur and wash of each material, for matching other surfaces to it." },
      ],
    },
  ],
  handles: [
    "Blurs and saturates whatever is behind it (a photo, colour, or content scrolling under a sticky bar) under a wash of the page background.",
    "Three materials trade see-through for legibility; thick suits long text, thin a short label over a calm picture.",
    "Mixes an optional theme tint into the wash and keeps the text in the foreground colour, so contrast does not depend on the tint.",
    "Draws a hairline edge with a soft top light, lighter in light mode and dimmer in dark mode.",
    "Turns solid, in the same tint, with prefers-reduced-transparency, without backdrop-filter support, in forced colours (with a system border) or with `translucent={false}`.",
    "Renders as a div, section, aside, header, footer, nav or figure and passes every other attribute through.",
  ],
  states: [
    { state: "Translucent", moves: "Backdrop blurred and saturated under the wash", timing: "none (static)" },
    { state: "Solid", moves: "The wash becomes opaque and the blur is dropped", timing: "200ms background fade" },
    { state: "Reduced transparency", moves: "Solid surface, whatever the props say", timing: "none" },
    { state: "No backdrop-filter", moves: "Solid surface", timing: "none" },
    { state: "Forced colours", moves: "System background with a CanvasText border", timing: "none" },
    { state: "Reduced motion", moves: "Switching to solid happens at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "progressive-blur", title: "Progressive Blur", note: "Progressive Blur fades content out toward an edge; Glass Surface is a whole panel that floats over it." },
    { slug: "aurora", title: "Aurora", note: "Soft colour fields behind a glass panel give the frost something to show." },
    { slug: "switch", title: "Switch", note: "The demo's translucency toggle." },
  ],
  notes: [
    {
      title: "Legibility and accessibility",
      paragraphs: [
        "Glass is decoration on a surface, not a meaning: nothing about the content changes between translucent and solid.",
        "Contrast checkers cannot measure text over a blurred backdrop. The wash keeps the page background under the text at 52% (thin) to 80% (thick); check your own pictures, and use thick or solid behind long paragraphs or small type.",
        "Readers who turn on Reduce transparency get the solid surface automatically.",
      ],
    },
    {
      title: "Things to know",
      paragraphs: [
        "backdrop-filter only sees what is painted behind the element in the same stacking context. Give the backdrop and the glass the same parent, or use position: sticky / fixed over the page.",
        "Like transform, backdrop-filter makes the element the containing block of position: fixed descendants. Render menus and dialogs that must cover the page through a portal.",
        "Blur costs GPU time. A few panels are cheap; dozens of glass cards in a long list are not.",
      ],
    },
  ],
  whenToUse: [
    "A panel, toolbar or sticky header that floats over a photo, a gradient or content scrolling under it.",
    "Keeping a sense of place: the reader still sees the picture or the list behind the controls.",
  ],
  whenNotToUse: [
    "A surface over a plain background: there is nothing to see through, so use a [Card](/docs/card).",
    "Forms, tables and long reading: a solid surface is easier to read.",
  ],
};

export default meta;
