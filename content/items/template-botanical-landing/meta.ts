import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-botanical-landing",
  title: "Botanical Studio Landing",
  description: "A landing page for a tactile note and design studio under leaf shadow, light or dark. The hero is a sunlit lawn edge to edge; on the studio board you switch the surface between lawn, chalk pastel and cotton paper, bleed or torn edge, while the pinned brief, swatches and proof checklist stay where they are. A three-step workflow, two studio quotes, a membership call and a bento footer follow.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A moodboard, whiteboard or design notes app", "A creative studio product page", "A surface switcher shown on the real product", "A calm, tactile brand in light and dark", "A brand-swappable template"],
  examples: [{ title: "Botanical Studio Landing", controls: [], registry: ["template-botanical-landing"] }],
  registry: ["template-botanical-landing"],
  props: [
    {
      rows: [
        { name: "brand", type: "string", default: "\"Dapple\"", description: "Name in the header and the footer." },
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page; light or dark keeps one. The leaf shadow palettes follow the theme." },
        { name: "avatarBase", type: "string", default: "\"/demo/avatars\"", description: "Folder of the two quote portraits (maya-okafor.svg, lena-fischer.svg). The defaults are demo files of this site." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "botanical-landing.tsx", description: "Every word, the surfaces and their notes, the brief, swatches, checklist, workflow, quotes and footer, at the top of the file." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: a Leaf Shadow hero, the studio board, the workflow and quotes, a membership call and Footer Bento.",
    "Switches the board's Leaf Shadow surface and its edge from pressed buttons, and names the surface in a polite live line.",
    "Copies a swatch's hex on click and shows Copied in its place for a moment.",
    "Ticks proof items as real checkboxes and counts how many are ready.",
  ],
  states: [
    { state: "First render", moves: "The canopy draws a composed frame, then sways", timing: "none" },
    { state: "Switch surface or edge", moves: "The board's surface changes under the same notes", timing: "instant" },
    { state: "Copy a swatch", moves: "The hex reads Copied", timing: "1.4s" },
    { state: "Reduced motion or ?still=1", moves: "The canopy holds still and ignores the pointer", timing: "0ms" },
  ],
  worksWith: [
    { slug: "leaf-shadow", title: "Leaf Shadow", note: "Installed with it. The hero and the studio board." },
    { slug: "footer-bento", title: "Footer Bento", note: "Installed with it. The footer." },
  ],
  notes: [],
  whenToUse: [
    "A tactile board, moodboard or notes product for visual people, shown as a sunlit table.",
    "A page where the product's signature setting (here the surface) is something the visitor can switch.",
  ],
  whenNotToUse: [
    "A private writing app with a landscape hero: use [Meadow Journal Landing](/docs/template-meadow-landing).",
    "A developer inference cloud: use [Aurora Inference Landing](/docs/template-aurora-landing).",
  ],
};

export default meta;
