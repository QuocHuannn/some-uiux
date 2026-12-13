import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-desktop-app-landing",
  title: "Desktop App Landing",
  description: "A landing page for a native trace client, light or dark. The result window is lifted off the app onto a night desk photo; double-click a status cell and the exact UPDATE shows on a sticky note before Write, a query runs, an agent write waits for approval, and the licence ticket is priced by what you connect.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A native developer tool or desktop client",
    "A launch page where one live window carries the proof",
    "An agent write that waits for approval, shown on the page",
    "A licence priced by what you connect"
  ],
  examples: [
    {
      title: "Desktop App Landing",
      controls: [],
      registry: [
        "template-desktop-app-landing"
      ],
    }
  ],
  registry: [
    "template-desktop-app-landing"
  ],
  props: [
    {
      rows: [
        {
          name: "theme",
          type: "\"auto\" | \"light\" | \"dark\"",
          default: "\"auto\"",
          description: "auto follows the host page. Dark keeps the photo stages and flips the bare sections."
        },
        {
          name: "brand",
          type: "string",
          default: "\"Tracer\"",
          description: "Name in the header, the closing line, the giant wordmark and the footer."
        },
        {
          name: "accent",
          type: "string",
          default: "an amber",
          description: "The one accent: the selection in the headline, the stamps, the edited row."
        },
        {
          name: "platform",
          type: "\"mac\" | \"linux\"",
          default: "\"mac\"",
          description: "Which download the buttons offer."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the page root."
        },
        {
          name: "CONFIG",
          type: "desktop-app-landing.tsx",
          description: "Every word, the photo and the prices, at the top of the file."
        },
        {
          name: "updateStatement, licenceQuote",
          type: "desktop-app-landing-utils.ts",
          description: "The statement a cell edit runs (quotes doubled) and the price for what you connect."
        }
      ]
    }
  ],
  handles: [
    "Lays out a whole page in one component: header, a result window lifted onto a night desk photo, an edit band, a running query, an approval, the file format, the licence ticket and a closing.",
    "Keeps one shared state across the page: pick a row in the hero, double-click its status, and the same edit shows in the band below, the printed file and the closing window.",
    "Shows the exact UPDATE on a sticky note before Write, with quotes doubled, so the visitor reads what will run.",
    "Runs a query in a code block, and holds an agent's write behind an Approval Prompt until someone decides.",
    "Prices the licence ticket from what you connect, and turns the closing status bar into the download bar for the chosen platform.",
    "Places every object on a fixed board from 1280px, in a column from 640px and on a phone drawing below that, and keeps all copy, the brand and the accent in CONFIG."
  ],
  states: [
    {
      "state": "First render",
      "moves": "The hero row is picked and nothing plays",
      "timing": "none"
    },
    {
      "state": "Edit a cell",
      "moves": "The sticky note writes the statement and the edited row flashes",
      "timing": "the kit's flash, ease-out"
    },
    {
      "state": "Reduced motion or ?still=1",
      "moves": "Every change is instant",
      "timing": "0ms"
    }
  ],
  worksWith: [
    {
      "slug": "approval-prompt",
      "title": "Approval Prompt",
      "note": "Installed with it. The agent write that waits."
    },
    {
      "slug": "data-table",
      "title": "Data Table",
      "note": "Installed with it. The result window."
    },
    {
      "slug": "code-block",
      "title": "Code Block",
      "note": "Installed with it. The query and the file format."
    },
    {
      "slug": "device-frame",
      "title": "Device Frame",
      "note": "Installed with it. Reads ?still=1 and reduced motion the same way."
    }
  ],
  notes: [],
  whenToUse: [
    "A page for a native developer tool where the proof is one live window: pick a row, edit a cell, read the statement before it is written.",
    "A poster-scale page with a real photo behind the product, a stamp that recurs, and a licence priced by what you connect."
  ],
  whenNotToUse: [
    "A small menu-bar or notch utility: use [Notch App Landing](/docs/template-notch-app-landing).",
    "A product sold on pictures and video: use [Studio Landing](/docs/template-studio-landing)."
  ]
};

export default meta;
