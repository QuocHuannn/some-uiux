import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-meadow-landing",
  title: "Meadow Journal Landing",
  description: "A calm landing page for an AI journal, light or dark. A full-bleed painted meadow turns into a dusk lake with the theme, the writing desk files the line you type into the margin as you type it, a band of sunlit paper sways under leaf shadow, and membership switches between yearly and monthly. A bento footer closes it.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["An AI journal or private writing app", "A slow, editorial product page", "A hero that changes landscape with the theme", "Two-plan membership pricing", "A brand-swappable template in light and dark"],
  examples: [{ title: "Meadow Journal Landing", controls: [], registry: ["template-meadow-landing"] }],
  registry: ["template-meadow-landing"],
  props: [
    {
      rows: [
        { name: "brand", type: "string", default: "\"Fernleaf\"", description: "Name in the hero bar, the copy and the footer." },
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page and swaps the meadow for the dusk lake through CSS, with no flash; light or dark keeps one." },
        { name: "avatarBase", type: "string", default: "\"/demo/avatars\"", description: "Folder of the two reader portraits (aiko-tanaka.svg, jonas-berg.svg). The defaults are demo files of this site." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "meadow-landing.tsx", description: "Every word, the nav, the two artworks, the features, rhythms, quotes, plans and footer, at the top of the file. The three desk entries are ENTRIES just below it." },
        { name: "fileLine, wordCount", type: "meadow-landing-utils.ts", description: "Where the margin files a typed line (open question, sensory detail, people, work thread or daily note) and how it counts words." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: Hero Atmospheric edge to edge, the writing desk, a Leaf Shadow paper band, three rhythms with two reader quotes, membership and Footer Bento.",
    "Swaps the meadow artwork for the dusk lake with the page theme in CSS, so the first paint is already right.",
    "Switches the desk between three entries as tabs; the margin note, its tags and the word count follow the entry.",
    "Files the line you type in the margin preview as you type, with its word count, announced politely to screen readers.",
    "Prices the Circle plan yearly or monthly from a two-way switch.",
  ],
  states: [
    { state: "First render", moves: "The page is drawn; the leaf shadow holds a composed frame until it starts swaying", timing: "none" },
    { state: "Pick an entry", moves: "The entry, the margin note and its tags swap", timing: "instant" },
    { state: "Type in the margin", moves: "The filing and word count update as you type", timing: "instant" },
    { state: "Yearly or Monthly", moves: "The Circle price and its billing line change", timing: "instant" },
    { state: "Reduced motion or ?still=1", moves: "The leaf shadow and hero parallax hold still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "hero-atmospheric", title: "Hero Atmospheric", note: "Installed with it. The meadow and dusk hero." },
    { slug: "leaf-shadow", title: "Leaf Shadow", note: "Installed with it. The paper band." },
    { slug: "footer-bento", title: "Footer Bento", note: "Installed with it. The footer." },
  ],
  notes: [],
  whenToUse: [
    "Launching a calm AI journal, private writing studio or slow editorial product around a full-bleed landscape that changes with the theme.",
    "A page that should feel like paper and daylight, with the product shown as a real desk you can click through and type into.",
  ],
  whenNotToUse: [
    "A tactile studio of pinned boards and samples: use [Botanical Studio Landing](/docs/template-botanical-landing).",
    "A developer inference cloud with live latency numbers: use [Aurora Inference Landing](/docs/template-aurora-landing).",
  ],
};

export default meta;
