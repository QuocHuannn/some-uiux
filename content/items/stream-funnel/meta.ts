import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stream-funnel",
  title: "Stream Funnel",
  description: "A conversion funnel drawn as one cubic-Bezier stream that tapers stage by stage, with live Venturi particle flow or Bayer 8x8 halftone dithering, stage headers and drop-off pills.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Self-serve signup, trial activation or checkout flows where stage-to-stage drop-off is the story",
    "Analytics hero cards that pair particle motion with crisp tabular stage numbers",
    "Print-style Bayer 8x8 halftone dashboards beside Dither Pie Chart",
  ],
  examples: [
    { title: "Stream Funnel", controls: ["Surface", "Palette", "Flow"], registry: ["stream-funnel"] },
    { title: "Dither halftone conversion funnel", controls: ["Palette"], registry: ["stream-funnel"] },
  ],
  registry: ["stream-funnel"],
  props: [
    {
      rows: [
        { name: "stages", type: "{ key?, label, count, detail? }[]", description: "Ordered stages, entry on the left to conversion on the right. Share of start and drop-off are computed from the counts." },
        { name: "surface", type: '"smooth" | "dither"', default: '"smooth"', description: "smooth draws luminous SVG bands with glowing Canvas 2D particles; dither draws the same envelope as DPR-snapped Bayer 8x8 cells with square pixel sparks and dithered swatches." },
        { name: "palette", type: '"coral" | "cobalt" | "editorial" | "emerald" | "mono"', default: '"coral"', description: "Light and dark presets. editorial and cobalt match Dither Pie Chart." },
        { name: "particles", type: "boolean", default: "true", description: "Particles streaming inside the envelope." },
        { name: "paused", type: "boolean", default: "false", description: "Freeze the flow on a deterministic steady-state constellation across every stage." },
        { name: "particleCount", type: "number", default: "160", description: "Particles in the stream, clamped to 0..360." },
        { name: "showDropOff", type: "boolean", default: "true", description: "Drop-off pills centred under each seam." },
        { name: "label", type: "string", default: '"Conversion stream funnel"', description: "The figure's accessible name and the hidden data table caption." },
        { name: "format", type: "(n) => string", default: "compact", description: "A count as text in the stage headers." },
        { name: "onStageSelect", type: "(stage, index) => void", description: "Called when a stage is clicked or chosen with Enter." },
      ],
    },
  ],
  handles: [
    "Computes share of start, stage-to-stage retention and drop-off from raw counts.",
    "Uses one cubic-Bezier envelope for the SVG bands, the particles and the halftone mask, so no spark escapes the outline.",
    "Speeds particles up through narrow stages (a Venturi flow) and fades the ones that drop off at each seam.",
    "Switches between smooth luminous bands and Bayer 8x8 halftone with dotted seams, registration ticks and swatches.",
    "Pauses the canvas offscreen, in a hidden tab, when paused is set or under reduced motion.",
  ],
  states: [
    { state: "First render", moves: "The funnel and a steady-state stream paint at once", timing: "none" },
    { state: "Stage hover or focus", moves: "Spotlights the stage, dims the rest, highlights its drop-off pill", timing: "120ms, ease out" },
    { state: "Surface or palette switch", moves: "Redraws the bands or the cached Bayer plate at device ratio", timing: "none" },
    { state: "Paused or reduced motion", moves: "Holds a deterministic constellation across every stage", timing: "0ms" },
  ],
  worksWith: [
    { slug: "dither-pie-chart", title: "Dither pie chart", note: "Shares the Bayer 8x8 craft, the editorial and cobalt palettes and the swatches." },
    { slug: "funnel-flow", title: "Funnel flow", note: "Static centred bars with step conversion and a compare period, no particle flow." },
  ],
  notes: [
    {
      title: "Dither surface",
      paragraphs: ['Set surface="dither" to draw the same envelope as ordered Bayer 8x8 halftone cells, with dotted seams, cardinal registration ticks, matching dithered swatches and grid-snapped pixel sparks.'],
    },
  ],
  whenToUse: [
    "Multi-stage conversion flows where a live stream and stage-to-stage drop-off make attrition obvious at a glance.",
    "Analytics hero cards in smooth bands or Bayer 8x8 halftone next to Dither Pie Chart.",
  ],
  whenNotToUse: [
    "Compact static stage bars, or a comparison with an earlier period: use [Funnel Flow](/docs/funnel-flow).",
    "Parts of one total rather than sequential attrition: use [Dither Pie Chart](/docs/dither-pie-chart).",
  ],
};

export default meta;
