import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-meeting-notes-landing",
  title: "Meeting Notes Landing",
  description: "A poster-scale landing page for a made-up meeting notes agent, set in one meeting room from morning to midnight, in light and dark: highlight a transcript line on the printed page and it peels off as a task, three lines thread into three tasks, an unanswered question is asked again until someone picks, the day folds into four cards with a follow-up email to approve, the meetings answer a plain question with the line it came from, and pricing is a receipt for the hours you meet.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A meeting notes or follow-up agent",
    "A launch page built around one signature interaction",
    "Pricing shown as a receipt for the hours you meet",
    "A brand-swappable template in light and dark"
  ],
  examples: [
    {
      title: "Meeting Notes Landing",
      controls: [],
      registry: [
        "template-meeting-notes-landing"
      ],
    }
  ],
  registry: [
    "template-meeting-notes-landing"
  ],
  props: [
    {
      rows: [
        {
          name: "brand",
          type: "string",
          default: "\"Quorum\"",
          description: "Name in the header, the receipt and the footer."
        },
        {
          name: "theme",
          type: "\"auto\" | \"light\" | \"dark\"",
          default: "\"auto\"",
          description: "Follows the host page's theme, or keeps one. The two photo stages look the same in both; the bare sections flip."
        },
        {
          name: "accent",
          type: "string",
          default: "\"#ffe14d\"",
          description: "The highlighter, the page's one accent: marked lines, the hero marker, stickers and the price band."
        },
        {
          name: "CONFIG",
          type: "object in the file",
          description: "Brand, highlighter colours, the two photos, nav and every line of copy, at the top of the file. LINES, DAY, ASK and FAQ below it hold the demo meeting, the folded day, the search answers and the helper questions."
        },
        {
          name: "Highlights",
          type: "behaviour",
          description: "Marking a line in the hero makes its task and carries into the threads and the folded day. With reduced motion or ?still=1 every change is instant."
        }
      ]
    }
  ],
  handles: [
    "Lays out a whole page in one component: the printed transcript on a morning room photo, three threads, the open question, the folded day, ask the meetings, the receipt and a night closing.",
    "Turns a highlighted transcript line into a task with an owner and a date, and carries every mark the visitor makes into the threads, the folded day and the closing.",
    "Asks an unanswered question again until someone picks, then folds the day into four cards with a follow-up email to approve.",
    "Answers a plain question about the meetings with the line it came from.",
    "Prints the price as a receipt for the hours you meet, with the free hours taken off.",
    "Keeps the brand, the highlighter colour, both photos and every line of copy in CONFIG; light and dark palettes are painted on its root and the photo stages look the same in both."
  ],
  states: [
    {
      "state": "First render",
      "moves": "The transcript is unmarked and nothing plays",
      "timing": "none"
    },
    {
      "state": "Highlight a line",
      "moves": "The mark sweeps across the line and its task card appears",
      "timing": "short, ease-out"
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
      "note": "Installed with it. The follow-up email to approve."
    },
    {
      "slug": "display-heading",
      "title": "Display Heading",
      "note": "Installed with it. The highlighted headline."
    },
    {
      "slug": "site-header",
      "title": "Site Header",
      "note": "Installed with it. The header."
    }
  ],
  notes: [],
  whenToUse: [
    "Launching a meeting notes or follow-up agent: the visitor highlights a transcript line and watches it become a task with an owner and a date.",
    "A poster-scale page with one photographed world, one highlighter accent and a receipt for pricing."
  ],
  whenNotToUse: [
    "A native app that reads agent traces: use [Desktop App Landing](/docs/template-desktop-app-landing).",
    "A Mac utility that lives in the notch: use [Notch App Landing](/docs/template-notch-app-landing)."
  ]
};

export default meta;
