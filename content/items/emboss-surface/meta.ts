import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "emboss-surface",
  title: "Emboss Surface",
  description:
    "A material surface with its content pressed into it or raised out of it. Four recipes: emboss lifts the content, deboss sinks it, plaster sinks it into a chalky surface with a soft sheen, and metal stamps it with a crisp machined edge. Every highlight and shadow is mixed from the surface colour, so a theme token keeps the relief on theme in light and dark; the light can turn towards a mouse pointer.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "A member card, ticket or certificate that should feel like a printed object",
    "A seal, crest or wordmark on a hero or an empty state",
    "One tactile panel in an otherwise flat page, such as a reward or a badge",
  ],
  examples: [{ title: "Emboss Surface", controls: ["Material", "Emboss Deboss Plaster Metal", "Depth", "1 2 4", "Light", "Fixed Pointer"], registry: ["emboss-surface"] }],
  registry: ["emboss-surface"],
  props: [
    {
      rows: [
        { name: "variant", type: '"emboss" | "deboss" | "plaster" | "metal"', default: '"emboss"', description: "The relief recipe. Plaster and deboss sink the content and put the box shadow inside; emboss and metal raise it." },
        { name: "color", type: "string", default: '"var(--card)"', description: "Surface colour, any CSS colour. Pass a theme token or a color-mix of tokens: the light and dark edges are mixed from it, so they follow the theme." },
        { name: "depth", type: "number", default: "2", description: "Relief depth in px, held between 0.5 and 8." },
        { name: "lightAngle", type: "number", default: "135", description: "Where the light comes from, in degrees: 0 is the right, 90 the top, 135 the top left." },
        { name: "softness", type: "number", default: "0.5", description: "0 gives a hard edge, 1 a diffuse one. Plaster is always softer and metal always crisper than the other two." },
        { name: "interactive", type: "boolean", default: "false", description: "The light turns towards the mouse pointer while it is over the surface and returns when it leaves. Ignored for touch, on devices without hover and under reduced motion." },
        { name: "as", type: "ElementType", default: '"div"', description: "The element to render: a section, an article, a figure." },
        { name: "className / style / …", type: "HTMLAttributes", description: "Passed to the element. A style boxShadow or textShadow replaces the relief." },
      ],
    },
  ],
  handles: [
    "Highlights and shadows are color-mix blends of the surface colour with white and black in oklab, so the same props read as relief on a light card, a dark card or a tinted brand surface.",
    "The relief is two box shadows on the surface and two text shadows on its text; SVG icons drawn in currentColor pick up the same text shadow.",
    "Plaster adds an SVG specular-lighting filter with an id from useId, so several plaster surfaces on one page never share a filter.",
    "Pointer light writes two CSS variables on the element per move; React does not re-render while the pointer moves.",
    "The pointer light is checked against (hover: hover) and (pointer: fine) and against reduced motion, and re-checked when either changes.",
  ],
  states: [
    { state: "Rest", moves: "Light from lightAngle", timing: "static" },
    { state: "Pointer over (interactive)", moves: "Shadows fall away from the pointer", timing: "--su-dur-slow ease-in-out" },
    { state: "Pointer leaves", moves: "Back to the resting light", timing: "--su-dur-slow ease-in-out" },
    { state: "Variant or depth change", moves: "Shadows ease to the new recipe", timing: "--su-dur-slow ease-in-out" },
    { state: "Reduced motion", moves: "No pointer light, no easing; the relief stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "squircle", title: "Squircle", note: "Wrap a squircle tile for a pressed app-icon look." },
    { slug: "metallic-button", title: "Metallic Button", note: "A chrome button beside a metal-stamped plate." },
  ],
  notes: [
    {
      title: "Style",
      paragraphs: [
        "This is an expressive, tactile look, not the kit's neutral default. Use one relief surface per view as a focal object; a page full of embossed panels reads as dated skeuomorphism and gets tiring to scan.",
      ],
    },
    {
      title: "Contrast and accessibility",
      paragraphs: [
        "The relief is decoration: the text keeps the foreground colour and its normal contrast against the surface, and the element adds no role or tab stop. Check the contrast of your own surface colour; a mid-grey metal needs foreground text, not muted text.",
        "In forced-colours mode shadows are dropped by the browser and the content shows as plain text on the system background.",
      ],
    },
  ],
  whenToUse: ["A single card, seal or badge that should feel like a physical object: a pass, a certificate, a reward."],
  whenNotToUse: [
    "Dense data UI, tables, forms and long text: text shadows blur small type and the relief adds noise to every row.",
    "Buttons and inputs that need a clear pressed or focused state: use the kit Button and Input, whose states do not fight a relief.",
    "Low-contrast surfaces: a relief on a colour close to its text does not rescue legibility.",
  ],
};

export default meta;
