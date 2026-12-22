import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-notch-app-landing",
  title: "Notch App Landing",
  description: "A landing page for a Mac notch utility for AI agents: a CSS laptop in the hero with a live Notch Island cycling through a run, an approval and a finished task, then one feature per scene, pricing, FAQ and a download call to action.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A Mac notch or menu bar app's launch page", "A landing page with the product running live in the hero", "One feature per scene, each a state of the app"],
  examples: [
    {
      title: "Notch App Landing",
      controls: [],
      registry: [
        "template-notch-app-landing"
      ],
    }
  ],
  registry: [
    "template-notch-app-landing"
  ],
  props: [
    {
      rows: [
        {
          name: "brand",
          type: "string",
          default: "\"Brimly\"",
          description: "Name in the header, the hero copy and the footer."
        },
        {
          name: "accent",
          type: "string",
          default: "\"#7c6cf2\"",
          description: "One accent for eyebrows, checks, ticks and the waveform."
        },
        {
          name: "scrollRoot",
          type: "HTMLElement | null",
          description: "The element that scrolls when the page sits inside a box instead of the window."
        },
        {
          name: "Data",
          type: "constants in the file",
          description: "NAV, the hero scenes, the feature copy, PLANS and FAQ at the top of the file. Demo text for a fictional product."
        },
        {
          name: "Blocks it uses",
          type: "NotchIsland, DeviceFrame, ApprovalPrompt, AgentActivities",
          description: "Installed with it. The scenes are scripted in notch-app-scenes.tsx and only play while on screen."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Launching a Mac menu-bar or notch utility: the product runs live in the hero.",
    "A landing page where each feature is one state of the app, shown big."
  ],
  whenNotToUse: [
    "A full desktop app with windows and a dock icon: use [Desktop App Landing](/docs/template-desktop-app-landing)."
  ]
};

export default meta;
