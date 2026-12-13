import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-browser-agent-landing",
  title: "Browser Agent Landing",
  description: "A landing page for an agent that works in a browser, built as a product you can play with: a large browser window where an agent cursor fills in a purchase order (pause, step back, take control, jump to any step), a scrubbable run trace with console and network lines, an approval with a cart diff, an allow list and spend cap the hero obeys live, a board of today's runs and a usage slider for pricing. Light and dark.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A browser or computer-use agent product page",
    "A launch page where the visitor drives the demo",
    "Usage pricing on a slider",
    "A brand-swappable template in light and dark",
  ],
  examples: [{ title: "Browser Agent Landing", controls: [], registry: ["template-browser-agent-landing"] }],
  registry: ["template-browser-agent-landing"],
  props: [
    {
      rows: [
        { name: "brand", type: "string", default: "\"Trawl\"", description: "Product name in the header, the cursor tag and the footer." },
        { name: "accent", type: "string", default: "hot magenta", description: "The one accent colour, any CSS colour." },
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page's theme; light or dark keeps one. The made-up supplier site inside the browser stays light, as a website does." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "Data", type: "constants in the file", description: "The run's steps, the trace lines, the cart, the allow list and the prices at the top of the file. A made-up supplier site." },
      ],
    },
  ],
  handles: [
    "Draws a believable browser with a made-up supplier site in an 800 by 500 stage, scaled to the column, where an agent cursor fills in a purchase order.",
    "Lets the visitor pause, step back, take control or jump to any step of the run.",
    "Replays the run as a trace you scrub, with console and network lines for each step.",
    "Asks for approval with a cart diff before the agent spends, and obeys the allow list and the spend cap you set further down the page at once.",
    "Shows a board of today's runs and prices usage on a slider.",
    "Keeps the light and dark palettes as CSS variables scoped to its root, so it looks the same in any host.",
  ],
  states: [
    { state: "First render", moves: "The hero run plays from its first step", timing: "one step every ~1.2s" },
    { state: "Take control", moves: "The agent cursor stops; the page is yours", timing: "none" },
    { state: "Change the allow list or cap", moves: "The hero run follows the new rules", timing: "none" },
    { state: "Reduced motion or ?still=1", moves: "The run holds on one step", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-cursors", title: "Agent Cursors", note: "Installed with it. The agent's pointer and name tag." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "Installed with it. The spend approval with the cart diff." },
    { slug: "settings-layout", title: "Settings Layout", note: "Installed with it. The allow list and spend cap rows." },
    { slug: "faq-section", title: "FAQ Section", note: "Installed with it. The questions before the footer." },
  ],
  notes: [],
  whenToUse: ["Launching an agent that works in a browser, where the visitor should see it act, stop it and set its limits.", "A product page that is a playable demo, with usage pricing."],
  whenNotToUse: ["An agent you talk to on the phone: use [Frontdesk Landing](/docs/template-frontdesk-landing)."],
};

export default meta;
