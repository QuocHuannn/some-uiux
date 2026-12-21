import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "squircle",
  title: "Squircle",
  description:
    "Superellipse corners for any element. Instead of a quarter circle that meets the straight edge abruptly, the corner curve eases in and out, which is why app icons and modern device glass look softer than a plain border-radius. The shape is a clip-path traced from the element's own size and redrawn when it resizes; smoothing runs from an ordinary rounded corner to a full squircle, and an optional hairline follows the same curve.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "App, workspace and integration tiles that should read as icons",
    "Avatars, thumbnails and media cards with a softer silhouette",
    "Matching a product's icon shape across the web UI",
  ],
  examples: [{ title: "Squircle", controls: ["Smoothing", "0 0.6 1", "Radius", "16 28 44"], registry: ["squircle"] }],
  registry: ["squircle"],
  props: [
    {
      rows: [
        { name: "as", type: "ElementType", default: '"div"', description: "The element to render: a figure, an li, an img wrapper." },
        { name: "radius", type: "number", default: "24", description: "Corner size in px. It is capped at half the shorter side, so a small box becomes a pill rather than a broken shape." },
        { name: "smoothing", type: "number", default: "0.6", description: "0 traces a circular corner, identical to border-radius. Higher values fill out the corner (closer to a square at 1) while the curve still leaves the straight edge without a visible kink. Values outside 0–1 are clamped." },
        { name: "border", type: "boolean", default: "false", description: "Draws a 1px hairline in the border token along the curve. A CSS border would be clipped away at the corners." },
        { name: "className / style / …", type: "HTMLAttributes", description: "Passed to the element. A style borderRadius is overridden only until the first measure." },
        { name: "squirclePath(width, height, radius?, smoothing?)", type: "string", description: "The same path as a string, for an SVG path, a mask or a server-rendered clip." },
      ],
    },
  ],
  handles: [
    "The path is measured from the element's layout size (offsetWidth / borderBoxSize), so an ancestor scale transform or CSS zoom does not skew it.",
    "A ResizeObserver redraws the path straight onto the element's style; a resize never re-renders the children.",
    "Corner sampling grows with the radius (12 to 48 points per corner), so a large corner stays smooth instead of faceted.",
    "Before hydration and before the first measure, a plain border-radius of the same size stands in, so nothing flashes square.",
    "The hairline is an SVG stroke on the same path, drawn twice as wide so the clip leaves exactly 1px.",
  ],
  states: [
    { state: "First paint", moves: "border-radius stand-in, swapped for the traced corner before paint", timing: "0ms" },
    { state: "Resize", moves: "The clip follows the new size", timing: "per resize, no transition" },
    { state: "New radius or smoothing", moves: "Redrawn at once", timing: "0ms" },
    { state: "Reduced motion", moves: "Nothing moves; the shape is static", timing: "—" },
  ],
  worksWith: [
    { slug: "avatar", title: "Avatar", note: "Wrap the image for a squircle avatar." },
    { slug: "integrations-directory", title: "Integrations Directory", note: "Icon-like tiles for each integration." },
  ],
  notes: [
    {
      title: "Clip-path caveats",
      paragraphs: [
        "A clip-path cuts everything outside the shape: box-shadow, outline and a focus ring included. Put the squircle inside a button or link and give the outer element the focus ring, as the example does, and use filter: drop-shadow on a wrapper for a shadow.",
        "Inset shadows and backgrounds are inside the shape and stay visible.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: ["Squircle is purely visual: it adds no role, no name and no tab stop. The hairline SVG is aria-hidden."],
    },
  ],
  whenToUse: ["Icon-like tiles and pictures where the corner shape is part of the brand or should match platform icons."],
  whenNotToUse: [
    "Elements that need an outer shadow or an outline on themselves: those are clipped.",
    "Text containers and form fields: a plain radius is cheaper and reads the same at small sizes.",
  ],
};

export default meta;
