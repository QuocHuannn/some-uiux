import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hero-atmospheric",
  title: "Hero Atmospheric",
  description: "A full-bleed editorial hero that holds a quiet floating nav, a display headline and pill actions in the pale upper sky, melting into painterly landscape artwork below.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Editorial landing page hero", "Hospitality or studio showcase", "Calm product launch header", "Day-and-night themed hero"],
  examples: [
    { title: "Hero Atmospheric", controls: ["Scene", "Frame", "Typography", "Sky veil"], registry: ["hero-atmospheric"] },
    { title: "Auto Light and Dark pair", controls: [], registry: ["hero-atmospheric"] },
  ],
  registry: ["hero-atmospheric"],
  props: [
    {
      rows: [
        { name: "image", type: "string | { light: string; dark: string }", default: "required", description: "Full-bleed landscape artwork. One URL, or a light and dark pair that swaps with the page theme when tone is auto." },
        { name: "title", type: "ReactNode", default: "required", description: "The centred display headline." },
        { name: "subtitle", type: "ReactNode", description: "One or two lines of muted lead copy, kept to a 46ch measure." },
        { name: "actions", type: "ReactNode", description: "Centred actions under the subtitle, usually a solid pill and a quiet link (HeroAtmosphericAction)." },
        { name: "brand", type: "ReactNode", description: "A quiet wordmark on the left of the floating top bar." },
        { name: "nav", type: "{ label: string; href: string }[]", description: "Top-bar links, centred from medium screens up." },
        { name: "navAction", type: "ReactNode", description: "A pill button on the right of the top bar." },
        { name: "eyebrow", type: "ReactNode", description: "A quiet uppercase line above the headline." },
        { name: "tone", type: '"auto" | "light" | "dark"', default: '"auto"', description: "Ink, frame hairline and sky veil. light is dark ink on a pale sky, dark is ivory ink on an obsidian sky, auto follows the page theme." },
        { name: "font", type: '"editorial" | "sans"', default: '"editorial"', description: "A high-contrast serif stack (set --su-font-editorial to change it) or a tight display sans." },
        { name: "skyVeil", type: "boolean", default: "true", description: "A soft top-to-middle veil that keeps the text at AA contrast over any artwork." },
        { name: "grain", type: "boolean", default: "true", description: "A faint inline SVG film grain at about 5% opacity." },
        { name: "parallax", type: "boolean", default: "false", description: "Gentle scroll and pointer drift of the artwork. Still on first render and off under reduced motion." },
        { name: "frame", type: '"card" | "bleed"', default: '"card"', description: "A rounded 28px poster card with a hairline ring, or an edge-to-edge section." },
        { name: "minHeight", type: "string", default: '"min-h-[580px] sm:min-h-[660px]"', description: "Tailwind minimum height classes of the stage." },
        { name: "as", type: '"h1" | "h2" | "h3"', default: '"h1"', description: "The heading element of the title. Use h2 inside a page that already has an h1." },
        { name: "imageAlt", type: "string", default: '""', description: "Describes the artwork. Empty keeps the landscape hidden from assistive tech as decoration." },
        { name: "footer", type: "ReactNode", description: "A caption at the lower edge over a soft scrim." },
        { name: "className", type: "string", description: "Classes on the root section." },
      ],
    },
  ],
  handles: [
    "Holds the top bar, headline, lead and actions in the airy upper sky while the artwork anchors the horizon.",
    "Layers a multi-stop sky veil so the type stays legible over any artwork without a hard box edge.",
    "Swaps a light and dark artwork pair, ink and veil through CSS with the page theme, with no hydration flash.",
    "Switches between an editorial serif and a display sans, and between a poster card and a full-bleed section.",
    "Adds a faint inline film grain with no network request, and a bottom caption over a soft scrim.",
    "Drifts the artwork with scroll and pointer when parallax is on, transform only, never on mount.",
  ],
  states: [
    { state: "Initial render", moves: "Artwork, veil, grain, top bar and type paint at rest", timing: "none" },
    { state: "Nav link hover or focus", moves: "The link ink brightens to full contrast", timing: "120ms, ease out" },
    { state: "Theme toggle in auto", moves: "The artwork pair, ink and veil swap through CSS", timing: "0ms" },
    { state: "Parallax scroll or pointer", moves: "The artwork drifts inside a 1.06x overscan", timing: "0ms, follows the input" },
    { state: "Reduced motion", moves: "Parallax stays at zero offset", timing: "0ms" },
  ],
  worksWith: [
    { slug: "hero", title: "Hero", note: "A plain background with facts or an install chip instead of artwork." },
    { slug: "scroll-over-hero", title: "Scroll-over hero", note: "A pinned title with a product window rising under it." },
  ],
  notes: [],
  whenToUse: ["A calm, editorial landing hero over illustrated or photographic landscape artwork.", "A day and night hero that follows the site theme with an artwork pair."],
  whenNotToUse: ["A product screenshot is the point: use [Scroll-over Hero](/docs/scroll-over-hero).", "A plain hero with facts and an install command: use [Hero](/docs/hero)."],
};

export default meta;
