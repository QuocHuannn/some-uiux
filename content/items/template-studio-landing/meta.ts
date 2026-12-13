import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-studio-landing",
  title: "Studio Landing",
  description: "A gallery-white landing page for an image and video generation studio, light or dark. A prompt renders four takes onto a photo of a prism in the studio, white light splits into six sets that rehang the wall, the render queue keeps going, and a credits slider prices the sheet. The closing hangs on the empty studio with the set you picked, giant.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "An AI image and video studio page",
    "A prompt that renders takes in front of the visitor",
    "A gallery hang of generated work",
    "Credit-based pricing on a slider",
    "A brand-swappable template in light and dark"
  ],
  examples: [
    {
      title: "Studio Landing",
      controls: [],
      registry: [
        "template-studio-landing"
      ],
    }
  ],
  registry: [
    "template-studio-landing"
  ],
  props: [
    {
      rows: [
        {
          name: "theme",
          type: "\"auto\" | \"light\" | \"dark\"",
          default: "\"auto\"",
          description: "auto follows the host page. Dark turns the bare wall black and keeps the photo stages light."
        },
        {
          name: "brand",
          type: "string",
          default: "\"Prism Room\"",
          description: "Name in the header, the footer and the copy."
        },
        {
          name: "images",
          type: "Partial<Record<ImageId, string>>",
          default: "DEMO_IMAGES",
          description: "Pictures by id (prism, room, closing and their 800px prismSmall, roomSmall, closingSmall; globe, desert, ridges, greenhouse, boat, fox, marble). The defaults are demo files of this site, not part of the block: pass your own."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the page root."
        },
        {
          name: "CONFIG",
          type: "studio-landing.tsx",
          description: "Every word, the sets and their prints, the wall, the queue and the spectrum, at the top of the file."
        },
        {
          name: "planFor, creditSplit, takesAt",
          type: "studio-landing-utils.ts",
          description: "The plan a month of credits fits, how those credits might split, and the takes a render shows at a moment."
        }
      ]
    }
  ],
  handles: [
    "Lays out a whole page in one component: header, a prompt that renders four takes on a prism photo, the six sets, a salon hang, the render queue, the price sheet, questions and a closing on the empty studio.",
    "Keeps one shared state: Generate renders the takes in the hero and the same job finishes in the queue; the set picked on the prism rehangs the wall, moves the stamp and names the giant closing line.",
    "Prices the sheet from a credits slider and shows how a month of credits might split.",
    "Hangs every picture as a print in a white mat with a wall label, cropped so it never shows past the picture's edge.",
    "Takes your own pictures through images (the defaults are demo files of this site), and keeps every word, the sets, the wall, the queue and the spectrum in CONFIG."
  ],
  states: [
    {
      "state": "First render",
      "moves": "The takes are hung and nothing plays",
      "timing": "none"
    },
    {
      "state": "Generate",
      "moves": "The render line runs down each take while the queue job counts down",
      "timing": "follows the render"
    },
    {
      "state": "Pick a set",
      "moves": "The wall rehangs and the stamp moves",
      "timing": "short, ease-out"
    },
    {
      "state": "Reduced motion or ?still=1",
      "moves": "Renders finish at once and the wall rehangs without motion",
      "timing": "0ms"
    }
  ],
  worksWith: [
    {
      "slug": "progress",
      "title": "Progress",
      "note": "Installed with it. The render queue."
    },
    {
      "slug": "slider",
      "title": "Slider",
      "note": "Installed with it. The credits on the price sheet."
    },
    {
      "slug": "accordion",
      "title": "Accordion",
      "note": "Installed with it. The questions before you start."
    },
    {
      "slug": "device-frame",
      "title": "Device Frame",
      "note": "Installed with it. Reads ?still=1 and reduced motion the same way."
    }
  ],
  notes: [],
  whenToUse: [
    "A launch page for a generative image or video product that shows the render happening, take by take, not a still.",
    "A gallery-style page where generated pictures hang in white mats with wall labels, and a prism of six sets is the one accent."
  ],
  whenNotToUse: [
    "A page for a native desktop developer tool: use [Desktop App Landing](/docs/template-desktop-app-landing).",
    "A Mac menu-bar or notch utility: use [Notch App Landing](/docs/template-notch-app-landing)."
  ]
};

export default meta;
