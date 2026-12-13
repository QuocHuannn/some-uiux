import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-analytics-landing",
  title: "Analytics Landing",
  description: "A landing page for an AI analyst on a company's data warehouse, in light and dark. The hero is the product at work on a photo of a wall of pinned charts: ask a question and get one sentence, a chart and the SQL with the rows behind it. Below, click any number to see its source, switch the rules each teammate's queries carry, get told when a pinned number moves, price seats on a receipt and read the questions teams ask before they connect.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "An AI analyst or ask-your-data product page",
    "A launch page where the answer comes with its proof",
    "Per-seat pricing shown as a receipt",
    "A brand-swappable template in light and dark"
  ],
  examples: [
    {
      title: "Analytics Landing",
      controls: [],
      registry: [
        "template-analytics-landing"
      ],
    }
  ],
  registry: [
    "template-analytics-landing"
  ],
  props: [
    {
      rows: [
        {
          name: "brand",
          type: "string",
          default: "\"Tallow\"",
          description: "Name in the header, the product window and the footer."
        },
        {
          name: "accent",
          type: "string",
          default: "\"#2443c9\"",
          description: "The one accent colour for both themes, any CSS colour. Without it the page uses ink blue, lighter in dark."
        },
        {
          name: "theme",
          type: "\"auto\" | \"light\" | \"dark\"",
          default: "\"auto\"",
          description: "auto follows a .dark ancestor; light or dark pins it."
        },
        {
          name: "scrollRoot",
          type: "HTMLElement | null",
          description: "The element that scrolls, when the page is shown inside a box instead of the window."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the page root."
        },
        {
          name: "PAGE",
          type: "analytics-landing.tsx",
          description: "Every word, question, row, price, face and photo in one object at the top of the file. Demo figures for a made-up company."
        },
        {
          name: "matchQuestion, rowsUnderRules, receiptFor",
          type: "analytics-landing-utils.ts",
          description: "Which canned answer a typed question gets, the rows a teammate's rules leave, and the seat receipt for a team size."
        }
      ]
    }
  ],
  handles: [
    "Lays out a whole page in one component: header, the product window hero, click a number, rules, alerts, the seat receipt, questions and a closing with a footer.",
    "Answers a suggested or typed question again in the hero window, read left to right: what you asked, the answer as a sentence and a chart, then the SQL and the rows behind it.",
    "Shows where a number came from when you click it, and the rows each teammate's rules leave when you flip a switch.",
    "Prices seats on a receipt that updates as you change the team size.",
    "Paints its own palette on its root (paper cards on a pale blue page, warm graphite in dark), so it looks the same in any host and every block inside follows it.",
    "Ends every section on a round \"Out [n]\" stamp, and keeps all copy, data, photos and the brand colour in PAGE at the top of the file.",
  ],
  states: [
    { state: "First render", moves: "The first question is answered and nothing plays", timing: "none" },
    { state: "Ask a question", moves: "A short reading beat, then the answer rises and the bars grow to the new numbers", timing: "a short beat, then ease-out" },
    { state: "Reduced motion or ?still=1", moves: "Every answer shows its end state at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "site-header", title: "Site Header", note: "Installed with it. The header." },
    { slug: "animated-number", title: "Animated Number", note: "Installed with it. The figures that roll to a new answer." },
    { slug: "accordion", title: "Accordion", note: "Installed with it. The questions before you connect." },
    { slug: "switch", title: "Switch", note: "Installed with it. The rules each teammate's queries carry." },
  ],
  notes: [],
  whenToUse: [
    "A launch page for a data or analytics product where the first thing a visitor does is ask a question.",
    "A light, graph-paper page where the chart and the numbers are the hero."
  ],
  whenNotToUse: [
    "A native app that reads agent traces: use [Desktop App Landing](/docs/template-desktop-app-landing).",
    "A Mac utility that lives in the notch: use [Notch App Landing](/docs/template-notch-app-landing)."
  ]
};

export default meta;
